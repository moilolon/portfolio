# Next.js Development

## Where a change goes

| Change | File |
| ------ | ---- |
| A job, project, technology, degree, course, language, personal detail or About me text | `src/content/<section>.json`, typed by `src/types/<section>.ts` |
| The color or icon of a technology | `src/lib/constants/technologies.tsx` (adapter over `src/content/`) |
| Which project filters are offered, their order, what each one leaves | `src/lib/project-filters.ts` |
| The look of the quick links | `src/components/sections/QuickLinks.tsx` |
| A project screenshot or the avatar | `public/projects/`, `public/avatar.jpg` |
| What the CV says | the same `src/content/` files; phone and birth date in `src/content/cv.json` |
| How the CV looks, its section titles | `src/lib/cv/CvDocument.tsx`, the `cv` namespace of `src/messages/` |
| The name or the address of the CV | `src/lib/cv/file-name.ts` |
| How a section looks or behaves | `src/components/sections/<Section>.tsx` |
| The 404 page | `src/app/[locale]/not-found.tsx`, texts in the `notFound` namespace; `[...rest]/page.tsx` sends every unknown path of a language there, and `src/proxy.ts` the ones without language; one with a dot (`/zzz.png`) gets to it through the rewrite of `next.config.ts` and `src/app/unknown-file` |
| A new section | its id in `SECTIONS` (`src/lib/sections.ts`), a component in `sections/` drawn inside `ui/Section`, added to `Sections.tsx`, and its name in the `nav` namespace of `src/messages/`, for the menu |
| The order of the sections, their backgrounds, which ones the menu links to | `src/lib/sections.ts` |
| An icon | `src/components/icons/<section>/<Name>Icon.tsx`, exported from that folder's `index.ts`; one that another section already draws is imported from there |
| A text of the interface (menu, heading, button, error) | `src/messages/en.json` **and** `es.json`, read with `useTranslations()` |
| Colors, theme variables, keyframes | `src/app/globals.css` |
| Metadata / SEO, analytics | `src/lib/page-metadata.ts` (title, description, `hreflang`, Open Graph, JSON-LD of the person; the name, job title and city come from the profile), `src/app/[locale]/layout.tsx` (analytics), `opengraph-image.tsx`, `src/app/sitemap.ts`, `robots.ts` |
| Contact flow | `ContactForm.tsx` (client) → `src/lib/contact-request.ts` → `src/app/api/contact/route.ts` (server); what each answer means for the visitor in `src/lib/contact-outcome.ts`, what the form shows after each step in `src/lib/contact-form-state.ts`, what each of its parts receives in `src/lib/contact-form-view.ts`, where a failure takes the focus in `src/lib/contact-form-focus.ts`, when its window closes in `src/lib/contact-form-close.ts`, rules shared in `src/lib/contact.ts`, sending and retrying in `src/lib/contact-delivery.ts`, table in `src/lib/supabase/contact-messages.ts`, reCAPTCHA check in `src/lib/recaptcha/verify.ts`, what the email says in `src/lib/resend/contact-email.ts`, its sending (sender, recipient, reply address) in `src/lib/resend/contact.ts` |

Content is JSON without presentation: keep Tailwind classes, colors and icons out of
`src/content/` and join them by name in `src/lib/constants/`. The build fails when a job or
project names a technology missing from `technologies.json`, or one without a style.

Every text of the content is an object with one string per language, `{ "en": "…", "es": "…" }`,
never a bare string: add both when adding content. `localize()` in `src/lib/i18n.ts` picks one
language, and the adapters expose it as `get<Section>(locale)`. Things that are not translated
(names of companies and technologies, dates, URLs) stay plain values.

`src/content/cv.json` (phone, birth date) is for the generated CV only: never import it from a
component, or it ships to the browser.

## Languages

- The site is served under `/en` and `/es` with next-intl; both are prerendered
  (`generateStaticParams` + `setRequestLocale` in `src/app/[locale]/`).
