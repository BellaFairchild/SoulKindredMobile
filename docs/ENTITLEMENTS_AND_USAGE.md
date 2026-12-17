# Entitlements and Usage — Soul Kindred

> **Scope:** Authoritative capability matrix, server-side quota enforcement, tier-aware rate limiting (evolving `convex/rateLimit.ts`), voice minute metering, downgrade preservation rules, and deletion purge scope.
> **Related Docs:** [MONETIZATION_STRATEGY.md](./MONETIZATION_STRATEGY.md) · [REVENUECAT_INTEGRATION.md](./REVENUECAT_INTEGRATION.md) · [UNIT_ECONOMICS.md](./UNIT_ECONOMICS.md) · [ETHICAL_ENGAGEMENT.md](./ETHICAL_ENGAGEMENT.md) · [KINDRED_BOUTIQUE.md](./KINDRED_BOUTIQUE.md)

---

## 1. Core Architectural Rule: Server-Authoritative Enforcement

The mobile app (`SubscriptionContext.isPremium`) is a **presentation hint only** (used to avoid showing lock icons or redundant paywalls). **Every metered, paid, or cost-bearing capability MUST be enforced inside Convex** using `requireClerkId(ctx)` and the user's server-side `subscriptions` record.

```text
Client UI (Optimistic UX)            Convex Server (Source of Truth)
─────────────────────────            ───────────────────────────────
SubscriptionContext.isPremium   ≠    resolveEffectiveTier(ctx, clerkId)
(Hides/shows upgrade badges)         (Reads subscriptions table + expiration check)
                                     (Enforces chat caps, memory depth, voice mins,
                                      audio burns, vault query window, Plus scenes)
```

### Effective Tier Resolution (`convex/lib/entitlements.ts`)
```ts
export type PlanTier = "free" | "soul_plus";

export async function resolveEffectiveTier(ctx: Ctx, userId: string): Promise<PlanTier> {
  const sub = await ctx.db
    .query("subscriptions")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .first();

  if (!sub) return "free";

  const now = Date.now();
  const activeStatuses = new Set(["active", "trialing", "canceled_active", "grace_period"]);
  if (!activeStatuses.has(sub.status)) return "free";

  const effectiveEnd =
    sub.status === "grace_period"
      ? (sub.gracePeriodEndMs ?? sub.currentPeriodEndMs ?? 0)
      : (sub.currentPeriodEndMs ?? Infinity);

  if (effectiveEnd < now) return "free";
  return sub.entitlements.includes("soul_plus") ? "soul_plus" : "free";
}
```

> **Fail-Safe Expiration:** Even if an `EXPIRATION` webhook is delayed, checking `effectiveEnd < now` ensures expired subscriptions cannot consume unbounded AI COGS indefinitely.

---

## 2. Canonical Entitlement & Usage Matrix

| Feature / Quota Key | `free` | `soul_plus` | Enforcement Location | Safety / Ethical Override |
|---|---|---|---|---|
| `chat_burst_per_minute` | **10 / min** | **10 / min** | `convex/rateLimit.ts` (server) | Crisis messages STILL return `SAFETY_REPLY` (`show-only`) even if over burst limit |
| `chat_messages_per_day` | **20 / day** | **150 / day** | `convex/rateLimit.ts` (server) | Crisis messages STILL return `SAFETY_REPLY` (`show-only`); never triggers paywall |
| `chat_max_chars` | **2,000 chars** | **4,000 chars** | `convex/chat.ts` (server) | Protects Anthropic input token budget |
| `memory_retrieval_top_k` | **3 memories** (last 30 days / max 15 stored active) | **6 memories** (full lifetime history) | `convex/chat.ts` & `convex/memories.ts` | Crisis messages are NEVER embedded or saved as memories |
| `journal_create_per_day` | **Unlimited** (soft anti-spam 50/day) | **Unlimited** (soft anti-spam 50/day) | `convex/reflections.ts` | Core text journaling is never paywalled |
| `mood_log_per_day` | **Unlimited** (soft anti-spam 30/day) | **Unlimited** (soft anti-spam 30/day) | `convex/reflections.ts` | Always free |
| `vault_history_days` | **30 days** viewable in-app | **Unlimited** searchable archive | `convex/reflections.ts` / `convex/vault.ts` | Older entries are NEVER deleted; full user data export is always free |
| `insights_rhythm_days` | **7 days** | **30 / 90 days** + Weekly Summary | `convex/insights.ts` | — |
| `tool_breathe` | **Unlimited** | **Unlimited** | Client + `convex/tools.ts` | Always free |
| `tool_burn_text` | **Unlimited** | **Unlimited** | Client + `convex/tools.ts` | Always free |
| `tool_burn_audio_per_day` | **1 / day** (max 30s) | **Unlimited** (max 180s) | `convex/rateLimit.ts` (migrated from client-only `useBurnLimit.ts`) | — |
| `tool_eft_tap` & `tool_body_scan` | Locked (previewable) | **Unlimited** | `convex/tools.ts` | — |
| `voice_minutes_per_month` *(Phase 2)* | **0** *(or 3 min one-time taste)* | **60 min / month** (+ optional top-up pack) | `convex/voice.ts` (server reservation) | Disabled while `VOICE_ENABLED = false` |
| `grace_days_cap` | **3** (earn 1 per 7 Days Together) | **5** (+2/mo on paid renewal) | `convex/progression.ts` | Days Together itself NEVER resets for anyone |
| `plus_monthly_sparks` | **0** | **+150 Sparks / paid month** | RevenueCat webhook → `internal.sparks.credit` | — |
| `boutique_plus_rotation` | Spark-unlockable | Instant access while active | `convex/boutique.ts` | Spark/Milestone items stay owned permanently |
| `crisis_help_and_988` | **Unlimited** | **Unlimited** | `convex/lib/safety.ts`, `GetHelpScreen.tsx` | **NEVER gated, NEVER rate-blocked from showing help** |
| `data_export_and_deletion` | **Unlimited** | **Unlimited** | `convex/account.ts` | **NEVER gated** (GDPR/CCPA/App Store requirement) |

