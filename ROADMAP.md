# SoulKindred — Living Product Vision & Delivery Roadmap

> **Calm. Caring. Connections.**
> *Create your Kindred. Find your calm. Journey together.*
>
> **Living baseline**: Merges the ethical, safety, and engineering gates of Build Plan v4.0 with the 100x **Ambient Calm & Connection Platform** vision and the **stylized real-time 3D first** architecture. See [AGENTS.md](AGENTS.md) for operational rules and repo layout.

---

## 1. North Star Vision (100x Platform)

SoulKindred is an adult (18+) AI companionship and calm-presence platform where **chat is part of the experience, not the entire experience**. Rather than trapping people inside an endless text loop, SoulKindred pairs a personalized AI best friend with cozy stylized 3D sanctuaries, quiet co-presence, user-owned memory, and gentle bridges back into the real world.

### Five Core Experience Pillars
| Pillar | Experience |
| :--- | :--- |
| **Create** | Shape a 3D Kindred in four effortless steps—look, voice, personality, and name—with calm defaults and opt-in memory. |
| **Connect** | Text and natural voice conversation backed by transparent, user-controlled autobiographical memory. |
| **Journey** | Spend time together inside interactive stylized 3D sanctuaries and shared rituals (Cabin, Reflection Lake, Worry Fire, Serenity Garden, Resting Room). |
| **Unwind** | Optional mood check-in, private journal, breathing, tapping, body scan, affirmations, and real-data Insights. |
| **Circle** | Multiple 3D Kindreds with distinct identities, private/shared memory boundaries, and future cozy shared spaces. |

### Five 100x Expansion Pillars
1. **Ambient Co-Presence & Body-Doubling**: Quiet presence beside you while working, studying, or winding down—including focus sessions by the 3D hearth, desktop/tablet *Cozy Desk* mode, and *Walk-With-Me* audio mode (earbuds in, ambient soundscape + silence-tolerant voice while walking outside).
2. **Autobiographical Memory & Anti-Surveillance Vault**: Continuity across life chapters (gentle temporal follow-ups, seasonal keepsake books) paired with verifiable user ownership—transparent Memory Journal, one-tap true erasure, and portable open-format export.
3. **Real-World Bridge**: An AI companion designed to *expand* real life, not replace it—*Social Rehearsal & Courage Mode* (practicing hard conversations + 60-second grounding), opt-in real-world micro-quests/postcards, and future *Human + Kindred Cozy Spaces* where real long-distance friends can gather around a virtual 3D campfire.
4. **Creator World Ecosystem**: A versioned `SceneManifest` SDK allowing curated indie 3D/glTF artists, lo-fi composers, and mindfulness guides to publish optimized interactive **3D Journey World Packs** (e.g., *Kyoto Rain Teahouse*, *Midnight Sleeper Train*, *Pacific Northwest Ferry*) on a revenue share.
5. **B2B2C Well-Being & Aging-in-Place**: Explicitly non-clinical, privacy-first, anti-addictive positioning that unlocks university/remote-employer well-being partnerships and accessible voice-first companionship for older adults aging in place.

---

## 2. Decided Architecture vs. Unapproved Hypotheses

Keep these two lists strictly separate so planning hypotheses are never mistaken for committed specs or live features.