- Two kinds of text, two places: **content** (who I am, jobs, projects) in `src/content/` with both
  languages side by side; **interface** texts in `src/messages/<locale>.json`. Never hardcode a
  visible string in a component, not even an `aria-label`.
- In a component: `useTranslations('<namespace>')` for the interface, in server and client
  components alike, and `get<Section>(useLocale())` for the content, in server components only.
- `src/types/next-intl.d.ts` types the keys after `en.json`: a key missing there fails the build,
  a key missing only in `es.json` fails `src/messages/messages.test.ts`, so add both at once.
- The language is remembered in the cookie `moilolon-lang`, shared with the other moilolon.com
  sites (`src/lib/lang.ts`), not in next-intl's own cookie, which is turned off. Only the language
  switcher writes it. `src/proxy.ts` (what Next.js called middleware before version 16) reads it for a URL without language and falls back to
  the browser's language. A URL with language always wins.
- The proxy does not run for a path with a dot, so files are served as they are. The rewrite in
  `next.config.ts` acts only when no file has answered, and `src/app/unknown-file` asks the proxy for
  the language. Do not widen the proxy for this instead: it runs before the files, and Vercel can
  serve the scripts of its analytics from an address that only it knows. What Next.js looks for after
  that rewrite (a dynamic route, as the CV) has to be left out of it if its address has a dot.
- Internal links to a page go through `Link` of `src/i18n/navigation.ts`, which adds the
  language; section anchors are plain `<a href="#id">`.
- The contact API answers with codes (`ContactApiError`, `ContactErrorCode` in
  `src/lib/contact.ts`), never with text: the form translates them.
  A new `ContactApiError` needs its line in `src/lib/contact-outcome.ts` and in its test, or the
  build fails.

## The CV

- `/cv/curriculum_en.pdf` and `/cv/curriculum_es.pdf` are written by
  `src/app/cv/[file]/route.tsx` at build time (`force-static`) with `@react-pdf/renderer`, from
  the content of the site. Never commit a PDF: change the content and it follows.
- The layout mimics the `classic` style of the LaTeX `moderncv` template it replaced: a narrow
  column of dates, blue section rules, Latin Modern Sans (`src/assets/fonts/`).
- react-pdf is not the DOM: only its own components (`View`, `Text`, `Image`) and a subset of
  CSS in `StyleSheet`, no Tailwind. Pass images as a buffer, not as a Windows path.
- After a change, open both PDFs and read every page: text that grows can move a whole entry
  to the next page, since entries are never split.

## Hooks

- The lint rejects `setState` called straight from the body of an effect. What is drawn over the page
  goes in `ui/Portal`, which already asks whether there is a browser; for state that follows a prop,
  set it while rendering behind a condition, as `ui/Modal` does.

## Components

- Function components, default-exported, one per file, `PascalCase.tsx`.
- Props typed with an `interface <Name>Props` next to the component; shared content types go
  in `src/types/`.
- Server components by default. Add `'use client'` only for state, effects, handlers or
  browser APIs — today: `[...rest]/page.tsx`, Html, Navbar, ExperienceCards, ProjectsGrid, ProjectCard, TechnologiesTabs,
  ContactForm, Field, FormFooter, ContactModal, Modal, ModalContent, Portal, Toast, ThemeToggle,
  LanguageSwitcher.
- A section that needs state is split in two: the section itself (`Experience.tsx`, a server
  component) reads the content of the language and hands it to its client part
  (`ExperienceCards.tsx`) as props. A client component never imports from `src/content/` or
  `src/lib/constants/`: that would ship the content in both languages, and the icons, to the
  browser. What it needs comes as a prop, only that field (the contact form gets `contactEmail`
  from `page.tsx`). The adapters and the Supabase client start with `import 'server-only'`, which
  Next.js resolves without the package and fails the build, and `src/lib/client-imports.test.ts`
  follows the imports of every client component down to the JSON files.
