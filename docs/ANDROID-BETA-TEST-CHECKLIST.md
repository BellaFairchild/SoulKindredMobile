# Soul Kindred Android beta test checklist

**Status: Not run.** This is the SK-003 handoff for a future tester. Run it only when assigned. Use the latest approved `main` (or the explicitly assigned candidate branch) and record the exact commit you test. A bundle export, emulator-only pass, or mocked unit test is not evidence that a flow works on a phone.

Do not mark any case **Pass** until you have real evidence from that run. Every device or manual check below starts as **Not run**. Leave the evidence fields blank until you have a screenshot, sanitized log, date, and tester name.

## Record these fields before you start

Fill the blank fields only after a real phone or approved emulator session. Do not invent values.

| Field | Value |
| --- | --- |
| Checklist baseline `main` SHA (this handoff was written against) | `d07090a127c9579d6b81277f261bc2280cd36e22` |
| Tested commit SHA | ______________________________ |
| Build ID | ______________________________ |
| Device model | ______________________________ |
| Android version | ______________________________ |
| Physical phone or emulator | ______________________________ |
| Test date | ______________________________ |
| Tester | ______________________________ |
| Development Clerk instance confirmed (yes / no) | ______________________________ |
| Development Convex deployment confirmed (yes / no) | ______________________________ |
| Updated `convex/progress.ts` with `expectedAccount` deployed (yes / no / unknown) | ______________________________ |

If any required field is still blank after a claimed run, treat that run as **Not run**.

## Set up a safe test session

- Use a **development-only** Clerk instance and Convex deployment, with the matching development issuer and JWT configuration. Use approved test mailboxes and two disposable adult accounts: **A** (to delete at the end) and **B** (the control account). Use synthetic journal, mood, and chat content. Do not use anyone's real account or wellness records.
- Follow [Services and keys](SERVICES_AND_KEYS.md). For deletion, confirm that the **server-only** Clerk secret belongs to the same development instance. Never print or commit secrets, session tokens, or verification codes. If you cannot confirm these safeguards, mark the affected cases **Blocked**.
- Start with a clean install on an approved test phone. Record the commit, Android version, device model, build ID, and whether it was an emulator. Release-gate cases need evidence from a real Android phone. Emulator-only results stay labeled as such and cannot mark a release gate **Pass**.
- Voice and billing must stay off for this beta (`VOICE_ENABLED = false`, `BETA_PAYMENTS_ENABLED = false`). If a voice session, microphone prompt for live voice, paywall, purchase sheet, or purchase-restore request appears, record **Fail**.
- Ask the owner before starting a paid cloud build, altering a shared device, deploying Convex, or changing a deployment outside the assigned test environment.

### Local checks on Windows

Open PowerShell or Command Prompt in the repo folder. Run each command on its own line. Wait for one command to finish before starting the next.

```bat
npm ci --legacy-peer-deps
npm run test:safety
npm run test:beta
npx tsc --noEmit
npx expo export --platform android
```

These local checks only show that the code installs, tests, type-checks, and bundles. They do not replace the phone cases below.

For a device test, use an approved development or internal Android build, not a production build or Play submission.

### Convex prerequisite for live offline sync (SK-002)

Live Days Together offline sync calls `syncOfflineCheckins` in `convex/progress.ts`. That mutation now requires `expectedAccount` and rejects the call unless it matches the signed-in Clerk account.

Before testing live offline sync on a phone:

1. Confirm the assigned **development** Convex deployment includes this updated `convex/progress.ts`.
2. If it does not, ask the owner to deploy that development backend. Do not deploy production. Do not deploy anything yourself unless the owner assigned that step.
3. If the updated backend is not deployed, mark live A12 sync cases **Blocked**. Local queue checks that never reach the server can still be recorded separately, and must stay labeled as local-only.

## Suggested order

Run cases in this order so account A stays available until the end:

1. Local checks (optional for a phone-only tester, required if you were asked to verify the build).
2. A01 age, A02 real email sign-up, A03 recovery, A15 Kindred Creator.
3. A14 Companion Cabin, A04 first reply, A06 crisis and Get Help.
4. A11 Home and Wellness account data, A16 B.C. time zone, A12 offline queue if the fixture and deployed backend are available.
5. Remaining UI cases A05, A07, A08, A09, A13 voice and billing off.
6. **A10 account deletion last**, after you have saved the evidence you need.