### Decided & Carried Forward
- **Core Stack**: Expo SDK 54 / React Native 0.81 / TypeScript / Expo Router 6 (`expo-dev-client`) + Clerk identity + Convex trusted backend (queries, mutations, actions, scheduled jobs, vector search) + **Three.js / React Three Fiber + Expo GL** (stylized real-time 3D runtime) + **LiveKit** (WebRTC rooms & Agents for real-time voice) + **Inworld** (expressive low-latency TTS/STT via LiveKit Agents plugin) + RevenueCat (native billing, disabled during beta).
- **Navigation**: Four bottom tabs (`Home`, `Journal`, `Chat`, `Wellness`); `Insights` inside Wellness/Mood/Settings; `Journeys` launched from Home; `Get Help` reachable before login and from Home, Chat, and Settings.
- **Visual Direction (V2+)**: **Stylized real-time 3D first**—cozy low-poly/stylized glTF/GLB sanctuaries and rigged companions with baked + subtle dynamic time-of-day lighting, ambient audio stems, and manifest-validated animation clips targeting **60 FPS on midrange Android** (30 FPS battery-saver cap during Quiet Together). Enforce strict mobile budgets (**≤ 8 MB compressed GLB per sanctuary**, **≤ 4 MB per companion rig**, **≤ 50k visible triangles**, **≤ 60 draw calls**, Draco/Meshopt + KTX2/WebP compression) with a **mandatory static 2D fallback** for reduced motion, low-power mode, WebGL context loss, and low-tier devices.
- **Server-Owned Economy & Access**: All check-ins, streaks, Rest Mode, milestones, Sparks ledgers, inventory, entitlements, LiveKit room tokens, and usage quotas are computed and enforced server-side in Convex from verified Clerk identity.
- **Ethical Boundaries**: Explicit AI identity, no clinical claims, no guilt/scarcity/paid streak repair, earned-only Sparks (no cash conversion, no loot boxes), and zero paywalls on crisis help, privacy, deletion, or core wellness.

### Open Hypotheses (Require Measured Data & Owner Sign-Off Before Launch)
- **Subscription Pricing (CAD)**: Free (\$0), Plus (\$14.99/mo or \$119.99/yr), Circle (\$24.99/mo or \$199.99/yr).
- **Voice Allowances & Unit Economics (Inworld + LiveKit)**: Switching from ElevenLabs to **Inworld TTS** (~US\$10–\$25 per 1M chars depending on Flash vs. Realtime TTS-2 tier, ~0.7¢–2¢/min of speech) + **LiveKit** (agent session + WebRTC transport) significantly improves margins compared to ElevenLabs, making 60–120 voice min/mo on Plus much more viable. **Gate**: still meter combined LiveKit + Inworld + LLM per-minute costs across 50th/95th percentile sessions in Phase 4–5 and verify ≥60% contribution margin (\$5.10 CAD/mo max variable cost on Plus monthly; \$3.40 on annual) before selling.
- **Sparks Economy & Boutique Catalog**: 40 Sparks/day routine cap, one-time discovery/milestone bonuses, 3D room decor / companion style cosmetic pricing, and direct-purchase Expansion / Makeover / Style / Voice Top-Up packs.
- **Growth & B2B2C Targets**: Creator completion (80%+), 3 days in week 1 (50%), D7/D30 retention (35%+/20%+), free-to-paid conversion (3–6%), monthly churn (<8%), and B2B2C pilot pricing.
- **Final Creative Names**: Curated preset names (`Best Friend`, `Gentle Soul`, `Playful Spirit`, `Wise Guide`), voice roster (`Serenity`, `Sunny`, `Sage`, `Ember`), and milestone titles.

---

## 3. Visual Architecture: The `SceneManifest` Contract (3D-First)

Every living sanctuary—whether first-party (Cabin, Reflection Lake, Worry Fire, Serenity Garden, Resting Room) or a Horizon 3 Creator World Pack—conforms to one versioned `SceneManifest`:

