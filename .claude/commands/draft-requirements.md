---
description: Clarify one User Story and produce traceable, testable requirements returned as JSON.
argument-hint: "<JIRA-ID> [story source if not directly from Jira]"
---

Process one supplied User Story by delegating to the `requirements-agent` subagent: $ARGUMENTS

- The subagent uses the `story-ingestion` skill for Jira sources and the `requirements-traceability` skill for stable requirement IDs and source mapping.
- The subagent cannot question the user directly. Relay its concise, grouped clarification questions to the user, then re-delegate with the answers. Do not invent answers; pause with `AWAITING_CLARIFICATION` when blockers remain.
- Preserve the source and canonical reference. Report inaccessible content and retrieval failures explicitly.
- Require and validate the associated Jira issue key/ID. The subagent returns the requirements as JSON with a readiness status; no file is written to disk. Present a readable summary of the requirements to the user. If the story source is Confluence, Word, or pasted text, ask for its Jira ID first.
- Do not modify application code, write to Jira/Confluence, or create commits, branches, or PRs.
- If no story/source was supplied, ask the user for it.
