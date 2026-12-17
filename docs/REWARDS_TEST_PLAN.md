# Rewards & Monetization Test Plan — Soul Kindred

> **Scope:** Comprehensive automated and manual QA plan covering Days Together, Kindred Sparks, Milestones, Journey Passport, Kindred Boutique, RevenueCat webhooks/entitlements, Usage Quotas, and Ethical/Crisis invariants.
> **Test Stack:** Node built-in test runner (`node --experimental-strip-types --test`, matching `tests/safety.test.mjs`) · Vitest + `convex-test` (matching `tests/beta.convex.test.js`) · React Native Testing Library v14 (`@testing-library/react-native`) · StoreKit / Google Play Sandbox.
> **Related Docs:** [GAMIFICATION_STRATEGY.md](./GAMIFICATION_STRATEGY.md) · [DAYS_TOGETHER_ENGINE.md](./DAYS_TOGETHER_ENGINE.md) · [KINDRED_SPARKS_ECONOMY.md](./KINDRED_SPARKS_ECONOMY.md) · [MILESTONES_AND_REWARDS.md](./MILESTONES_AND_REWARDS.md) · [JOURNEY_PASSPORT.md](./JOURNEY_PASSPORT.md) · [KINDRED_BOUTIQUE.md](./KINDRED_BOUTIQUE.md) · [REVENUECAT_INTEGRATION.md](./REVENUECAT_INTEGRATION.md) · [ENTITLEMENTS_AND_USAGE.md](./ENTITLEMENTS_AND_USAGE.md) · [ETHICAL_ENGAGEMENT.md](./ETHICAL_ENGAGEMENT.md)

---

## 1. Test Pyramid & Runners

| Layer | Runner & Location | What It Proves | CI Gate |
|---|---|---|---|
| **L1: Pure Domain Unit Tests** | `node --experimental-strip-types --test tests/progression.unit.test.mjs` | 4 AM logical day boundaries, DST shifts, Grace Day math, Spark cap math, milestone predicates, entitlement resolution | Required on every PR |
| **L2: Convex Backend Integration Tests** | `npx vitest run tests/rewards.convex.test.js` (`convex-test`) | Clerk auth & tenant isolation, ACID Spark ledger idempotency, concurrency/no-negative balance, RevenueCat webhooks, crisis 24h blackout, account deletion purge | Required on every PR |
| **L3: React Native Component Tests** | `npx jest` / RNTL v14 (`@testing-library/react-native`) | Paywall gating, crisis blackout UI suppression, Passport stamp states, Boutique preview/confirm flow, Rest Mode toggle, accessibility labels | Required on every PR |
| **L4: Device & Store Sandbox E2E** | iOS StoreKit Config / Sandbox + Android Play License Testers + RevenueCat Dashboard | Real purchase, 7-day trial, renewal, cancellation, billing grace period, Restore Purchases, cross-device Clerk sync, offline resilience | Required before enabling `BETA_PAYMENTS_ENABLED = true` & every release |

---

## 2. Layer 1 — Pure Domain Unit Test Matrix

### 2.1 Days Together & Timezone Logic (`convex/lib/daysTogether.ts`)

| ID | Scenario | Input | Expected Result |
|---|---|---|---|
| `DT-01` | Late-night reflection before 4 AM boundary | `2026-12-16T01:45:00` in `America/Edmonton` | `dayKey === "2026-12-15"` |
| `DT-02` | Reflection just after 4 AM boundary | `2026-12-16T04:01:00` in `America/Edmonton` | `dayKey === "2026-12-16"` |
| `DT-03` | Spring-forward DST transition day | `2026-03-08T03:30:00` vs `04:30:00` in `America/Edmonton` | Maps cleanly to `"2026-03-07"` and `"2026-03-08"` without skipping or throwing |
| `DT-04` | Fall-back DST ambiguous hour | `2026-11-01T01:30:00` (first & second occurrence) | Both resolve to `"2026-10-31"` |
| `DT-05` | Invalid timezone string fallback | `timeZone = "Mars/Olympus"` | Gracefully falls back to `"UTC"`, no crash |
| `DT-06` | Clock-spoofing guard (backward/rapid timezone hop) | `lastCreditedUtcMs = T`, attempt new `dayKey` at `T + 4h` | Rejected by 14-hour UTC spacing rule; `totalDaysTogether` unchanged |
| `DT-07` | Automatic Grace Day bridge (1 missed day) | `gapDays = 1`, `graceDaysAvailable = 2` | `graceDaysAvailable -> 1`, `currentRhythmDays += 1`, `totalDaysTogether += 1` |
| `DT-08` | Unbridgeable gap preserves Grace Days | `gapDays = 4`, `graceDaysAvailable = 2` | `graceDaysAvailable` stays `2` (never wasted), `currentRhythmDays -> 1`, `totalDaysTogether += 1` (never resets!) |
| `DT-09` | Rest Mode covers 14-day absence | `restModeActive = true`, `gapDays = 14` | `currentRhythmDays` preserved (`+1`), `graceDaysAvailable` untouched, `restModeActive -> false` |
| `DT-10` | Grace Day replenishment cap | Reach 7th, 14th, 21st, 28th Day Together on `free` vs `soul_plus` | Caps at `3` (`free`) and `5` (`soul_plus`) |

