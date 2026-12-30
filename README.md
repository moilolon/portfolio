<div align="center">

# <img src="assets/icon.png" alt="" width="40" align="absmiddle"> Portfolio for developers

**A fast, responsive single-page portfolio, in English and Spanish, with a contact form that lands straight in your inbox**

[![Open the site](https://img.shields.io/badge/Open%20the%20site-portfolio.moilolon.com-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://portfolio.moilolon.com)

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)

<img src="assets/cover.png" alt="The name beside a window with the top of the site in dark: the navigation bar, the photo, the name, the role, the links to email, resume, GitHub and LinkedIn, and the summary" width="820">

</div>

---

## ✨ What this is

| | Section | What it shows |
|---|---|---|
| 🙋 | **Information** | Avatar, name, role, location and quick links: email, CV, GitHub, LinkedIn |
| 🧰 | **Technologies** | Skills by category, split into daily use and past experience |
| 💼 | **Experience** | Work history with expandable entries |
| 🚀 | **Projects** | Project cards with their stack and links, filterable by technology |
| 🎓 | **Training** | Education, courses and languages |
| 💬 | **About me** | Who I am and how I work |
| 📄 | **CV** | A PDF in English and Spanish, generated from the same content |
| ✉️ | **Contact** | A form that sends me an email I can reply to |

---

## 🖼️ A look

<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/home-dark.png">
  <img src="assets/screenshots/home-light.png" alt="The top of the page: the navigation bar, the avatar, the name, the role and quick links to email, resume, GitHub and LinkedIn" width="820">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/projects-dark.png">
  <img src="assets/screenshots/projects-light.png" alt="The Projects section: technology filter chips above cards for the Guess e-commerce stores, this portfolio, Flexia and the Inditex ticket generator" width="820">
</picture>

</div>

---

## 📦 What it includes

| | Area | What is in it |
|---|---|---|
| 🧱 | `src/app/[locale]/` | The page for each language: layout, the composed sections, the 404 and the card of a shared link |
| 🔌 | `src/app/api/` | `contact` (the form: validation, reCAPTCHA, Supabase, email) and `cron/contact` (the daily retry) |
| 📄 | `src/app/cv/` | The CV as a PDF per language, prerendered at build time |
| 🗺️ | `src/app/` | `sitemap.ts`, `robots.ts`, the favicon and the global styles |
| 🧩 | `src/components/` | The sections, the navbar, the contact form and modal, the UI pieces and the icons |
| 📝 | `src/content/` | The site's content as JSON, every text in English and Spanish |
| 🌐 | `src/messages/`, `src/i18n/` | The interface texts and the next-intl setup; `src/proxy.ts` sends a URL without language to `/en` or `/es` |
| 🛠️ | `src/lib/` | Typed adapters over the content, contact rules, the Supabase and Resend clients, reCAPTCHA, the CV layout and its unit tests |
| 🖼️ | `public/`, `assets/` | The avatar and project images; the scripts that draw the README images |
| ⏰ | `vercel.json` | The daily cron of the contact messages |
| ✅ | `.github/` | Checks, labeler, versions and releases, and Dependabot |

Commands: `npm run dev`, `build`, `lint` and `test` (Node's test runner).

---

## 🧭 How it works

- **The content is data.** Every section reads JSON files written in both languages side
  by side, and the CV is generated from the same files on every build.
- **English and Spanish.** Every page lives under `/en` and `/es`. The choice is kept in a
  cookie shared with the other moilolon.com sites; without it, the browser's language decides.
- **Light and dark.** It follows the system and remembers a manual choice, with no flash on load.
- **The moilolon account.** The button at the right end of the bar, shared with the other
  moilolon.com sites, signs in on moilolon.com; no page here needs it.
- **The contact form** is protected by invisible reCAPTCHA v3, a honeypot and a rate
  limit. Each message is saved in Supabase and notified by email with Resend; the ones
  that fail are retried daily.
- **Published on Vercel** from `main`, with Analytics and Speed Insights. GitHub Actions
  runs lint, tests and build on every pull request and on every push to `main`.

---

## ⚙️ Configuration

| Variable or requirement | Where | What it is for |
|---|---|---|
| Node.js 26 | `package.json` | The runtime for local work, CI and Vercel |
| `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` | Browser | The public reCAPTCHA v3 site key |
| `RECAPTCHA_SECRET_KEY` | Server | Verifies the reCAPTCHA token |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Server | Where the contact messages are saved |
| `RESEND_API_KEY` | Server | Sends the notification email |
| `NOTIFICATION_EMAIL` | Server | The address that receives the notifications |
| `CRON_SECRET` | Server, Vercel only | Authorises the daily retry cron |

The variables go in `.env.local`, which is not versioned.

---

## 🚀 Getting started

Node.js 26 and accounts for Supabase, Resend and Google reCAPTCHA. The variables go in
`.env.local`; [`CLAUDE.md`](CLAUDE.md) lists them. The `contact_messages` table is created by the
migrations in `supabase/migrations/` of [`moilolon/home`](https://github.com/moilolon/home).

```bash
npm install
npm run dev
```

---

<div align="center">
<sub><a href="https://moilolon.com">moilolon.com</a> · <a href="https://github.com/moilolon">@moilolon</a></sub>
</div>
