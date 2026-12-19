# Ethical Engagement — Soul Kindred

> **Scope:** Binding ethical guardrails, safety intersections, anti-manipulation rules, notification limits, privacy standards, and pre-release review criteria for all gamification, retention, and monetization features in Soul Kindred.
> **Related Docs:** [GAMIFICATION_STRATEGY.md](./GAMIFICATION_STRATEGY.md) · [DAYS_TOGETHER_ENGINE.md](./DAYS_TOGETHER_ENGINE.md) · [MONETIZATION_STRATEGY.md](./MONETIZATION_STRATEGY.md) · [ENTITLEMENTS_AND_USAGE.md](./ENTITLEMENTS_AND_USAGE.md) · [REWARDS_TEST_PLAN.md](./REWARDS_TEST_PLAN.md) · `convex/lib/safety.ts` · `src/constants/age.ts`

---

## 1. Ethical North Star

Soul Kindred serves **adults (18+)** seeking calm, focus, and gentle self-care with a platonic AI best friend. Our relationship with users carries a heightened duty of care: **we must never confuse compulsive dependency with healthy retention.**

| Compulsive Addiction (Forbidden) | Healthy Engagement (Soul Kindred Standard) |
|---|---|
| User feels trapped by a streak counter | User feels empowered to return *or* pause without penalty |
| Guilt or anxiety when closing the app | Relief, clarity, and calm when closing the app |
| Infinite reward treadmills | Finite daily Spark cap (40/day) & explicit completion states |
| Exploiting lonely/distressed moments to convert | Strict 24-hour blackout on paywalls & rewards during distress |
| Replacing human relationships | Encouraging real-world connection and human help when needed |

---

## 2. The Seven Non-Negotiable Red Lines

Every PR, experiment, copy change, and RevenueCat paywall update MUST obey all seven red lines without exception.

### Red Line 1: Zero Crisis Exploitation (Safety Supremacy)
Ground truth: `convex/lib/safety.ts` (`detectSafetyConcern`, `SAFETY_REPLY`, `planCrisisSend`) and `src/components/help/GetHelpScreen.tsx` (988, 911, `findahelpline.com`).
- **Always Free, Always Unblocked:** Crisis detection, `SAFETY_REPLY`, and the **Get Help** screen are NEVER paywalled, NEVER gated behind Spark balances, and remain accessible even when a user has exceeded their daily chat quota (`planCrisisSend` → `"show-only"`).
- **Hard 24-Hour Blackout (`gamificationBlackoutUntil`):** Whenever `detectSafetyConcern(content).flagged === true`:
  1. `a server-owned, account-scoped suppression state (verify actual implementation before release)` is set to `Date.now() + 24 * 60 * 60 * 1000`.
  2. The crisis send NEVER awards Kindred Sparks, NEVER increments Days Together, and NEVER fires a celebration banner or haptic reward.
  3. **All paywalls, upgrade prompts, trial banners, and promotional modals are strictly suppressed for 24 hours.**
  4. **All optional retention/reminder push notifications are strictly suppressed for 48 hours.**
- **No Raw Crisis Text Logging:** Consistent with `convex/chat.ts` (which saves `SAFETY_USER_NOTE = "I reached out for support."` and only category flags), crisis text is never stored, embedded, or used for engagement analytics.

### Red Line 2: Zero Vulnerability-Targeted Monetization
- **Never** dynamically trigger paywalls, price increases, or "unlock deeper comfort" upsells based on negative mood logs (`sad`, `anxious`, `panic`, `numb` with intensity `>= 8`).
- **Never** run A/B pricing experiments that charge higher prices to emotionally vulnerable or high-distress cohorts.
- Pricing is uniform per region/storefront and transparent.

### Red Line 3: Zero Punitive Streaks or "Pay to Save" Coercion
- `totalDaysTogether` **never resets to zero**.
- No paid Grace Days or streak repairs; optional streak and free Rest Mode never require a purchase; emergency microtransactions are forbidden (`"Pay $0.99 right now to save your 47-day streak!"` is strictly banned).
- **Rest Mode** is permanently free for all users and takes two taps to enable.

### Red Line 4: Zero Randomized Paid Loot, Gacha, or Artificial Scarcity
- Retire the legacy `LOOT_TABLE` randomizer in `src/state/store.ts`.
- All Boutique items are deterministic with full preview-before-unlock.
- No countdown clocks, no fake urgency (`"Only 12 minutes left!"`), no slot-machine mechanics.

### Red Line 5: Zero Guilt Copy or Notification Spam
- **Frequency Cap:** Maximum **1 optional gentle check-in notification per day** (off by default until the user explicitly opts in and chooses their preferred time window).
- **Quiet Hours:** Respect OS Do Not Disturb + in-app Quiet Hours (`app/(drawer)/settings.tsx`, default `21:00–08:00` local time).
- **Auto-Throttle on Non-Response:** If a user ignores 3 consecutive reminder notifications without opening the app, automatically back off to 1/week; after 2 ignored weekly nudges, stop sending reminders completely until the user returns voluntarily.
- **Forbidden Copy vs. Approved Copy:**