- **Identity & 3D Packaging**: `sceneId`, `manifestVersion`, `rendererType` (`"spatial-3d"` primary; `"living-2.5d"` / static 2D fallback), compressed glTF/GLB bundle ref (Draco/Meshopt + KTX2/WebP, ≤ 8 MB budget), LOD/device capability tier, and pre-rendered static fallback poster.
- **Camera & Atmosphere**: Default 3D camera position/target/FOV and safe orbit/pan bounds, time-of-day / season lighting & skybox presets (`dawn`, `day`, `dusk`, `night`), lightweight particle/shader accents (hearth embers, water ripples, fireflies), and layered ambient audio stems.
- **Companion Rig & Interaction**: 3D world anchor coordinates `[x, y, z]` (plus normalized 2D fallback anchors) for companion placement and equipped Boutique props, allowed rigged animation clip IDs (`greet`, `idle`, `listen`, `speak`, `sit`, `rest`, `release_worry`, `toss_pebble`), interactive 3D ritual hotspots, and participant capacity (`1` initially; `2–3` for Circle/shared rooms).
- **Accessibility & Safety**: Mandatory instant static 2D reduced-motion & low-power fallback, automatic WebGL context-loss recovery, audio-only mode support, contrast-safe HUD overlays, and zero reliance on live 3D to reach chat or `Get Help`.

---

## 4. Phased Delivery Roadmap (Horizons 1 → 4)

### Horizon 1 — Trustworthy Habit, Living Sanctuary Core & Memory *(Now → 3 Months)*

