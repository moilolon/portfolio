# Supabase

- Client: `src/lib/supabase/client.ts`, created with `SUPABASE_URL` and `SUPABASE_SECRET_KEY`
  (an `sb_secret_...` key; the legacy JWT `anon` / `service_role` keys are deprecated, don't
  use them). It runs as `service_role`, which bypasses Row Level Security, so it is **server
  only**: import it from `src/lib/supabase/`, never from a client component.
- The browser never talks to Supabase directly: everything goes through an API route. `anon` gets
  nothing on `contact_messages`; `authenticated` gets only `SELECT`, through a policy that lets
  through only a token whose `user_role` is `owner` (managed in `moilolon/home`). This site uses
  neither role, only the secret key on the server.
- Tables today: `contact_messages` (`id`, `name`, `email`, `subject`, `message`,
  `created_at`, `status` = `pending` → `sent` / `failed`, `attempts`). Only
  `src/lib/supabase/contact-messages.ts` names the table, its columns and its states: it holds
  the row type and the queries, and the routes call its functions. The daily cron retries the
  `pending` / `failed` notifications (up to 5 `attempts`, `src/lib/contact-delivery.ts`).
- The migrations and the settings of the Supabase project live in `moilolon/home` (`supabase/`
  and its `.claude/rules/supabase.md`), not here: a change to the table is made there, and this
  repo only adapts the code that reads or writes it.
