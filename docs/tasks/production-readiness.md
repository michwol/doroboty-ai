# Production readiness audit

Assess the current working tree as a static AIPH3 teaching demo using synthetic data.

- Inspect the browser bundle, demo role boundaries, attachments, and local data recovery.
- Exercise application submission, project card creation, recruiter review, and a persisted stage change.
- Run the repository gate, measure the static build and local browser performance, and record actual results.
- Deliver a Polish offline HTML report with release blockers and deployment checks that still need a target.

Reviewed FEATURES.md, including CAN-19, CAN-20, EMP-11, and SYS-09 through SYS-12. This audit does not change application behavior.

## Release repairs

- Validate the UTF-8 bytes of the exported v1 JSON before accepting an edit or import. Preserve the previous stage and editable note on rejection.
- Protect project cards across rollback to 81682a8. Test the original release on a copy, including persona changes, recovery from JSON, and attachment byte equality.
- Test the boundary on both sides of 2,000,000 bytes through the recruiting UI, export, import, and reload.
- Apply compatible dependency fixes and verify the full and production-only audits.
- Document recovery, support, capacity, and operational ownership. Verify and commit the release locally before refreshing the offline assessment.

For the two-release browser rehearsal, build commit 81682a8 in a separate directory with its own lockfile. Build the current release, then run `node tests/rollback.mjs /absolute/path/to/previous/dist`. The rehearsal serves the builds in turn at the same local origin and uses disposable browser profiles.
