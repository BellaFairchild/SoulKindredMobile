# Gamification Strategy — Soul Kindred

> **Scope:** Master architectural and product context for Soul Kindred's non-punitive engagement, progression, and rewards system.
> **Audience:** Product, Engineering (Expo/React Native + Convex), Design, and QA.
> **Related Docs:** [DAYS_TOGETHER_ENGINE.md](./DAYS_TOGETHER_ENGINE.md) · [KINDRED_SPARKS_ECONOMY.md](./KINDRED_SPARKS_ECONOMY.md) · [MILESTONES_AND_REWARDS.md](./MILESTONES_AND_REWARDS.md) · [JOURNEY_PASSPORT.md](./JOURNEY_PASSPORT.md) · [KINDRED_BOUTIQUE.md](./KINDRED_BOUTIQUE.md) · [ETHICAL_ENGAGEMENT.md](./ETHICAL_ENGAGEMENT.md) · [ENTITLEMENTS_AND_USAGE.md](./ENTITLEMENTS_AND_USAGE.md)

---

## 1. Strategic Thesis

Soul Kindred is an **adults-only (18+) emotional and spiritual wellness AI companion** built on Expo (React Native), Clerk, and Convex. People arrive when they want a calm space to reflect, regulate their nervous system, journal, and talk with a consistent companion—not to grind a mobile game.

Traditional gamification (punitive streaks, infinite XP treadmills, randomized loot boxes, public leaderboards, FOMO countdowns) actively harms wellness apps:
- **Guilt destroys retention:** Breaking a hard daily streak creates shame and triggers churn.
- **Overjustification crowds out intrinsic value:** Turning self-reflection into point farming degrades authenticity.
- **Vulnerability + dark patterns = harm:** Pressuring emotionally distressed users with scarcity or pay-to-save mechanics violates user trust and safety.

Soul Kindred's gamification system exists to **mirror genuine self-care back to the user**—making quiet consistency visible, celebrating emotional milestones, and enabling personal expression in the user's digital sanctuary.

---

## 2. System Pillars

| Pillar | What It Replaces (Legacy Prototype) | Purpose | Source of Truth |
|---|---|---|---|
| **Days Together** | Punitive `streak` counter in `src/state/store.ts` | Cumulative, never-resetting count of meaningful days shared, plus an optional calm Rhythm indicator with automatic Grace Days and Rest Mode. | [DAYS_TOGETHER_ENGINE.md](./DAYS_TOGETHER_ENGINE.md) |
| **Kindred Sparks** | Client-side `essence` integer | Single transparent, earned soft currency with a daily mindful cap (55 Sparks/day) to reward presence without inducing grind. | [KINDRED_SPARKS_ECONOMY.md](./KINDRED_SPARKS_ECONOMY.md) |
| **Milestones & Chapters** | Abstract `resonance` / `sqrt` level curve | Five finite-feel Companionship Chapters and categorized milestones celebrating real reflection habits. | [MILESTONES_AND_REWARDS.md](./MILESTONES_AND_REWARDS.md) |
| **Journey Passport** | Disconnected Vault / Insights cards | Tactile digital keepsake book holding earned Passport Stamps, Chapter progress, and Daily Reflection Keepsakes. | [JOURNEY_PASSPORT.md](./JOURNEY_PASSPORT.md) |
| **Kindred Boutique** | Locked placeholder `scenes.tsx` & random `LOOT_TABLE` | Deterministic, non-gacha sanctuary shop for Environments, Avatar Cosmetics, Journal Themes, Passport Covers, and Ambient Soundscapes. | [KINDRED_BOUTIQUE.md](./KINDRED_BOUTIQUE.md) |
| **Ethical Guardrails** | Ad-hoc UI rules | Non-negotiable red lines including 24-hour crisis blackouts, zero pay-to-win emotional support, and zero guilt notifications. | [ETHICAL_ENGAGEMENT.md](./ETHICAL_ENGAGEMENT.md) |

---

## 3. Core Engagement Loops

### 3.1 Session Loop (2–5 Minutes)
```text
[Internal Trigger: stress, curiosity, quiet evening]
        │
        ▼
[Meaningful Action: Chat turn, Mood log, Journal/Gratitude, Breathe/Burn/Tap/Scan]
        │
        ▼
[Intrinsic Value First: Companion empathy, nervous-system calm, saved reflection]
        │
        ▼
[Quiet Informational Feedback: Day credited (+1 Day Together), subtle Sparks toast, Stamp if milestone hit]
        │
        ▼
[Optional Investment: Customize Sanctuary Scene or review Journey Passport]
        │
        ▼
[Natural Stopping Point: Daily Sparks cap reached → "Everything else today is just for you."]
```

### 3.2 Cadence Hierarchy

