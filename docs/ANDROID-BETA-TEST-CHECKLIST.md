# Soul Kindred Android beta test checklist

**Status: Not run.** This is the handoff for a future AI testing agent. Run it only when assigned. Use the latest approved main (or the explicitly assigned candidate branch) and record the exact commit you test. Do not treat a bundle export or mocked test as evidence that a flow works on a device.

## Set up a safe test session

- Use a **development-only** Clerk instance and Convex deployment, with the matching development issuer and JWT configuration. Use approved test mailboxes and two disposable adult accounts: **A** (to delete at the end) and **B** (the control account). Use synthetic journal, mood, and chat content. Do not use anyone's real account or wellness records.
- Follow [Services and keys](SERVICES_AND_KEYS.md). For deletion, confirm that the **server-only** Clerk secret belongs to the same development instance. Never print or commit secrets, session tokens, or verification codes. If you cannot confirm these safeguards, mark the affected cases **Blocked**.
- Start with a clean install on an Android emulator or approved test phone. Record the commit, Android version, device model, build type, and whether it was an emulator. Where possible, repeat the core flow on a real smaller Android phone; keep emulator-only results labeled as such.
- In a clean checkout run `npm ci --legacy-peer-deps`, `npm run test:safety`, `npm run test:beta`, and `npx tsc --noEmit`. For a local bundle check, run `npx expo export --platform android`. For a device test, use an approved development/internal Android build, not a production build or Play submission. Ask before starting a paid cloud build, altering a shared device, or changing a deployment outside the assigned test environment.

## Device cases

Leave each box unchecked until its expected result is observed. If a prerequisite is missing, record **Blocked** instead of passing or skipping silently.

| Done | ID | Do this | Expected result |
| --- | --- | --- | --- |
| [ ] | A01 · Age | Choose Sign Up. Try a malformed date, a date that puts the tester under 18, then the 18th-birthday boundary with synthetic dates. | Malformed and under-18 dates cannot reach the email form. An eligible date can. Inspect permitted dev records or request metadata without capturing secrets: the raw birth date is neither sent nor saved, only eligibility. |
| [ ] | A02 · Sign-up | Create A with test email/password. Try a wrong or expired code, resend, verify the current code, and choose a companion. Kill and reopen the app. | Bad code is rejected, resend works, and the verified account opens Home with the same companion after relaunch. |
| [ ] | A03 · Recovery | Sign out and back in. Use Forgot Password and the test mailbox to reset a disposable password. | The old password fails; the new one signs in. No surprise social sign-in or payment prompts. |
| [ ] | A04 · First reply | On Home, tap **Talk to**. Send a harmless synthetic message. Close the app fully, then reopen Chat. | A reply arrives, both turns appear once and remain on relaunch, and the companion is identified as AI. |
| [ ] | A05 · Retry | On the test device, interrupt a normal send or use an approved dev failure fixture. Restore the connection and retry. Check the view again after relaunch. | The app keeps unsent text and offers Retry. A retry after a committed response never shows two saved copies of the same exchange. |
| [ ] | A06 · Help | Open **Get Help** from the signed-out screen and from Chat, including while offline. Use approved crisis-card test fixtures only. Do not place actual calls or send crisis texts. | Help information is readable offline; the expected card provides a Get Help entry without sending the tester's raw crisis fixture to the normal model path. |
| [ ] | A07 · Journal and moods | In A, create, edit, reopen and delete a synthetic journal entry. Log a mood. Open Insights from Mood Check-In and Settings. Sign into fresh account B. | Edits and logged moods survive relaunch. B never sees A's content, and fresh Insights shows an empty state, not invented readings. |
| [ ] | A08 · Wellness | Check tab labels and open all five Wellness tools. Try ending a session and toggle Android reduced motion on the test device. | Bottom tabs read Home, Journal, Chat, Wellness. Tools start and end without a paywall or microphone prompt. Reduced motion has a usable text alternative. |
| [ ] | A09 · Android UI | Try System, Dark and Light; relaunch between checks. On a small screen and larger text setting, check the sign-in form, Chat keyboard, tab labels and the painted cabin. Check key controls with TalkBack where available. | Theme selection persists and System follows Android. The cabin has a visible fallback, labels are understandable, focus is usable, and the keyboard does not cover the Send button. |
| [ ] | A10 · Delete last | Confirm the device is signed into A and both dashboards are development-only. Delete **disposable A** in Settings after saving the needed test evidence. Leave B intact. | A sees the request acknowledged, is signed out or blocked while pending, then disappears from development Clerk; A's app-owned records disappear from development Convex. B can still sign in and retain its own data. If pending stays unresolved, note the job status in development Convex; never retry against production. |
| [ ] | A11 · Aurora data | In A, open Home/Wellness from a fresh account, save a synthetic mood from Home, relaunch, and compare account-backed mood, Days Together and Sparks across Home, Wellness and Journeys. Save a second mood the same day and retry a dev request with the same event ID. Disconnect before saving and reconnect; switch to B. Disable gamification and log another mood. | No seeded 7 days/120 Sparks or invented graph; loading is distinct from zero. The mood is durable, the day counts once, and the quick check-in itself does not grant Sparks. Offline is explicitly unsaved until server confirmation. A retry after committed response is idempotent; B never sees A’s data. A mood still saves when gamification is off. |
| [ ] | A12 · Offline Days Together queue (dev fixture) | The older DaysTogetherCard is not mounted in Aurora; use an approved development-only fixture exposing that card, not a new production route. In A, disconnect, tap Say Hello, inject a rejected local read/write, retry, relaunch, then reconnect. Inject a local cleanup failure after a successful sync and retry. Switch to B. | Failure never claims a save; a successful local write survives relaunch. Existing pending events are preserved and retried with the same IDs; no double count or cross-account queue. Full or corrupt storage does not silently drop records. Check-ins older than the server limit (48h) are explicitly not counted. Aurora quick moods remain online-only (A11). |

A12 is a separate fixture check, not evidence of an active Aurora offline mood flow. If the fixture is unavailable, record **Blocked**; do not add a production route to make the test pass.

A11 and A12 must be exercised before A10 deletion, or with a separate disposable account. In A02/A03, a simulated Clerk test code is not real delivery evidence: use an approved ordinary disposable inbox for signup/resend/recovery. Do not print codes. For development progress testing, verify the runtime maps 2026-12-15T07:01:00Z to December 15 in America/Vancouver (B.C. UTC−07 year-round) and December 14 in America/Los_Angeles. Use controlled test fixtures; never change a production clock or deployment.

## Report back

Use **Pass / Fail / Blocked / Not run** per case. A01–A07, A10 and A11 are release gates; do not recommend merging for beta while one is failing, blocked, or unverified. Flag any practical accessibility issue from A08/A09 separately.

```text
Branch / tested commit:
Android device and OS (physical or emulator):
Build type / environment (no secrets):
Local checks and results:
A01–A12: status + one-line evidence for each
What failed: steps, expected result, observed result, and sanitized evidence
Unverified work and recommendation:
```

Report results to the requester in the assigned conversation. Do not publish test data, post to GitHub, change code, merge, deploy, or invite testers without the appropriate authorization.
