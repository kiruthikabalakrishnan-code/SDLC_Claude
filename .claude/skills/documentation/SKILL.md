---
name: documentation
description: Consolidate approved SDLC artifacts and implementation evidence into the required business output without inventing facts. Use after implementation, review, and verification are complete.
---

# Business output documentation

Use this procedure after implementation, review, and verification are complete. Read the approved requirements, architecture, design-review, implementation-plan, implementation, code-review, and verification JSON supplied by the Orchestrator, plus actual implementation/test evidence.

- The only workflow document written for a run is `output/<JIRA-ID>_final_implementation.md`, for the validated ID of the active run. Do not write any other markdown, JSON, or Word file, do not create per-issue folders, and do not write to a shared root-level `docs/` folder. Keep generic project documentation outside `output/`.
- Use the required sections specified by the approved requirements. Do not assume a business format before requirements establish it.
- Preserve source references, important requirement traceability, review resolutions, verification evidence, limitations, and final status.
- Clearly distinguish known facts, approved assumptions, unavailable evidence, and out-of-scope items. Never invent implementation details or results.
- Keep the report concise and readable; remove secrets and sensitive credentials.
- End the file with the `## Gate Attestation` section defined in the Documentation Agent instructions; leave the validation, gate, and blocker lines `PENDING` for the Orchestrator.
