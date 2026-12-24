import 'server-only';
import type { ContactData } from '@/lib/contact';

export interface ContactEmail {
  subject: string;
  text: string;
  html: string;
}

export const escapeHtml = (value: string) => value
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

// What the notification of a contact message says. Every value comes from a visitor: in the HTML
// it is always escaped.
export function buildContactEmail({ name, email, subject, message }: ContactData): ContactEmail {
  return {
    subject: `New Contact Message: ${subject}`,
    text: `New Contact Message\n\nName: ${name}\nEmail: ${email}\nSubject: ${subject}\n\n${message}\n`,
    html: `
        <h2>New Contact Message</h2>
        <p><strong>Name:</strong> ${escapeHtml(name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(email)}</p>
        <p><strong>Subject:</strong> ${escapeHtml(subject)}</p>
        <p><strong>Message:</strong></p>
        <p style="white-space: pre-wrap;">${escapeHtml(message)}</p>
      `,
  };
}
