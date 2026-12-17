# Kindred Sparks Economy — Soul Kindred

> **Scope:** Economic design, earn/spend balance, daily mindful caps, double-entry ledger schema, anti-inflation safeguards, and server-side transaction rules for **Kindred Sparks**.
> **Related Docs:** [GAMIFICATION_STRATEGY.md](./GAMIFICATION_STRATEGY.md) · [DAYS_TOGETHER_ENGINE.md](./DAYS_TOGETHER_ENGINE.md) · [MILESTONES_AND_REWARDS.md](./MILESTONES_AND_REWARDS.md) · [KINDRED_BOUTIQUE.md](./KINDRED_BOUTIQUE.md) · [ENTITLEMENTS_AND_USAGE.md](./ENTITLEMENTS_AND_USAGE.md) · [ETHICAL_ENGAGEMENT.md](./ETHICAL_ENGAGEMENT.md)

---

## 1. Currency Identity & Rules

**Kindred Sparks** is Soul Kindred's single, calm soft currency (replacing the placeholder `essence` field in `src/state/store.ts`).

### Non-Negotiable Economy Principles
1. **Earned Through Presence, Not Money (Launch Policy):** Sparks are **not** sold in standalone IAP packs at launch. This eliminates virtual-currency price obfuscation, keeps Apple/Google wellness review clean, and prevents pay-to-progress dynamics.
2. **Cosmetic & Sanctuary Utility Only:** Sparks unlock Sanctuary Scenes, Avatar Cosmetics, Journal Themes, Passport Covers, and Ambient Soundscapes in the [Kindred Boutique](./KINDRED_BOUTIQUE.md). Sparks **never** buy extra AI chat messages, crisis support, or mental health features.
3. **Never Expire, Never Decay:** Earned Sparks stay on the user's account indefinitely (including if a Soul Plus member downgrades to Free).
4. **Daily Mindful Cap (Anti-Grind):** Routine daily faucets cap at **55 Sparks/day** so users experience a clear, healthy stopping point rather than compulsive farming.
5. **100% Free-Reachable Core Catalog:** Free users earn at the exact same **1.0x routine rate** as Soul Plus members; every Spark-priced Boutique item is comfortably attainable without paying.

---

## 2. Sources (Faucets)

### 2.1 Routine Daily Faucets (Capped at 55 Sparks / Logical Day)

| Faucet ID | Qualifying Action | Sparks | Daily Limit | Quality Gate |
|---|---|---|---|---|
| `daily_mood` | First mood check-in of the logical day | **+15** | 1 / day | Valid emotion + intensity saved via `reflections.logMood` |
| `daily_journal` | First journal or gratitude reflection of the logical day | **+20** | 1 / day | Text `>= 20` trimmed chars OR `>= 1` non-empty gratitude item (`>= 5` chars) |
| `daily_chat` | Meaningful companion conversation | **+10** | 1 / day | At least 2 non-crisis user turns saved in the logical day |
| `daily_tool` | Completed wellness tool session (`breathe`, `tap`, `burn`, `scan`) | **+10** | 1 / day | Duration `>= 30s` or completed Burn Worries ritual |
| **Daily Routine Cap** | **Sum of all routine faucets** | **55 max** | **Per logical day (4 AM local)** | Enforced atomically on `days_together_log.sparksEarnedToday` |

> **Completion State:** When `sparksEarnedToday === 55`, the subtle progress ring fills gently and displays: *"You've gathered today's Sparks — everything else today is just for you."*

### 2.2 Non-Routine Faucets (Exempt From 55/Day Routine Cap)

| Faucet ID | Trigger | Sparks | Cadence / Limit |
|---|---|---|---|
| `onboarding_welcome` | Completing onboarding (`users.completeOnboarding`) | **+50** | Once per account (Endowed Progress — aligns with legacy `essence: 50`) |
| `weekly_rhythm` | Reaching **3 distinct Days Together** in a local Mon–Sun week | **+30** | Max 1 / local week |
| `milestone_unlock` | Unlocking a Milestone or Chapter ([MILESTONES_AND_REWARDS.md](./MILESTONES_AND_REWARDS.md)) | **+25 to +500** | Strictly once per milestone ID |
| `plus_monthly_stipend` | Soul Plus `INITIAL_PURCHASE` or `RENEWAL` verified via RevenueCat webhook | **+150** | 1 / billing month (annual subscribers receive +150 every 30 days via Convex scheduled grant while active, or +150/month ledger schedule) |

> **Annual Subscriber Stipend Fairness:** Annual Soul Plus subscribers receive **+150 Sparks every 30 days** (12 × 150 = 1,800 Sparks/year) while entitlement `soul_plus` remains active, rather than a lump-sum 1,800 dump on Day 1 that would immediately drain the Boutique catalog and eliminate discovery pacing.

---

## 3. Sinks (Kindred Boutique Price Bands)

