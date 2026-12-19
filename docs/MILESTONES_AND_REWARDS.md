# Milestones and Rewards — SoulKindred

> Aligned with [ROADMAP.md](../ROADMAP.md) (§6–7) and [AGENTS.md](../AGENTS.md), Dec 18, 2026. Current code is the implementation contract; future ideas require verification and approval.

## Current milestone catalog (not a new schema)
Read `MILESTONE_REGISTRY` in `convex/lib/progress.ts` for exact IDs/titles/unlock labels. The actual lifetime thresholds are:

| Days | Title | Unlock label |
|---:|---|---|
| 1 | A New Beginning | Welcome collectible |
| 3 | Finding Your Calm | Ambient sound |
| 7 | Little Moments | Postcard keepsake |
| 14 | Peaceful Path | Cabin detail |
| 30 | Golden Moments | Sunset postcard |
| 60 | Journey Explorer | Scene variation |
| 90 | Kindred Keepsakes | Commemorative collection |
| 180 | Seasons Together | Seasonal theme |
| 365 | A Year of Moments | Anniversary keepsake |

These are server-owned milestone records, not evidence that every collectible asset is shipped. No invented counts, paid repair, guilt, or randomized rewards. Future reward additions must be idempotent, free-reachable and tested.

## First meaningful moment and Chapters
The updated First 3 Minutes goal: after Creator, offer a skippable brief Worry Fire ritual, with a first actual Keepsake on confirmed completion only (`warm_ember_ash` / Warm Hearth Ember). Text remains ephemeral and local, never persists in analytics, memory, sharing or marketing. Reflection Lake, Garden, Resting Room and Quiet Together use server-defined completion rules; no reward for open/abort or crisis.
Monthly Keepsake Chapters are a **later hypothesis** for curated visual recollections, with optional Plus additions. Preserve the existing passport and all earned milestones permanently, even on cancellation. A future chapter design may use themes Arrival, Grounding, Clarity, Resilience, Horizon without changing shipped milestone IDs or inventing a migration. Never require personal disclosure or perfect attendance. No time-limited earned rewards.

## Presentation and tests
Quiet informational celebration only after a natural stop; suppress all celebration and upsells in distress. Privacy-safe share is explicit and optional. Review prompts after volunteered positive moments only, never for rewards or after Worry Fire. Confirm ownership, completion, duplicates/retries, static fallback, deletion and no paid gates with [rewards QA](REWARDS_TEST_PLAN.md).
