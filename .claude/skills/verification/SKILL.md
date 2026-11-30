---
name: verification
description: Select and run repository-appropriate build, test, acceptance, and output checks with auditable evidence. Use when verifying an implementation, validating final-output documents, or checking PR publication gates.
---

# Verification

Verification results are returned to the Orchestrator as JSON, not written to disk. The only workflow file is `output/<JIRA-ID>_final_implementation.md`; final-output checks inspect that file for the validated ID of the active run. Never create other workflow files, shared root-level `docs/` content, or another issue's output.

1. Inspect project manifests and repository instructions to identify supported build/test commands; do not assume a toolchain.
2. Run relevant build, unit, integration, regression, error-case, and acceptance-criteria checks. Record exact commands, exit results, and available counts.
3. Map each requirement and acceptance criterion to implementation evidence, a test/check, and a result. Mark checks that cannot be run and explain why.
4. Verify testable non-functional requirements and edge/error behavior. Do not treat code inspection alone as a passing executable check.
5. For the final output, read `output/<JIRA-ID>_final_implementation.md` and compare required sections and core facts against the approved artifact JSON and test evidence. Check limitations, confirm the `## Gate Attestation` section is present, and scan for unsupported claims and secrets.
6. Report failures and evidence. Use `FAIL` for any blocking check; use `PASS_WITH_WARNINGS` only for documented non-blocking warnings; use `PASS` only when required checks pass.
7. Never invent test counts, results, or evidence.
