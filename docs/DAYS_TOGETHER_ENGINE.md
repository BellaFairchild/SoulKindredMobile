# Days Together Engine — Soul Kindred

> **Scope:** Technical and behavioral specification for the non-punitive Days Together counter, optional Rhythm Momentum indicator, Grace Days, Rest Mode, timezone handling, and anti-tampering logic.
> **Related Docs:** [GAMIFICATION_STRATEGY.md](./GAMIFICATION_STRATEGY.md) · [KINDRED_SPARKS_ECONOMY.md](./KINDRED_SPARKS_ECONOMY.md) · [MILESTONES_AND_REWARDS.md](./MILESTONES_AND_REWARDS.md) · [ETHICAL_ENGAGEMENT.md](./ETHICAL_ENGAGEMENT.md) · [REWARDS_TEST_PLAN.md](./REWARDS_TEST_PLAN.md)

---

## 1. Design Philosophy: Presence Over Perfection

Most consumer apps use a binary streak counter where missing a single day resets progress to `0`. In an emotional wellness app, a hard streak reset punishes a user on the exact days they are exhausted, traveling, grieving, or taking a healthy break from screens.

Soul Kindred splits time-based recognition into **two distinct concepts**:

1. **Days Together (`totalDaysTogether`) — Primary, Permanent, Never Resets:**
   - The total number of distinct local calendar days on which the user shared at least one meaningful moment in Soul Kindred.
   - Displayed prominently on Home, Insights, and the Journey Passport (`"42 Days Together"`).
   - **Invariant:** Monotonically non-decreasing. Never resets to zero, even after a 6-month break.

2. **Rhythm Momentum (`currentRhythmDays`) — Secondary, Optional, Forgiving:**
   - Tracks recent consecutive local days for users who enjoy light routine visibility.
   - Protected automatically by **Grace Days** and pausable anytime via **Rest Mode**.
   - Can be completely hidden in Settings (`showRhythmIndicator: false`) without affecting `totalDaysTogether`, Milestones, or Sparks.

---

## 2. Qualifying Touchpoints

A local calendar day (`YYYY-MM-DD`) becomes credited once per day when any **one** of the following server-verified actions succeeds:

| Action Source | Convex Entry Point | Qualification Rule | Exclusions |
|---|---|---|---|
| **Mood Check-in** | `reflections.logMood` | Valid `emotion` + `intensity` (1–10) saved | None |
| **Journal / Gratitude Entry** | `reflections.createEntry` | Trimmed text length `>= 20` characters OR at least 1 non-empty gratitude item (`>= 5` chars) | Whitespace-only or trivial `"."` spam |
| **Companion Chat** | `chat.sendMessage` | Successful non-crisis user+assistant exchange saved (`saved === true && !safety`) | **Crisis-flagged sends NEVER credit gamification** |
| **Wellness Tool Session** | `tools.completeSession` | Completed session (`breathe`, `tap`, `burn`, `scan`) with verified duration `>= 30s` (or completed text/audio burn ritual) | Aborted `< 30s` opens |
| **Daily Keepsake Check-in** | `keepsakes.acknowledgeDaily` | Explicit tap on daily reflection prompt / check-in card | Passive app launch alone does **not** qualify |

> **Why passive app launch does not qualify:** Crediting mere app opens encourages mindless tap-and-close behavior (metric gaming) rather than genuine grounding.

---

## 3. Timezone & Day Boundary Specification

### 3.1 User Timezone Storage
- Stored on `user_progression.timezone` as a valid IANA timezone identifier (e.g., `"America/Edmonton"`, `"America/New_York"`, `"Europe/London"`).
- Initialized from device locale (`Intl.DateTimeFormat().resolvedOptions().timeZone`) on first authenticated sync; falls back to `"UTC"` if invalid.
- Users may update timezone implicitly when traveling (see §3.3 anti-tampering rules).

### 3.2 The 4:00 AM Local Day Boundary ("Waking Day")
Many wellness reflections happen between midnight and 2:30 AM. A strict `00:00` cutoff causes artificial anxiety ("I need to check in before midnight!").

**Canonical Formula:**
```ts
export const DAY_BOUNDARY_HOUR = 4; // 04:00 local time

/**
 * Computes the Soul Kindred logical day key (YYYY-MM-DD) for a UTC timestamp
 * in the user's IANA timezone, treating 00:00–03:59 local time as the prior day.
 */
export function computeLogicalDayKey(utcMs: number, timeZone: string): string {
  // Shift timestamp back by 4 hours before formatting in target IANA zone.
  // Using Intl.DateTimeFormat('en-CA', { timeZone }) handles DST transitions cleanly.
  const shifted = new Date(utcMs - DAY_BOUNDARY_HOUR * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(shifted); // "YYYY-MM-DD"
}
```

