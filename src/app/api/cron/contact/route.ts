import { NextResponse } from 'next/server';
import { sendContactNotification } from '@/lib/resend/contact';
import { findUnsentMessages, recordDelivery } from '@/lib/supabase/contact-messages';
import { retryUnsentMessages } from '@/lib/contact-delivery';
import { summarizeError } from '@/lib/error-summary';

// Called once a day by Vercel Cron (vercel.json): retries the notifications
// of the contact messages that were not sent.

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  // Vercel Cron sends the CRON_SECRET of the project as a bearer token
  const secret = process.env.CRON_SECRET;

  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const result = await retryUnsentMessages({
      findUnsent: findUnsentMessages,
      send: sendContactNotification,
      record: recordDelivery,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error('Contact cron error:', summarizeError(error));
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
