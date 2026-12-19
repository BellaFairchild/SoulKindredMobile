---
name: pr-release-review
description: "A change is ready for review or a beta build is being checked."
---

# PR Review & Release Gates

## When to use
A change is ready for review or a beta build is being checked.

## Working steps
1. Read the assigned ticket and `AGENTS.md`. Pull only the relevant instructions and code. Don’t repeat the whole roadmap.
2. Review only the change and assigned checks. Compare to AGENTS.md and ROADMAP.md. Spot unintended files, missing tests, release blockers and flags. Confirm exact changes and preserve unrelated edits.
3. Record the real result on the ticket. If a prerequisite is missing, mark it Blocked instead of guessing or claiming success.

## Return
Ready / not ready, top findings, evidence and blockers. No merge, deployment or live feature activation without approval.

## Boundaries
Use dev/test data only. No secrets, real records, unauthorized merge, deploy, paid changes or live voice/billing. Use plain language in the handoff.

[Roadmap](../../../../ROADMAP.md) · [Agent rules](../../../../AGENTS.md) · [Android test checklist](../../../ANDROID-BETA-TEST-CHECKLIST.md)
