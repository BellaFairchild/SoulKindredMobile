# Gamification Strategy — SoulKindred

> Aligned with [ROADMAP.md](../ROADMAP.md) (§6–7) and [AGENTS.md](../AGENTS.md), Dec 18, 2026; integration update Dec 24, 2026. Current code is the implementation contract; future ideas require verification and approval.

## North star
SoulKindred is an **18+ platonic AI friend for calm, focus, and gentle self-care**; chat is part of cozy sanctuary experiences, not an engagement treadmill. Never imply a therapist or human replacement. Meaningful experiences come first; earned progress quietly reflects them. Prompts, streaks and reminders are optional, and Rest Mode is free.

| System | Rule |
|---|---|
| [Days Together](DAYS_TOGETHER_ENGINE.md) | lifetime distinct local check-in days; never resets with inactivity |
| [Sparks](KINDRED_SPARKS_ECONOMY.md) | earned-only server ledger, 40/day routine cap, one-time eligible discovery/milestone bonuses |
| [Milestones](MILESTONES_AND_REWARDS.md) | actual server registry; first Keepsake genuinely earned after first Journey |
| [Passport](JOURNEY_PASSPORT.md) | private owned record, future optional Monthly Keepsake Chapters |
| [Boutique](KINDRED_BOUTIQUE.md) | deterministic Cabin decor, only real inventory; no pay-to-progress |
| [Growing Sanctuary](KEEPSAKES_REWARDS_AND_COZY_PETS.md) | proposed physical Hearthside display and optional Cozy Pets; existing earned-grant IDs remain canonical; free starter pet, no streak, needs, guilt or repeated-petting bonus |
| [Ethics](ETHICAL_ENGAGEMENT.md) | no manipulation or distress marketing, core wellness and privacy free |

## Engagement sequence
First Three Minutes is a product target, not a timer deadline: Creator → Cabin → skippable Worry Fire → genuine first Keepsake (static equivalent; no paywall). Quiet Together by the hearth makes focus naturally useful; timer, quiet ambience and easy exit; optional private-data-free Focus Card. Cozy Desk tablet/desktop, new worlds, widgets and Monthly Keepsake Chapters are later experiments. No pressure to finish or share, no progress on passive app open, no false save.
Opt-in reviews after positive milestones or voluntary completed focus; never after distress, Worry Fire, error or startup; no reward. In-app prompts should be limited by platform rules and first measured ethically.

The Growing Sanctuary sequence is optional: choose a Kindred → Cabin → meaningful Journey → genuine Keepsake / earned Sparks → inspect or equip a real cosmetic → optionally select a quiet pet. Physical collection and pet work follow SK-003 and one verified model/renderer; never require it to enter the beta or complete core wellness. No simulated ownership, paid streaks, scarcity, pressure, pet need meter, or distress-triggered shopping. Existing six catalog prices and 40/day routine cap remain unchanged; additional rewards/pricing are proposals only.

## Implementation and metrics
Use current `convex/progress.ts`, `convex/journeys.ts`, authenticated account isolation and atomic idempotent events; Aurora never displays local mock Days or Sparks. No client balance or arbitrary reward. Worry Fire text is ephemeral. Crisis events never count. Keep original progress when taking breaks/cancelling. Respect physical Android gates first.
Measure Creator completion and time to meaningful first activity, voluntary D7/D30 return, completed focus and return after breaks, cosmetic adoption, truthful earn/reopen/preview/equip task success, ability to skip/hide a pet, crash rate, opt-outs and pressure reports. Collect minimal anonymous/coarse counts only; no chat/journal/mood/worry content, identity, private memories or distress cohorts in analytics/marketing. Treat growth targets as experiments, not reasons to coerce.
