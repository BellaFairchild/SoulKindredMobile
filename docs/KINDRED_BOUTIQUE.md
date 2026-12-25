# Kindred Boutique — SoulKindred

> Aligned with [ROADMAP.md](../ROADMAP.md) (§6–7) and [AGENTS.md](../AGENTS.md), Dec 18, 2026; integration update Dec 24, 2026. Current code is the implementation contract; future ideas require verification and approval.

See the [Keepsakes, Rewards & Cozy Pets plan](KEEPSAKES_REWARDS_AND_COZY_PETS.md) for the owner-approved Hearthside asset collection, free optional starter pet direction, and phased asset creation. This does not change the live catalog or reward rules.

## Current canonical catalog
Read `BOUTIQUE_CATALOG`, destination/keepsake definitions in `convex/lib/journeys.ts` and `redeemBoutiqueItem` / `toggleEquipItem` in `convex/journeys.ts`. The actual wallet, ledger and `boutiqueInventory` own the price and equip state. Do not import Ready Player Me/prototype catalog or trust device-supplied URLs, balances, ownership or prices. Aurora uses its active routes; no fifth bottom tab.

### Existing catalog and physical integration

| Canonical ID | Category | Earned Sparks | Planned visual / availability |
|---|---|---:|---|
| `lantern_amber` | room_decor | 30 | Amber Hearth Lantern — first physical equip candidate |
| `tea_kettle_clay` | room_decor | 40 | Clay Matcha Kettle — future table model |
| `knit_throw_sage` | companion_style | 50 | Sage Knit Throw — Hearthside chair |
| `firefly_jar` | sanctuary_ambient | 60 | Twilight Firefly Jar — calm or still/off |
| `rain_chime_copper` | sanctuary_ambient | 75 | Copper Rain Chime — silent unless chosen |
| `stargazer_scarf` | companion_style | 90 | Stargazer Scarf — only after rig/fit validation |

These are existing code prices, not new approvals. The four ritual Keepsakes use distinct server-owned grant IDs and aren't Boutique purchases. The six approved Hearthside designs comprise four Keepsakes plus Lantern and Throw. Models/approved preview files are privately maintained; the native `BoutiquePropAnchors` currently renders marker spheres at equipped anchor positions. Replace one marker with a real model and matching accessible still before expanding. Do not let a user unlock an unready asset with a misleading preview; preserve any existing ownership, show honest availability, and retain the still/error path. No public raw model files or private URLs.

Current equipment is one item per category, not multi-slot placement. Keep it until a separately reviewed, additive fixed-slot design/migration preserves owned items, at most one item per compatible slot, and no duplicate charges. Evaluate a server-authorized idempotent desired equip state instead of retrying a blind toggle. Review redemption event replay: bind the prior ledger event to the same activity and item before accepting replay; reject mismatches and verify concurrent spends. No arbitrary price, ownership or balance from client.

## Growing Cabin and small install
Basic Cabin and Creator stay free. Gradually unlock visually distinct deterministic cabin decor, room variations or sound choices using earned Sparks; preview all items before unlock, preserve permanent ownership across signout/downgrade, no randomized loot, artificial scarcity, expiry or progress repair. Future Plus rotation and optional cosmetic packs need owner-approved sandbox and economics, with owned-item fallback. Larger worlds are later; ship one optimized Cabin initially, validated versioned downloadable assets with a static poster and cached offline fallback. See [asset rights](3D_ASSET_LICENSES.md) and roadmap budgets.

## Ambient soundscape
**Soft Ember Glow** is the approved reference: soft fire, faint window rain, no wave-like wash or sharp pops. Original or verified licensed recordings, local/cached seamless loops, no recurring AI voice cost. Free gentle Cabin ambience; additional cosmetic sounds can be optional earned or future Plus extras. Start silent, allow master/layer gain, fade on start/stop (not each loop), pause/release on exit/background/sign-out/interruption. No microphone. Preview before redemption. For real-device acceptance test quiet levels, seamless loop, interruption, background battery, reduced motion/static mode and silence. Approval of a preview is not evidence of loop integration.

## Verification
Use [Sparks](KINDRED_SPARKS_ECONOMY.md), [rewards QA](REWARDS_TEST_PLAN.md) and actual Journey tests. Confirm atomic server pricing, duplicate redemption, balance isolation, permanent inventory, entitlement fallback, and account deletion. Catalog names/prices are implementation data, not license to create products or charge money. Add preview-to-model parity, owned-only rendering, missing download/static fallback, insufficient balance, mismatched-event replay, idempotent equip, placement compatibility, cross-account cache clearing and distress suppression to the device/automated gates. Pets are a separate optional presence preference/ownership proposal, not another AI companion or a purchased requirement.
