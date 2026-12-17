# Kindred Boutique — Soul Kindred

> **Scope:** Catalog architecture, item categories, pricing, deterministic unlock rules, Ready Player Me & Living World integration, and Convex transaction design for the **Kindred Boutique**.
> **Related Docs:** [GAMIFICATION_STRATEGY.md](./GAMIFICATION_STRATEGY.md) · [KINDRED_SPARKS_ECONOMY.md](./KINDRED_SPARKS_ECONOMY.md) · [MILESTONES_AND_REWARDS.md](./MILESTONES_AND_REWARDS.md) · [JOURNEY_PASSPORT.md](./JOURNEY_PASSPORT.md) · [ENTITLEMENTS_AND_USAGE.md](./ENTITLEMENTS_AND_USAGE.md) · [ETHICAL_ENGAGEMENT.md](./ETHICAL_ENGAGEMENT.md)

---

## 1. Purpose & Aesthetic

The **Kindred Boutique** is Soul Kindred's serene, curated customization sanctuary where users spend earned **Kindred Sparks** (or equip milestone & Soul Plus keepsakes) to personalize their digital space and companion presentation.

### Unifying Existing Prototype Surfaces
Currently, cosmetic surfaces are fragmented across the codebase:
- `app/(drawer)/scenes.tsx` lists hardcoded scenes (`Backyard Firepit`, `Beach Bungalow`, `Camping`, `Cozy Cabin`, `Ancient Temple`, `Zen Garden`) without ownership or persistence.
- `src/utils/constants.ts` defines a second `SCENES` array (`campfire`, `dock`, `starry`, `patio`, `bonfire`, `pool`).
- `src/state/useSoulKindred.ts` defines `EnvironmentKey = "cabin" | "beach" | "patio" | "camping"`.
- `app/avatar/outfit.tsx` opens the Ready Player Me WebView creator (`soulkindred.readyplayer.me`) and stores `rpmAvatarId` / `rpmGlbUrl` only in ephemeral Zustand memory.

The **Kindred Boutique** establishes a **single canonical catalog** and **Convex-backed ownership/equip state** (`user_inventory` + `users.equippedCosmetics`) that feeds Home, Scenes, Chat backdrop, Journal, Passport, and Companion screens consistently.

---

## 2. Cosmetic Categories & Launch Catalog

Every item in the Boutique is **purely cosmetic or atmospheric**—never affecting emotional safety, AI intelligence quality, or wellness access.

### 2.1 Category Overview

| Category (`itemType`) | Where It Applies in App | Launch Items | Price Range (Sparks) |
|---|---|---|---|
| `sanctuary_scene` | Home backdrop (`app/(drawer)/(tabs)/index.tsx`) & Scenes gallery (`app/(drawer)/scenes.tsx`) | 10 scenes (2 default free, 6 Spark-earnable, 2 Milestone-exclusive) | 0 / 350–600 |
| `avatar_cosmetic` | Companion portrait Aura Frames & RPM style presets (`app/(drawer)/companion.tsx`, `app/avatar/outfit.tsx`) | 8 items (1 default, 6 Spark-earnable, 1 Milestone-exclusive) | 0 / 150–300 |
| `journal_theme` | Journal paper tint, reflection card glow & Vault accent (`journal.tsx`, `vault.tsx`) | 6 themes (1 default, 5 Spark-earnable) | 0 / 100–180 |
| `passport_cover` | Journey Passport cover & ink palette (`passport.tsx`) | 5 covers (1 default, 3 Spark-earnable, 1 Chapter 2 exclusive) | 0 / 120–200 |
| `ambient_sound` | Optional background sanctuary audio loops (static bundled/CDN loops — **$0 ElevenLabs COGS**) | 5 soundscapes (1 default, 4 Spark-earnable) | 0 / 180–250 |
| `passport_stamp` | Decorative keepsake stamps for Journey Passport | 8 stamps (Spark-earnable) | 40–80 |

