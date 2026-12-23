# Kindred Boutique — SoulKindred

> Aligned with [ROADMAP.md](../ROADMAP.md) (§6–7) and [AGENTS.md](../AGENTS.md), Dec 18, 2026. Current code is the implementation contract; future ideas require verification and approval.

See the [Keepsakes, Rewards & Cozy Pets plan](KEEPSAKES_REWARDS_AND_COZY_PETS.md) for the owner-approved Hearthside asset collection, free optional starter pet direction, and phased asset creation. This does not change the live catalog or reward rules.

## Current canonical catalog
Read `BOUTIQUE_CATALOG`, destination/keepsake definitions in `convex/lib/journeys.ts` and `redeemBoutiqueItem` / `toggleEquipItem` in `convex/journeys.ts`. The actual wallet, ledger and `boutiqueInventory` own the price and equip state. Do not import Ready Player Me/prototype catalog or trust device-supplied URLs, balances, ownership or prices. Aurora uses its active routes; no fifth bottom tab.

## Growing Cabin and small install
Basic Cabin and Creator stay free. Gradually unlock visually distinct deterministic cabin decor, room variations or sound choices using earned Sparks; preview all items before unlock, preserve permanent ownership across signout/downgrade, no randomized loot, artificial scarcity, expiry or progress repair. Future Plus rotation and optional cosmetic packs need owner-approved sandbox and economics, with owned-item fallback. Larger worlds are later; ship one optimized Cabin initially, validated versioned downloadable assets with a static poster and cached offline fallback. See [asset rights](3D_ASSET_LICENSES.md) and roadmap budgets.

## Ambient soundscape
**Soft Ember Glow** is the approved reference: soft fire, faint window rain, no wave-like wash or sharp pops. Original or verified licensed recordings, local/cached seamless loops, no recurring AI voice cost. Free gentle Cabin ambience; additional cosmetic sounds can be optional earned or future Plus extras. Start silent, allow master/layer gain, fade on start/stop (not each loop), pause/release on exit/background/sign-out/interruption. No microphone. Preview before redemption. For real-device acceptance test quiet levels, seamless loop, interruption, background battery, reduced motion/static mode and silence. Approval of a preview is not evidence of loop integration.

## Verification
Use [Sparks](KINDRED_SPARKS_ECONOMY.md), [rewards QA](REWARDS_TEST_PLAN.md) and actual Journey tests. Confirm atomic server pricing, duplicate redemption, balance isolation, permanent inventory, entitlement fallback, and account deletion. Catalog names/prices are implementation data, not license to create products or charge money.
