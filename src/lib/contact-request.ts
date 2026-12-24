import { CONTACT_HONEYPOT_FIELD, type ContactData } from '@/lib/contact';
import { readContactAnswer, readContactInterruption, type ContactOutcome } from '@/lib/contact-outcome';
import { getRecaptchaToken, loadRecaptcha, RECAPTCHA_CONTACT_ACTION } from '@/lib/recaptcha';

// The request of the contact form, from the browser. What its answer means is decided in
// src/lib/contact-outcome.ts.

const RECAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY!;

// Loads reCAPTCHA ahead of time, so the token is ready by the time the form is sent
export function prepareContactRequest(): void {
  loadRecaptcha(RECAPTCHA_SITE_KEY).catch((error) => console.error(error));
}

// Sends a message already validated. It never throws: a failure is an outcome too.
export async function sendContactMessage(message: ContactData, honeypot: string): Promise<ContactOutcome> {
  let recaptchaToken: string;
  try {
    // A fresh reCAPTCHA v3 token each time: they expire after two minutes
    recaptchaToken = await getRecaptchaToken(RECAPTCHA_SITE_KEY, RECAPTCHA_CONTACT_ACTION);
  } catch (error) {
    console.error(error);
    return readContactInterruption('captcha');
  }

  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...message, [CONTACT_HONEYPOT_FIELD]: honeypot, recaptchaToken }),
    });

    return readContactAnswer(response.status, await response.json().catch(() => undefined));
  } catch (error) {
    console.error(error);
    return readContactInterruption('network');
  }
}
