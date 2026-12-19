# Soul Kindred beta verification

For an Android run assigned to an AI agent, use the [Android beta test checklist](ANDROID-BETA-TEST-CHECKLIST.md) and its reporting template. SK-003 updated that handoff. It is a handoff, not a record of completed testing. Every device case stays **Not run** until a real phone test records evidence. Emulator-only results cannot mark a release gate **Pass**.

Existing development users may predate the email field. Keep email optional metadata, never a user ownership key; the backend may fill a missing value only from the authenticated Clerk identity when `storeUser` runs. Never fabricate addresses, bulk-edit or delete older accounts to force schema validation. Test a pinned development deployment before any rollout.

The fix branch does not change any live service. Use a **development** Clerk and Convex deployment and disposable accounts before merging or inviting testers.

1. In the test Clerk instance, enable email/password sign-up with email code verification and recovery. Confirm that Convex receives the correct Clerk JWT from this same instance.
2. Set the test Convex server’s Clerk issuer, Clerk backend secret, and Anthropic API key. See [Services and keys](SERVICES_AND_KEYS.md). Never use a production Clerk secret in a development Convex deployment. Configure the app with that test project's public values only.
3. From a fresh iOS or Android build, verify the under-18 flow stops before email. Sign up as an adult, exercise a bad code and resend, then verify, choose a companion, and sign in again. Test password recovery independently.
4. Open Chat from Home. Send a harmless message; reopen and confirm both turns are still there. Interrupt a send, verify text stays available to retry, and confirm it doesn't duplicate a successful reply. Verify Get Help from sign-in and chat, including while offline, and exercise the app's crisis-card scenarios with the approved test fixtures.
5. Save, edit, and reopen a journal entry. Save a mood, then check that Insights is accessible from Mood Check-In or Settings and does not show invented values. Repeat with two disposable users. Check Wellness on a small phone with reduced motion and System, Dark and Light.
6. Confirm the Companion Cabin loads on device, including a visible fallback if 3D cannot run. Complete Kindred Creator, then confirm the first AI reply and the crisis safety check from the Android checklist. Voice and billing stay off.
7. Request account deletion last, after the earlier checks, for one disposable user. In the test dashboards confirm the scheduled job completed, the Clerk user and app records are gone, and the second user remains. The UI reports that deletion was requested, not that it already completed. A failing Clerk request leaves the account blocked and retries; check the Convex Scheduled Functions logs, credentials and test issuer if it stays pending.

Local checks: `npm run test:safety`, `npm run test:beta`, `npx tsc --noEmit`, and `CI=1 EXPO_OFFLINE=1 npx expo export --platform all`. Local tests stub providers; they don't verify real email delivery, real phone behavior, or live data deletion.

## Growth plan alignment

The current milestone remains an Android-first adult private beta. Follow [ROADMAP.md](../ROADMAP.md) sections 6–7. New growth proposals (first meaningful moment, opt-in focus, Cabin decor, monthly chapters, store listing, pricing and widgets) do not convert an emulator or export into a physical-device pass. Add separate verification for each implemented feature before claiming it in public copy. No voice/payment activation, store submission or tester invitation is implied.
