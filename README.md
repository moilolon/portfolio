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
| 🧱 | Pages | The site in each language, and the image shown when its link is shared |
| 📝 | Content | The texts about me, my work and my projects, in `src/content/` |
| 🌐 | Interface | The menu, button and form texts, in `src/messages/` |
| ✉️ | Contact | The form and the server code that receives it |
| 📄 | CV | The layout of the PDF |
| 🔎 | Search engines | Sitemap, robots file and page descriptions |
| ✅ | Automation | Checks, releases and dependency updates |

---

## 🧭 How it works

- **The content is data.** The sections read JSON files, with both languages side by side.
- **The CV follows the content.** Every build generates it again from those files.
- **Two languages.** Pages live under `/en` and `/es`. A first visit opens in
  your browser's language. The one you choose in the top bar is kept on every moilolon.com
  site.
- **Light and dark.** The site follows your system until you choose a theme. Then it
  remembers your choice.
- **The moilolon account.** A button in the top bar signs you in on moilolon.com. Nothing
  on this site needs it.
- **The contact form.** Invisible checks keep spam out. Supabase saves each message and
  Resend emails it to me.
- **Hosting.** Vercel publishes `main`. Its Analytics and Speed Insights measure the
  visits and how fast the page loads.
- **Checks.** GitHub Actions runs lint, tests and build on every pull request and on every
  push to `main`.

---

## ⚙️ Configuration

| Variable or requirement | Where | What it is for |
|---|---|---|
| Node.js 26 | `package.json` | The runtime for local work, CI and Vercel |
| `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` | Browser | The public reCAPTCHA v3 site key |
| `RECAPTCHA_SECRET_KEY` | Server | Checks the reCAPTCHA result of each message |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Server | Where the contact messages are saved |
| `RESEND_API_KEY` | Server | Sends the notification email |
| `NOTIFICATION_EMAIL` | Server | The address that receives the notifications |
| `CRON_SECRET` | Server, Vercel only | Protects the daily job of the contact form |

The variables go in `.env.local`, which is not versioned.

---

## 🚀 Getting started

You need Node.js 26 and accounts for Supabase, Resend and Google reCAPTCHA.

1. Create the `contact_messages` table with the migrations in `supabase/migrations/` of
   [`moilolon/home`](https://github.com/moilolon/home).
2. Create `.env.local` with the variables of the table above, except `CRON_SECRET`.
3. Run these commands, then open `http://localhost:3000`:

```bash
npm install
npm run dev
```

To check a change, run `npm run lint`, `npm test` and `npm run build`.

---

<div align="center">
<sub><a href="https://moilolon.com">moilolon.com</a> · <a href="https://github.com/moilolon">@moilolon</a></sub>
</div>
