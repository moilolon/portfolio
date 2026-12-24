import 'server-only';
import { resend } from './client';
import { buildContactEmail } from './contact-email';
import type { ContactData } from '@/lib/contact';

// Server only: reads NOTIFICATION_EMAIL and sends through Resend.

// Sends me the notification of a contact message. Returns whether it was sent.
export async function sendContactNotification(message: ContactData): Promise<boolean> {
  try {
    const { error } = await resend.emails.send({
      from: 'My Portfolio <portfolio@moilolon.com>',
      to: process.env.NOTIFICATION_EMAIL!,
      // Replying to the notification answers the visitor
      replyTo: message.email,
      ...buildContactEmail(message),
    });

    if (error) {
      console.error('Email error:', error);
      return false;
    }
    return true;
  } catch (error) {
    console.error('Email error:', error);
    return false;
  }
}
