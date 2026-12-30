# Git workflow

Repository: `moilolon/portfolio`. Default branch: `main`.

## Branches

Format `<type>/<short-description>`, lowercase kebab-case, always off `main`.

Types: `feature`, `bugfix`, `hotfix`, `refactor`, `docs`, `style`, `test`, `chore`.

## Commits

Conventional format, imperative, lowercase; in English, pull request titles too:

```text
type(scope): description

[optional body: the why, when not obvious]
```

- The scope is optional; the types are the ones above.
- One line of at most 72 characters with no trailing period, for example
  `feature(settings): add the settings page`.
- A body only when the why is not obvious: a blank line, then lines wrapped at 72.
- No `Co-Authored-By` or other attribution.
- Commits, including those made through the GitHub API, carry the account's primary address (the
  one in `git config user.email`): with the noreply one, GitHub adds a `Co-authored-by` to the
  squash.

## Pull requests

- Title `type: Description`, squash-merged into `main` (GitHub appends `(#N)`), with the PR title
  and body as the commit.
- Body: *What changes*, *Why* and *How to check it*.
- Assignee: `moilolon`. The labeler workflow adds it when a pull request is opened or reopened; it
  skips Dependabot's, which come assigned from `dependabot.yml`.
- Checks (`.github/workflows/checks.yml`, job `checks`), if the repo has them, must be green before
  merging.

## Versions

- The version lives in `package.json` (and, where they exist, in `package-lock.json`,
  `orca-plugin.json` and `src/manifest.base.json`). It is never changed by hand: the
  `moilolon-release` app writes it.
- The pull request's title decides the version: `feature` bumps the minor, `bugfix` and `hotfix`
  the patch, and a `!` after the type (`feature!: …`) the major. Any other title, and Dependabot's
  pull requests, release nothing. A repo's first version is `0.1.0`.
- When the pull request is opened, reopened or edited (its title, for example), or gets new
  commits, `.github/workflows/version.yml` gives it its size label and, only while its title
  releases a version, the `major`, `minor` or `patch` one. If the branch does not carry the version
  it should (the next one if the title releases, `main`'s if not), the app adds the commit
  `chore: bump the version to X.Y.Z` to it: `git pull` before working on it again. When another
  pull request releases a version, `.github/workflows/release.yml` adds that commit to the ones
  still open that need it. Dependabot's pull requests, and any from a fork, are left out.
- When a pull request whose title releases a version is merged, `.github/workflows/release.yml`
  tags the squash commit as `vX.Y.Z` and publishes the release, with its notes grouped by label
  (`.github/release.yml`).
- Those two workflows, their script (`.github/scripts/release.mjs`), `.github/release.yml`, the
  labeler workflow and the common block of `.github/labeler.yml` come from workbench's templates:
  they are changed there, not here.

## This repo

- `CLAUDE.md` says where `main` is deployed (at the top), and what the checks run and how they
  cache (*Commands*).
- One branch per feature or fix; keep it short-lived and synced with `main`.
- The history also has commits of type `feat` and `fix`: write `feature` and `bugfix`.
- The body of a pull request that changes the UI carries screenshots.
- `npm run lint` and `npm test` must pass before committing.
- Node is the same major everywhere, today 26 (LTS, with npm 11): `engines.node` in
  `package.json` sets it for Vercel and for CI (`node-version-file` in
  `.github/workflows/checks.yml`), and the local machine follows. Vercel only offers the even,
  long-term versions, so do not move to an odd one. `@types/node` stays on that same major. A
  `package-lock.json` written by one npm major can be rejected by `npm ci` on another, and then CI
  fails before the lint runs. When the Node major changes, change `engines.node`, `@types/node` and
  the local machine together.
- `package.json` holds exact versions, without `^` or `~` (`.npmrc` sets `save-exact`, so
  `npm install <package>` writes them that way): Dependabot is what moves a version, and the
  file says which one is installed without reading the lockfile.
- Commit or push only when the user asks.
- Dependabot (`.github/dependabot.yml`) opens its own pull requests: one a week with the minor and patch
  updates of npm, one per major, and the GitHub Actions monthly. Merge them when CI is green; a
  major deserves a look at its changelog first.
- Every pull request carries at least one label. The `Label pull requests` workflow adds the
  ones that follow from the branch and from the changed files (`.github/labeler.yml`), except on
  the pull requests of Dependabot, which labels its own. Check after opening: add by hand what the
  workflow cannot know (what the change is for, such as accessibility or performance) and
  whatever is missing. The labels of the repository
  are the list (`gh label list`); create one when none fits, and give it a rule in
  `labeler.yml` if it maps to a folder.
- The build in CI runs with placeholder values for the service keys: a module that calls a
  service while it loads would break it.
