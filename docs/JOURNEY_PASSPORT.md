# Journey Passport — Soul Kindred

> **Scope:** Product, UX, data contract, privacy, and screen architecture for the **Journey Passport**—Soul Kindred's tactile keepsake record of Days Together, Chapters, Passport Stamps, and curated reflection memories.
> **Related Docs:** [GAMIFICATION_STRATEGY.md](./GAMIFICATION_STRATEGY.md) · [DAYS_TOGETHER_ENGINE.md](./DAYS_TOGETHER_ENGINE.md) · [MILESTONES_AND_REWARDS.md](./MILESTONES_AND_REWARDS.md) · [KINDRED_BOUTIQUE.md](./KINDRED_BOUTIQUE.md) · [ETHICAL_ENGAGEMENT.md](./ETHICAL_ENGAGEMENT.md)

---

## 1. Concept & Emotional Purpose

Where standard apps display a stark "Achievements" grid or competitive profile page, Soul Kindred presents a **Journey Passport**—a calm, personal keepsake book that feels like holding a linen-bound travel journal of your inner life.

### Design Objectives
- **Reflective, Not Competitive:** Completely private to the signed-in user. No public profile URLs, no follower counts, no comparison against other users.
- **Tactile & Customizable:** Uses Soul Kindred's aurora glass aesthetic (`src/theme/colors.ts`: `#050A16`, `#26C7D9`, `#73F4FF`, `#C588FF`, `#4BE3B5`) and supports custom **Passport Covers** and **Ink Palettes** unlocked via the [Kindred Boutique](./KINDRED_BOUTIQUE.md) or Chapters.
- **Accruing Emotional Value:** Over weeks and months, the Passport becomes a meaningful visual proof of showing up for yourself—creating healthy intrinsic pride without guilt.

---

## 2. Information Architecture & Screen Layout

### 2.1 Navigation Entry Points
- **Route:** `app/(drawer)/passport.tsx` (accessible from the Drawer menu, from tapping the `Days Together` pill on Home `app/(drawer)/(tabs)/index.tsx`, and from a top banner on Insights `app/(drawer)/(tabs)/insights.tsx`).
- **Tab Structure Inside Passport (3 Clean Views):**
  1. **Overview (Cover & Chapters)**
  2. **Stamps (Milestone & Seasonal Stamp Book)**
  3. **Keepsakes (Daily Reflection Keepsakes & Curated Highlights)**

### 2.2 Section 1: Passport Cover & Companion Seal
- **Cover Visual:** Renders the user's equipped `passport_cover` cosmetic (default: *Midnight Aurora*; Chapter 2 unlock: *Aurora Linen*; Boutique options: *Forest Canvas*, *Starlit Velvet*, *Warm Terracotta*).
- **Header Identity:**
  - User's display name (`users.name`) & Companion's name (`users.companion.name`).
  - `"Journey Begun · Month Year"` (derived from `users.createdAt`).
  - Current Chapter Crest (`Chapter 1: Arrival` … `Chapter 5: Horizon`).
- **Primary Emblem:** Large, serene **`totalDaysTogether`** readout (*"42 Days Together"*), paired with a secondary subtle pill showing `sparkBalance` (tappable to enter Kindred Boutique) and optional `currentRhythmDays` + Grace Days badge (hidden automatically when `showRhythmIndicator === false` or `restModeActive === true`).
- **Rest Mode Banner (when active):** Quiet pill reading *"Rest Mode Active — Take all the time you need."* with a one-tap `"Resume"` or `"Keep Resting"` option.

### 2.3 Section 2: Chapter Timeline (Finite Progress)
Displays the 5 Chapters (*Arrival → Grounding → Clarity → Resilience → Horizon*) as a vertical constellation path:
- **Completed Chapters:** Soft glowing aurora seal + completion date + exclusive keepsake badge.
- **Current Chapter:** Endowed progress bar showing clear next step (e.g., *"5 of 7 Days Together toward Grounding"*).
- **Upcoming Chapters:** Subtle muted constellations—no locked padlocks, no upsell prompts, no urgency timers.