| Phase | Target | Scope & Deliverables | Exit Gate / Evidence |
| :--- | :--- | :--- | :--- |
| **Phase 0 • Baseline** *(Merged)* | Beta | Cloud env setup (PR #7), companion persona wired into chat + stricter onboarding validation + Android storage permission cleanup (PR #8), living docs (PR #9), legacy prototype pruning PR, and real-device Android beta QA ([checklist](docs/ANDROID-BETA-TEST-CHECKLIST.md), updated in SK-003). | Local checks pass (`test:safety`, `test:beta`, `tsc`, `expo export`), Android release-gate cases on the SK-003 checklist pass on a real test device, owner sign-off. Device QA remains **Not run** until that evidence exists. |
| **Phase 1 • Daily Progress** *(Merged — PR #10)* | V1 | Pressure-free check-in engine: cumulative `Days Together` (never resets), optional consecutive streak, free `Rest Mode` (pauses streak, suppresses reminders), milestone registry (`1, 3, 7, 14, 30, 60, 90, 180, 365` lifetime days), and dormant ledger/entitlement interfaces. **No billing.** | Server deduplication, timezone/DST/midnight/travel/offline bounded-sync (48h) & ownership tests pass in Convex; navigation, journal, privacy, and crisis support unchanged. |
| **Phase 2 • Living Sanctuary Runtime & Creator** *(Merged — PR #11; 3D Upgrade Track)* | V2 | Shipped versioned `SceneManifest` runtime + **Companion Cabin** + **Four-Step Kindred Creator** (Look presets, Voice previews, 4 Personalities, Name & explicit opt-in Memory consent). **3D Upgrade**: swap in the real-time Three.js / R3F + Expo GL renderer (`rendererType: "spatial-3d"`) with optimized compressed `.glb` Cabin & rigged 3D companion presets while retaining the existing 2D fallback canvas. | Smooth 60 FPS on midrange Android, ≤ 8 MB compressed Cabin GLB, instant static fallback on reduced motion / WebGL loss, Creator finishes with defaults, editing companion preserves ID/chat/memory. |
| **Phase 3 • Autobiographical Memory & Vault** *(Merged — PR #12)* | V2 | Structured memory extraction (source ID, category, confidence, sensitivity, expiration), temporal follow-up arcs, **Memory Journal** UI (inspect, correct, pin, pause, portable export, forget, erase all), and strict private-journal exclusion by default. | New-session recall accuracy, cross-user & cross-companion isolation tests, cascading deletion removes embeddings/summaries immediately and blocks re-extraction. |

**Offline progress reliability (SK-002):** The older DaysTogetherCard is not mounted in Aurora. Its account-scoped queue requires confirmed local writes, preserves pending IDs on failures, refuses silent eviction when full, and retries bounded, idempotent server sync. Sync requires the signed-in account to match the queue owner, and incomplete acknowledgements stay queued instead of being reported as success. Aurora quick moods still require a connection; no private mood content is queued locally. Validate the older card using the separate A12 development fixture before exposing it again.

**Android QA handoff (SK-003):** The device checklist is [docs/ANDROID-BETA-TEST-CHECKLIST.md](docs/ANDROID-BETA-TEST-CHECKLIST.md). SK-003 updates that handoff for current main after SK-001 and SK-002. It records the baseline commit SHA, leaves build ID, device model, Android version, and test date blank until a phone run, and keeps every device case **Not run** until evidence exists. The checklist covers honest Home and Wellness account data, SK-002 offline truthfulness (including the unmounted DaysTogetherCard, the A12 fixture, and the Convex `expectedAccount` deploy prerequisite), real Clerk email sign-up, B.C. `America/Vancouver` time-zone cases, Companion Cabin and Kindred Creator first-reply smoke, and account deletion last. Bundle exports and unit tests are not device QA.

### Horizon 2 — Voice, Ambient Co-Presence & Sustainable Revenue *(3 → 9 Months)*

| Phase | Target | Scope & Deliverables | Exit Gate / Evidence |
| :--- | :--- | :--- | :--- |
| **Phase 4 • Voice Studio & Walk-With-Me** *(Merged — PR #13)* | V2 | **LiveKit** WebRTC rooms (`@livekit/react-native` + Expo dev build) + LiveKit Agents worker with **Inworld TTS/STT** plugin; Convex mints short-lived room tokens after Clerk auth & quota checks; cached voice previews, push-to-talk + duplex barge-in, canonical text transcript/captions, interruption/call handling, and **Walk-With-Me Audio Mode** (ambient soundscape mix + silence-tolerant voice). Explicit mic opt-in; no background recording. | All 4 curated synthetic Inworld voices play/interrupt/recover cleanly over LiveKit; chat remains usable without voice; combined LiveKit + Inworld + LLM costs measured across 50th/95th percentile usage. |
| **Phase 5 • Kindred Plus Billing & Usage Guardrails** *(Merged — PR #14)* | V2 | Native RevenueCat sandbox (Apple/Google) bound to Clerk user ID, authenticated webhook deduplication & out-of-order reconciliation, atomic usage reservations/settlements, monthly spend caps, and emergency kill switches. | Sandbox purchase, restore, cancel, grace period, refund, webhook replay, and login-switch tests pass; **owner approves measured ≥60% paid contribution margin before production.** |
| **Phase 6 • Calm Journeys, Co-Presence & Sparks** *(PR #15 + 3D Upgrade Track)* | V2.5 | **Reflection Lake**, **Worry Fire** (ephemeral release by default), **Serenity Garden**, and **Resting Room**; **Quiet Together / Focus Co-Presence** timer; earned-only **Sparks** ledger (40/day cap), **Journey Passport**, **Keepsakes**, and **Kindred Boutique**. **3D Upgrade**: render all 4 Journey sanctuaries & equipped Boutique props in the Three.js / Expo GL 3D viewport with 30 FPS battery-saver / static low-power mode during 15+ min co-presence sessions. | Atomic earn/spend ledger (never negative, idempotent, offline-safe), zero paywalls on distress/wellness, and device battery/thermal checks in 15-min 3D co-presence sessions. |

### Horizon 3 — Real-World Bridge, Circle & Creator Ecosystem *(9 → 18 Months)*

| Phase | Target | Scope & Deliverables | Exit Gate / Evidence |
| :--- | :--- | :--- | :--- |
| **Phase 7 • Real-World Bridge & Kindred Circle** *(V3)* | V3 | **Social Rehearsal & Courage Mode** + opt-in **Real-World Postcards**; **Kindred Circle** (2–3 3D companions sharing a LiveKit room & 3D sanctuary with server turn coordinator, distinct Inworld voices, strictly isolated private vs. explicitly approved shared group memory, safe downgrade archiving) + Circle tier. | Zero private-memory leakage into group context, no runaway AI loops, multi-avatar 3D draw-call budget holds 60 FPS, safe downgrade preserves archived companions/memories, and Circle unit economics approved. |
| **Phase 8 • 3D Creator World Packs & Cozy Desk** *(V3.5)* | V3.5 | **3D Scene Manifest SDK** & automated asset validation pipeline (triangle count, draw calls, Draco/KTX2 compression, static poster check) for curated indie 3D/glTF artists & composers (revenue share + rights verification); **Cozy Desk** ambient 3D mode on tablet/web/desktop for low-cost workday body-doubling. | External 3D creator pack validates cleanly against `SceneManifest`, passes mobile memory/FPS/size budget, and fulfills permanent-ownership entitlements cleanly. |

### Horizon 4 — Shared Human Spaces, B2B2C & Spatial/XR *(18 Months+)*

| Phase | Target | Scope & Deliverables | Exit Gate / Evidence |
| :--- | :--- | :--- | :--- |
| **Phase 9 • Human + Kindred 3D Spaces, B2B2C & Spatial XR** *(V4+)* | V4+ | Invite-only **Human + Kindred 3D Cozy Rooms** (two real friends/partners sharing a LiveKit audio room around a 3D campfire with optional Kindred prompts); **B2B2C pilots** (universities, remote employers, voice-first aging-in-place with accessibility certification); optional **XR / AR / visionOS spatial pass-through** implementing the existing `SceneManifest`. | Independent security/privacy review for multi-human rooms, institutional compliance/accessibility sign-off, and proven device performance for spatial/XR add-ons. |

---

## 5. Non-Negotiable Release Blockers

Any of the following blocks a release across all horizons:
- Cross-account or cross-companion data access or memory leakage
- Exposed provider secret or client-trusted balance/entitlement/owner ID
- Broken account deletion or incomplete memory/embedding purge
- Unsafe crisis behavior, missing offline `Get Help`, or paywalls shown during distress
- Uncontrolled paid API spend (missing quota reservation, idempotency, or kill switch)
- Unoptimized 3D assets blowing mobile memory/bundle limits or crashing without 2D static fallback
- Crash loops or unverified real-device claims

---

## 6. Immediate Next Ticket (3D Sanctuary Renderer Upgrade — Phase 2/6 3D Runtime)

Now that Phases 1–6 backend contracts and the `SceneManifest` abstraction are built:
1. **Step 1 (merged — PR #30):** Extend `SceneManifest` ([src/sanctuary/sceneManifest.ts](src/sanctuary/sceneManifest.ts)) with typed 3D scene fields (`rendererType: "spatial-3d"`, `cameraRig`, `worldAnchors`, `assetBudget`, and `glbAssetRef`). Bundle the optimized Cozy Cabin GLB at `assets/models/sanctuaries/cozy_cabin_baked_jpeg_v2.glb` and render it through `LivingSanctuary3DCanvas` on native, with the existing static/2D canvas as the automatic fallback for web, reduced motion, low-power mode, missing GLBs, and WebGL loss. Licence record: [docs/3D_ASSET_LICENSES.md](docs/3D_ASSET_LICENSES.md).
2. **Step 2 (this ticket):** Bundle optimized Journey GLBs for Worry Fire (`worry_fire_camping_jpeg.glb`), Reflection Lake (`reflection_lake_logcabin_jpeg.glb`), and Resting Room (`resting_room_porch_jpeg.glb`) and switch those three sanctuaries to `rendererType: "spatial-3d"` with the verified camera rigs and world anchors. Serenity Garden stays on the 2D fallback until its mesh lands. A rigged companion (≤ 4 MB) with manifest-validated animation states is still pending.
3. Verify zero regressions across `test:safety`, `test:beta`, `tsc --noEmit`, and `expo export --platform all`, then profile real-device FPS and 15-min Quiet Together thermals on Android. Real-device Android QA is still required after Steps 1 and 2. Use the SK-003 checklist in [docs/ANDROID-BETA-TEST-CHECKLIST.md](docs/ANDROID-BETA-TEST-CHECKLIST.md). That phone run is still **Not run**.
