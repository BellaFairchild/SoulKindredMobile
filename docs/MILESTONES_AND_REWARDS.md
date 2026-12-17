# Milestones and Rewards — Soul Kindred

> **Scope:** Complete catalog of Companionship Chapters, milestone categories, trigger definitions, deterministic rewards, and server-side evaluation architecture.
> **Related Docs:** [GAMIFICATION_STRATEGY.md](./GAMIFICATION_STRATEGY.md) · [DAYS_TOGETHER_ENGINE.md](./DAYS_TOGETHER_ENGINE.md) · [KINDRED_SPARKS_ECONOMY.md](./KINDRED_SPARKS_ECONOMY.md) · [JOURNEY_PASSPORT.md](./JOURNEY_PASSPORT.md) · [KINDRED_BOUTIQUE.md](./KINDRED_BOUTIQUE.md) · [REWARDS_TEST_PLAN.md](./REWARDS_TEST_PLAN.md)

---

## 1. Replacing the XP Grind With Meaningful Chapters

The early prototype in `src/state/store.ts` computed `level = Math.floor(Math.sqrt(resonance / 100)) + 1`. Infinite numeric levels encourage grinding without narrative meaning.

Soul Kindred replaces numeric levels with **5 Companionship Chapters** driven by `totalDaysTogether` and breadth of reflective practice, paired with **24 curated Milestones** across 4 life-aligned categories. Every milestone awards:
1. A permanent **Journey Passport Stamp** (with date earned),
2. A one-time **Kindred Sparks** bonus, and
3. For anchor milestones, an **Exclusive Keepsake Reward** (cannot be purchased—only experienced).

---

## 2. The Five Companionship Chapters

| Chapter | Title | Unlock Condition | Chapter Keepsake Reward | Narrative Theme |
|---|---|---|---|---|
| **Chapter 1** | **Arrival** | Onboarding completed (`onboardingComplete === true`) | Passport Stamp: *First Lantern* + **50 Welcome Sparks** | Stepping into a calm, judgment-free sanctuary. |
| **Chapter 2** | **Grounding** | `7 Days Together` + at least 1 Mood & 1 Journal/Tool | Exclusive Passport Cover: *Aurora Linen* + **+75 Sparks** | Discovering small daily anchors for your nervous system. |
| **Chapter 3** | **Clarity** | `30 Days Together` + `10 Reflections` (journals or moods) | Exclusive Sanctuary Scene: *Moonlit Lake Dock* + **+150 Sparks** | Recognizing emotional patterns with self-compassion. |
| **Chapter 4** | **Resilience** | `100 Days Together` + `3 Wellness Tools` tried | Exclusive Avatar Aura Frame: *Golden Solstice* + **+300 Sparks** | Carrying steadiness through both bright and heavy seasons. |
| **Chapter 5** | **Horizon** | `365 Days Together` | Exclusive Sanctuary Scene: *Celestial Observatory* + **+500 Sparks** | A full year of honoring your inner world. |

> **Finite Completion Feel:** Reaching Chapter 5 displays a dignified *Full Orbit Complete* crest in the Journey Passport. Annual anniversaries after Day 365 unlock quiet *Annual Orbit* stamps (Year 2, Year 3...) without forcing endless level inflation.

---

## 3. Milestone Catalog (V1 Launch Set)

### 3.1 Days Together Milestones (`category: "presence"`)