- Anything that opens or closes is a `<button>` with `aria-expanded`, never a `<div>` with `onClick`.
  When it owns a panel it also has `aria-controls`, only while the panel is in the page: closed, the
  id would name nothing.
- The frame of a section is `ui/Section` and the name of a technology in its color is
  `ui/TechnologyChip`: a new size of the chip is a variant there, not another `<span>`. The filters
  of the projects are not chips but buttons, with a state, and `ProjectsGrid` draws them.
- Reuse `ui/Modal` and `ui/Toast` instead of writing new overlays or notifications. `Modal` is
  a real dialog (`role="dialog"`, focus kept inside) and `Toast` announces itself (`role="status"`,
  `alert` for errors): a hand-made overlay loses that. `Toast` shows no error
  below `sm`, where it would cover the window it is about: that window also says it, with
  `role="alert"`, next to where it failed, as `FormFooter` does. Below `sm` the top of `Modal`, with
  its close button, stays in view: only what is under it (`ui/ModalContent`) scrolls. It is not
  `sticky`, because WebKit leaves what takes the focus with Tab under a sticky element. The browser
  does not scroll that part with the keys while the focus is on the window or on the close button:
  `src/lib/modal-scroll.ts` does it, and the part is a named region only while it has to scroll.
- `Modal` is given the buttons that open it (`openers`), one for each width of the page, and when it
  closes the focus goes to the one on screen. Not to what had the focus before: WebKit gives none to
  a button that is clicked, and the page may have changed its width. Each opening draws its children
  anew, so what they leave pending is cleared when they unmount, or it acts on the next window.
- A move of the focus that is not the direct answer to a key or a press (a failure that arrives, a
  window that closes) goes through `moveFocus()` in `src/lib/focus.ts`, which never takes it from a
  visitor who has gone on to another control or is typing.
- A form that fails puts the focus where a screen reader reads what went wrong, once it is drawn:
  on the first field with an error, which describes that field, or on the button when no field is
  wrong, since a disabled button loses the focus. Nothing of an earlier answer of the server is said
  again when the form itself refuses the next message.
- A callback prop used inside an effect goes through `useEffectEvent`, as in `Modal` and `Toast`.
  As a dependency it would run the effect again on every render of the parent, since parents
  pass a new function each time: that is what restarted the countdown of the toast.
- Images through `next/image`; section anchors are `#<id>` links, smoothed by `scroll-smooth`
  on `<html>`.

## Styling

- Tailwind utility classes in the JSX. Tailwind 4 has no config file: tokens and
  `@keyframes` are declared in `globals.css` (`@theme`, CSS variables).
- The site is drawn with the font of the system, the default font of Tailwind: it loads no font.
- The theme is `<html data-theme="light|dark">`: the inline script in `src/lib/theme.ts` sets it
  before paint from the cookie shared with the other moilolon.com sites (`moilolon-theme`),
  the saved choice (`localStorage.theme`) or `prefers-color-scheme`, and `ThemeToggle` switches
  it and saves it with `saveTheme()`. Another language mounts `<html>` again, and React removes the
  attributes it did not write: `layouts/Html` keeps the theme, and any other attribute that a script
  writes there needs its prop in it too. The 404 is the page where that script does not run: Next.js
  sends an empty page and React draws the layout in the browser, so `[...rest]/page.tsx` puts
  `blankPageThemeScript` in that empty page with `useServerInsertedHTML`, with the background too,
  copied from `globals.css` (a test compares them). The CSS variables in `globals.css` and the `dark:` variant
  (`@custom-variant dark`) follow it; every new color needs its dark counterpart.
- Cards use `bg-card` plus `dark:border dark:border-border` (shadows are invisible in dark).
  Technology colors may be CSS variables (`var(--foreground)`), so tint them with `tint()`
  from `src/lib/colors.ts` instead of appending a hex alpha.
- Mobile first: base classes for small screens, `sm:` / `md:` / `lg:` to grow.

## API routes

- `src/app/api/<name>/route.ts`, exporting the HTTP verb (`POST`) and answering with
  `NextResponse.json(...)` and an explicit status.
