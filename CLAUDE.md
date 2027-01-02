# Portfolio — Project Memory

Personal developer portfolio of Moisés López López: a single-page site that shows who I am,
the technologies I use, my experience, projects and training, with a contact form that
stores the message in Supabase and notifies me by email through Resend. Deployed on Vercel
from `main` (repo `moilolon/portfolio`).

This file is the entry point. Read the rules **on demand**, guided by the task at hand.

## Knowledge base

| Task | Read |
| ---- | ---- |
| Any component, section, page, API route or content change | `.claude/rules/nextjs-development.md` |
| The Supabase client or how the site uses its table (migrations are in `moilolon/home`) | `.claude/rules/supabase.md` |
| Commits, branches, PRs | `.claude/rules/git-workflow.md` |
| A request too large for one pull request | `docs/plan.md` (the build plan), `.claude/rules/orchestration.md` |
| What to skip, what never to read | `.claude/rules/file-management.md` |
| Where a fact belongs, keeping docs current | `.claude/rules/documentation.md` |
| Repeating the screenshots or redrawing the cover (it has rules: never the real keys) | `docs/screenshots.md` |

## Stack

Next.js 16 (App Router) + React 19, strict TypeScript, Tailwind CSS 4, next-intl (`/en`, `/es`),
@react-pdf/renderer (the CV), Supabase, Resend, Google reCAPTCHA v3 and Vercel.

[**@moilolon/auth**](https://github.com/moilolon/auth#readme) (with its peer `@supabase/ssr`) is
installed and **not used yet**: the three moilolon.com sites carry it at the same version, and a
private page here would take the session from it, as dashboard does. The sign-in in the navigation
bar is home's (`<moilolon-account>`).

## Architecture

```text
src/
├── app/             # [locale]/ (the pages), api/contact and api/cron/contact, cv/[file] (the CV as a PDF)
├── components/      # layouts/, sections/, modals/, forms/, ui/, icons/<section>/
├── content/         # the site's content as JSON, every text in English and Spanish
├── messages/        # interface texts, en.json and es.json
├── i18n/, proxy.ts  # next-intl; sends a URL without language to /en or /es
├── lib/             # logic and services: constants/ (adapters over content/), supabase/, resend/, cv/, testing/
├── assets/fonts/    # the fonts of the CV
└── types/           # one file per content type
public/                       # avatar.jpg (also the photo of the CV), projects/*.png|svg
vercel.json                   # the daily cron of the contact messages
assets/                       # drawing scripts (powershell -NoProfile -File assets/<script>): draw-images.ps1 → the README cover (a real capture of the site inside the window), the icon (also the project's icon in Orca) and the GitHub social preview (uploaded by hand in Settings); draw-logo.ps1 → public/projects/moilolon.png, this project's card, from the favicon
#   assets/screenshots.json + assets/screenshots/ → the captures of the site (the cover's and the README gallery's), made with workbench's capture.js (see below)
```

## Commands

```bash
npm run dev     # http://localhost:3000
npm run build   # production build — the real type check
npm run lint    # ESLint (add -- --fix to format)
npm test        # node --test on src/**/*.test.ts
```

What to check before calling a change done: `.claude/rules/nextjs-development.md` (*Tests* and
*Before calling it done*).

CI (`.github/workflows/checks.yml`, job `checks`) runs the lint, the tests and the build on every
pull request and on `main`. It caches npm's downloads and Next.js's build cache (`.next/cache`):
what `main` saves is shared with every branch; what a pull request saves is its own.

## Critical conventions (do not skip)

- **Secrets live in `.env.local`** (git-ignored) and must never be read, printed or committed.
  The variable names the code uses are listed in `.claude/rules/file-management.md`.
- **Server-only secrets stay server-side.** Only `NEXT_PUBLIC_*` variables may be used in
  client components; the server-only ones are read only in `src/app/api/` (and the `src/lib/`
  clients it imports).
- **Style is enforced by ESLint Stylistic** (`eslint.config.mjs`). `@/` is the alias for `src/`.
- **Responsive and accessible by default:** every UI change works from mobile to desktop
  and in light/dark (system preference or the manual toggle), with semantic HTML and labelled controls.

## Git

The full workflow (commits, branches and pull requests) is in `.claude/rules/git-workflow.md`.

- **`gh`:** always as `GH_TOKEN=$(gh auth token --user moilolon) gh …`, command by command. gh's
  active account is the work one, which must not act on this repo; do not switch it. `git`
  already uses `moilolon` through the `includeIf` of `C:/Developer/PERSONAL/`.