| Milestone ID | Display Title | Trigger Condition | Sparks | Stamp / Exclusive Unlock |
|---|---|---|---|---|
| `days_1` | First Light | `totalDaysTogether >= 1` | +25 | Stamp: *Dawn Spark* |
| `days_3` | Quiet Rhythm | `totalDaysTogether >= 3` | +35 | Stamp: *Three Moons* |
| `days_7` | First Week Together | `totalDaysTogether >= 7` | +75 | Stamp: *Lantern Circle* (advances Ch. 2 if criteria met) |
| `days_14` | Steady Ground | `totalDaysTogether >= 14` | +100 | Stamp: *Rooted Pine* |
| `days_30` | One Full Moon | `totalDaysTogether >= 30` | +150 | Stamp: *Lunar Tide* + Exclusive Scene *Moonlit Lake Dock* |
| `days_60` | Deepening Trust | `totalDaysTogether >= 60` | +200 | Stamp: *Still Waters* |
| `days_100` | Centennial Flame | `totalDaysTogether >= 100` | +300 | Stamp: *Hearth Star* + Exclusive Aura *Golden Solstice* |
| `days_180` | Half-Year Compass | `totalDaysTogether >= 180` | +350 | Stamp: *Equinox Compass* |
| `days_365` | Full Orbit | `totalDaysTogether >= 365` | +500 | Stamp: *Celestial Ring* + Exclusive Scene *Celestial Observatory* |

### 3.2 Reflection & Emotional Awareness (`category: "reflection"`)

| Milestone ID | Display Title | Trigger Condition | Sparks | Stamp |
|---|---|---|---|---|
| `mood_first` | Naming the Weather | `totalMoodsLogged >= 1` | +25 | Stamp: *First Compass* |
| `mood_10` | Emotional Weatherwatcher | `totalMoodsLogged >= 10` | +60 | Stamp: *Aurora Wave* |
| `mood_30` | Rhythm Keeper | `totalMoodsLogged >= 30` | +120 | Stamp: *Harmonic Tide* |
| `journal_first` | First Page | `totalJournalsSaved >= 1` | +25 | Stamp: *Open Ink* |
| `journal_10` | Keeper of Pages | `totalJournalsSaved >= 10` | +75 | Stamp: *Bound Folio* |
| `journal_30` | Living Archive | `totalJournalsSaved >= 30` | +150 | Stamp: *Velvet Quill* |
| `gratitude_10` | Collector of Light | `totalGratitudeItems >= 10` | +50 | Stamp: *Sunbeam Jar* |

### 3.3 Wellness Toolbox (`category: "grounding"`)

| Milestone ID | Display Title | Trigger Condition | Sparks | Stamp |
|---|---|---|---|---|
| `tool_breathe_first` | First Deep Exhale | `breatheSessions >= 1` | +25 | Stamp: *Calm Wind* |
| `tool_burn_first` | Ashes to Air | `burnSessions >= 1` | +25 | Stamp: *Ember Feather* |
| `tool_10` | Nervous System Ally | `totalToolSessions >= 10` | +80 | Stamp: *Quiet Anchor* |
| `tool_explorer` | Sanctuary Explorer | Completed `>= 2` distinct tool types (Free-reachable via Breathe + Text Burn!) | +60 | Stamp: *Four Elements* |

> **Free-Tier Equity Check:** Notice `tool_explorer` requires `>= 2` distinct tool types (`breathe` + text `burn`), both of which are 100% free! Free users can complete every milestone category without hitting a paywall.

### 3.4 Companion & Sanctuary Expression (`category: "companion"`)

| Milestone ID | Display Title | Trigger Condition | Sparks | Stamp |
|---|---|---|---|---|
| `companion_named` | Kindred Introduction | Custom companion name saved in onboarding/settings | +25 | Stamp: *Warm Handshake* |
| `chat_10_sessions` | Honest Conversations | `>= 10` distinct non-crisis chat days | +75 | Stamp: *Fireside Cup* |
| `boutique_first` | Making It Yours | Unlocked & equipped first item from Kindred Boutique | +30 | Stamp: *Sanctuary Key* |
| `rest_mode_honored` | Permission to Pause | Returned after using Rest Mode at least once | +25 | Stamp: *Gentle Cloud* |

> **Why `rest_mode_honored` matters:** Rewarding a user for *taking a healthy break and coming back* directly signals Soul Kindred's anti-addiction ethic.