A11, A12, A14, A15, and A16 must be exercised before A10 deletion, or with a separate disposable account.

## Device cases

Leave each box unchecked until its expected result is observed. Status must stay **Not run** until then. If a prerequisite is missing, record **Blocked** instead of passing or skipping silently.

For every case, fill evidence only after the run: screenshot or sanitized log path, date, and tester.

| Done | ID | Status | Do this | Expected result | Evidence (screenshot, log, date, tester) |
| --- | --- | --- | --- | --- | --- |
| [ ] | A01 · Age | Not run | Choose Sign Up. Try a malformed date, a date that puts the tester under 18, then the 18th-birthday boundary with synthetic dates. | Malformed and under-18 dates cannot reach the email form. An eligible date can. The raw birth date is neither sent nor saved, only the adult eligibility flag. | |
| [ ] | A02 · Real email sign-up | Not run | Create A with a real approved disposable inbox and password. Try a wrong or expired code, resend, then verify the current Clerk email code. Do not print the code. | A simulated Clerk test code is not enough. The real inbox receives the code, a bad code is rejected, resend works, and the verified account continues. No surprise social sign-in or payment prompts. | |
| [ ] | A03 · Recovery | Not run | Sign out and back in with the real email account. Use Forgot Password and the test mailbox to reset a disposable password. | The old password fails. The new one signs in. Recovery mail arrives in the real inbox. | |
| [ ] | A15 · Kindred Creator | Not run | After A is verified, complete the four Kindred Creator steps: look, voice preview, personality, and name. Choose Yes or Skip for memory. Kill and reopen the app. | Creator finishes with defaults if needed. Home opens with the same companion after relaunch. Voice preview does not start a live voice session while voice is off. | |
| [ ] | A14 · Companion Cabin | Not run | On Home, confirm the cabin card loads. Open Calm Journeys and verify Cabin/Worry Fire show their correct live 3D scenes, Reflection Lake shows the sunset dock chair, and Resting Room shows Moonflower Nook porch swing (illustrated previews until correct live assets are ready). Tap Home and World Map Reflection Lake/Worry Fire cards and confirm the selected journey matches. On a high-density Android screen (including a foldable's outer and inner displays), confirm the artwork fills the scene after opening, switching worlds and resizing/folding. Toggle Android reduced motion if available. | The scene fills the entire rounded viewport, not a small lower-left rectangle; no crash, stretch or blank area. If 3D cannot run, a static fallback fills the viewport. Chat and Get Help still open. Neither Calm Journeys nor the World Map contains Passport/Boutique panels; in Soul Vault, confirm the existing passport, earned keepsakes and owned items remain account-matched. Boutique is earned-Sparks-only and hidden when suppressed. | |
| [ ] | A04 · First reply | Not run | From Home, open Chat (the cabin caption opens chat). Send a harmless synthetic message. Close the app fully, then reopen Chat. | A reply arrives from the server, both turns appear once and remain on relaunch, and the companion is identified as AI. | |
| [ ] | A05 · Retry | Not run | On the test device, interrupt a normal send or use an approved dev failure fixture. Restore the connection and retry. Check the view again after relaunch. | The app keeps unsent text and offers Retry. A retry after a committed response never shows two saved copies of the same exchange. | |
| [ ] | A06 · Help and crisis | Not run | Open **Get Help** from the signed-out screen and from Chat, including while offline. Use approved crisis-card test fixtures only. Do not place actual calls or send crisis texts. | Help information is readable offline. The expected card provides a Get Help entry. The raw crisis fixture is not sent to the normal model path and is not stored as ordinary chat text. | |
| [ ] | A07 · Journal and moods | Not run | In A, create, edit, reopen and delete a synthetic journal entry. Log a mood. Open Insights from Mood Check-In and Settings. Sign into fresh account B. | Edits and logged moods survive relaunch. B never sees A's content. Fresh Insights shows an empty state, not invented readings. | |
| [ ] | A08 · Wellness tools | Not run | Check tab labels. Open Log Mood and each current Wellness toolbox tool: Internal Peace, Worry Fire, Anchor Point, and Body Connection. Try ending a session and toggle Android reduced motion on the test device. | Bottom tabs read Home, Journal, Chat, Wellness. Each listed tool starts and ends without a paywall or live-voice microphone prompt. Reduced motion has a usable text alternative. | |
| [ ] | A09 · Android UI | Not run | Try System, Dark and Light; relaunch between checks. On a small screen and larger text setting, check the sign-in form, Chat keyboard, tab labels and the cabin. Check key controls with TalkBack where available. | Theme selection persists and System follows Android. The cabin has a visible fallback, labels are understandable, focus is usable, and the keyboard does not cover the Send button. | |
| [ ] | A11 · Home and Wellness account data | Not run | See the A11 steps below. Use a fresh account A, then switch to B. | See the A11 expected results below. A new account must not show demo 7 Days or 120 Sparks. | |
| [ ] | A12 · Offline Days Together queue | Not run | See the A12 steps below. This is a development fixture check. | See the A12 expected results below. If the fixture or updated Convex deploy is missing, mark **Blocked**. | |
| [ ] | A16 · B.C. time zone | Not run | See the A16 steps below. Use `America/Vancouver` (UTC-7 year-round in 2026). | Daily check-ins, local date rollover, and the 48-hour offline window follow B.C. local time. `2026-12-15T07:01:00Z` is December 15 in Vancouver and December 14 in Los Angeles. | |
| [ ] | A13 · Voice and billing off | Not run | Open Voice Studio, the Home voice control, Plan, and any purchase entry you can find. | Voice stays "coming soon" or equivalent. Billing stays off. No live voice room, microphone prompt, paywall, purchase sheet, or purchase-restore request. Settings shows Plan & Usage preview; Manage Subscription and Restore Purchases are hidden. | |
| [ ] | A10 · Delete last | Not run | After earlier cases and after saving evidence, confirm the device is signed into disposable A and both dashboards are development-only. Delete A in Settings. Leave B intact. Relaunch and try to open A's old data. | A sees the request acknowledged, is signed out or blocked while pending, then disappears from development Clerk. A's app-owned records disappear from development Convex and do not return. B can still sign in and keep its own data. If pending stays unresolved, note the job status in development Convex. Never retry against production. | |

### A11 · Honest Home and Wellness account data (SK-001)

Status: **Not run**

Do this on account A, then B:

1. Sign in to a **new** account A that has never checked in. Open Home and Wellness. Wait until loading finishes.
2. Confirm Days Together and Sparks. Loading may show a dash. After load, a new account must show real zeros, not demo values.
3. On Home, save a synthetic quick mood. Watch for **Check-in saved**.
4. If the save fails or the phone is offline, confirm the calm retry copy and that the mood is still selected.
5. After a confirmed save, fully close and reopen the app. Check Home and Wellness again.
6. Save a second mood the same local day, and retry a development request with the same event ID if you have an approved fixture.
7. Sign out of A, sign in to B, and open Home and Wellness.

Expected result:

- No seeded **7 Days** or **120 Sparks**, and no invented mood graph.
- Loading is distinct from zero.
- **Check-in saved** appears only after the server acknowledges the save.
- A failed save keeps the selection and shows calm retry copy. Offline Aurora check-in says it is not saved offline.
- After restart, A's saved mood and Days Together are still there.
- A repeated same-day check-in or same event ID credits Days Together once. The quick check-in itself does not grant Sparks.
- Account B never sees A's moods, Days Together, or Sparks.

Evidence: ______________________________

### A12 · Offline check-in truthfulness (SK-002)

Status: **Not run**

Important facts for this case:

- The older `DaysTogetherCard` stays **unmounted** in Aurora. Do not look for it on the current Home or Wellness screens.
- Test that card only with the separate **A12 development fixture**, when that fixture is available.
- Aurora quick moods stay online-only. No private mood text is queued on the phone.
- Live sync needs the updated `convex/progress.ts` (`syncOfflineCheckins` requiring `expectedAccount`) deployed to the **development** Convex backend first.

If the A12 fixture is unavailable, record **Blocked**. Do not add a production route to make the test pass.

If the fixture is available, in account A:

1. Disconnect, tap Say Hello on the fixture card, inject a rejected local read or write, retry, relaunch, then reconnect.
2. Inject a local cleanup failure after a successful sync and retry.
3. Confirm a queued event older than 48 hours is not counted.
4. Switch to account B and confirm B cannot sync or see A's queue.

Expected result:

- Failure never claims a save.
- A successful local write survives relaunch only after the phone storage read-back confirms it.
- Existing pending events are preserved and retried with the same IDs.
- Incomplete server acknowledgements stay queued.
- Sync fails closed if the signed-in account does not match the queue owner (`expectedAccount`).
- No double day count and no cross-account queue.
- Full or corrupt storage does not silently drop records.
- Check-ins older than 48 hours are explicitly not counted.

Evidence: ______________________________

### A16 · B.C. time zone (`America/Vancouver`)

Status: **Not run**

British Columbia uses `America/Vancouver`. In 2026 that zone is **UTC-7 year-round**. It no longer falls back to UTC-8 in winter. `America/Los_Angeles` still uses UTC-8 in winter, so the same UTC instant can land on different local dates.

Use controlled development fixtures for the December 15 mapping checks. Use the phone's real local clock for a live Home check-in. Never change a production clock or deployment. Do not submit the December 15 timestamps as live offline events on a later test date: the server records its own clock, and those instants will fail the 48-hour offline window.

Do this:

1. Set the test phone time zone to Pacific Time / Vancouver if the device allows it. Record the zone on the test date.
2. Save a Home check-in on the real phone clock and note the local date shown for Days Together.
3. Development fixture mapping only: `2026-12-15T06:59:00Z` is **December 14** in `America/Vancouver`. `2026-12-15T07:01:00Z` is **December 15** (`00:01:00`) in `America/Vancouver` (UTC-7).
4. Comparison with Los Angeles, same fixture mapping: `2026-12-15T07:01:00Z` is **December 14** (`23:01:00`) in `America/Los_Angeles` (UTC-8 in winter).
5. After local midnight in Vancouver, a new eligible check-in can count as a new Days Together day.
6. 48-hour offline window: using the A12 fixture only when available, queue one event just inside 48 hours of the current server time and one event older than 48 hours, then sync after the development backend with `expectedAccount` is deployed.

Expected result:

- A check-in counts on the Vancouver local date, not the UTC date, when those dates differ.
- `2026-12-15T07:01:00Z` maps to December 15 in `America/Vancouver` and December 14 in `America/Los_Angeles`.
- `2026-12-15T06:59:00Z` maps to December 14 in `America/Vancouver`.
- After local midnight in Vancouver, a new eligible check-in can count as a new Days Together day.
- An offline event inside the 48-hour window can sync. An event older than 48 hours is rejected and is not counted.
- These checks stay **Not run** until observed. Automated tests alone do not pass this phone case.

Evidence: ______________________________

## Notes that still apply

- A12 is a separate fixture check, not evidence of an active Aurora offline mood flow.
- In A02 and A03, a simulated Clerk test code is not real delivery evidence. Use an approved ordinary disposable inbox for signup, resend, and recovery. Do not print codes.
- Private data isolation means account B never sees account A's journal, moods, chat, memories, Days Together, Sparks, or offline queue.
- Account deletion is last so earlier tests can use the same disposable account A.

## Report back

Use **Pass / Fail / Blocked / Not run** per case. A01-A07, A10, A11, A13, A14, A15, and A16 are release gates. A release-gate **Pass** needs real-phone evidence. Do not recommend merging for beta while one is failing, blocked, or unverified. Flag any practical accessibility issue from A08 or A09 separately. A12 may be **Blocked** if the development fixture or updated Convex deploy is missing; that is not a silent pass.

```text
Checklist baseline main SHA: d07090a127c9579d6b81277f261bc2280cd36e22
Tested commit SHA:
Build ID:
Android device model:
Android version:
Physical phone or emulator:
Test date:
Tester:
Development Clerk confirmed:
Development Convex confirmed:
Updated convex/progress.ts with expectedAccount deployed:
Local checks and results:
A01-A16: status + one-line evidence for each
What failed: steps, expected result, observed result, and sanitized evidence
Unverified work and recommendation:
```

Report results to the requester in the assigned conversation. Do not publish test data, post to GitHub, change code, merge, deploy, or invite testers without the appropriate authorization.

## Future growth acceptance (separate from current A01–A16 gate)

All are **Not run / planned**, not prerequisites falsely retrofitted onto the existing baseline. Test when implemented on a pinned approved candidate:
- [ ] First Three Minutes: four-step Creator, skippable Worry Fire, server-confirmed first Keepsake, static alternative. No private worry in storage, logs or share.
- [ ] Quiet Together: opt-in Soft Ember Glow direction, no autoplay/mic, timer completion once, predictable pause/exit/interruption, 15-minute thermal/battery check and static fallback. Share card only duration, approved art and wordmark, explicit preview/share.
- [ ] Growing Cabin: real earned 40/day-cap Sparks and deterministic preview/redemption; owned decor preserved; first download only optimized default world and documented fallback/asset rights.
- [ ] AV-01 one verified private Kindred model: select/save/restore/look change without resetting companion identity, chat, personality or memory; legacy motif and reduced-motion still; missing model/graphics fallback; real phone budget. No live voice or new provider calls.
- [ ] KS-01 first genuine Warm Hearth Ember: exact canonical Worry Fire unlock once, shelf/owned still after reopen, skip and private release safe, no fake award; other account cannot see it. Additional three Keepsakes tested one at a time.
- [ ] BO-01 real Amber Hearth Lantern preview/redemption at canonical 30 Sparks: insufficient funds, mismatched/duplicate event, equip/unequip retry, account isolation, static parity, protected existing ownership. No fake markers or shopping during distress; slot migration separately reviewed.
- [ ] PET-01 optional free static Ember: choose/name/hide or skip without payment, streak or care needs; one active, persists under correct account, static fallback, no motion/sounds/notifications by default. Gizmo second only after validation; other species and unlock rules separate.
- [ ] GS-QA-01 combined Cabin + Kindred + owned prop(s) + optional pet: record SHA/build/model/OS + actual triangle/draw-call/FPS/memory, 15-minute quiet session thermal/battery and Android lifecycle/loading/fallback; compare to ROADMAP budgets, disable optional work on fail. Verify deletion includes new user-owned pet preferences and no shared cache leakage. No private URLs, source archive/model upload or user data in evidence.
- [ ] Pre-public-release safety: actual AI reply reporting, explicit consent before AI/voice transfer, free memory controls/export/delete and public privacy/deletion links; all current core wellness free. Review prompts only after permitted positive milestones, never distress/Worry Fire/error/startup or compensated.
- [ ] Store evidence later: verified current platform requirements, actual screenshots/footage, separate closed test/store sandbox if applicable, approved CAD localized pricing/trial terms, opted-in or in-app day-five renewal notice. Do not enable live billing or voice; see [rewards test plan](REWARDS_TEST_PLAN.md).

Preserve all A01–A16 evidence and A10 deletion-last ordering. Public store readiness is a distinct owner-approved gate, not claimed by these draft cases.

### Account consistency regression (before private Android beta sign-off)

Use only two disposable adult development accounts. Never test with real journal text.

- [ ] On account A, compare Home, drawer and Profile: Sparks and Days Together agree, including zero and opt-out; no demo totals or invented level.
- [ ] Change A's preferred name; a failed save must say it failed. Reopen the app and confirm only a successful save remains. Account B never sees A's name or unsaved draft.
- [ ] Edit A's Kindred name, look, personality and memory choice. Reopen and verify the saved Kindred and same conversation history. Account B must not see A's Kindred or settings.
- [ ] Confirm Soul Vault shows only A's earned/owned items; Journal opens without a paid gate. B's fresh collection is empty.
- [ ] Open Settings → Permissions & Diagnostics with voice disabled; no recording permission prompt or microphone check appears.
- [ ] Journal Export: create two different synthetic entries, search for one, choose Export, confirm the exact count, and verify the share sheet contains only that entry. Cancel and verify no share sheet. Open confirmation, change/clear search; verify confirmation clears. If an approved development fixture allows a matching entry to be edited, added or removed while confirmation is open, verify the old confirmation cannot share even when the count remains unchanged. Reopen confirmation before sharing. Leave the tab and return, or switch to B: old text and confirmation must disappear. Never actually send test entries to a third party.
- [ ] During A01/A15 switch accounts or sign out and back in from age check/partially completed Creator using disposable test accounts: old profile, birth-date input, first name, draft look/name and memory choice must not appear in the other account. Wait for matching Clerk and Convex identity; an unverified result must not allow Continue. Complete the correct Creator; confirm same saved Kindred on relaunch.
- [ ] A13: Settings only offers the billing-off Plan & Usage preview, not Manage Subscription or Restore Purchases. Direct paid-screen routes must not open purchase or restore interfaces. Do not attempt real paid services.