**Examples (`America/Edmonton`, MST/MDT):**
- `2026-12-16 01:45 AM local` → shifted back 4h → `2026-12-15 21:45` → Day Key = `"2026-12-15"`.
- `2026-12-16 04:01 AM local` → shifted back 4h → `2026-12-16 00:01` → Day Key = `"2026-12-16"`.
- **DST Spring-Forward / Fall-Back:** Because `Intl.DateTimeFormat` resolves the IANA zone rule for `shifted`, DST shifts of ±1 hour never skip or duplicate a calendar date.

### 3.3 Timezone Travel & Clock-Spoofing Protection
To prevent users from farming multiple Days Together in a single real day by flipping device timezones across the International Date Line:
1. **Server Clock Only:** `utcMs` is ALWAYS `Date.now()` on the Convex server—never a client timestamp.
2. **Minimum Real-Time Spacing:** A new `logicalDayKey` can only be credited if:
   - `logicalDayKey > lastCreditedDayKey` (strictly forward lexicographically — prevents backward timezone farming), **AND**
   - `nowUtcMs - lastCreditedUtcMs >= 14 * 60 * 60 * 1000` (14-hour real-time floor between distinct day credits, accommodating legitimate eastbound flights across 10 timezones while blocking rapid timezone cycling).
3. **Timezone Change Rate Limit:** `user_progression.timezone` can be updated at most once every 12 hours unless explicitly reset by support.

---

## 4. Rhythm Momentum, Grace Days & Rest Mode

### 4.1 Automatic Grace Days
Grace Days silently bridge missed days in `currentRhythmDays` without asking the user to watch an ad, pay money, or feel guilty.

| Tier | Starting Grace Days | Earn Rate | Maximum Bank |
|---|---|---|---|
| **Free (`free`)** | 2 | +1 Grace Day per 7 distinct Days Together | 3 |
| **Soul Plus (`soul_plus`)** | 2 | +1 Grace Day per 7 distinct Days Together **+ 2 Bonus Grace Days on monthly billing renewal** | 5 |

**Gap Evaluation Algorithm** (runs server-side on next qualifying action):
Let `gapDays = calendarDaysBetween(lastCreditedDayKey, todayKey) - 1`.
- `gapDays === 0`: Consecutive day! `currentRhythmDays += 1`.
- `gapDays > 0` and **Rest Mode was active** covering the gap: `currentRhythmDays` is **preserved** unchanged (`+1` for today), `restMode` automatically ends with a warm `"Welcome back whenever you're ready"` banner.
- `gapDays > 0` and `graceDaysAvailable >= gapDays`: Automatically consume `gapDays` Grace Days; `currentRhythmDays += 1`. Show calm, non-alarmist note: *"Life happens — a Grace Day held your rhythm while you were away."*
- `gapDays > 0` and `graceDaysAvailable < gapDays`: Consume 0 Grace Days (never waste partial Grace Days when a gap cannot be bridged!). `currentRhythmDays` gently resets to `1` (today), while `longestRhythmDays` and `totalDaysTogether` remain **100% intact**. Messaging focuses exclusively on `totalDaysTogether` (*"Welcome back — Day 43 together."*).