### 2.2 Canonical Sanctuary Scene Catalog (Reconciling `scenes.tsx` + `constants.ts` + `useSoulKindred.ts`)

| `itemId` | Display Name | Acquisition Type | Spark Cost | Plus Benefit |
|---|---|---|---|---|
| `scene_cabin` | Cozy Cabin | `default` | 0 | Included for all |
| `scene_campfire` | Backyard Firepit | `default` | 0 | Included for all |
| `scene_beach_bungalow` | Beach Bungalow | `sparks` | 350 | Instant preview + included during Plus rotation |
| `scene_patio_evening` | Evening Patio | `sparks` | 350 | Included |
| `scene_forest_camp` | Pine Camping | `sparks` | 400 | Included |
| `scene_starry_night` | Starry Night Sky | `sparks` | 450 | Included |
| `scene_zen_garden` | Zen Garden (Animated) | `sparks` | 550 | Included |
| `scene_ancient_temple` | Ancient Temple (Animated) | `sparks` | 600 | Included |
| `scene_moonlit_dock` | Moonlit Lake Dock | `milestone` (`days_30`) | — (Earned only) | Earned via Day 30 |
| `scene_celestial_observatory` | Celestial Observatory | `milestone` (`days_365`) | — (Earned only) | Earned via Day 365 |

### 2.3 Ambient Soundscapes (Zero Voice API Cost)

| `itemId` | Display Name | Acquisition | Spark Cost |
|---|---|---|---|
| `ambient_silence` | Quiet Stillness | `default` | 0 |
| `ambient_forest_rain` | Forest Rain | `sparks` | 180 |
| `ambient_fireplace` | Hearth Crackle | `sparks` | 180 |
| `ambient_ocean_tide` | Night Ocean Tide | `sparks` | 220 |
| `ambient_crickets` | Summer Starlight | `sparks` | 250 |

> **Engineering Note:** Ambient soundscapes are short, seamless, locally bundled or CDN-cached `.m4a` loops played via `expo-audio` / `expo-av`. They NEVER invoke ElevenLabs or incur per-minute API costs.

---

## 3. Ethical Merchandising Rules

1. **Zero Gacha / Zero Randomization:** Every item shows its exact preview, description, and Spark price before unlocking. No mystery boxes, spin wheels, or drop-rate tables.
2. **Zero Artificial Scarcity:** No countdown clocks (`"Leaves in 03:14:22!"`), no flashing `"HOT!"` badges, no fake `"Was 800, now 400"` crossed-out anchor pricing.
3. **Full Preview Before Unlock:** Users can preview every Sanctuary Scene, Journal Theme, Passport Cover, and Ambient Soundscape (10-second audio sample) before spending a single Spark.
4. **Permanent Ownership:** Anything unlocked with Kindred Sparks or earned via Milestones remains permanently owned in `user_inventory` even if the user cancels Soul Plus.
5. **Plus Seasonal Rotation Transparency:** Items tagged `plusIncludedInRotation: true` are clearly labeled *"Included while Soul Plus is active — or unlock permanently with Sparks."* If a Plus subscription expires, any non-purchased Plus-rotation item gracefully falls back to the user's last permanently owned item without error dialogs.
6. **Phase 2 Optional Direct Keepsake Bundles:** If real-currency cosmetic bundles are introduced post-v1.0 via RevenueCat non-consumable IAPs (\$2.99–\$4.99), they must show real local currency directly (no Sparks-pack middleman) and never gate core functionality.

---

## 4. Convex Schema & Server-Authoritative Transactions

### 4.1 Schema Additions (`convex/schema.ts`)