| Boutique Category | Typical Spark Price | Free User Time-to-Earn (4 days/wk, ~35 Sparks/active day) |
|---|---|---|
| **Passport Stamps (Boutique Keepsakes) & Stickers** | 40 – 80 Sparks | 1 – 2 active days |
| **Journal Themes & Vault Card Borders** | 100 – 180 Sparks | 3 – 5 active days |
| **Passport Covers & Ink Palettes** | 120 – 200 Sparks | ~1 week |
| **Avatar Cosmetics & Aura Frames** | 150 – 300 Sparks | 1 – 2 weeks |
| **Ambient Soundscapes** (Rain, Fireplace, Ocean, Crickets) | 180 – 250 Sparks | ~1.5 weeks |
| **Sanctuary Scenes** (Starry Night, Beach Bungalow, Zen Garden, Ancient Temple, etc.) | 350 – 600 Sparks | 2.5 – 4 weeks |

---

## 4. Economy Pacing & Equilibrium Model

### 4.1 Expected Monthly Spark Inflow by Archetype

| User Archetype | Active Days / Week | Routine Sparks / Mo | Weekly Bonus / Mo | Milestones (Mo 1 / Steady) | Plus Stipend | Total / Mo (Mo 1 → Steady) |
|---|---|---|---|---|---|---|
| **Light Free** | 2 days/wk (~9d/mo) | ~225 | 0–30 | +150 / +25 | 0 | **~390 → ~265 Sparks/mo** |
| **Core Free** | 4.5 days/wk (~19d/mo) | ~665 | +120 | +275 / +50 | 0 | **~1,060 → ~835 Sparks/mo** |
| **Engaged Free** | 6.5 days/wk (~28d/mo) | ~1,260 | +120 | +350 / +75 | 0 | **~1,730 → ~1,455 Sparks/mo** |
| **Core Soul Plus** | 5 days/wk (~22d/mo) | ~880 | +120 | +275 / +50 | +150 | **~1,425 → ~1,200 Sparks/mo** |

### 4.2 Inflation & Catalog Exhaustion Safeguards
1. **Catalog Depth Target:** Launch with **~6,500 Sparks** worth of deterministic Boutique items across all 5 categories, adding ~1,200–1,800 Sparks of new curated seasonal themes/scenes per quarter.
2. **No Sinks That Destroy Value:** Never introduce "maintenance fees," "item durability," or "pay Sparks to repair streak" sinks—those are coercive dark patterns.
3. **Overflow Graceful State (Elder Users):** Once a long-term user owns most items, excess Sparks remain visible without pressure; upcoming seasonal collections give organic sinks, and future optional "Gift a Affirmation Card" or "Sanctuary Seasonal Variants" provide gentle expression outlets.

---

## 5. Server-Authoritative Ledger Architecture (Convex)

Never store only a mutable `sparkBalance` number without an audit trail. Use an **append-only ledger** (`spark_ledger`) paired with a cached balance (`user_progression.sparkBalance`) updated inside the same ACID Convex mutation.

### 5.1 Convex Schema

```ts
spark_ledger: defineTable({
  userId: v.string(), // clerkId
  delta: v.number(), // positive integer for credit, negative integer for debit
  balanceAfter: v.number(), // snapshot after mutation (>= 0 invariant)
  reason: v.string(), // "onboarding_welcome" | "daily_mood" | "daily_journal" | "daily_chat" | "daily_tool" | "weekly_rhythm" | "milestone_unlock" | "plus_monthly_stipend" | "boutique_purchase" | "admin_adjustment"
  referenceId: v.optional(v.string()), // e.g., milestoneId, boutiqueItemId, revenueCatEventId
  idempotencyKey: v.string(), // globally unique per logical event
  createdAt: v.number(),
})
  .index("by_userId_createdAt", ["userId", "createdAt"])
  .index("by_idempotencyKey", ["idempotencyKey"]),
```

### 5.2 Atomic Credit & Debit Invariants

1. **Idempotency First:** Every credit or debit checks `spark_ledger.withIndex("by_idempotencyKey", ...)`. If a row exists, return `{ applied: false, balance: existing.balanceAfter }` without mutating anything.
2. **Non-Negative Balance Guarantee:** Debits (`delta < 0`) read `user_progression.sparkBalance` inside the same Convex mutation transaction (which is serializable per document in Convex). If `sparkBalance + delta < 0`, throw `ConvexError("Not enough Kindred Sparks yet.")`—never allow negative balances.
3. **Integer-Only Math:** All deltas are validated with `Number.isInteger(delta) && delta !== 0`.
4. **Internal-Only Writes:** `internal.sparks.credit` and `internal.sparks.debit` are `internalMutation` functions—unreachable from the mobile client.
5. **Crisis Suppression:** If `now < user_progression.gamificationBlackoutUntil` or the triggering message is crisis-flagged, `daily_chat` never credits Sparks, and UI Spark toasts are suppressed.
6. **Account Deletion:** `convex/account.ts` deletes all rows in `spark_ledger` where `userId === clerkId`.

---

## 6. Idempotency Key Conventions

| Event | `idempotencyKey` Format |
|---|---|
| Welcome Gift | `welcome:${userId}` |
| Daily Faucet | `faucet:${userId}:${dayKey}:${faucetId}` |
| Weekly Rhythm Bonus | `weekly:${userId}:${weekKey}` |
| Milestone Reward | `milestone:${userId}:${milestoneId}` |
| Plus Monthly Stipend | `stipend:${userId}:${billingPeriodKey}` (e.g., `2026-12` or RC `transactionId`) |
| Boutique Purchase | `purchase:${userId}:${itemId}` (single-ownership cosmetics) |
