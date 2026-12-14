# Days Together · v4.0 first increment

The Android beta checklist is still a release gate, even while this feature is developed on a separate branch. The existing app already tracks mood check-ins and has legacy Lunchbox/reward tables, but no account-level daily progress engine. Do not infer a check-in from journal, chat, or mood content.

## This branch

- Home has an optional **Say Hello** action and a lifetime total. A missed day doesn't cost anything or erase progress.
- Convex derives ownership from the signed-in eligible account, and the date from the server clock and the saved IANA time zone. One check-in per account/day; lookup, insert, and total update are one transaction. The first accepted check-in records the time zone, so travel does not create a second day. Historical day keys are not rewritten.
- The 7- and 30-day display milestones are calculated from the lifetime total. No currency, rewards inventory, reminders, or provider calls.
- Account deletion purges both check-in dates and the summary. Keep personal content entirely out of progress.
- Online-only for this increment. A retry is safe; an in-flight request that arrives after midnight is rejected. No new offline submissions or backdating.

## Before the full v1 reward foundation is ready

1. Run the existing Android beta checklist on a dev build and verify the new Home card: fresh zero, first save, second tap/device, relaunch, airplane mode, midnight/reconnection, larger text, TalkBack and account switching. Use disposable accounts and development Convex/Clerk only.
2. Agree on time-zone change and delayed-sync policy before adding either. Test DST, multi-device races, out-of-order sync, duplicate event IDs, stale sessions and account deletion. Offline is not a pass for the current increment.
3. Add a hidden-by-default optional streak and free, user-controlled Rest Mode. Define how paused vs active days affect streaks without changing lifetime progress. Keep all copy pressure-free. Do not introduce penalties, paid repairs, Sparks, entitlements or billing in this phase.

Local checks: `npm run test:beta` (includes depth tests for progress), `npm run test:safety`, `npx tsc --noEmit`, and `CI=1 EXPO_OFFLINE=1 npx expo export --platform android`. Export verifies the JavaScript bundle, not Android installation or provider integration.
