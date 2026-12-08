# ADR-0005 — Progress lives in versioned, zod-validated localStorage

- Status: accepted
- Date: 2026-12-04

## Context
Learners need progress (completed lessons, quiz scores, last position, streak) to persist across reloads with no backend or accounts. Persisted input from a client store is untrusted (a user or another tab can write anything), so a corrupt value must never crash the app.

## Decision
Store progress under `localStorage['dsa-course-progress']` as `{ version: 1, ... }`. Validate with zod on every load. On parse/validation failure: copy the raw value to `dsa-course-progress.backup`, reset to an empty progress object, and continue (never throw). Expose `load/markComplete/setPosition/reset` plus a `useProgress()` hook that is SSR-safe (empty until mount) and syncs across tabs via the `storage` event. Version bumps ship a migration or, if none, a reset.

## Alternatives considered
- **IndexedDB**: async and heavier for a tiny document; no benefit here. Rejected.
- **Backend/accounts**: out of scope per the brief. Rejected.
- **Cookies**: size limits and sent on every request; wrong tool. Rejected.

## Consequences
- No server dependency; the course works offline after load.
- Untrusted-input handling is a tested path (corruption → reset), satisfying the security gate.
- Cross-device progress is explicitly out of scope.