```ts
// Static or CMS-managed catalog mirrored in Convex (read-only for clients)
boutique_catalog: defineTable({
  itemId: v.string(), // unique slug, e.g., "scene_zen_garden"
  itemType: v.string(), // "sanctuary_scene" | "avatar_cosmetic" | "journal_theme" | "passport_cover" | "ambient_sound" | "passport_stamp"
  title: v.string(),
  description: v.string(),
  acquisitionType: v.string(), // "default" | "sparks" | "milestone" | "plus_rotation"
  sparkCost: v.number(), // 0 for default/milestone
  milestoneId: v.optional(v.string()), // required milestone if acquisitionType === "milestone"
  plusIncluded: v.boolean(), // usable while soul_plus entitlement is active
  assetRef: v.string(), // bundled asset key or verified CDN URL
  sortOrder: v.number(),
  active: v.boolean(),
})
  .index("by_itemId", ["itemId"])
  .index("by_type_active", ["itemType", "active"]),

// User's permanently owned cosmetics
user_inventory: defineTable({
  userId: v.string(), // clerkId
  itemId: v.string(),
  itemType: v.string(),
  source: v.string(), // "default" | "boutique_sparks" | "milestone" | "iap_bundle"
  acquiredAt: v.number(),
})
  .index("by_userId", ["userId"])
  .index("by_userId_itemId", ["userId", "itemId"]),
```

And on `users`:
```ts
equippedCosmetics: v.optional(v.object({
  sanctuarySceneId: v.string(), // default "scene_cabin"
  avatarCosmeticId: v.optional(v.string()),
  journalThemeId: v.string(), // default "journal_aurora_dark"
  passportCoverId: v.string(), // default "cover_midnight_aurora"
  ambientSoundId: v.string(), // default "ambient_silence"
})),
```

### 4.2 Server Mutations & Queries

| Function | Type | Enforcement & Atomicity |
|---|---|---|
| `boutique.listCatalog` | `query` | Requires Clerk auth. Returns active catalog items annotated with `owned: boolean`, `accessibleViaPlus: boolean`, and `equipped: boolean`. |
| `boutique.purchaseItem` | `mutation` | Requires Clerk auth (`requireUser`). Single ACID Convex transaction: (1) fetches `boutique_catalog` by `itemId`, verifies `active && acquisitionType === "sparks"`; (2) checks `user_inventory` by `by_userId_itemId` — if already owned, returns `{ status: "already_owned" }` idempotently without charging; (3) checks `user_progression.sparkBalance >= item.sparkCost` (throws `ConvexError` if insufficient); (4) writes negative `spark_ledger` entry (`idempotencyKey = "purchase:${userId}:${itemId}"`) and decrements `sparkBalance`; (5) inserts `user_inventory` row; (6) increments `user_activity_counters.boutiqueItemsUnlocked` and evaluates `boutique_first` milestone! |
| `boutique.equipItem` | `mutation` | Requires Clerk auth. Verifies the user either owns `itemId` in `user_inventory`, OR `item.acquisitionType === "default"`, OR (`item.plusIncluded && userHasActivePlusEntitlement(ctx, userId)`). Patches `users.equippedCosmetics` for that `itemType`. |
| `boutique.saveRpmAvatar` | `mutation` | Requires Clerk auth. Validates `rpmAvatarId` format and `https://models.readyplayer.me/{id}.glb` allowlist (preventing arbitrary URL injection!) before persisting to `users.companion`. |

### 4.3 Security & Race-Condition Guarantees
- **Double-Tap Safety:** Because Convex mutations execute with serializable isolation and `spark_ledger` checks `idempotencyKey = "purchase:${userId}:${itemId}"` + `user_inventory` checks `by_userId_itemId`, two concurrent taps on the same item can **never** double-debit Sparks.
- **Parallel Spend Protection:** Two simultaneous purchases of *different* items totaling more than `sparkBalance` serialize on the single `user_progression` document in Convex; the second transaction retries against the updated balance and cleanly rejects with `"Not enough Kindred Sparks yet."`
- **URL Allowlisting:** Asset URLs in `boutique_catalog` are server-defined only. `saveRpmAvatar` enforces strict regex validation on Ready Player Me IDs (`^[a-fA-F0-9]{24}$` or RPM UUID) and never trusts client-supplied arbitrary hosts.
