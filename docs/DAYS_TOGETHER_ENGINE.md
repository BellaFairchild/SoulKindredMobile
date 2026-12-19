# Days Together Engine — SoulKindred

> Aligned with [ROADMAP.md](../ROADMAP.md) (§6–7) and [AGENTS.md](../AGENTS.md), Dec 18, 2026. Current code is the implementation contract; future ideas require verification and approval.

## Current rules and contract
- `convex/lib/progress.ts` and `convex/progress.ts` are authoritative: `userProgress`, `dailyCheckins`, `userMilestones`. One confirmed local calendar day per account, lifetime count never resets due to absence. Optional streak and free Rest Mode; paused days are not invented check-ins. No purchased grace days or streak repairs.
- Local day is **midnight in a valid IANA timezone**, not a 4 AM logical day. Use `toLocalDate`, UTC-noon date arithmetic, server validation and a 12-hour travel cooldown. Verify Vancouver vs Los Angeles at actual runtime midnight. No timezone changes to farm progress.
- A user must be authenticated, eligible (18+) and onboarded. Aurora Home quick mood is explicitly online-only: successful account-backed save may qualify, failures never report success. The old DaysTogetherCard is dormant; no expansion until its A12 fixture is verified.
- Offline events only through the server-approved bounded sync contract: max age 48h, max future skew 5 min, max 10 events per sync, expectedAccount matches the signed-in account. Await local write, retain unacknowledged IDs, reject false success, serialize per-account operations; never queue private mood text. No cross-account reads or replay.
- Registry thresholds: 1, 3, 7, 14, 30, 60, 90, 180, 365 lifetime days. Server-owned idempotent milestone IDs; no duplicate unlocks. Weekly goal defaults to 3 days and remains optional; no invented rewards. Crisis text is never a qualifying event.

## Growth-facing UX
Days Together reflects genuine presence, not screen time. Creator completion and first Worry Fire are optional; show a Keepsake only after a confirmed completion, not simply for opening the app. Review prompts are a separate later policy: after a voluntary positive moment such as Day 7, never after Worry Fire, crisis, error, or at startup. No rewards for reviews.

## Verification
Use actual progress tests in `tests/progress.convex.test.js` and `tests/checkinQueue.convex.test.js`; verify physical Android A11/A12/A16 in [Android QA](ANDROID-BETA-TEST-CHECKLIST.md). Test duplicate/retry, midnight, DST/travel, invalid events, Rest Mode, deletion and account switching. No real-device pass from unit tests.
