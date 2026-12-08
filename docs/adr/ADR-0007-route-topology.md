# ADR-0007 — Route topology: /course for the course, /lab + existing routes for free-play

- Status: accepted
- Date: 2026-12-04

## Context
The site must gain a course without breaking the six existing lab routes or `?scenario=` links (a hard constraint).

## Decision
- `/` — landing (live hero, Start/Continue).
- `/course` — roadmap; `/course/[module]` — module overview; `/course/[module]/[lesson]` — lesson.
- `/lab` — lab index listing every visualizer.
- `/<visualizer>` — existing and future free-play lab routes, unchanged, `?scenario=` preserved.
- New visualizers (array, linked-list, hash, sorting, recursion, dp, trie, union-find, big-o) follow the same `/<id>` lab pattern and are listed in `/lab`.

## Alternatives considered
- **Move labs under `/lab/<id>` and redirect**: risks breaking `?scenario=` and existing links. Rejected.
- **Course under `/learn`**: either works; `/course` chosen for clarity and the brief's wording.

## Consequences
- Zero migration for existing URLs.
- The registry is the single list feeding both `/lab` and the `[structure]` route's `generateStaticParams`.
