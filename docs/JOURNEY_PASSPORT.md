# Journey Passport — SoulKindred

> Aligned with [ROADMAP.md](../ROADMAP.md) (§6–7) and [AGENTS.md](../AGENTS.md), Dec 18, 2026. Current code is the implementation contract; future ideas require verification and approval.

## Meaning and current contract
The Passport is a private record of actual journeys, Days Together and Keepsakes, never competitive. Use `convex/journeys.ts` (`getHubSummary`, `recordJourneyRitual`, `startCoPresence`, `completeCoPresence`), `journeyPassport`, `userKeepsakes`, `userMilestones`, `userProgress` and `boutiqueInventory`. Read exact IDs from `convex/lib/journeys.ts` and `convex/lib/progress.ts`; do not implement old snake-case prototype schemas. Launch from Home/Journeys and secondary navigation, not a fifth tab. Insights stays under Wellness/Mood/Settings.

- Reflection Lake: Smooth Lake Pebble; Worry Fire: Warm Hearth Ember; Serenity Garden: Pressed Fern Leaf; Resting Room / completed Quiet Together: Quiet Starlight Bell. Only show actual earned server records; an unavailable asset is not earned progress.
- First 3 Minutes: skippable first ritual and Keepsake, no forced disclosure or reward for abort. The Cabin is the free default with static fallback.
- Later Monthly Keepsake Chapters can curate non-sensitive visuals; optional Plus extras cannot remove free owned history. Any new note/curation schema must be explicitly approved, opt-in and account-deletable. No assertion of encryption not verified.
- Hide streak/rhythm details if user opts out; free Rest Mode; no penalty, ranking, time pressure or random drop.

## Sharing and accessibility
User-initiated optional Focus Card: exact completed timer duration, approved Cabin artwork and small wordmark only. No name, journal/worry, mood, chat, memory, account identifiers, session identifiers or safety metadata. Preview locally, use native share sheet only after explicit action, no automatic upload or share prompt after distress. Other milestone postcard designs are later proposals with equally strict privacy. No public profile URLs.
Use legible text, 48dp touch targets, contrast, screen-reader labels, reduced motion and static fallback; display empty/failed state truthfully. Test two accounts, duplicate completions, no raw worry text, deletion and downgrade in [rewards QA](REWARDS_TEST_PLAN.md).
