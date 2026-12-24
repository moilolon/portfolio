import 'server-only';
import { resend } from './client';
import { buildContactEmail } from './contact-email';
import { isEmailAddress, type ContactData } from '@/lib/contact';
import { summarizeError } from '@/lib/error-summary';

// Server only: reads NOTIFICATION_EMAIL and sends through Resend.

// Sends me the notification of a contact message. Returns whether it was sent.
export async function sendContactNotification(message: ContactData): Promise<boolean> {
  try {
    const { error } = await resend.emails.send({
      from: 'My Portfolio <portfolio@moilolon.com>',
      to: process.env.NOTIFICATION_EMAIL!,
      // Replying to the notification answers the visitor, and nobody else: a message stored before
      // the form refused such addresses may hold one that is not a single address
      replyTo: isEmailAddress(message.email) ? message.email : undefined,
      ...buildContactEmail(message),
    });

    if (error) {
      console.error('Email error:', summarizeError(error));
      return false;
    }
    return true;
  } catch (error) {
    console.error('Email error:', summarizeError(error));
    return false;
  }
}