- Validate input before any side effect; verify reCAPTCHA server-side with
  `RECAPTCHA_SECRET_KEY`. The key is v3: check `success`, the `action`
  (`RECAPTCHA_CONTACT_ACTION`) and the `score` (a finite number, ≥ 0.5), as
  `src/lib/recaptcha/verify.ts` does.
- Server secrets (their names are in `file-management.md`) are read only here, never in a client
  component.
- Log the error server-side, return a generic message to the client. Never log an error whole, nor
  its message: Postgres repeats the row it refuses, with what the visitor wrote. Log
  `summarizeError()` (`src/lib/error-summary.ts`): name, code and status, plus the id of the row.
- `RESEND_DEBUG` must never be `true` where real messages pass (production, and the previews, which
  carry its keys): the Resend client then logs its errors whole, and the code cannot turn it off.
- Contact input is validated with `validateContact()` on both sides, and every visitor value is
  escaped before it goes into the HTML of an email (`src/lib/resend/contact-email.ts`). What
  counts as one email address is `isEmailAddress()` in `src/lib/contact.ts`, which also decides
  whether an email gets a reply address.
- The rate limit of `/api/contact` is a Vercel Firewall rule (`Rate limit contact form`: 5 POST
  per minute per IP, 429), not code: it stops abuse before the function runs. Change it with
  `vercel firewall rules`, not in the route.
- The contact route answers 200 when the message is stored even if the email fails: the daily
  cron (`/api/cron/contact`, authorised with `CRON_SECRET`) retries it.
- The two contact routes keep only HTTP (authorisation, status codes, answers). Only the cron
  raises `attempts`, never the first send.

## Tests

- `npm test` runs `src/**/*.test.ts` with the test runner of Node (`node:test`, `node:assert`):
  no framework and no build step, Node reads the TypeScript directly.
- A test file sits next to what it tests and imports it with its extension
  (`./contact.ts`), which Node requires. By itself it can only reach modules without `@/`
  imports or JSX: keep the logic worth testing in plain `.ts` files.
- For the rest there is `src/lib/testing/modules.ts`, which resolves `@/` and `server-only` and
  reads JSX. A test imports it first, or one of the three modules built on it, and then loads what
  it tests with `await import()`:
    - `services.ts`, for what calls a service or writes to the logs: it answers for Supabase,
      Resend and Google. A test there reads the real requests and the logs, and none of the
      requests leaves the machine.
    - `components.ts`, for what a component does with its props and its state: `draw()` gives its
      HTML with `react-dom/server`, after pressing the buttons it is told to. There is no DOM: no
      effects, focus or styles, nothing that changes after an `await`, and it presses only what the
      component itself returns, not what is inside its child components. Those are tested on their
      own, as in `Projects.test.ts`. It also reads that HTML: the buttons (`buttonsOf()`), what they
      say of what they open (`disclosures()`) and the whole element with an id (`withId()`).
    - `pages.ts`, for the layout and the page of a language: it stands for what only a build gives
      (styles, the server functions of next-intl) and gives what the page returns, without
      drawing its components.
- `recaptcha.ts`, next to them, stands for the script of reCAPTCHA in the browser: import it first
  too when what is tested sends the contact form. `focus.ts` stands for what the page has
  of the elements, the focus, the scroll, the keys, the sizes and the width of the screen.
- Test the rules, not the framework: validation, content helpers, anything with branches.
- Logic that lives in a file hard to load in Node is tested by moving the decision to a pure function
  in `src/lib/`, as `sharedLanguagePath()` for the proxy. The proxy itself, which paths it runs for and
  the rewrite of `next.config.ts` load after importing `pages.ts`, as in `src/proxy.test.ts`.

## Before calling it done

1. `npm run lint` and `npm test` pass.
2. `npm run build` passes (it is the type check).
3. UI changes checked in the browser at mobile and desktop widths, light and dark.
4. `README.md` updated if a feature or the stack changed.
