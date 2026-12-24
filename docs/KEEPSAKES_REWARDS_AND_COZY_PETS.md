# Keepsakes, Rewards & Cozy Pets — SoulKindred

> Owner-approved design direction (Dec 22, 2026). This plan preserves the Android-first beta gates in [ROADMAP.md](../ROADMAP.md). Approved concepts are not evidence of implemented assets or features; individual final previews and device checks remain required.

**My recommendation: build a Growing Sanctuary collection.** Every small object tells a story about time spent in a sanctuary. Keepsakes are earned from meaningful moments. Sparks unlock décor and companion accessories you can choose. Cozy pets bring a little life to the room, without becoming another thing users have to look after.

This is an asset design and development proposal. Nothing below introduces a new paid product or changes the app's working rewards.

## 1. The four Keepsakes already in the app's reward system

Create beautiful little 3D versions of the existing collectibles rather than inventing a second reward system.

| Keepsake | Earned through | Physical asset and placement |
|---|---|---|
| Warm Hearth Ember | First completed Worry Fire ritual | Tiny amber ember under a glass dome on a stone hearth shelf |
| Smooth Lake Pebble | First completed Reflection Lake pebble toss | Smooth slate-blue stone with a silver vein, on a cedar shelf |
| Pressed Fern Leaf | First completed Serenity Garden ritual | Fern pressed in a small warm wooden frame |
| Quiet Starlight Bell | Resting Room ritual or eligible Quiet Together session | Small silver moon-shaped bell with indigo ribbon, displayed silently |

The existing reward records and their unlock rules stay as they are: `warm_ember_ash`, `smooth_lake_pebble`, `pressed_fern_leaf` and `soft_starlight_bell`. Amber Hearth Lantern (`lantern_amber`, 30 Sparks) and Sage Knit Throw (`knit_throw_sage`, 50 Sparks) are Boutique décor, not additional ritual rewards. The six Hearthside concept briefs are approved for visual development; final asset approvals and mobile integration are separate. A user can privately view each one in their Keepsake cabinet or Journey Passport. No requirement to disclose feelings or finish an activity.

## 2. Kindred Boutique: choose the little things that make a room your own

Start with the six items the current app already knows. These Spark prices are already in the code, not new price recommendations.
- **Amber Hearth Lantern (30 Sparks):** brass lantern with warm amber glass, fitting the Cabin and Moonflower Nook.
- **Clay Matcha Kettle (40):** handmade clay kettle and steam-free still version.
- **Sage Knit Throw (50):** moss-green blanket with soft woven detail; first fit to the chair.
- **Twilight Firefly Jar (60):** tiny glass jar with warm, wandering points of light; still/off option.
- **Copper Rain Chime (75):** muted copper garden chime; no sound until chosen.
- **Stargazer Scarf (90):** indigo scarf with stitched little silver stars; defer the wearable version until the avatar rig is ready.

**Next décor collection** (new ideas, prices not decided):
- Cabin: plaid cushion, leather-bound book, tea mug, little bonsai in a terracotta pot, wooden photo frame with app-approved art, woven pet basket.
- Rainlight Study: botanical desk lamp, stack of journals, pen holder, carved wooden pencil tray, tiny succulent, cozy footrest.
- Moonflower Nook: moonflower planter, woven porch basket, knitted swing quilt, lantern.
- Reflection Lake: travel mug, driftwood sculpture, carved wooden duck, small picnic blanket.
- Beach Bungalow: shell display, woven beach hat, sea-glass planter.
- Lake Cabin: canoe miniature, knitted throw, vintage lake postcard.

Preview the actual 3D object and its still picture before choosing it. The current system equips one item per category. For a future Growing Cabin, introduce a handful of fixed places (hearth shelf, table, chair, windowsill, pet bed) so multiple owned items can coexist without a full room-building game.

## 3. Cozy Pets: a signature feature

The approved feature name is **Cozy Pets**. Pets are optional little residents of the sanctuary, not a second AI companion and not a pet-care simulation.

| Pet idea | Personality and place | First animation |
|---|---|---|
| Ember, ginger tabby | Curl up by the hearth on a round rug | Slow breathing, occasional stretch |
| Gizmo, fawn French Bulldog | Relax in the approved sploot pose with hind legs stretched out | Gentle breathing, blink, little ear twitch |
| Willow, lop-eared rabbit | Snuggle next to the Moonflower swing | Quiet nose twitch, loaf pose |
| Scout, golden retriever | Relax at the end of the lake dock | Sit or lie down, occasional tail movement |
| Fern, forest squirrel (future concept only) | Visit the garden from a distance | Brief sit, tiny paw movement |
| Pip, blue-and-green parrot | Curious, confident, playful and a little sassy; supervise Rainlight Study from the window | Cheeky head tilt, feather fluff; no squawking or sounds by default |

**Approved first two pets:** Ember the sleeping ginger tabby (first) and a French Bulldog (Frenchie, second). A cat curled by the hearth immediately tells the cozy Cabin story and can work with a nearly motionless pose. Avoid moving around the room, jumping on the furniture, or having complex reactions in the first version.