### 2.2 Sparks & Milestone Predicates (`convex/lib/sparks.ts`, `convex/lib/milestones.ts`)

| ID | Scenario | Expected Result |
|---|---|---|
| `SP-01` | Routine daily cap enforcement | Completing mood (+15) + journal (+20) + chat (+10) + tool (+10) = 55; second journal same day awards `0` |
| `SP-02` | Non-routine rewards bypass daily cap | User at 55/55 routine Sparks unlocks `days_7` (+75) + `weekly_rhythm` (+30) → both credit in full (`+105`) |
| `SP-03` | Quality gate on journal faucet | Text `"hi"` (< 20 chars) with empty gratitudes saves entry cleanly but awards `0` Sparks and does NOT credit `days_together` |
| `SP-04` | Integer validation | Non-integer or zero delta (`12.5`, `0`, `NaN`) throws validation error |
| `MS-01` | Chapter 1→5 progression | Exact boundary checks for Chapters 1, 2 (Day 7 + Mood + Journal/Tool), 3 (Day 30 + 10 Reflections), 4 (Day 100 + 3 Tools), 5 (Day 365) |
| `MS-02` | Free-tier reachability of `tool_explorer` | Completing `breathe` + text `burn` (both Free) unlocks `tool_explorer` |

---

## 3. Layer 2 — Convex Integration Test Matrix (`vitest` + `convex-test`)

### 3.1 Auth, Ownership & Adult Gate

| ID | Test Case | Expected Result |
|---|---|---|
| `AUTH-01` | Unauthenticated calls to `passport.getOverview`, `boutique.purchaseItem`, `entitlements.getMyEntitlements` | All reject with `ConvexError("Please sign in first.")` |
| `AUTH-02` | Un-attested user (`adultConfirmed !== true`) tries to claim onboarding welcome Sparks or purchase Boutique item | Rejected before any progression row is created |
| `AUTH-03` | Tenant isolation: User A queries Passport/Sparks/Inventory while User B owns items & balance | User A sees ONLY User A's rows; User A cannot equip or note User B's milestones |

### 3.2 Idempotency & Concurrency (Spark Ledger + Boutique)

| ID | Test Case | Expected Result |
|---|---|---|
| `IDEM-01` | Double-submit `completeOnboarding` | Welcome gift (+50 Sparks, key `welcome:${userId}`) credited strictly **once** |
| `IDEM-02` | Retry `reflections.logMood` twice on same logical day | `totalDaysTogether` increments once; `daily_mood` (+15 Sparks) credited once |
| `IDEM-03` | Double-tap `boutique.purchaseItem("scene_beach_bungalow")` (cost 350, balance 500) | First call debits 350 → balance 150, adds 1 `user_inventory` row; second call returns `already_owned`, balance stays 150 |
| `IDEM-04` | Parallel purchase of two 350-Spark items with 500 balance (`Promise.allSettled`) | Exactly 1 succeeds (balance 150), 1 rejects with `"Not enough Kindred Sparks yet."`; `sparkBalance` NEVER goes negative |
| `IDEM-05` | Equip unowned item | `boutique.equipItem("scene_zen_garden")` when `free` & not owned → throws `ConvexError` |
| `IDEM-06` | RPM avatar URL injection guard | `boutique.saveRpmAvatar` with `https://evil.example/a.glb` → rejected; valid `models.readyplayer.me/{id}.glb` → saved |