---

## 4. Daily Reflection Keepsakes (Replacing Random `LOOT_TABLE`)

The prototype's `claimDailyDrop()` picked randomly from 5 Unsplash stickers/memes and showed `"UNLOCK TO SAVE"` behind a paywall lock for Free users (`DailyDropOverlay.tsx`).

**Target Evolution (`lunchbox_drops` → Daily Reflection Keepsake):**
- **Deterministic Daily Curated Card:** Every calendar day (`lunchbox_drops.by_date`) offers one curated reflective prompt, affirmation, or serene artwork keepsake—never randomized gambling odds.
- **Always Free to Keep:** Both Free and Soul Plus users can save their Daily Reflection Keepsake to their Vault / Passport Keepsake Shelf.
- **No Loss Anxiety:** Unclaimed past daily keepsakes are never framed as "missed forever"; users simply enjoy today's card when they visit.

---

## 5. Server-Side Schema & Evaluation Engine

### 5.1 Convex Schema

```ts
user_milestones: defineTable({
  userId: v.string(), // clerkId
  milestoneId: v.string(), // e.g., "days_7", "journal_first"
  category: v.string(), // "presence" | "reflection" | "grounding" | "companion"
  unlockedAt: v.number(), // UTC ms
  sparksAwarded: v.number(),
  exclusiveItemId: v.optional(v.string()), // auto-granted to user_inventory if present
  celebratedAt: v.optional(v.number()), // null until client acknowledges calm banner
})
  .index("by_userId", ["userId"])
  .index("by_userId_milestoneId", ["userId", "milestoneId"]),

user_activity_counters: defineTable({
  userId: v.string(), // clerkId
  totalMoodsLogged: v.number(),
  totalJournalsSaved: v.number(),
  totalGratitudeItems: v.number(),
  totalNonCrisisChatDays: v.number(),
  breatheSessions: v.number(),
  burnSessions: v.number(),
  tapSessions: v.number(),
  scanSessions: v.number(),
  boutiqueItemsUnlocked: v.number(),
  restModeReturns: v.number(),
  updatedAt: v.number(),
}).index("by_userId", ["userId"]),
```

### 5.2 Atomic Evaluation Rules (`internal.milestones.evaluateForUser`)
1. Triggered synchronously inside the same Convex mutation (or chained internal mutation) after `user_activity_counters` or `user_progression` updates.
2. Evaluates only the category relevant to the triggering action (O(1) table reads, bounded to <= 9 checks).
3. For each newly satisfied `milestoneId`:
   - Re-checks `user_milestones.withIndex("by_userId_milestoneId", ...)` for strict idempotency.
   - Inserts `user_milestones` row (`celebratedAt: undefined`).
   - Credits `sparksAwarded` via `internal.sparks.credit` with `idempotencyKey = "milestone:${userId}:${milestoneId}"`.
   - If `exclusiveItemId` is defined, inserts into `user_inventory` idempotently (`source: "milestone"`).
   - Recomputes `user_progression.currentChapter` (`1..5`).
4. **Crisis Blackout Check:** If `now < gamificationBlackoutUntil`, milestones that were legitimately crossed are **still silently recorded** in the database (so progress is never lost), but `celebratedAt` delivery to the client is deferred until after the 24-hour blackout expires.

---

## 6. Celebration UX Rules

- **Calm, Never Loud:** Soft aurora glow card with gentle haptic (`Haptics.NotificationFeedbackType.Success`), concise 2-line reflection message, and `"View in Passport"` / `"Continue"` buttons.
- **No Popups Mid-Chat:** Never overlay a milestone modal while the user is actively typing or reading an emotional chat message; display a quiet dismissible banner after returning to Home/Insights/Passport or after a natural conversation pause.
- **Batching:** If multiple milestones unlock in one action (e.g., `days_7` + Chapter 2), collapse into a single unified celebration sheet rather than stacked modals.
