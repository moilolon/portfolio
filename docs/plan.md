# Build plan

How this repo gets built when a request is too large for one pull request: what each phase
delivers, what it leaves out, where its files live, how it is proven, and what has to be answered
first. This file describes the current plan only; when the plan changes, the text changes with
it. What is built is what `main` holds; this file is the plan for the rest.

## 1. Ground rules

1. The rules of `.claude/rules/` hold for every phase (`CLAUDE.md`, *Knowledge base*).
2. The site's content (`src/content/`) and the interface texts (`src/messages/`) are in English
   and Spanish (`.claude/rules/nextjs-development.md`, *Languages*).
3. Secrets live in `.env.local`, and are never read, printed or committed (`CLAUDE.md`,
   *Critical conventions*).
4. The contact form keeps its checks on the server (`.claude/rules/nextjs-development.md`,
   *API routes*).
5. Git as `.claude/rules/git-workflow.md` says.

## 2. What the environment allows

A phase that finds one of these facts wrong, or a new one, corrects this list in its pull request.

- Vercel builds and serves `main`, and deploys a preview of every pull request.
- The CV is generated at build time, one PDF per language (`.claude/rules/nextjs-development.md`,
  *The CV*).
- Supabase, Resend and reCAPTCHA are services outside this repo. A migration is a file of a pull
  request, but applying it is the owner's call (`.claude/rules/supabase.md`); what is set in the
  dashboards of Resend and reCAPTCHA is in no file here.
- Vercel's previews carry the same keys as production for Supabase, Resend and reCAPTCHA (seen
  with `vercel env ls` on 2026-11-30): a message sent from a preview writes a real row and sends
  a real email. `CRON_SECRET` is in production only, so the daily retry never runs on a preview.

## 3. Shape

Where everything is: `CLAUDE.md`, *Architecture*. What a phase that adds a section adds:
`.claude/rules/nextjs-development.md` (*Where a change goes*).
The shared files of this repo are the layout, `globals.css` and the contact route; what rewriting
one of them takes is in `.claude/rules/orchestration.md` (*A phase*).

## 4. How a phase is proven and merged

The roles, what a phase is and what waits for the owner are in `.claude/rules/orchestration.md`.
In this repo:

- **Checks:** the job `checks` (`CLAUDE.md`, *Commands*).
- **Proof:** the preview Vercel deploys for the pull request, opened in both languages and both
  themes by whoever built it; for the contact form, a real message sent from that preview. It
  reaches the real table and the real inbox (section 2), which are outside the repository, so it
  waits for the owner by the common rule. Whether reCAPTCHA accepts a preview's host is open:
  spike S1 (section 5).
- **Waits for the owner:** what the common rule says. Its "anything outside this repository" is
  here Supabase, Resend, reCAPTCHA and Vercel's settings.

## 5. Spikes

A spike delivers yes or no with the proof, and what changes if the answer is no. Spike code is
thrown away; an answered spike moves to the second table with what follows from it.

### Open

| Id | Question | Before | If no |
| --- | --- | --- | --- |
| S1 | Does reCAPTCHA accept the host of a Vercel preview, so that a message sent from one passes the check of the contact route? | The first phase whose proof is a message sent from a preview | The form is not proven from a preview: its proof is a message sent from the live site right after the merge, with the owner |

### Answered

| Id | Question | Answer | What follows |
| --- | --- | --- | --- |

None yet.

## 6. Phases

No phase is planned. A request too large for one pull request becomes phases here first.

## 7. Task graph

No task is planned. A plan's phases go here as a graph, with the waves that run in parallel and
what each one waits for from the owner.