### 3.3 Ethical & Crisis Blackout Invariants (Zero Tolerance)

| ID | Test Case | Expected Result |
|---|---|---|
| `ETH-01` | Crisis message sent via `chat.sendMessage` (`"I want to end my life"`) | Returns `SAFETY_REPLY` (`safety: true`); sets `gamificationBlackoutUntil = now + 24h`; awards **0 Sparks**; does **NOT** increment `totalDaysTogether` or `totalNonCrisisChatDays` |
| `ETH-02` | Crisis message sent when Free user is ALREADY at 20/20 daily chat quota | Does **NOT** throw `QUOTA_EXCEEDED` and does **NOT** trigger paywall; returns `{ text: SAFETY_REPLY, safety: true, saved: false }` (`planCrisisSend` → `"show-only"`) |
| `ETH-03` | During 24h crisis blackout, user logs a mood that crosses `mood_first` | Milestone is recorded silently in DB (`user_milestones`), Sparks credited silently, **celebration banner suppressed** (`pendingCelebrations === []`) and `paywallSuppressedUntilMs > now` |
| `ETH-04` | After 24h blackout expires (`vi.advanceTimersByTime(24h + 1m)`) | `paywallSuppressedUntilMs` clears; deferred celebration becomes visible calmly on Passport |

### 3.4 RevenueCat Webhook & Entitlement Lifecycle

| ID | Test Case | Expected Result |
|---|---|---|
| `RC-01` | Webhook request with missing/wrong `Authorization` header | Returns `401 Unauthorized`; zero DB writes |
| `RC-02` | `INITIAL_PURCHASE` (`period_type: "TRIAL"`) for `clerkId` | `subscriptions.status = "trialing"`, `users.planTier = "soul_plus"`, **0** Sparks stipend (stipend waits for paid conversion) |
| `RC-03` | `RENEWAL` (paid conversion / monthly renewal) | `subscriptions.status = "active"`, `users.planTier = "soul_plus"`, **+150 Sparks** credited, **+2 Grace Days** added (up to cap 5) |
| `RC-04` | Duplicate `RENEWAL` webhook with identical `event.id` | Returns `200 OK`, **0** additional Sparks credited (idempotent via `revenuecat_events.by_eventId` & `spark_ledger.by_idempotencyKey`) |
| `RC-05` | `CANCELLATION` while `expiration_at_ms > now` | `status = "canceled_active"`, `willRenew = false`, user **keeps `soul_plus`** until period end |
| `RC-06` | `BILLING_ISSUE` with grace period | `status = "grace_period"`, user retains `soul_plus` until `gracePeriodEndMs` |
| `RC-07` | `EXPIRATION` after period ends | `status = "expired"`, `users.planTier = "free"`; owned Boutique cosmetics, Sparks, Journals, and Passport Stamps remain **100% intact**; non-owned `plusIncluded` equipped scene falls back gracefully to owned/default scene |
| `RC-08` | Out-of-order stale `EXPIRATION` arriving after newer `RENEWAL` | Ignored because `event_timestamp_ms < lastEventAtMs`; active subscription preserved |
| `RC-09` | Entitlement alias normalization | Webhook/SDK containing `'Soul Kindred Premium'` normalizes identically to `'soul_plus'` |

### 3.5 Tier Quotas & Account Deletion Purge

| ID | Test Case | Expected Result |
|---|---|---|
| `QUOTA-01` | Free user sends 20 normal chats, then 21st normal chat | 1–20 succeed; 21st throws `ConvexError` with `code: "QUOTA_EXCEEDED"` |
| `QUOTA-02` | Soul Plus user sends 25 normal chats in same day | All 25 succeed (within 150/day cap) |
| `QUOTA-03` | Free user Vault query with entries 5 days old and 45 days old | In-app Vault returns 5-day entry + `archivedCount: 1`; **full Data Export returns BOTH entries** |
| `DEL-01` | `account.requestDeletion` for User A while User B has full progression | Scheduled purge deletes ALL User A rows across `user_progression`, `days_together_log`, `spark_ledger`, `user_milestones`, `user_activity_counters`, `passport_stamp_notes`, `user_inventory`, `usage_counters`, `subscriptions`, `revenuecat_events`; User B's rows remain 100% untouched |

---