**Approved: a free, optional starter pet**, without payment or a daily streak. Later, earn cosmetic pet accessories such as a basket, blanket, bandana, or collar (proposed earned-Spark items). New pet species could be unlocked with a clear, deterministic earned milestone or Spark price once the first pet works. Never put all pets behind a subscription.

Pets do not get hungry, sick, sad, or lonely when the app is closed. No feeding timers, streaks, pet-loss warnings, or reminders that guilt someone into returning. No reward bonuses for petting over and over. Choose, name, show/hide or change pets freely from owned options. Only one active pet initially. A still image works in low-power or reduced-motion mode.

## 4. The milestones become tangible memories

The existing Days Together rewards count lifetime days, not an unbroken streak. These are suggested physical interpretations of existing milestones, not new reward thresholds.
- Day 1, A New Beginning: a tiny welcome key in a keepsake box.
- Day 3: a gentle ambience option after a Cabin sound is approved and tested; core calming sound remains free.
- Day 7: first cabin postcard.
- Day 14: little cedar-framed Cabin detail.
- Day 30: printed sunset postcard from Reflection Lake.
- Day 60: scene variation artwork.
- Day 90: a small commemorative shelf collection.
- Day 180: a seasonal theme palette.
- Day 365: an anniversary book or lantern engraving.

Let the room grow slowly without saying that users have to check in every day. Regular Sparks already have a 40-per-day cap; never increase it, sell Sparks, use random loot, or take away earned items. No reward popups during crisis or distress. Core wellness, privacy and Get Help stay free.

## 5. What I would create first

**Collection A – Hearthside: six assets**
1. Warm Hearth Ember
2. Smooth Lake Pebble
3. Pressed Fern Leaf
4. Quiet Starlight Bell
5. Amber Hearth Lantern
6. Sage Knit Throw

The six Hearthside models and five Kindred Critters (Ember, Gizmo, Willow, Scout, Pip) have now been created as textured mobile GLBs and rendered for preview; they are not implemented in the app. The models are stored privately, with only approved still previews and documentation eligible for public GitHub. Final Hearthside review and real-device compatibility remain pending. Then give Ember the tabby a plain resting rug. Start with preview art, not a fully animated creature. This gives us a coherent little collection that is emotionally meaningful, visually recognizable, and affordable to build.

**Collection B – Cozy Pets and Cabin furnishings:** cat (first), French Bulldog (second), pet basket, clay kettle, tea mug, journal stack and cushion.

**Collection C – Sanctuary chapters:** per-world décor, seasonal colors, curated optional collections, companion clothing and other pet species later. No expiring earned items.

## 6. How to build and test this without slowing the beta
- Do concept previews first in the approved semi-realistic stylized 3D look: carved wood, tactile fabric, natural stone, warm amber light against cool violet-blue. Keep adult proportions for the Kindred, visual scale and anchor points consistent between rooms.
- For each approved object make one clean transparent store thumbnail, a preview in its sanctuary, an editable Blender file, a baked-lighting GLB (small 3D file), a still-image fallback and rights/source record.
- Suggested early budgets: aim for roughly 1 MB or less per simple object, 1–2 MB per pet, and ~1–3k triangles for a prop or ≤6k for a pet prototype. These are design targets, not permission to exceed the app’s combined limit of 50k visible triangles and 60 draw calls. Measure on a midrange Android. Warm lighting can be baked rather than adding expensive light sources.
- Build the Cabin and first meaningful Journey only after the existing Android baseline is proven. Then make one real Keepsake appear, save it to the correct user's collection, reopen the app and verify it stays there. Confirm a user cannot redeem an item twice or spend someone else's Sparks. Keep the static image path usable and avoid bundling dozens of new assets.
- Add the single pet prototype only after the Cabin and avatar fit the performance budget; verify it can be hidden, stays quiet on exit/lock and does not affect chat, help or saved progress. Clothing needs the avatar's body and poses verified first.
- No additional worlds, pets or paid packs blocking the first private Android beta. Treat later catalog expansion as a separate decision.

## Approved decisions and remaining choices
- [x] Feature name: Cozy Pets.
- [x] First two pets: ginger tabby cat and Frenchie.
- [x] Hearthside visual collection: all six assets approved.
- [x] Keepsake display: carved cedar shelf on the Cabin wall near the hearth.
- [x] First pet: free optional starter, with no payment or streak required. Accessory unlock details remain proposed.

**Existing project references:** [Roadmap](../ROADMAP.md), [canonical Keepsake and Boutique catalog](../convex/lib/journeys.ts), [Milestones](MILESTONES_AND_REWARDS.md), [Kindred Boutique rules](KINDRED_BOUTIQUE.md).

### Hearthside asset 01 — Warm Hearth Ember

**Concept brief:** A tiny softly glowing amber ember beneath a clear glass dome on a small natural wood base. Semi-realistic stylized 3D, tactile materials, warm amber light, no flames or smoke. Display on the approved carved cedar shelf near the Cabin hearth. Earned through the first completed Worry Fire ritual.
- [x] Review concept artwork.
- [ ] Approve final visual design.
- [x] Create optimized Meshy/Blender GLB and actual rendered preview, stored privately.\n- [ ] Complete Android fallback, placement and performance testing.
