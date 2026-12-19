# Entitlements and Usage — SoulKindred

> Aligned with [ROADMAP.md](../ROADMAP.md) (§6–7) and [AGENTS.md](../AGENTS.md), Dec 18, 2026. Current code is the implementation contract; future ideas require verification and approval.

## Authoritative current contracts
Use `convex/billing.ts`, `convex/lib/billing.ts`, `convex/voice.ts`, `convex/lib/voiceSession.ts`, `convex/rateLimit.ts` and `src/constants/features.ts`. Server `BillingTier` is free/plus/circle, legacy mapping soul_plus is compatibility only. Current runtime flags are false for voice and purchases; no active paid entitlements should be inferred from merged contracts. The client RevenueCat snapshot is presentation only, never authorization.
Server derives authenticated Clerk ID and adult eligibility, checks resource ownership, expiration and effective subscription, validates input, and applies quota with atomic reservation/settlement. Actions use internal queries/mutations; do not trust client timers, prices, IDs or entitlements. Crisis check precedes normal reply/persistence and quota rejection, with free offline Get Help.

| Always free | Optional paid capability after approval |
|---|---|
| Guardian safety/help; text-based core wellness, Creator and base Cabin | Additional worlds or decor, more focus/sounds |
| Journal/mood and existing own archive; inspect/edit/export/erase memory; delete account | Optional extra curated chapter content |
| Days Together, Rest Mode, earned Sparks (40/day), milestones, earned cosmetics | Measured voice allowance or additional chat usage, never crisis/support paywall |

Numbers in code (price, caps, voice minutes) are unapproved hypotheses, not conversion promises. Use the actual current constants/tests; do not transplant outdated prototype daily caps or invent new schema. If a visible feature is not ready, label it unavailable.

## Voice and spend
LiveKit transport and Inworld TTS/STT: reserve based on server-calculated full session cost (transport + STT/TTS + LLM), short-lived room token only after auth/quota, settle measured server usage, release abandoned reservations, enforce kill switch and cap. Discard voice-age/emotion profile metadata; transcript safety before normal provider replies, storage or memory. Mic opt-in; stop, captions and fallback to text without losing private data. No background recording.
Downgrade retains every user's own record and owned item; optional extra scene falls back to free Cabin; no loss of earned Sparks or free controls. Account deletion purges account-owned data across current schema incl. voice, usage, billing, memory, progression, journeys and inventory; verify second account remains untouched. See [Billing](REVENUECAT_INTEGRATION.md) and [QA](REWARDS_TEST_PLAN.md).
