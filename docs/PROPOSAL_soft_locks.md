# Proposal: soften module locks to ordered recommendations

Status: proposal only — not implemented. Needs product approval before any
roadmap or routing change.

## Current behavior

`app/_components/course/Roadmap.tsx` currently hard-locks every module after
the first: a module is `in-progress` only when its index is 0 or the previous
module is fully complete; otherwise it renders `locked`. The roadmap copy says
"Work through the modules in order. Each one unlocks when the module before it
is complete." Complete modules stay complete, and module overview pages remain
reachable by URL, but a learner who arrives knowing arrays cannot jump to
sorting from the roadmap, and a learner who skips one quiz in Module 3 must
finish it before the Module 4 overview appears unlocked.

`COURSE_SPEC.md` §1 describes the roadmap showing "locked/in-progress/done";
it does not require hard locks, and §5 only fixes module order. Hard locks are
therefore an implementation choice, not a spec mandate. They also interact
with the M3 fix that restores `lastPosition.sectionId`: a Continue link should
always open a lesson the learner can actually read.

## Proposal

Keep the roadmap visually ordered 0 → 13 with the same status language
(`done`, `in progress`, `recommended next`, `coming soon`), but make every
shipped module openable in any order:

1. **Recommended order.** The first incomplete lesson in module order is
   highlighted as "Recommended next". Modules stay in curriculum order and
   keep their progress rings.
2. **No hard locks.** All shipped modules and their lessons are links. A
   module that follows an incomplete prerequisite shows a gentle inline nudge
   on the module overview and at the top of its first lesson: "Module N builds
   on [previous module]. You can continue, or review [prerequisite lesson]
   first." The nudge is dismissible for the session and never blocks the
   stage, quiz, or completion.
3. **Honest coming-soon.** Modules 9–13 stay visibly labeled "coming soon" and
   are not linked, matching the current `UPCOMING_MODULES` treatment.
4. **Progress semantics unchanged.** Completion is still per-lesson in
   localStorage; no schema migration is needed. A learner can complete lessons
   out of order and the ring still counts them.
5. **Continue behavior unchanged.** Continue prefers `lastPosition`, then the
   first incomplete lesson in order, then the first lesson.

## Why soften

- The course is used for interview prep and coursework; learners often need one
  specific topic (for example heaps or tries) without replaying foundations.
- Hard locks make a skipped quiz or a single incomplete lesson block an entire
  later module, which is frustrating and hard to explain.
- Prerequisite nudges preserve the intended learning path without pretending
  the site can enforce readiness. The guidance stays visible in the roadmap
  ordering and the "Recommended next" marker.

## Cost and risks

- Small UI change in `Roadmap.tsx`, `ModuleOverview.tsx`, and the lesson
  header; no data migration. Tests in `tests/m2-checkpoint.spec.ts` that assert
  current lock behavior would be updated deliberately.
- Risk of learners skipping too far ahead; mitigated by the ordering, the
  recommended-next marker, and prerequisite nudges. We can later add a soft
  "prerequisites not complete" note in the quiz recap if needed.

## Decision requested

Approve soft locks for the M3 roadmap, or keep the current hard-lock behavior.
Until approved, M3 keeps the existing hard-lock logic and only trims the
coming-soon list so Modules 7–8 are available while Modules 9–13 remain
honestly "coming soon".
