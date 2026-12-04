<!-- bmad:context -->
<!-- Verified 2026-12-03 against 5984e30. Managed by bmad-project-context; edits inside this block are replaced on refresh. Keep anything you want preserved outside the markers. -->

## ie307

Language-learning mobile app for the IE307 course: Expo SDK 58 client in `apps/mobile`, NestJS 12 API in `apps/api`, pnpm workspaces with Turborepo. Course requirements and grading criteria (Vietnamese) are in `docs/course/`.

## Policy

- Never push to `main`; branch and open a PR. The ruleset allows squash merge only and requires the `Check` and `Validate PR title` checks.
- The PR title becomes the commit on `main`: conventional (`feat(mobile): …`), lowercase subject, at most 65 characters so the ` (#NN)` suffix stays within 72.

## Where things are

- Mobile app: `apps/mobile/AGENTS.md`
- API: `apps/api/AGENTS.md`
- Scoping a feature or writing the course report: read `docs/course/` first.

## Running and verifying

- Use Node 26 (`.nvmrc`) and pnpm 12.18.0 (`devEngines`).
- CI also runs `pnpm format:check` and `pnpm -F mobile exec expo install --check`, which `pnpm lint` and `pnpm test` don't cover.

<!-- /bmad:context -->
