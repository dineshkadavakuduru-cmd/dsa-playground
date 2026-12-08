# ADR-0003 — Course content is typed TS modules validated with zod

- Status: accepted
- Date: 2026-12-04

## Context
The curriculum (14 modules, quizzes, code in three languages, problems) must be structured data the app can render, validate, search, and test, and that agents can extend without touching components.

## Decision
Author content as typed TypeScript modules under `/content`, one course index + one file per module, each conforming to zod schemas in `app/_lib/content/schema.ts` (`Course` > `Module` > `Lesson` > `Section`). Types are inferred from the schemas. Content is parsed/validated in tests and at server-render time.

## Alternatives considered
- **MDX**: rich authoring, but mixing prose components with typed quiz/stage data is awkward, harder to validate exhaustively, and easy to let drift from the schema. Rejected.
- **JSON**: serializable but no compile-time checking or inline comments; weak authoring experience. Rejected.
- **Hardcoded in components**: rejected — untestable, unsearchable, and impossible to keep consistent across 14 modules.

## Consequences
- A single zod schema is the contract for content; tests enforce id uniqueness, quiz length, problem counts, and that every `stage.visualizer` resolves.
- Adding a module is adding one typed file plus registering it — no component edits.
- Snippet verification (`scripts/verify-snippets`) can walk the typed code sections directly.