### 2.4 Section 3: Stamp Pages
Organized into 4 calm spreads matching [MILESTONES_AND_REWARDS.md](./MILESTONES_AND_REWARDS.md):
1. **Presence** (`days_1` … `days_365`)
2. **Reflection** (`mood_first` … `gratitude_10`)
3. **Grounding** (`tool_breathe_first` … `tool_explorer`)
4. **Companion & Sanctuary** (`companion_named` … `rest_mode_honored`)

Plus an optional **Boutique Keepsake Stamps** spread for decorative stamps acquired in the Kindred Boutique.

**Stamp Tile States:**
- **Earned:** Full-color vector SVG/illustrated stamp, slight organic tilt (`-3deg` to `+3deg`), date stamped (`"Dec 16, 2026"`). Tapping opens a detail sheet showing what earned it and an optional **private 1-line personal memory note** (max 140 chars, stored encrypted/isolated per `userId` in `passport_stamp_notes`—never shared, never sent to Sentry).
- **Unearned:** Soft translucent silhouette with clear, transparent criteria (*"Log 10 mood check-ins"*). Zero FOMO timers or `"Limited Time!"` badges.

### 2.5 Section 4: Keepsakes Shelf
Unifies the Daily Reflection Keepsakes (replacing the old `DailyDropOverlay` random drop) with pinned Vault highlights:
- Displays today's curated reflection card (always free to keep for both Free and Soul Plus).
- Displays a quiet gallery of saved keepsake cards; tapping `"Open Full Vault"` navigates to `app/(drawer)/vault.tsx`.

---

## 3. Optional Privacy-Safe Share Card

Users may optionally export a Milestone Postcard image (e.g., *"30 Days Together — Chapter 3: Clarity"*) using native share sheet (`Share` / `expo-sharing`):

### Hard Privacy Rules for Share Cards
- **Included ONLY:** Chosen artwork/cover theme, Milestone title, `totalDaysTogether` count (optional toggle to hide exact count), and Soul Kindred subtle wordmark.
- **NEVER Included:** Journal text, mood labels, emotional intensity charts, chat excerpts, companion memories, user email, Clerk ID, or safety flags.
- **Opt-In Only:** Never prompt `"Share your streak!"` immediately after a vulnerable reflection or during a crisis blackout.

---

## 4. Convex Data Contract

### 4.1 Optional Stamp Note Table

```ts
passport_stamp_notes: defineTable({
  userId: v.string(), // clerkId
  milestoneId: v.string(),
  note: v.string(), // max 140 chars, trimmed
  updatedAt: v.number(),
})
  .index("by_userId", ["userId"])
  .index("by_userId_milestoneId", ["userId", "milestoneId"]),
```

### 4.2 Queries & Mutations

| Function | Type | Auth & Ownership | Description |
|---|---|---|---|
| `passport.getOverview` | `query` | `requireClerkId(ctx)` | Returns `user_progression`, `user_milestones`, `user_activity_counters`, equipped `passport_cover`, and `passport_stamp_notes` for the signed-in user in a single reactive Convex subscription. |
| `passport.setStampNote` | `mutation` | `requireClerkId(ctx)` | Validates that `milestoneId` exists in `user_milestones` for `userId`, enforces `note.trim().length <= 140`, upserts `passport_stamp_notes`. |
| `passport.acknowledgeCelebrations` | `mutation` | `requireClerkId(ctx)` | Marks uncelebrated `user_milestones` (`celebratedAt === undefined`) with `Date.now()` once the user views/dismisses the calm celebration banner. |

---

## 5. Accessibility & Small-Phone Fit

Following Soul Kindred's readability standards (established in commit `b7e827c`):
- **Minimum font size:** `12px` for dates/labels, `14px+` for descriptions.
- **Touch targets:** All stamp tiles and tabs `>= 48x48dp`.
- **Contrast:** Light mode (`theme.mode === 'light'`) and Dark mode (`#050A16` / `#0F172A`) both meet WCAG AA contrast (`>= 4.5:1` for text).
- **Screen Readers:** Every stamp tile exposes `accessibilityLabel="{Title}, earned on {Date}"` or `"{Title}, not yet earned, {Criteria}"`.
- **Bottom Scroll Clearance:** Uses `tabBarScrollPadding(insets.bottom)` so bottom cards never hide behind the floating navigation bar.
- **Reduced Motion:** Respects `AccessibilityInfo.isReduceMotionEnabled()`—disables stamp-ink spring animations when enabled.
