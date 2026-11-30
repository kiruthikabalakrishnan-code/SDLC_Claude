# Agentic SDLC framework

This repository contains reusable Claude Code subagents, slash commands, skills, project instructions (`CLAUDE.md`), hooks, and MCP server definitions. It is framework configuration: do not run a Jira workflow or create business-specific output until a User Story and its associated Jira issue key/ID are supplied.

## Entry point and outputs

Use these slash commands in Claude Code:

- `/run-agentic-sdlc <JIRA-ID> [story]` — run the complete gated workflow for one User Story (skill in `.claude/skills/run-agentic-sdlc/`, manual invocation only).
- `/draft-requirements <JIRA-ID> [story]` — clarify one story and return its requirements as JSON (nothing is written to disk).
- `/sdlc-mcp-preflight` — test Atlassian and GitHub MCP connectivity without retrieving an issue.

The main Claude session acts as the Orchestrator because Claude Code subagents cannot spawn other subagents. It delegates each SDLC phase to a specialist subagent, relays blocking questions to the user, maintains per-issue workflow state, and enforces review, verification, final-output, and PR gates.

Each Jira run produces exactly one workflow file: `output/<JIRA-ID>_final_implementation.md` (for example `output/SCRUM-5_final_implementation.md`). There are no per-issue folders and no other markdown files. Normalize Jira keys to uppercase and validate the ID as a safe path segment; numeric issue IDs contain digits only. Require an associated Jira ID before starting from pasted, Word, or Confluence story sources. If the file already exists, confirm it belongs to that same issue and ask before overwriting. Keep generic project documentation outside `output/`.

Intermediate phase results (requirements, architecture, design review, implementation plan, implementation, code review, verification) are not saved to disk. Each specialist returns a JSON envelope (`phase`, `jiraId`, `status`, `blockers`, `questions`, `data`) to the Orchestrator, which keeps it in the session and passes the JSON each later phase needs inline in its delegation prompt. Workflow state is tracked in the session. The Documentation Agent consolidates all of it into the final file, which ends with a `## Gate Attestation` section that the Orchestrator updates after validation and the PR hook reads. Earlier runs (for example `output/SCRUM-7/docs/`) were produced under the previous layout and are left as they are.

## MCP and authentication

`.mcp.json` defines two project-scoped servers; Claude Code asks you to approve them on first use. No token or password is stored in this repository; set these environment variables instead:

- `jira` — `mcp-atlassian` via `uvx` (requires `uv`): `JIRA_USERNAME`, `JIRA_API_TOKEN`. The Jira URL is in the file.
- `github` — `github-mcp-server stdio` (the binary must be on `PATH`), reading `GITHUB_PAT`. Use a token scoped to this repository's pull-request needs. Set `GITHUB_PAT` before starting Claude Code, and make sure no user-level `github` server in `~/.claude.json` (for example one with a hard-coded `Authorization` header) overrides this project entry.

Atlassian exposes capabilities beyond reads. The workflow instructs agents not to write to Jira or Confluence; a hook denies recognized Atlassian write tools, but hooks are not an authorization boundary. Use least-privilege Atlassian permissions. A Jira ID authorizes the scoped branch, commit, push, and PR only after workflow gates pass; do not merge (`settings.json` also denies the GitHub merge tool and `gh pr merge`).

## Subagents, skills, and runtime

Subagents are in `.claude/agents/` (`requirements-agent`, `architecture-agent`, `design-review-agent`, `implementation-planner-agent`, `implementation-agent`, `code-review-agent`, `verification-agent`, `documentation-agent`, `pr-agent`), each with least-privilege `tools` and preloaded `skills`. Skills are under `.claude/skills/<skill-name>/SKILL.md`: `story-ingestion`, `requirements-traceability`, `verification`, `documentation`, and `run-agentic-sdlc`.

If the runtime does not expose a required capability (delegation, hooks, MCP), report the limitation; do not claim the workflow ran.

## Hooks

`.claude/settings.json` registers two `PreToolUse` hooks (all tools):

- `.claude/hooks/agent-safety-guard.js` denies recognized Atlassian writes (any server whose tool name contains `atlassian`, `jira`, or `confluence`), GitHub merges, and selected destructive shell/Git commands.
- `.claude/hooks/pr-publication-gate.js` derives the Jira ID from the PR head or current `sdlc/<JIRA-ID>` branch, then checks the `## Gate Attestation` lines in `output/<JIRA-ID>_final_implementation.md` before permitting recognized push/PR operations. It therefore also blocks `git push` from a non-`sdlc/` branch.

The PR gate expects exact status lines documented in the `run-agentic-sdlc` skill, `verification-agent`, and `pr-agent`. `PASS_WITH_WARNINGS` requires user acceptance recorded in the same attestation section. Hooks need Node.js on `PATH`. They are defense-in-depth only: they apply to Claude Code tool calls, not to commands you run yourself.

## First validation

1. Open the repository in Claude Code and trust the project.
2. Set `JIRA_USERNAME`, `JIRA_API_TOKEN`, and `GITHUB_PAT`; approve the `jira` and `github` MCP servers (`/mcp`).
3. Run `/sdlc-mcp-preflight` for a read-only connectivity check.
4. Start an actual workflow only with a User Story and associated Jira ID. Answer blocking clarification questions and let the workflow pause whenever a required gate fails.
