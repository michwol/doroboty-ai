# Optional project card (O01)

Slug: project-card
Created: 2026-12-15

## Goal

Help a recruiter distinguish personal contribution, team work, usage and observed effects before interviewing. Preserve the existing application even when the candidate skips this step.

## Context

Case Forge Q3.3, steps 4–5. Synthetic browser-local data only. Poster People v1.0.0.

## Plan

- [x] Review current domain, record sheets, submission, design guidance and reference flows.
- [x] Add a validated, application-scoped card and optional synthetic attachment.
- [x] Connect candidate composition, shared reading view and recruiter list.
- [x] Cover both journeys and run verification.

## Acceptance criteria

- Submission succeeds independently and leads to the correct optional step. Skip and return work before review.
- Eight ordered sections, a live preview, measurement state, privacy gate and example are available.
- Neutral badges and a conditional third tab preserve ordering, scores, notes and stage transitions.
- Old v1 data, reload, import/export, invalid references, ownership and terminal states are covered.
- Run ./scripts/verify and check small-screen reflow and keyboard navigation.

## Files / areas

Prototype model, workspace, record views, host CSS, tests and FEATURES.md.

## Risks

Local roles cannot protect sensitive material. Use example files, no real uploads. Preserve the 2 MB budget.

## Handoff notes

Exercise Anna → AI Product Manager → Karolina in one tab. Use the existing Marek application as the no-card comparison. Check screenshots under artifacts/o01 after the browser suite. The import/reset status lives above the persona-specific route because changing the active person remounts settings. No changes to the immutable reference kit or historical packet.
