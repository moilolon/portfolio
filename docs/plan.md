# Build plan

How this repo gets built when a request is too large for one pull request: what each phase
delivers, what it leaves out, where its files live, how it is proven, and what has to be answered
first. This file describes the current plan only; when the plan changes, the text changes with
it. What is built is what `main` holds; this file is the plan for the rest.

## 1. Ground rules

1. The rules of `.claude/rules/` hold for every phase (`CLAUDE.md`, *Knowledge base*).
2. The site's content (`src/content/`) and the interface texts (`src/messages/`) are in English
   and Spanish.
3. No secret enters the repo.
4. The contact form keeps its checks on the server (`CLAUDE.md`, *Stack*).
5. Git as `.claude/rules/git-workflow.md` says.

## 2. What the environment allows

A phase that finds one of these facts wrong, or a new one, corrects this list in its pull request.

- Vercel builds and serves `main`, and deploys a preview of every pull request.
- The CV is generated at build time, one PDF per language.
- Supabase, Resend and reCAPTCHA are services outside this repo: a phase that changes a table,
  the email or the captcha has a part that is not a pull request (`.claude/rules/supabase.md`).

## 3. Shape

Where everything is: `CLAUDE.md`, *Architecture*. A phase that adds a section adds its component
(`src/components/sections/`), its content (`src/content/`), its adapter (`src/lib/constants/`) and
its texts in both files of `src/messages/`, and one line where the page composes its sections.
A phase that rewrites the layout, `globals.css` or the contact route says so in its **Files** and
runs alone.

## 4. How a phase is proven and merged

The roles, what a phase is and what waits for the owner are in `.claude/rules/orchestration.md`.
In this repo:

- **Checks:** the job `checks`.
- **Proof:** the preview Vercel deploys for the pull request, opened in both languages and both
  themes by whoever built it; for the contact form, a real message sent from that preview with
  the owner there.
- **Waits for the owner**, beyond the common rule: anything in Supabase, Resend, reCAPTCHA or
  Vercel's settings.

## 5. Spikes

A spike delivers yes or no with the proof, and what changes if the answer is no. Spike code is
thrown away; an answered spike moves to the second table with what follows from it.

### Open

| Id | Question | Before | If no |
| --- | --- | --- | --- |

None is open.

### Answered

| Id | Question | Answer | What follows |
| --- | --- | --- | --- |

None yet.

## 6. Phases

No phase is planned. A request too large for one pull request becomes phases here first.

## 7. Task graph

No task is planned. A plan's phases go here as a graph, with the waves that run in parallel and
what each one waits for from the owner.