| Loop Cadence | Mechanic | Healthy Design Rule |
|---|---|---|
| **Session** | Mood check-in, journal save, wellness tool completion, or 2+ turn companion chat | Never interrupt an active emotional conversation with reward modals; surface quiet inline confirmation only after natural completion. |
| **Daily** | First qualifying touchpoint increments `totalDaysTogether`; routine Spark faucets cap at **55 Sparks/day** | Day boundary sits at **4:00 AM user local time** so late-night reflections never cause midnight panic. |
| **Weekly** | **Weekly Rhythm Bonus (+30 Sparks)** for engaging on **3+ distinct days** in a local Mon–Sun week | Rewards sustainable life-friendly cadence rather than compulsive 7/7 perfection. |
| **Long-Term (Chapters)** | **5 Companionship Chapters** (*Arrival → Grounding → Clarity → Resilience → Horizon*) + Milestone Stamps | Finite chapter completion creates pride and closure rather than an endless treadmill. |

---

## 4. Migration From Legacy Prototype State

The current client prototype (`src/state/store.ts`, `app/(drawer)/(tabs)/index.tsx`, `src/components/overlays/DailyDropOverlay.tsx`, `convex/schema.ts`) contains early placeholder mechanics that must be migrated cleanly to Convex-authoritative tables:

| Legacy Artifact | Current Behavior | Target Behavior |
|---|---|---|
| `useAppStore.streak` (hardcoded `3`) | Local Zustand counter, never persisted or timezone-aware | Replaced by Convex `user_progression.totalDaysTogether` + `currentRhythmDays` (`DAYS_TOGETHER_ENGINE.md`). |
| `useAppStore.resonance` / `level` | `floor(sqrt(resonance / 100)) + 1` XP formula | Replaced by Chapters (`1–5`) and server-verified `user_milestones` (`MILESTONES_AND_REWARDS.md`). |
| `useAppStore.essence` (hardcoded `50`) | Unused local number | Replaced by server-ledger **Kindred Sparks** (`spark_ledger` + `user_progression.sparkBalance`), seeded with **+50 welcome Sparks** on onboarding completion. |
| `useAppStore.claimDailyDrop()` & `LOOT_TABLE` | Random client-side loot drop; `DailyDropOverlay` shows `"UNLOCK TO SAVE"` lock for non-premium users | Replaced by deterministic **Daily Reflection Keepsake** (curated wisdom/affirmation card via `lunchbox_drops`, always free to save to Vault) + deterministic **Kindred Boutique** unlocks. |
| `convex/schema.ts` `rewards` & `lunchbox_drops` | Schema tables defined, not wired to progression | Evolved into `user_progression`, `days_together_log`, `spark_ledger`, `user_milestones`, `user_inventory`, and `boutique_catalog` (all scoped by `userId: clerkId` and purged on account deletion). |

---

## 5. Server-Authoritative Architecture Principles

Every gamification write follows Soul Kindred's security model (`convex/lib/auth.ts` and `docs/SERVICES_AND_KEYS.md`):

1. **Zero Client Trust:** The mobile app NEVER submits `"add 50 sparks"`, `"set daysTogether = 10"`, or `"unlock milestone X"`. The client submits domain actions (`reflections.logMood`, `reflections.createEntry`, `chat.sendMessage`, `tools.completeSession`, `boutique.purchaseItem`), and Convex `internalMutation` helpers compute and commit progression atomically.
2. **Strict Tenant Isolation:** Every progression query and mutation calls `requireClerkId(ctx)` / `requireUser(ctx)` and filters exclusively on `userId === identity.subject`.
3. **Strict Idempotency:** Every day credit (`userId:localDate`), Spark ledger entry (`idempotencyKey`), and milestone unlock (`by_userId_milestoneId`) is idempotent so network retries or double-taps never duplicate rewards.
4. **Safety Supremacy:** Crisis detection (`convex/lib/safety.ts`) runs **before** any progression hook. Flagged messages NEVER credit Sparks, NEVER advance milestones, and activate a **24-hour gamification & upsell quiet period** (`ETHICAL_ENGAGEMENT.md`).
5. **Complete Account Deletion:** `convex/account.ts` must purge every progression, ledger, passport, and inventory row belonging to the deleted `clerkId`.

---

## 6. Success Metrics & Anti-Metrics

### 6.1 Primary Health Metrics (Optimize These)
- **D7 / D30 / D90 Retention:** Sustained return without elevated uninstall or notification opt-out rates.
- **Weekly Mindful Days (3+ days/week cohort):** Share of active users engaging 3+ days/week organically.
- **Return-After-Absence Rate:** % of users who return after a 3–14 day gap (validates non-punitive Days Together + Rest Mode).
- **Boutique Customization Adoption:** % of D14 retained users who unlock & equip at least 1 Sanctuary Scene or theme using earned Sparks.
- **Intrinsic Action Ratio:** % of sessions continuing *after* the daily 55-Spark cap is reached (verifies users engage for reflection, not just points).

### 6.2 Guardrail Anti-Metrics (Must Stay Low / Trigger Rollback)
- **Notification Opt-Out Rate:** Must remain `< 15%` within 30 days of opt-in.
- **Minimum-Viable-Farming Spike:** Sudden rise in 1-word journal saves or rapid-fire empty mood toggles solely for Sparks.
- **Crisis-Adjacent Upsell / Toast Incidents:** Must be strictly **0** (hard invariant tested in CI).
- **App Store Review Sentiment on Pressure/Addiction:** Zero tolerance for user reports of "manipulative," "guilt-tripping," or "pay-to-keep streak."
