import 'server-only';
import { supabase } from './client';
import { summarizeError } from '@/lib/error-summary';
import type { ContactData } from '@/lib/contact';
import type { SupabaseClient } from '@supabase/supabase-js';

// The only file that names the contact messages table, its columns and its states. They are
// defined in moilolon/home (supabase/migrations): a change there is copied here.

// The state of the notification email: not sent yet, sent, or tried and failed
type ContactMessageStatus = 'pending' | 'sent' | 'failed';

export type ContactMessageRow = ContactData & {
  id: string;
  created_at: string;
  status: ContactMessageStatus;
  // Retries made by the cron. The first send does not count.
  attempts: number;
};

export type UnsentMessage = ContactData & Pick<ContactMessageRow, 'id' | 'attempts'>;

interface Database {
  public: {
    Tables: {
      contact_messages: {
        Row: ContactMessageRow;
        Insert: ContactData & Partial<ContactMessageRow>;
        Update: Partial<ContactMessageRow>;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
  };
}

// Typed, so the compiler checks the columns and the states that a query reads or writes. The names
// of the columns inside a filter (.lt, .order) it does not check: the tests do.
const database: SupabaseClient<Database> = supabase;

// Stores a new message, its notification still to be sent. Returns its id, or null if it failed.
export async function saveContactMessage(message: ContactData): Promise<string | null> {
  const { data, error, status } = await database
    .from('contact_messages')
    .insert({ ...message, status: 'pending' })
    .select('id')
    .single();

  if (error) {
    console.error('Supabase error:', summarizeError(error, status));
    return null;
  }
  // Not expected, whatever the types say: without its id, the delivery could not be recorded
  if (!data?.id) {
    console.error('Supabase error:', 'the save returned no id');
    return null;
  }
  return data.id;
}

export interface UnsentFilter {
  // Only the messages with fewer attempts than this
  maxAttempts: number;
  createdBefore: Date;
  limit: number;
}

// The messages whose notification failed or never finished, oldest first
export async function findUnsentMessages(
  { maxAttempts, createdBefore, limit }: UnsentFilter,
): Promise<UnsentMessage[]> {
  const { data, error, status } = await database
    .from('contact_messages')
    .select('id, name, email, subject, message, attempts')
    .in('status', ['pending', 'failed'])
    .lt('attempts', maxAttempts)
    .lt('created_at', createdBefore.toISOString())
    .order('created_at')
    .limit(limit);

  if (error) {
    // A new error, which does not quote the one of the service
    throw Object.assign(new Error('The unsent messages could not be read'), summarizeError(error, status));
  }
  return data;
}

// Records whether the notification was sent, and the attempts when they are given. A failure is
// only logged: the message is stored, and the cron finds it again.
export async function recordDelivery(id: string, sent: boolean, attempts?: number): Promise<void> {
  const delivery = sent ? 'sent' : 'failed';

  const { error, status } = await database
    .from('contact_messages')
    .update(attempts === undefined ? { status: delivery } : { status: delivery, attempts })
    .eq('id', id);

  if (error) {
    console.error('Supabase status update error:', { id, ...summarizeError(error, status) });
  }
}
