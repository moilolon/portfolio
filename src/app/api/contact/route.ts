import { NextResponse } from 'next/server';
import { sendContactNotification } from '@/lib/resend/contact';
import { recordDelivery, saveContactMessage } from '@/lib/supabase/contact-messages';
import { deliverMessage } from '@/lib/contact-delivery';
import { summarizeError } from '@/lib/error-summary';
import { CONTACT_HONEYPOT_FIELD, validateContact, type ContactApiError, type ContactErrors } from '@/lib/contact';
import { verifyRecaptcha } from '@/lib/recaptcha/verify';

// The API answers with codes, not texts: the form shows them in the visitor's language
const reject = (error: ContactApiError, status: number, fields?: ContactErrors) =>
  NextResponse.json(fields ? { error, fields } : { error }, { status });

// The rate limit is not here: a Vercel Firewall rule limits POST /api/contact per IP
// and answers 429 before the request reaches this function.
export async function POST(request: Request) {
  try {
    // Parse request body
    let body: Record<string, unknown>;
    try {
      const parsed: unknown = await request.json();
      if (typeof parsed !== 'object' || parsed === null) {
        throw new Error('Body is not an object');
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return reject('invalid_request', 400);
    }

    // Honeypot: a filled hidden field means a bot. Answer as if it worked.
    if (body[CONTACT_HONEYPOT_FIELD]) {
      console.warn('Contact form honeypot filled, message discarded');
      return NextResponse.json({ success: true }, { status: 200 });
    }

    // Validate inputs
    const { data, errors, valid } = validateContact(body);

    if (!valid) {
      return reject('validation', 400, errors);
    }

    // Verify reCAPTCHA
    const { recaptchaToken } = body;

    if (typeof recaptchaToken !== 'string' || !recaptchaToken) {
      return reject('recaptcha_required', 400);
    }

    const isValidRecaptcha = await verifyRecaptcha(recaptchaToken);

    if (!isValidRecaptcha) {
      return reject('recaptcha_failed', 400);
    }

    const id = await saveContactMessage(data);

    if (id === null) {
      return reject('store_failed', 500);
    }

    // A notification that fails here belongs to a stored message, so the visitor gets a
    // success and the daily cron retries it.
    await deliverMessage(id, data, { send: sendContactNotification, record: recordDelivery });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Contact form error:', summarizeError(error));
    return reject('internal', 500);
  }
}
