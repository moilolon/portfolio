import 'server-only';
import { createClient } from '@supabase/supabase-js';

// Server only: the secret key bypasses Row Level Security, so importing
// this client from a client component fails the build (server-only).
const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY!;

export const supabase = createClient(supabaseUrl, supabaseSecretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