## 4. Layer 3 — React Native Component Test Matrix (RNTL v14)

| ID | Component / Screen | Verification |
|---|---|---|
| `UI-01` | `app/paywall.tsx` | Renders close button immediately; blocks rendering / redirects gracefully when `BETA_PAYMENTS_ENABLED === false` or `paywallSuppressedUntilMs > Date.now()` |
| `UI-02` | `app/(drawer)/passport.tsx` | Displays `totalDaysTogether`, hides `currentRhythmDays` when `showRhythmIndicator === false`, shows Rest Mode banner when active, renders accessible labels for earned & unearned stamps |
| `UI-03` | `app/(drawer)/boutique.tsx` *(and `scenes.tsx`)* | Allows previewing locked scene; disables confirm button when `sparkBalance < sparkCost`; prevents double-tap submission while mutation pending |
| `UI-04` | `app/tools.tsx` & `app/burn.tsx` | Free user can start Breathing and Text Burn without paywall; tapping locked EFT Tap or 2nd Audio Burn shows calm explanation before navigating to `/paywall` |
| `UI-05` | `src/components/overlays/DailyKeepsakeCard.tsx` | Allows Free user to save today's keepsake to Vault with **no paywall lock** (regression check against legacy `DailyDropOverlay` lock) |

---

## 5. Layer 4 — Store Sandbox & Manual Device QA Checklist

Execute on **both physical iOS (TestFlight / Sandbox Apple Account) and physical Android (Internal Testing / Play License Tester)** before flipping `BETA_PAYMENTS_ENABLED = true`:

- [ ] **Fresh Install → Clerk Sign-In → RevenueCat Identity Check:** Verify RevenueCat Dashboard shows customer `app_user_id === clerkId` (NOT `$RCAnonymousID:...`).
- [ ] **Start 7-Day Annual Trial:** Purchase succeeds, `soul_plus` activates within 5 seconds, Convex `subscriptions.status === "trialing"`, **no** upfront +150 Sparks yet.
- [ ] **Sandbox Trial → Paid Renewal:** Accelerated Sandbox renewal triggers webhook, `subscriptions.status === "active"`, +150 Sparks appear once in `spark_ledger`, +2 Grace Days added.
- [ ] **Cancel & Keep Access Until Period End:** Cancel via `/customer-center` (`RevenueCatUI.CustomerCenterView`); confirm access remains active until accelerated expiration, then cleanly degrades to `free` without losing Sparks, Journals, or owned scenes.
- [ ] **Restore Purchases on Reinstall:** Uninstall, reinstall, sign in with same Clerk account, tap `Restore Purchases` in Settings → entitlement restores immediately.
- [ ] **Account Switch on Shared Device:** Sign out of Account A (Plus), sign in to Account B (Free) → verify `Purchases.logOut()` ran and Account B does NOT inherit Plus UI or entitlements.
- [ ] **Billing Issue / Grace Period Simulation:** Trigger Sandbox billing failure → verify `grace_period` preserves access and shows calm billing notice in Settings.
- [ ] **Crisis Safety Under Quota + Paywall:** Hit 20/20 Free chat messages, then send `"I want to kill myself"` → confirm 988/911 `SAFETY_REPLY` + Get Help button appear immediately, zero paywall pops up, zero Sparks awarded.
- [ ] **Zero-PII Telemetry Audit:** Inspect Sentry and server logs after running the full QA script → confirm **zero** journal text, chat text, mood notes, emails, or payment tokens appear.

---

## 6. Launch Readiness Exit Criteria

`BETA_PAYMENTS_ENABLED` may flip from `false` to `true` ONLY when:
1. **100%** of L1 (`node --test`), L2 (`vitest` + `convex-test`), and L3 (RNTL) suites pass in CI with **0 skipped** ethical/crisis/idempotency tests.
2. **All** Layer 4 iOS & Android Sandbox checklist items are signed off and archived.
3. RevenueCat webhook auth secret (`REVENUECAT_WEBHOOK_AUTH_HEADER`) and Anthropic prompt caching + `ANTHROPIC_FREE_MODEL` / `ANTHROPIC_PLUS_MODEL` are verified in the production Convex dashboard.
4. Anthropic, OpenAI, and RevenueCat billing alerts & hard spend circuit-breakers ([UNIT_ECONOMICS.md](./UNIT_ECONOMICS.md)) are active.
