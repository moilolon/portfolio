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

## Stack

- **Next.js 16** (App Router, Turbopack) + **React 19**, **TypeScript** strict.
- **Tailwind CSS 4** through `@tailwindcss/postcss` — no `tailwind.config.*`; theme tokens
  and custom animations live in `src/app/globals.css`.
- **next-intl** — the site in English and Spanish, under `/en` and `/es`.
- **@react-pdf/renderer** — the CV, generated as a PDF per language at build time.
- **Supabase** (`@supabase/supabase-js`) — the `contact_messages` table.
- **Resend** — email notification for each contact message.
- **Google reCAPTCHA v3** (script loaded by `src/lib/recaptcha.ts`, no library) — the token
  (action `contact`) is verified server-side in the API route, checking action and score.
- **Vercel** hosting, **Vercel Analytics** and **Speed Insights** (mounted in `layout.tsx`).
- [**@moilolon/auth**](https://github.com/moilolon/auth#readme) (with its peer `@supabase/ssr`) —
  installed and **not used yet**: the three moilolon.com sites carry it at the same version, and a
  private page here would take the session from it, as dashboard does. The sign-in in the navigation
  bar is home's (`<moilolon-account>`).

## Architecture (quick reference)

```text
src/
├── app/
│   ├── [locale]/layout.tsx   # metadata per language, theme init script, nav.js, analytics
│   ├── [locale]/page.tsx     # composes Navbar + Sections; prerendered as /en and /es
│   ├── [locale]/not-found.tsx, [...rest]/  # the 404 page, in the language of the URL and with the theme
│   ├── [locale]/opengraph-image.tsx  # the card of a shared link, one per language, written at build time
│   ├── unknown-file/         # sends a path with a dot that is no file (/zzz.png) to its language, where the 404 is
│   ├── sitemap.ts, robots.ts # /sitemap.xml (both languages) and /robots.txt
│   ├── globals.css           # Tailwind import, CSS variables, animations
│   ├── icon.svg              # the favicon, the same mark on every moilolon.com site
│   ├── cv/[file]/route.tsx   # GET /cv/curriculum_<locale>.pdf: the CV, prerendered at build time
│   ├── api/contact/route.ts  # POST: validate → reCAPTCHA → Supabase insert → Resend email
│   └── api/cron/contact/route.ts  # GET (Vercel Cron, daily): retry unsent notifications
├── components/
│   ├── layouts/Html.tsx      # <html>, with its language and the theme on screen
│   ├── layouts/Navbar.tsx    # site switcher (<moilolon-nav>), section links, Contact button, theme toggle, account button (<moilolon-account>)
│   ├── sections/             # one component per section, and Sections, which draws them all in the order of lib/sections.ts; Information includes QuickLinks; the three
│   │                         #   with state hand their content to a client part (TechnologiesTabs, ExperienceCards, ProjectsGrid with a ProjectCard per project)
│   ├── modals/ContactModal.tsx
│   ├── forms/                # ContactForm (its markup and effects), Field (label, control and error of each field), FormFooter (failure, button, note of reCAPTCHA)
│   ├── ui/                   # Section (the frame of a section), TechnologyChip, Modal and ModalContent (the part that scrolls on a phone), Portal (draws over the page), Toast (its timer) and ToastMessage (its look), ThemeToggle, LanguageSwitcher
│   └── icons/<section>/      # SVG icon components, re-exported by an index.ts per folder
├── i18n/                     # next-intl: routing (locales), request (loads the messages), navigation (Link, router)
├── messages/                 # the INTERFACE texts, en.json and es.json: menu, headings, form, errors
├── proxy.ts                  # sends a URL without language to /en or /es: shared cookie, then the browser
├── assets/fonts/             # Latin Modern Sans, embedded in the CV
├── content/                  # the site's CONTENT as JSON, every text in English and Spanish: profile, technologies,
│                             #   experience, projects, training, languages, about; cv.json holds what only the CV shows
├── lib/
│   ├── constants/            # typed adapters over content/: get<Section>(locale), adding the icon and color of each technology; server only
│   ├── i18n.ts               # the locales (en, es) and localize(), which picks one language out of the content
│   ├── contact.ts            # contact form rules (limits, validation, honeypot) shared by form and API
│   ├── contact-request.ts    # browser: sends the contact form, with its reCAPTCHA token
│   ├── contact-outcome.ts    # what the visitor is told for each answer to the contact form
│   ├── contact-form-state.ts # what the contact form shows and how each step changes it, pure
│   ├── contact-form-view.ts  # what each part of the contact form receives for a state, pure
│   ├── contact-form-focus.ts # moves the focus to where a failure of the contact form is read, and keeps it in view with what to do
│   ├── contact-form-close.ts # closes the window of the contact form once the message is sent
│   ├── focus.ts              # when the page may move the focus, and which button gets it back from a window
│   ├── modal-scroll.ts       # scrolls what a window holds with the keys on small screens, and tells whether it has to
│   ├── error-summary.ts      # server only: what the logs may say of an error, without what a visitor wrote
│   ├── contact-delivery.ts   # send the notification, record the result; the retry of the cron and its limits
│   ├── sections.ts           # the ids of the sections, their order, which ones the menu links to and which have the grey background
│   ├── project-filters.ts    # the technology filters of the projects: their ranking, which are on screen, which projects each leaves
│   ├── supabase/             # server only: client.ts (secret key), contact-messages.ts (the only file that names the table)
│   ├── resend/               # client.ts, contact.ts (sends the notification), contact-email.ts (its subject, text and HTML, escaped)
│   ├── recaptcha.ts          # browser: reCAPTCHA v3 loader + action name shared with the API
│   ├── recaptcha/verify.ts   # server only: asks Google about the token and decides (action and score)
│   ├── cv/                   # CvDocument.tsx (the layout of the CV as a PDF, server only), file-name.ts (its name and address, per language)
│   ├── shared-cookie.ts      # the text of the cookies shared with the other moilolon.com sites, and which hosts are theirs
│   ├── lang.ts               # the language: which path has one, and the shared cookie that remembers it
│   ├── testing/              # tests only: modules.ts (loads the site's modules in Node), services.ts (stand-ins of the services),
│   │                         #   components.ts (draws a component to HTML), pages.ts (runs the layout and the page), recaptcha.ts (its script in the browser),
│   │                         #   focus.ts (the focus and the scroll of the page)
│   ├── page-metadata.ts      # what the page tells search engines and shared links, built from the profile
│   ├── site.ts               # SITE_URL, the base of every absolute URL
│   ├── theme.ts              # inline script that sets <html data-theme> before paint
│   └── colors.ts             # tint() for technology chip backgrounds
└── types/                    # one file per content type (experience, projects, …), moilolon-nav.d.ts
public/                       # avatar.jpg (also the photo of the CV), projects/*.png|svg
vercel.json                   # the daily cron of the contact messages
assets/                       # drawing scripts (powershell -NoProfile -File assets/<script>): draw-images.ps1 → the README cover (a real capture of the site inside the window), the icon (also the project's icon in Orca) and the GitHub social preview (uploaded by hand in Settings); draw-logo.ps1 → public/projects/moilolon.png, this project's card, from the favicon
#   assets/screenshots.json + assets/screenshots/ → the captures of the site (the cover's and the README gallery's), made with workbench's capture.js (see below)
```

Content is data, not markup, and every text is written in both languages: where each kind of
change goes is in `.claude/rules/nextjs-development.md` (*Where a change goes*).

## Commands

```bash
npm run dev     # next dev --turbopack (http://localhost:3000)
npm run build   # production build — the real type check
npm run lint    # eslint .: next/core-web-vitals + next/typescript + ESLint Stylistic (add -- --fix to format)
npm test        # node --test: the unit tests of src/**/*.test.ts, no test framework
```

What to check before calling a change done: `.claude/rules/nextjs-development.md` (*Tests* and
*Before calling it done*).

CI (`.github/workflows/checks.yml`, job `checks`) runs the lint, the tests and the build on every
pull request and on `main`. It caches npm's downloads and Next.js's build cache (`.next/cache`):
what `main` saves is shared with every branch; what a pull request saves is its own.

## Screenshots

The cover and the README's *A look* gallery are captures of the real site, in `assets/screenshots/`
(`cover.png`, and `<view>-<light|dark>.png` at 1600×1000). `assets/screenshots.json` says what is
served (a production build of the site, started by its own command) and each capture. To repeat
them, from a checkout of this repo, **without the real keys**: Next reads `.env.local` when it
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

Look at every image afterwards: the real interface, in its theme, nothing half-loaded.

## Critical conventions (do not skip)

- **Secrets live in `.env.local`** (git-ignored) and must never be read, printed or committed.
  The variable names the code uses are listed in `.claude/rules/file-management.md`.
- **Server-only secrets stay server-side.** Only `NEXT_PUBLIC_*` variables may be used in
  client components; the server-only ones (their names are in `.claude/rules/file-management.md`)
  are read only in `src/app/api/` (and the `src/lib/` clients it imports).
- **`'use client'` only where needed**: see `.claude/rules/nextjs-development.md` (*Components*).
- **Style is enforced by ESLint Stylistic** (`eslint.config.mjs`): 2-space indent, single
  quotes, semicolons, trailing commas on multiline, self-closing empty JSX. `npm run lint -- --fix`
  formats. `@/` is the import alias for `src/`.
- **Git:** commits, branches and pull requests follow `.claude/rules/git-workflow.md`.
- **Responsive and accessible by default:** every UI change works from mobile to desktop
  and in light/dark (system preference or the manual toggle), with semantic HTML and labelled controls.

## Git

The full workflow (commits, branches and pull requests) is in `.claude/rules/git-workflow.md`.

- **`gh`:** always as `GH_TOKEN=$(gh auth token --user moilolon) gh …`, command by command. gh's
  active account is the work one, which must not act on this repo; do not switch it. `git`
  already uses `moilolon` through the `includeIf` of `C:/Developer/PERSONAL/`.
