# Kindred Sparks Economy — SoulKindred

> Aligned with [ROADMAP.md](../ROADMAP.md) (§6–7) and [AGENTS.md](../AGENTS.md), Dec 18, 2026. Current code is the implementation contract; future ideas require verification and approval.

## Binding earned-only economy
The current policy comes from `convex/lib/journeys.ts`, `convex/journeys.ts`, `sparksLedger` and `sparksWallets` in Convex. Sparks buy deterministic cosmetics only; no money conversion, purchases/stipends, paid streak repairs, loot boxes, emotional support gates or expiry. Same rules regardless of tier. Prior 55/day caps and subscription stipends are superseded, not migration instructions.

| Routine activity | Server amount |
|---|---:|
| daily_checkin | 10 |
| mindful_moment | 8 |
| reflect_release | 10 |
| journey_together | 10 |
| gratitude | 8 |
| quiet_together | 12 |

Routine total is capped at **40 per local day**; use server-defined event/activity rules, not a client-entered amount. Discovering an eligible destination grants a one-time 15-Spark bonus. Milestone grants follow actual server rules, not a promised bonus amount. No raw worry text is accepted. Aborted sessions do not earn completed-session rewards.

## Cabin grows gently
Earn visible decor or scene variations (no pressure or expiry). Show exact preview and Spark price before redemption. The basic Cabin, core wellness and earned items remain accessible for free; cosmetic previews do not require spend; future paid direct cosmetic packs must be transparent separate products and owner-approved, never Spark packs. Catalog design/price pacing is a hypothesis pending device/pilot evidence; do not implement historical placeholder catalogs as current.

## Transactions and proof
Derive owner from Clerk on every query/mutation. Atomic, idempotent reward and redemption with server price; reject insufficient balance without negative wallet, prevent repeat grants and duplicate ownership, preserve earned items after downgrade, purge deleted account records. Test `tests/journeys.convex.test.js` and [rewards QA](REWARDS_TEST_PLAN.md). No client demo balance; loading dash and honest zero.
