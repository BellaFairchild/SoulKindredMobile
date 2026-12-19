---
name: android-beta-qa
description: "An Android build needs a smoke test or release check."
---

# Android Beta QA

## When to use
An Android build needs a smoke test or release check.

## Working steps
1. Read the assigned ticket and `AGENTS.md`. Pull only the relevant instructions and code. Don’t repeat the whole roadmap.
2. Read only assigned A01–A16 cases. Confirm dev services and disposable adult accounts. Record exact commit, build, Android version and device. Run deletion last.
3. Record the real result on the ticket. If a prerequisite is missing, mark it Blocked instead of guessing or claiming success.

## Return
Pass / Fail / Blocked / Not run plus sanitized evidence. Label emulator results separately; only a phone can satisfy the release gate.

## Boundaries
Use dev/test data only. No secrets, real records, unauthorized merge, deploy, paid changes or live voice/billing. Use plain language in the handoff.

[Roadmap](../../../../ROADMAP.md) · [Agent rules](../../../../AGENTS.md) · [Android test checklist](../../../ANDROID-BETA-TEST-CHECKLIST.md)
