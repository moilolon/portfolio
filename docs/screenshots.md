# Screenshots

Rules:

- Never capture with the real keys: give the process a placeholder for every variable (below).
- Look at every image afterwards: the real interface, in its theme, nothing half-loaded.

The cover and the README's *A look* gallery are captures of the real site, in `assets/screenshots/`
(`cover.png`, and `<view>-<light|dark>.png` at 1600×1000). `assets/screenshots.json` says what is
served (a production build of the site, started by its own command) and each capture. To repeat
them, from a checkout of this repo, without the real keys: Next reads `.env.local` when it
exists, but a variable the process already has wins over it, so give the process all seven
variables the code reads with a placeholder that is not empty (an empty one is dropped by
PowerShell, and then the file fills it in): `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`, `RECAPTCHA_SECRET_KEY`,
`SUPABASE_SECRET_KEY`, `RESEND_API_KEY`, `NOTIFICATION_EMAIL` and `CRON_SECRET` as `ci-placeholder`,
and `SUPABASE_URL` as `https://ci-placeholder.supabase.co` (it has to be a URL; the `env` of the
build step in `.github/workflows/checks.yml` uses the same). Then, with `capture.js` from the
workbench repo of moilolon,

```bash
node <workbench checkout>/capture.js . --apply       # the captures
powershell -NoProfile -File assets/draw-images.ps1   # cover.png and social-preview.png, with the new cover capture
```