| Forbidden (Manipulative / Guilt-Based) | Approved (Calm / Autonomy-Respecting) |
|---|---|
| *"Your companion is lonely without you 😢"* | *"Whenever you want a quiet minute today, your sanctuary is open."* |
| *"Don't lose your 12-day streak! Check in before midnight!"* | *"A gentle check-in is waiting if today feels right for one."* |
| *"You missed yesterday's gift forever!"* | *"Today's reflection card is ready whenever you are."* |
| *"Upgrade now or lose all your journal memories!"* | *"Your entries and privacy controls remain yours. Optional extra worlds or voice may be available later."* |

### Red Line 6: Zero Parasocial Lock-In or Human Replacement
- Soul Kindred is explicitly positioned as an **AI wellness companion**, never a human partner, licensed therapist, or exclusive emotional lifeline.
- **Natural Off-Ramps:** Reaching the 40-Spark daily cap displays a gentle completion cue encouraging real-world presence.
- **No Romantic Exclusivity Hooks:** Never award Sparks or milestones for "telling the companion you love them," "choosing the companion over friends," or marathon late-night sessions (`> 60 min` continuous late-night chat triggers a gentle *"It's getting late — want to pause and rest?"* cue rather than bonus points).

### Red Line 7: Zero Social Comparison & Zero Surveillance Telemetry
- **No Leaderboards:** No public rankings, no friend streak comparisons, no "Top 1% Soul Kindred Users."
- **Strict Privacy Parity With Sentry (`app/_layout.tsx`):**
  - Never record session replays, view hierarchies, or screenshots.
  - Never send journal text, chat text, mood notes, or Clerk PII to analytics/crash tools.
  - Analytics events for gamification/monetization log **only** anonymized event types and coarse metadata (e.g., `{ event: "boutique_unlock", itemType: "sanctuary_scene", tier: "free" }`), never raw emotional content.
- **18+ Adult Boundary (`src/constants/age.ts`):** Gamification and monetization flows require `adultConfirmed === true`. Under-18 users are blocked at onboarding before any engagement loop begins.

---

## 3. Protecting Intrinsic Motivation (Anti-Overjustification)

Psychology research shows external rewards can crowd out intrinsic enjoyment if rewards feel controlling or overly prominent:

1. **Informational, Not Controlling:** Frame Days Together and Passport Stamps as quiet mirrors of self-care (*"You paused for yourself 7 times"*), never as obligations (*"Complete 3 tasks to earn coins!"*).
2. **Low Visual Noise During Reflection:** Hide Spark counters and progress rings inside the active Chat thread, Burn Worries screen, and Breathing overlay so the user stays immersed in the actual practice.
3. **Calm Completion Points:** Cap routine Sparks at 40/day so users experience a peaceful "done for today" moment rather than an endless grind.
4. **Reward Rest:** Taking a mindful break is a valid, free option. Do not invent a milestone or grant for Rest Mode.

---

## 4. Mandatory Pre-Ship Ethical Review Checklist

Before merging any PR that touches progression, rewards, notifications, paywalls, or RevenueCat offerings, the author and reviewer MUST verify:

- [ ] **Crisis Blackout Verified:** Automated test confirms this feature stays silent/unblocked during a 24-hour crisis blackout (`gamificationBlackoutUntil`).
- [ ] **Off-Ramp Exists:** Can the user skip, hide, pause, or ignore this mechanic without losing prior progress or being shamed?
- [ ] **Zero Pay-to-Win Emotional Care:** Does this gate safety, crisis help, data export, account deletion, or core wellness, Creator, Cabin, memory controls, or private journal access? (Must be NO.)
- [ ] **Zero Guilt / Urgency Copy:** Have all strings been checked against the Forbidden Copy table?
- [ ] **Zero PII Leakage:** Do all analytics/Sentry/log lines exclude user text, mood content, and PII?
- [ ] **Family Test:** *"Would I feel genuinely good about a vulnerable friend or family member experiencing this exact screen?"*

## 5. Growth-specific gates (Roadmap §7)

- A first three-minute moment is an invitation, not a deadline or conversion funnel. Worry Fire is optional and ephemeral, never used for marketing or a rating request. Make all core tools and privacy controls available even if an AI provider fails or Plus is cancelled.
- Ask for explicit permission before the first transfer of personal data to third-party AI or voice processors; name those processors and explain purpose. No AI transfer if declined. Memory off by default. In-app report/flag on each AI reply with deliberate, minimized reporting and no automatic sensitive upload.
- Only user-initiated Focus Cards with duration, approved visual and small wordmark. No names, user identifiers, private records, distress or mood data. No screenshots/replays in telemetry.
- Review prompts after optional positive Day 7/focus/milestone moments only; never after distress, Worry Fire, errors or on open; never offer Sparks or compensation. Trial reminders are neutral day-five date/price/cancel notices for opted-in users or in-app, never promotional during distress.
- Keep store copy adult, openly AI, platonic and non-clinical; no invented features or outcome guarantees. Verify current store requirements and get owner approval before publishing or inviting testers.
- Treat blackout and prompt suppression as required acceptance tests, not assurances already proven by code.