### 4.2 Rest Mode (Graceful Disengagement)
Users can toggle **Rest Mode** from Settings or Insights at any time:
- **Effect:** Pauses `currentRhythmDays` decay, mutes all optional reminder notifications, and hides rhythm badges on Home.
- **Duration:** Open-ended (or optional user-chosen return date, e.g., 3 days / 1 week / until I'm back).
- **Cost:** **Always free** on both Free and Soul Plus. Never gated behind a subscription.
- **Re-entry:** Next qualifying touchpoint smoothly resumes tracking with zero guilt copy.

---

## 5. Weekly Mindful Rhythm Bonus

To reinforce sustainable weekly habits (3+ days/week) rather than obsessive daily perfection:
- ISO-style local week key: `YYYY-Www` (Monday–Sunday derived from `logicalDayKey`).
- When a user logs their **3rd distinct `logicalDayKey`** within the same local week, Convex automatically grants **+30 Kindred Sparks** via idempotency key `weekly_rhythm:${userId}:${weekKey}`.
- Capped at once per local week.

---

## 6. Convex Data Model

```ts
// Added to convex/schema.ts
user_progression: defineTable({
  userId: v.string(), // clerkId (unique per user)
  timezone: v.string(), // IANA timezone, e.g. "America/Edmonton"
  timezoneUpdatedAt: v.number(),

  // Primary metric (monotonic, never resets)
  totalDaysTogether: v.number(),
  lastCreditedDayKey: v.optional(v.string()), // "YYYY-MM-DD"
  lastCreditedUtcMs: v.optional(v.number()),

  // Secondary optional rhythm metric
  currentRhythmDays: v.number(),
  longestRhythmDays: v.number(),
  graceDaysAvailable: v.number(),
  showRhythmIndicator: v.boolean(), // default true; user toggleable

  // Rest Mode
  restModeActive: v.boolean(),
  restModeStartedAt: v.optional(v.number()),

  // Economy & Chapter caches (authoritatively maintained by internal mutations)
  sparkBalance: v.number(),
  lifetimeSparksEarned: v.number(),
  currentChapter: v.number(), // 1..5

  // Ethical safety blackout
  gamificationBlackoutUntil: v.optional(v.number()), // UTC ms; set to now + 24h on crisis flag

  updatedAt: v.number(),
}).index("by_userId", ["userId"]),

days_together_log: defineTable({
  userId: v.string(), // clerkId
  dayKey: v.string(), // "YYYY-MM-DD" (4 AM local boundary)
  weekKey: v.string(), // "YYYY-Www"
  firstActionType: v.string(), // "mood" | "journal" | "chat" | "tool" | "keepsake"
  actionsCompleted: v.array(v.string()), // distinct faucet types completed that day
  sparksEarnedToday: v.number(), // routine Sparks earned today (max 55)
  graceDaysUsedBeforeToday: v.number(),
  creditedAtUtcMs: v.number(),
})
  .index("by_userId_dayKey", ["userId", "dayKey"])
  .index("by_userId_weekKey", ["userId", "weekKey"]),
```

---

## 7. Server Execution Flow (`internal.progression.recordQualifyingAction`)

```text
Caller Mutation/Action (mood / journal / chat / tool / keepsake)
  │
  ├─ 1. Verify Clerk auth & ownership (already enforced by caller)
  ├─ 2. If action was crisis-flagged:
  │      → Set user_progression.gamificationBlackoutUntil = now + 24h
  │      → RETURN immediately (no day credit, no Sparks, no milestone toast)
  ├─ 3. Compute dayKey = computeLogicalDayKey(now, progression.timezone)
  ├─ 4. Check days_together_log (by_userId_dayKey):
  │      ├─ If row exists: append actionType if new; award faucet Sparks up to 55/day cap
  │      └─ If no row:
  │           ├─ Check monotonic forward dayKey & 14h UTC floor
  │           ├─ Insert days_together_log row
  │           ├─ Increment totalDaysTogether += 1
  │           ├─ Evaluate gapDays / Rest Mode / Grace Days → update currentRhythmDays
  │           ├─ Every 7 totalDaysTogether → +1 Grace Day (up to tier cap)
  │           ├─ Award faucet Sparks + check Weekly Rhythm (3rd day in weekKey → +30 Sparks)
  │           └─ Evaluate Milestones & Chapter advancement (internal.milestones.evaluate)
  └─ 5. Return quiet ProgressionDelta payload (suppressed if now < gamificationBlackoutUntil)
```

---

## 8. Client UI Surface Mapping

| Screen | File | Display |
|---|---|---|
| **Home** | `app/(drawer)/(tabs)/index.tsx` | Replace flame `streak` pill with warm Days Together emblem (`✨ 14` or `14 Days`). Tapping opens Journey Passport. |
| **Insights** | `app/(drawer)/(tabs)/insights.tsx` | Replace `"Day Streak"` card with `"Days Together"` + subtle `"Rhythm & Grace"` subtitle (hidden if `showRhythmIndicator === false`). |
| **Journal** | `app/(drawer)/(tabs)/journal.tsx` | Replace `"Streak: N Days 🔥"` badge with calm `"Day N Together"` pill. |
| **Settings** | `app/(drawer)/settings.tsx` | Add **Mindful Rhythm** section: toggle `Show Rhythm Counter` and toggle `Rest Mode`. |