---

## 3. Evolving `convex/rateLimit.ts` to Tier-Aware Usage Accounting

Currently, `convex/rateLimit.ts` enforces hardcoded windows (`minute: 10`, `day: 300`) identically for all users regardless of tier.

### 3.1 Target Usage Counters Schema (`usage_counters`)

Keep `rate_limits` for short sliding burst guards (`chat:minute`), and add `usage_counters` for clean, queryable daily/monthly tier allowances so the client can display calm remaining indicators without guessing:

```ts
usage_counters: defineTable({
  userId: v.string(), // clerkId
  metric: v.string(), // "chat_daily" | "audio_burn_daily" | "voice_minutes_monthly"
  periodKey: v.string(), // "YYYY-MM-DD" (4 AM local boundary) or "YYYY-MM" (billing/calendar month)
  used: v.number(),
  limitSnapshot: v.number(), // tier limit at time of write
  updatedAt: v.number(),
})
  .index("by_userId_metric_period", ["userId", "metric", "periodKey"])
  .index("by_userId", ["userId"]),
```

### 3.2 Execution Order Inside `convex/chat.ts`
1. Authenticate Clerk user (`identity.subject`) and verify `adultConfirmed === true`.
2. Validate trimmed message length against tier max (`2000` Free / `4000` Plus).
3. Verify conversation ownership (`recentMessagesIfOwner`).
4. Run `detectSafetyConcern(content)` **before** quota rejection blocks help.
5. Check burst limit (`10/min`) and daily quota (`20/day` Free or `150/day` Plus):
   - If **normal message** is over daily quota: throw typed `ConvexError({ code: "QUOTA_EXCEEDED", metric: "chat_daily", tier, resetAtMs })`.
   - If **crisis message** is over burst or daily quota: do **NOT** throw! Follow existing `planCrisisSend(true, false)` → return `{ text: SAFETY_REPLY, safety: true, saved: false }`.
6. Execute Anthropic Claude call (with tier-appropriate memory retrieval depth and prompt caching) and save exchange idempotently.

### 3.3 Voice Minute Metering (Phase 2 — Strict COGS Protection)
Because ElevenLabs TTS + STT costs ~\$0.12–\$0.18/min ([UNIT_ECONOMICS.md](./UNIT_ECONOMICS.md)), voice usage MUST NEVER run unmetered:
1. **Pre-Flight Check:** Before generating TTS audio or opening a voice turn, Convex verifies `voice_minutes_monthly` used + reserved `< allowance` (60 min/mo + any purchased voice top-up balance).
2. **Per-Turn Accounting:** Deduct exact audio duration rounded up to 6-second increments (`0.1 min`) based on server-measured audio bytes/duration, never trusting client-reported timers.
3. **Graceful Wind-Down:** At 55/60 minutes (5 minutes remaining), show a gentle inline notice; at 60/60, seamlessly switch the active conversation to **text mode** so the user's conversation is never abruptly terminated mid-thought.

---

## 4. Downgrade & Cancellation Data Preservation Rules

When a `soul_plus` user expires or downgrades to `free`:
1. **Zero Data Loss:** All journals, moods, conversations, memories, Days Together, Journey Passport stamps, and Kindred Sparks remain **100% preserved**.
2. **Vault Archive:** Entries older than 30 days remain stored intact in Convex; the UI shows a calm archive notice with two options: **Export My Data (Free)** or **Resume Soul Plus**.
3. **Permanent Cosmetics Kept:** Every Boutique item purchased with Kindred Sparks or unlocked via Milestones stays permanently owned and equippable.
4. **Plus-Rotation Cosmetics Fallback:** If the user currently has a non-owned `plusIncluded` Sanctuary Scene equipped, `resolveEquippedCosmetics` gracefully falls back to their last owned scene (or `scene_cabin`) without crashing or nagging.
5. **Grace Days Clamping:** Existing `graceDaysAvailable` is NEVER subtracted on downgrade; future automatic earnings simply respect the Free bank cap (3).

---

## 5. Client Entitlement Query (`api.entitlements.getMyEntitlements`)

Exposes a single reactive read for the mobile app:
```ts
type ClientEntitlementSnapshot = {
  tier: "free" | "soul_plus";
  status: "free" | "active" | "trialing" | "grace_period" | "canceled_active" | "expired";
  currentPeriodEndMs: number | null;
  willRenew: boolean;
  quotas: {
    chatDailyUsed: number;
    chatDailyLimit: number;
    audioBurnDailyUsed: number;
    audioBurnDailyLimit: number | null; // null = unlimited
    voiceMinutesMonthlyUsed: number;
    voiceMinutesMonthlyLimit: number;
  };
  paywallSuppressedUntilMs: number | null; // mirrors gamificationBlackoutUntil
};
```

---

## 6. Account Deletion Purge Scope (`convex/account.ts`)

When `api.account.requestDeletion` runs, the scheduled purge MUST delete all rows matching `userId === clerkId` across:
- Existing tables: `users`, `conversations`, `messages`, `memories`, `moods`, `journals`, `affirmations`, `rewards`, `vault_items`, `subscriptions`, `rate_limits`.
- Extended tables: `user_progression`, `days_together_log`, `spark_ledger`, `user_milestones`, `user_activity_counters`, `passport_stamp_notes`, `user_inventory`, `usage_counters`, `revenuecat_events`.
