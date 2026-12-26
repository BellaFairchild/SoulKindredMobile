# Keepsakes, Rewards, Kindred Avatars & Cozy Pets — SoulKindred

> Owner-approved design direction (Dec 22, 2026). This plan preserves the Android-first beta gates in [ROADMAP.md](../ROADMAP.md). Approved concepts are not evidence of implemented assets or features; individual final previews and device checks remain required. Updated Dec 24, 2026 for the v4.1 integration workstream.

**Proposed umbrella name: Growing Sanctuary.** Every small object tells a story about time spent in a sanctuary. Keepsakes are earned from meaningful moments. Sparks unlock décor and companion accessories you can choose. Cozy pets bring a little life to the room, without becoming another thing users have to look after.

This is an asset design and development proposal. Nothing below introduces a new paid product or changes the app's working rewards.

## 1. The four Keepsakes already in the app's reward system

Create beautiful little 3D versions of the existing collectibles rather than inventing a second reward system.

| Keepsake | Earned through | Physical asset and placement |
|---|---|---|
| Warm Hearth Ember | First completed Worry Fire ritual | Tiny amber ember beneath a glass dome on a carved wooden base, displayed on the approved cedar shelf |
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

### Prepared pet model inventory (private, not implemented)

| Pet | Mobile size (reported) | Triangles (reported) | Rollout |
|---|---:|---:|---|
| Ember, ginger tabby | 1.87 MB | 5,440 | First, free optional static starter |
| Gizmo, fawn French Bulldog | 1.31 MB | 2,804 | Second, revised sploot; free/earned unlock policy open |
| Willow, lop-eared rabbit | 1.74 MB | 5,360 | Later, scene compatibility |
| Scout, golden retriever | 1.69 MB | 6,908 | Later; above provisional 6k triangles |
| Pip, blue-green parrot | 1.89 MB | 6,644 | Later; above provisional 6k, integrated perch placement |

Source: preview-only PR #40 model guide. All five are reported static textured models, not rigs or app screenshots. File sizes are not proof of combined GPU memory/FPS. Fern the squirrel remains a concept. Do not publish private links, GLBs, archives or credentials. Existing #39 is superseded and closed; closing does not erase historical access. Only owner-approved still previews and safe documentation may be public. Owner-approved private delivery is required before installing model bytes on a development/release device.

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
- [x] Hearthside visual collection: all six concept briefs approved; final visual/model acceptance and device QA remain separate.
- [x] Keepsake display: carved cedar shelf on the Cabin wall near the hearth.
- [x] First pet: free optional starter, with no payment or streak required. Accessory unlock details remain proposed.

**Existing project references:** [Roadmap](../ROADMAP.md), [canonical Keepsake and Boutique catalog](../convex/lib/journeys.ts), [Milestones](MILESTONES_AND_REWARDS.md), [Kindred Boutique rules](KINDRED_BOUTIQUE.md).

### Hearthside asset 01 — Warm Hearth Ember

**Concept brief:** A tiny softly glowing amber ember beneath a clear glass dome on a small natural wood base. Semi-realistic stylized 3D, tactile materials, warm amber light, no flames or smoke. Display on the approved carved cedar shelf near the Cabin hearth. Earned through the first completed Worry Fire ritual.
- [x] Review concept artwork.
- [ ] Approve final visual design.
- [x] Create optimized Meshy/Blender GLB and actual rendered preview, stored privately.
- [ ] Complete Android fallback, placement and performance testing.


## 7. Kindred Creator: prepared private avatar roster (Phase 2)

The current live Creator contract is `convex/lib/companionCatalog.ts` (look motifs Hearthlight, Meadow Mist, Starlight Calm, Sunlit Shore, four personality choices and future Inworld voice presets) with saved companion identity in `convex/companions.ts` and schema. The existing native renderer has an empty companion anchor; a private model filename is not evidence of rigging, animation or runtime. Do not reintroduce quarantined Ready Player Me prototype routes.

| Candidate | Planned integration | Status |
|---|---|---|
| Aria | Proposed first candidate: inspect animated variant, weights and real clips; use idle or truthful still | private model/animated candidate prepared, no device validation |
| Mateo | Biker-style look/boots variant, test body fit and poses | private model prepared, no device validation |
| Rowan | Independent selectable look; twin-inspired roster | private model prepared, no device validation |
| Finn | Independent selectable look; teal shirt concept | private model prepared, no device validation |
| Marcus | Charming, charismatic fictional coach-like look, teal sweater; future synthetic English-accent voice audition | private model prepared; no verified live voice/rig |
| Lilac | Legacy backup/research only | rights and conflicting hair license require resolution before any approval |

