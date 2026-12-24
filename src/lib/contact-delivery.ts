import 'server-only';
import type { ContactData } from '@/lib/contact';
import type { UnsentFilter, UnsentMessage } from '@/lib/supabase/contact-messages';

// Sending the notification of a contact message and recording the result. The email and the
// table come as arguments, so these rules know nothing of Resend, Supabase or HTTP.

// A notification is retried at most this many times (once a day)
const MAX_ATTEMPTS = 5;

// Messages retried per run
const RETRY_BATCH = 20;

// Messages younger than this may still be in flight in the contact route
const MIN_AGE_MINUTES = 10;

export interface DeliveryServices {
  send: (message: ContactData) => Promise<boolean>;
  record: (id: string, sent: boolean, attempts?: number) => Promise<void>;
}

export interface RetryServices extends DeliveryServices {
  findUnsent: (filter: UnsentFilter) => Promise<UnsentMessage[]>;
}

// Sends the notification and records the result. Only a retry gives the attempts: the first
// send leaves them as they are. Returns whether it was sent.
export async function deliverMessage(
  id: string,
  message: ContactData,
  { send, record }: DeliveryServices,
  attempts?: number,
): Promise<boolean> {
  const sent = await send(message);
  await record(id, sent, attempts);
  return sent;
}

// Sends again the notifications that failed or never finished, one after another
export async function retryUnsentMessages(
  { findUnsent, ...services }: RetryServices,
): Promise<{ retried: number; sent: number }> {
  const messages = await findUnsent({
    maxAttempts: MAX_ATTEMPTS,
    createdBefore: new Date(Date.now() - MIN_AGE_MINUTES * 60 * 1000),
    limit: RETRY_BATCH,
  });

  let sentCount = 0;

  for (const { id, attempts, ...message } of messages) {
    if (await deliverMessage(id, message, services, attempts + 1)) {
      sentCount += 1;
    }
  }

  return { retried: messages.length, sent: sentCount };
}