Pick one verified, rights-cleared candidate first. Original fictional characters only; confirm all input rights, no identity/endorsement or celebrity-voice claim. Keep model ID separate from name, appearance motif, personality, voice and memory preferences. Preserve existing companion ID and conversation/memory when choosing a new appearance; old records retain fallback. Rowan/Finn do not share private memory or imply two concurrent AI companions; Circle remains Phase 7. Voice remains OFF; approved future Inworld + LiveKit direction unchanged. Preview multiple looks only when approved and truthful about availability; no paid generation or complex wardrobe in beta. Additional names and rollout order are proposed, not launch approval.

## 8. Implementation architecture and scope

Keep active Expo/React Native routing and existing SceneManifest renderer. Extend the existing four-step Creator and Home → Journeys; no fifth tab. In the existing Journeys Hub, expose a real Boutique preview, price, confirm/redeem and equip/unequip state only for ready assets. A future standalone drawer entry can link to that working view. Vault/Passport display server-confirmed earned Keepsakes and owned cosmetics (no invented records or paywall). Add optional Cozy Pets selection from Cabin only after approval: choose/skip, name, show/hide, no-pet empty state, verified saving, accessible poster and failed-download state. Pets have no hunger, grief, needs, autonomous AI, repeated-interaction rewards, sound by default or obligations. One active pet.

**Asset pipeline:** owner-controlled private sources/mobile GLBs; approved public stills/docs only. Keep a versioned allowlist manifest containing stable asset ID/kind/version, rights/provenance, checksum, compressed bytes, triangles, draw-call estimate, scale/orientation, compatible scene/anchor, real clip names where present, fallback poster and verification status. Choose authorized private delivery/cache method separately; no public model files, credentials or private links, no claims of absolute DRM. Existing tracked sanctuaries remain intact. For local owner preview, drop the private Gizmo GLB into the gitignored `assets/private-local/` overlay as `gizmo.glb`, the private Warm Hearth Ember GLB as `warm_hearth_ember.glb`, and the private Aria cabin rig as `aria_cabin.glb`. Public builds skip missing files. Warm Hearth Ember still requires confirmed server-owned `warm_ember_ash` before it appears on the Cabin mantel. Aria stays hidden until Show Aria is chosen. See `assets/private-local/README.md`.

**Backend and runtime:** use current Clerk identity and Convex companion, progress, Sparks ledger/wallet, Boutique inventory, Keepsake and Passport contracts. No parallel reward system. Proposed additive model ID, placement slot mapping and one owner-scoped optional pet preference (species ID, name, visible flag), then separate verified pet entitlement only if expansion approved. Derive owner/price/eligibility server-side, bind replay to actual action/item, reject duplicate/mismatched/concurrent invalid spend; preserve owners on migration and use explicit desired equip state for retry safety. Account switch clears account-bound cache; delete new owner data with account. UI never trusts client-supplied balance, prices, asset URLs or other account data.

Use current `src/sanctuary/LivingSanctuary3DCanvas.tsx` and versioned `SceneManifest`; replace the empty companion anchor and equipped-marker sphere with one validated real model each. Map the four canonical Keepsake IDs to shelf positions, not duplicate rewards. Add one quiet pet anchor; no pathfinding, extra engine or required rig. Static 2D still remains available in reduce motion, low-tier/web, missing/corrupt GLB or context loss. Dispose/release resources on scene switch/background, and leave core chat and Help independent. Compare combined Cabin + rig + props + pet budget (≤8 MB sanctuary / ≤4 MB rig, ≤50k visible triangles / ≤60 draw calls, target 60 FPS, 30 FPS Quiet Together saver); per-prop/pet targets above are provisional. Verify existing decoder/material compatibility; do not blindly enforce new compression or merge older procedural worlds.

## 9. v4.1 dependency-ordered development tickets

All below are proposed / Not run for the exact candidate. Existing Phase 0–9 and SK mission IDs unchanged. Owner: F = Geekett/founder (approvals and physical phone), AI = coding assistant, AS = asset specialist/asset workflow. Effort ranges are planning estimates, not commitments; capacity/budget and repair effort unconfirmed.

| Ticket | Phase / action | Depends on | Owner | Estimate | Observable acceptance |
|---|---|---|---|---:|---|
| GS-BASE-01 | 0: reconcile #41 account/privacy/CI and #37 Figma UI | current main review | AI + F | 6–12h | exact branch diff reviewed, A/B isolation, real profile and saved Kindred, journal export scope, no fabricated balances, flags off; checks pass |
| SK-003 | 0: physical Android baseline | GS-BASE-01 | F + AI | 5–10h + fixes | pin SHA/build/device/date; all current release gates pass with disposable accounts and deletion-last evidence |
| GS-01A / GS-01B | 0–2: review approved designs, verify authorized private models and choose delivery | docs review; owner approval | F + AS + AI | 6–12h | rights, checksums, real rig/clip data or honest static, fallback, approved access; no model upload or private URL in public diff |
| AV-01A | 2: one model at Cabin anchor in approved dev build | SK-003, GS-01B | AI + AS | 8–16h | one real validated model/still, correct scale, tested load/unload/background/fallback and Android budgets |
| AV-01B | 2: Creator choice/saved model ID | AV-01A | AI | 6–12h | choose/edit/relaunch preserving same companion ID, chat, memory, consent; old motif fallback and cross-account negative case |
| KS-01A / KS-01B | 6: first meaningful Worry Fire → physical Warm Hearth Ember | SK-003, AV-01A, GS-01B | AI + AS + F | 9–18h | eligible canonical award once, actual owned shelf model/still after reopen, no private worry text persisted; skip safe |
| BO-01A / BO-01B | 6: actual Lantern preview, canonical 30 Spark redemption, owned equip mesh | GS-BASE-01, GS-01B, AV-01A | AI + AS | 11–22h | server-priced atomic spend, duplicate/mismatched event rejection/replay correctness, no negative balance; accurate owned-only preview/model/still and equip state |
| KS-02 | 6: remaining three Keepsake visuals | KS-01B | AI + AS | 8–16h | exact canonical IDs, earned-only shelf and Passport/Vault, device/fallback; Garden may stay 2D |
| BO-02 | 6: real Throw and proposed fixed slots | BO-01B; migration approval | AI + F | 8–16h | ownership intact, compatible slot, no rebuy or lost items; current categories retained until reviewed migration |
| AV-02 | 2/6: add approved avatar one at a time | AV-01B | AS + AI + F | 4–10h/model + rig fixes | rights, shape, real animation if present, saved identity, fallback/cap and QA per model |
| PET-01A | 6: optional free Ember selection/preference | AV-01B, GS-01B | AI | 5–10h | free grant/choice independent of streak/payment; choose/name/hide, persist, account isolate and delete |
| PET-01B | 6: static Ember at validated hearth anchor | PET-01A, AV-01A | AS + AI | 5–10h | correct scale, no collision, one pet/hide, no needs/sounds, static fallback |
| GS-QA-01 | 6: combined-scene Android proof | KS-01B, BO-01B; PET-01B if included | F + AI | 6–12h | measure FPS, triangles/draw calls/memory, 15-min thermals/battery, interruption, corruption, reduce motion, A/B and deletion, no promotion during distress; optional module off on failure |
| PET-02 / BO-03 | 6+: Gizmo then other species, remaining props/accessories | successful first slice + device gates + owner approval | AS + AI + F | 4–10h/item | deterministic approved unlock, one pet, real preview/still/fit; Scout/Pip budget; no chores, no new prices without approval |
| GS-PILOT | private Android pilot | SK-003, applicable GS-QA-01, owner approval | F + AI | 5–10h | exact approved build and scope; only 5–10 consenting adults if approved, feedback/rollback, no live voice/billing |

Critical path: account baseline → SK-003 → manifest/one avatar → one earned Keepsake and one real Boutique object → combined QA → pilot. Private asset prep can proceed independently of baseline; optional static pet follows proven avatar and fit, and **must not delay private beta**. First full slice estimate 57–114 focused hours before pilot and unknown fixes; at hypothetical 10–15 hours/week approximately 4–12 working weeks. Ember adds 10–20 hours plus retest. No new paid service, public release, provider pricing or tester invitations authorized. Later Gizmo free/earned policy, accessories/prices, permanent slot layout, private delivery and final Hearthside/roster art require explicit decisions. Production voice/billing, additional worlds, full wardrobe, multiple Kindreds and creator markets are not beta requirements.

### First coding mission, after owner authorizes implementation

Review #41 and #37 against current main first, prior to any asset runtime work; preserve Clerk/Convex safety, privacy, account-scoped data, four tabs and feature flags. Read AGENTS, ROADMAP and current SK-003 device checklist. List precise overlap and proposed small change, run repository checks and report exact results; do not claim physical Android until observed; request separate merge/deploy approval. After baseline and owner-authorized private candidate validation, implement one milestone at a time: AV-01A → AV-01B → KS-01 → BO-01 → GS-QA-01, then PET-01 as optional stretch. Each change gets separate review, safe fallback, typed server-owned IDs, tests and device evidence. No arbitrary URLs or model files in public GitHub.
