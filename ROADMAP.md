# SoulKindred — Living Product Vision & Delivery Roadmap

> **Calm. Caring. Connections.**
> *Create your Kindred. Find your calm. Journey together.*
>
> **Living baseline**: Merges the ethical, safety, and engineering gates of Build Plan v4.0 and the Dec 24, 2026 v4.1 integration workstream with the 100x **Ambient Calm & Connection Platform** vision and the **stylized real-time 3D first** architecture. See [AGENTS.md](AGENTS.md) for operational rules and repo layout.

---

## 1. North Star Vision (100x Platform)

SoulKindred is an adult (18+) AI companionship and calm-presence platform where **chat is part of the experience, not the entire experience**. Rather than trapping people inside an endless text loop, SoulKindred pairs a personalized AI best friend with cozy stylized 3D sanctuaries, quiet co-presence, user-owned memory, and gentle bridges back into the real world.

### Five Core Experience Pillars
| Pillar | Experience |
| :--- | :--- |
| **Create** | Shape a 3D Kindred in four effortless steps—look, voice, personality, and name—with calm defaults and opt-in memory. |
| **Connect** | Text and natural voice conversation backed by transparent, user-controlled autobiographical memory. |
| **Journey** | Spend time together inside interactive stylized 3D sanctuaries and shared rituals (Cabin, Reflection Lake, Worry Fire, Serenity Garden, Resting Room), optionally personalizing the sanctuary with earned Keepsakes, deterministic Boutique décor and quiet Cozy Pets as those features pass device gates. |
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
- **Visual Direction (V2+)**: **Stylized real-time 3D first**—cozy low-poly/stylized glTF/GLB sanctuaries and rigged companions with baked + subtle dynamic time-of-day lighting, ambient audio stems, and manifest-validated animation clips targeting **60 FPS on midrange Android** (30 FPS battery-saver cap during Quiet Together). Enforce strict mobile budgets (**≤ 8 MB compressed GLB per sanctuary**, **≤ 4 MB per companion rig**, **≤ 50k visible triangles**, **≤ 60 draw calls**, Draco/Meshopt + KTX2/WebP compression) with a **mandatory static 2D fallback** for reduced motion, web, missing GLB, WebGL context loss, and low-tier devices. Quiet Together battery-saver stays in 3D at 30 FPS.
- **Server-Owned Economy & Access**: All check-ins, streaks, Rest Mode, milestones, Sparks ledgers, inventory, entitlements, LiveKit room tokens, and usage quotas are computed and enforced server-side in Convex from verified Clerk identity.
- **Ethical Boundaries**: Explicit AI identity, no clinical claims, no guilt/scarcity/paid streak repair, earned-only Sparks (no cash conversion, no loot boxes), and zero paywalls on crisis help, privacy, deletion, or core wellness.
- **Growing Sanctuary direction (Dec 24)**: The six Hearthside concept briefs and carved cedar shelf, Cozy Pets name, free optional Ember ginger tabby followed by Gizmo Frenchie, and owner-controlled private storage for new 3D sources/mobile models are approved directions. Created private assets and preview art are not implemented app features. See [asset and integration plan](docs/KEEPSAKES_REWARDS_AND_COZY_PETS.md); the umbrella name Growing Sanctuary, individual final designs, private delivery method, later unlock rules and rollout estimates remain proposals.

### Open Hypotheses (Require Measured Data & Owner Sign-Off Before Launch)
- **Subscription Pricing (CAD)**: Free ($0); proposed launch test Plus $9.99–$12.99/mo or $79.99–$99.99/yr; original $14.99/$119.99 is an alternative, Circle $24.99/$199.99 is later only. All require measured economics and owner approval.
- **Voice Allowances & Unit Economics (Inworld + LiveKit)**: Inworld TTS/STT and LiveKit transport/Agents are the selected providers; voice remains disabled. Included minutes and cost estimates are hypotheses. Measure full session cost (LiveKit + Inworld + LLM + infrastructure) at p50/p95, verify caps by plan and billing cycle, and secure owner approval of ≥60% contribution margin before selling. See [unit economics](docs/UNIT_ECONOMICS.md).
- **Sparks Economy & Boutique Catalog**: 40 Sparks/day routine cap, one-time discovery/milestone bonuses, 3D room decor / companion style cosmetic pricing, and direct-purchase Expansion / Makeover / Style / Voice Top-Up packs.
- **Growth & B2B2C Targets**: Creator completion (80%+), 3 days in week 1 (50%), D7/D30 retention (35%+/20%+), free-to-paid conversion (3–6%), monthly churn (<8%), and B2B2C pilot pricing.
- **Creator roster and physical placement**: Proposed initial rig candidate Aria (animated variant, subject to binary/rig/rights inspection), then individually verified Mateo, Rowan, Finn and Marcus; appearance independent from saved identity, personality, voice and memory. Proposed fixed placement slots must preserve all current ownership; no price, schema, or unlock rule changes without approval. No new paid endpoints or motion requirements for beta.
- **Final Creative Names**: Curated preset names (`Best Friend`, `Gentle Soul`, `Playful Spirit`, `Wise Guide`), voice roster (`Serenity`, `Sunny`, `Sage`, `Ember`), and milestone titles.

---

## 3. Visual Architecture: The `SceneManifest` Contract (3D-First)

Every living sanctuary—whether first-party (Cabin, Reflection Lake, Worry Fire, Serenity Garden, Resting Room) or a Horizon 3 Creator World Pack—conforms to one versioned `SceneManifest`:

- **Identity & 3D Packaging**: `sceneId`, `manifestVersion`, `rendererType` (`"spatial-3d"` primary; `"living-2.5d"` / static 2D fallback), compressed glTF/GLB bundle ref (Draco/Meshopt + KTX2/WebP, ≤ 8 MB budget), LOD/device capability tier, and pre-rendered static fallback poster.
- **Camera & Atmosphere**: Default 3D camera position/target/FOV and safe orbit/pan bounds, time-of-day / season lighting & skybox presets (`dawn`, `day`, `dusk`, `night`), lightweight particle/shader accents (hearth embers, water ripples, fireflies), and layered ambient audio stems.
- **Companion Rig & Interaction**: 3D world anchor coordinates `[x, y, z]` (plus normalized 2D fallback anchors) for companion placement and equipped Boutique props, allowed rigged animation clip IDs (`greet`, `idle`, `listen`, `speak`, `sit`, `rest`, `release_worry`, `toss_pebble`), interactive 3D ritual hotspots, and participant capacity (`1` initially; `2–3` for Circle/shared rooms).
- **Owned asset placement (proposed extension)**: Add an allowlisted, versioned asset identity/manifest for approved companion models, physical Keepsakes, compatible Boutique slots and at most one optional static Cozy Pet. Server-owned IDs, private authorized delivery, checksums, rights, scale/orientation, fallback posters and measured combined budgets. The current companion anchor is an empty group and equipped Boutique props are marker spheres—not physical models. Reuse the existing renderer instead of introducing a second engine. No private links, source archives or new model binaries in public GitHub. Retain existing tracked meshes unless separately approved.
- **Accessibility & Safety**: Mandatory instant static 2D reduced-motion fallback, automatic WebGL context-loss recovery, Quiet Together 30 FPS battery-saver in 3D, audio-only mode support, contrast-safe HUD overlays, and zero reliance on live 3D to reach chat or `Get Help`.

---

## 4. Phased Delivery Roadmap (Horizons 1 → 4)

### Horizon 1 — Trustworthy Habit, Living Sanctuary Core & Memory *(Now → 3 Months)*

| Phase | Target | Scope & Deliverables | Exit Gate / Evidence |
| :--- | :--- | :--- | :--- |
| **Phase 0 • Baseline** *(Merged)* | Beta | Cloud env setup (PR #7), companion persona wired into chat + stricter onboarding validation + Android storage permission cleanup (PR #8), living docs (PR #9), legacy prototype pruning PR, and real-device Android beta QA ([checklist](docs/ANDROID-BETA-TEST-CHECKLIST.md), updated in SK-003). | Local checks pass (`test:safety`, `test:beta`, `tsc`, `expo export`), Android release-gate cases on the SK-003 checklist pass on a real test device, owner sign-off. Device QA remains **Not run** until that evidence exists. |
| **Phase 1 • Daily Progress** *(Merged — PR #10)* | V1 | Pressure-free check-in engine: cumulative `Days Together` (never resets), optional consecutive streak, free `Rest Mode` (pauses streak, suppresses reminders), milestone registry (`1, 3, 7, 14, 30, 60, 90, 180, 365` lifetime days), and dormant ledger/entitlement interfaces. **No billing.** | Server deduplication, timezone/DST/midnight/travel/offline bounded-sync (48h) & ownership tests pass in Convex; navigation, journal, privacy, and crisis support unchanged. |
| **Phase 2 • Living Sanctuary Runtime & Creator** *(Creator/runtime contracts merged — PR #11; 3D Upgrade Track)* | V2 | Merged versioned `SceneManifest` runtime + **Companion Cabin** + **Four-Step Kindred Creator** (Look presets, Voice previews, 4 Personalities, Name & explicit opt-in Memory consent). **3D Upgrade**: benchmark and validate the existing Three.js / R3F + Expo GL renderer (`rendererType: "spatial-3d"`) with optimized compressed `.glb` Cabin & one validated rigged 3D companion preset while retaining the existing 2D fallback canvas. Expand the private named avatar roster only after model, rights, identity and Android evidence; see AV-01/AV-02 in the [integration plan](docs/KEEPSAKES_REWARDS_AND_COZY_PETS.md). | Smooth 60 FPS on midrange Android, ≤ 8 MB compressed Cabin GLB, instant static fallback on reduced motion / WebGL loss, Creator finishes with defaults, editing companion preserves ID/chat/memory. |
| **Phase 3 • Autobiographical Memory & Vault** *(Merged — PR #12)* | V2 | Structured memory extraction (source ID, category, confidence, sensitivity, expiration), temporal follow-up arcs, **Memory Journal** UI (inspect, correct, pin, pause, portable export, forget, erase all), and strict private-journal exclusion by default. | New-session recall accuracy, cross-user & cross-companion isolation tests, cascading deletion removes embeddings/summaries immediately and blocks re-extraction. |

**Offline progress reliability (SK-002):** The older DaysTogetherCard is not mounted in Aurora. Its account-scoped queue requires confirmed local writes, preserves pending IDs on failures, refuses silent eviction when full, and retries bounded, idempotent server sync. Sync requires the signed-in account to match the queue owner, and incomplete acknowledgements stay queued instead of being reported as success. Aurora quick moods still require a connection; no private mood content is queued locally. Validate the older card using the separate A12 development fixture before exposing it again.

**Android QA handoff (SK-003):** The device checklist is [docs/ANDROID-BETA-TEST-CHECKLIST.md](docs/ANDROID-BETA-TEST-CHECKLIST.md). SK-003 updates that handoff for current main after SK-001 and SK-002. It records the baseline commit SHA, leaves build ID, device model, Android version, and test date blank until a phone run, and keeps every device case **Not run** until evidence exists. The checklist covers honest Home and Wellness account data, SK-002 offline truthfulness (including the unmounted DaysTogetherCard, the A12 fixture, and the Convex `expectedAccount` deploy prerequisite), real Clerk email sign-up, B.C. `America/Vancouver` time-zone cases, Companion Cabin and Kindred Creator first-reply smoke, and account deletion last. Bundle exports and unit tests are not device QA.

### Horizon 2 — Voice, Ambient Co-Presence & Sustainable Revenue *(3 → 9 Months)*

| Phase | Target | Scope & Deliverables | Exit Gate / Evidence |
| :--- | :--- | :--- | :--- |
| **Phase 4 • Voice Studio & Walk-With-Me** *(contracts merged — PR #13; live voice OFF)* | V2 | **LiveKit** WebRTC rooms (`@livekit/react-native` + Expo dev build) + LiveKit Agents worker with **Inworld TTS/STT** plugin; Convex mints short-lived room tokens after Clerk auth & quota checks; cached voice previews, push-to-talk + duplex barge-in, canonical text transcript/captions, interruption/call handling, and **Walk-With-Me Audio Mode** (ambient soundscape mix + silence-tolerant voice). Explicit mic opt-in; no background recording. | All 4 curated synthetic Inworld voices play/interrupt/recover cleanly over LiveKit; chat remains usable without voice; combined LiveKit + Inworld + LLM costs measured across 50th/95th percentile usage. |
| **Phase 5 • Kindred Plus Billing & Usage Guardrails** *(contracts merged — PR #14; purchases OFF)* | V2 | Native RevenueCat sandbox (Apple/Google) bound to Clerk user ID, authenticated webhook deduplication & out-of-order reconciliation, atomic usage reservations/settlements, monthly spend caps, and emergency kill switches. | Sandbox purchase, restore, cancel, grace period, refund, webhook replay, and login-switch tests pass; **owner approves measured ≥60% paid contribution margin before production.** |
| **Phase 6 • Calm Journeys, Co-Presence & Sparks** *(contracts from PR #15; 3D/device proof pending)* | V2.5 | **Reflection Lake**, **Worry Fire** (ephemeral release by default), **Serenity Garden**, and **Resting Room**; **Quiet Together / Focus Co-Presence** timer; earned-only **Sparks** ledger (40/day cap), **Journey Passport**, **Keepsakes**, and **Kindred Boutique**. **3D Upgrade**: validate one meaningful Journey, show genuinely earned Hearthside Keepsakes and equipped physical Boutique models, then one optional free Cozy Pet after Cabin/avatar/device proof; expand remaining worlds, props and pets progressively. Keep 30 FPS battery-saver during 15+ min co-presence sessions. | Atomic earn/spend ledger (never negative, idempotent, offline-safe), zero paywalls on distress/wellness, and device battery/thermal checks in 15-min 3D co-presence sessions. |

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

## 6. 90-Day Delivery Sequence (Android First)

Dec 18, 2026–Mar 17, 2027: the deliverable is a trustworthy, installable **private Android beta for consenting adults**, not a public store release. Merged contracts, mockups, automated tests and an emulator are not proof of device readiness.

| Gate | Target | Evidence and work |
|---|---|---|
| Days 1–30 | Stable baseline | SK-001 Aurora account-backed data and SK-002 offline queue fixes merged; SK-003 checklist still needs physical-device sign-off. Resolve build/CI, auth & Creator, actual email delivery, real saved text chat, privacy, deletion, help, accessibility and account isolation. GS-BASE-01 candidate: retain #41 account/CI fixes, take only the confirmed Journal export and billing safeguards from #37, and defer its wider Figma redesign. Review and test the exact candidate; reversible private asset inventory/rights review and documentation can proceed in parallel. |
| Days 31–60 | One beautiful sanctuary + one Journey | After baseline sign-off, benchmark a single 3D renderer; optimize the Cabin and one rig, then first meaningful Journey (prefer Worry Fire if viable; Reflection Lake is a fallback). Prove static fallback and 15-minute thermal/battery behavior; add opt-in Quiet Together audio when ready. Optional first integration slice: one validated 3D Kindred, real Worry Fire reward → Warm Hearth Ember displayed on cedar shelf, then physical Amber Hearth Lantern preview/redemption/equip. |
| Days 61–90 | Private pilot and handoff | Verify memory choices, review privacy/security, optionally run separately approved voice or billing sandbox experiments only after preceding gates. Invite 5–10 adult private testers only after owner approval; record exact build, real-device results and rollback. If prior gates pass and combined budgets hold, spike optional static Ember pet; otherwise defer Growing Sanctuary additions to V2.5 and ship only the approved baseline. |

Current candidate contains `src/sanctuary/sceneManifest.ts`, `LivingSanctuary3DCanvas.tsx`, and the correctly matched Focus Hearth Cabin and Worry Fire GLBs recorded in [asset licenses](docs/3D_ASSET_LICENSES.md). Reflection Lake (Adirondack chair on the sunset dock) and Resting Room (Moonflower Nook porch swing) use their approved illustrated previews until the proper private GLBs and camera/placement anchors are verified. The legacy Lake Cabin and Beach Bungalow models are preserved but no longer masquerade as those two journeys. Serenity Garden stays on its 2D fallback; a rigged companion (≤ 4 MB) is still pending. Isolated 3D prototype work does not skip the SK-003 device gate. Target ≤8 MB per world / ≤4 MB per rig, ≤50k triangles, ≤60 draw calls plus static fallback; prove against a pinned phone build rather than relying on size alone.

**3D renderer status on this branch:** Step 1 (merged — PR #30) bundled the Cozy Cabin GLB and native `spatial-3d` runtime with 2D fallback. Focus Hearth (merged — PR #34) replaced that cabin mesh with `cozy_cabin_baked_jpeg_v3.glb` and added Quiet Together 30 FPS plus time-of-day stills. Step 2 (PR #32) introduced Worry Fire (`worry_fire_camping_jpeg.glb`) and two legacy models; device QA subsequently found the latter depict Lake Cabin and Beach Bungalow, not the approved Reflection Lake and Moonflower Nook. They remain preserved outside the active registry. Only Cabin and Worry Fire use live 3D until the other correct models are verified; matching illustrated previews retain the existing journey IDs, rituals, account data and rewards. Real-device viewport sizing was fixed in PR #45; remaining FPS, thermal and full SK-003 phone QA are not signed off.

**Next:** review the GS-BASE-01 candidate, then complete SK-003 on an approved development Android phone using [Android checklist](docs/ANDROID-BETA-TEST-CHECKLIST.md). A device gate that fails or remains blocked delays the next release milestone; it does not prevent reversible documentation or isolated prototype work. No public launch, production voice/billing, store submission, or tester outreach is authorized by this roadmap.

### 6.1 Growing Sanctuary integration sequence (v4.1, Dec 24, 2026)

Keep the existing Phase 0–9 and SK mission IDs. These new workstream IDs are additive and proposed implementation tickets, not completion claims. The [detailed asset and development plan](docs/KEEPSAKES_REWARDS_AND_COZY_PETS.md) contains dependencies, owner roles, acceptance criteria and estimated effort.

| Workstream / phase | Planned slice | Gate |
|---|---|---|
| GS-BASE-01 / Phase 0 | Proposed narrow beta candidate: #41 account/privacy/CI changes, selected #37 Journal export/billing guard, account-matched age and Creator screens; defer wider redesign | Candidate review and approved physical Android checklist; exact commit evidence; voice and billing off |
| GS-01 / Phase 0–2 | Review private asset inventory/rights and approved delivery; no runtime or binary upload by this plan | Authorized model copy, provenance/hash, device-compatible manifest + still |
| AV-01 / Phase 2 | One verified model in Creator and Cabin, idle only if real clip verified | Same active companion ID/chat/memory across look edits, safe fallback, measured phone budgets |
| KS-01 + BO-01 / Phase 6 | First genuine Worry Fire Keepsake on cedar shelf; separately equip owned Lantern (30 Sparks) | Canonical grant, server price, idempotent earn/spend, A/B ownership, static parity |
| GS-QA-01 / Phase 6 | Combined model/prop real Android proof; optional pet retest | 60 FPS target / 30 FPS saver, ≤50k visible triangles / ≤60 draw calls; 15-minute thermal/battery, safety, deletion and fallback |
| KS-02, BO-02, AV-02 / Phase 2–6 | Remaining Hearthside visuals, real prop compatibility and more named looks | One asset/slice at a time; no ownership loss or forced repurchase; scarf gated on rig |
| PET-01, PET-02 / Phase 6+ | Optional free static Ember tabby, then Gizmo; later Willow, Scout and Pip | One selected pet, hide/skip/select; no needs, payments or streak for starter; device approval; remaining unlock rules open |

Optional private local preview: Gizmo may load from the gitignored `assets/private-local/gizmo.glb` overlay on Geekett's machine, default hidden, with public CI skipping the missing file. Aria may load from the gitignored `assets/private-local/aria_cabin.glb` overlay, default hidden, seated in the Cabin armchair when shown. Pip stays Coming Soon. This does not change rewards or unlock rules.

The beta is not a promise to ship every collectible, named avatar, pet, world or animation. Existing main inspection at `5dd1059`: four canonical Keepsakes and six Boutique entries exist in server code; native companion anchor is empty, equipped décor renders placeholders, Cozy Pets is not implemented. PR #38 carries asset direction and documentation; #40 is a separate preview/private-storage proposal, #39 is closed/superseded and not to be merged, #41 and #37 are open and require reconciliation; stale #23 contains potentially reusable validator/renderer ideas, not a substitute for current authored worlds. No model runtime/workflow flags activated by this document.

## 7. Growth and App Store Launch Direction (Dec 18, 2026 plan)

This section incorporates the owner-supplied *SoulKindred: Growth and App Store Launch Plan*, dated Dec 18, 2026. Product goals are shared across all docs; commercial prices, published copy, category declarations, account setup and rollout decisions remain proposals until separately approved. The original draft includes competitor research; treat that as a dated snapshot, not verified current market data.

**Positioning:** a cozy 3D AI friend for calm, focus, and gentle self-care. Adults 18+ only; platonic, visibly AI, non-clinical, never a substitute for real people or professional support. Preserve the four bottom tabs and privacy-first experience.

| Growth idea | Product/development acceptance |
|---|---|
| First 3 Minutes | After the four-step Creator (look, voice preview, personality, name), offer a skippable first Worry Fire ritual and first earned Keepsake. Measure elapsed time and completion without saving worry content. Cabin/first connection works in text/static mode; no paywall or live mic. |
| Quiet Together / Cozy Desk | A calm hearth-side focus timer with a natural stop, optional sound, pause/exit and static/low-power mode. Optional user-initiated Focus Card shows only session duration, approved artwork and small wordmark; no mood, journal, name, chat, worry, IDs or memory. Tablet/desktop Cozy Desk remains later. |
| Fair pricing & trial | Free core; evaluate Plus CAD 9.99–12.99/mo and 79.99–99.99/yr (recommended test CAD 9.99/79.99). Original CAD 14.99/119.99 and later Circle CAD 24.99/199.99 remain hypotheses. Seven-day annual trial proposal: disclose renewal date, local price and cancel path upfront; day-five reminder only opted-in or in-app; no distress promotions. See [monetization](docs/MONETIZATION_STRATEGY.md). |
| Monthly Keepsake Chapters | Later optional curated chapter, with transparent free and possible Plus additions. Earned milestones remain permanent, no time pressure or pay-to-repair; no raw emotional content in share cards. |
| Store discovery | Draft Health & Fitness category (Apple secondary Lifestyle); title “SoulKindred: Cozy AI Friend”; keywords: cozy, calm, focus, study, journal, breathing, companion, cabin; avoid stuffing and unshipped voice words; capture actual adults-only release UI and audio/video rights. Reverify current platform rules before submission. No ranking, clinical, romance, or unshipped-feature claims. |
| Growing Cabin / proposed Growing Sanctuary | Earn deterministic décor and cosmetic variants by genuine completed moments; server-owned 40/day routine Sparks cap plus one-time discovery/milestone rules. Preview before redemption; baseline Cabin and earned items never lost on cancellation. See the [Keepsakes, Rewards, Creator roster & Cozy Pets asset plan](docs/KEEPSAKES_REWARDS_AND_COZY_PETS.md). The optional starter pet is free and follows Android baseline, avatar and combined-scene gates. |
| Small download & kind reviews | Bundle only optimized Cabin initially, deliver optional worlds on demand through versioned, validated assets; verify rights, integrity, caching and fallback. Review prompts only after voluntary positive milestones (e.g. Day 7 or completed focus), never after distress, Worry Fire, an error, startup or in exchange for rewards. |
| Cozy home-screen widgets | Post-launch experiment: optional quiet cabin artwork or neutral timer; no private content or relationship pressure. |

### Public launch preparation (after private beta)

- In-app report/flag on each AI reply (private, deliberate report, no automatic raw sensitive upload); explicit first-chat/voice data-sharing consent naming processors before transfer; memory off until opted in; usable free inspect/correct/export/erase and deletion. Public privacy-policy and deletion-request links, accurate store disclosures and reviewer test credentials; recheck Apple/Google requirements from official sources at submission ([Apple review](https://developer.apple.com/app-store/review/guidelines/), [Apple product page](https://developer.apple.com/app-store/product-page/), [Google AI content policy](https://support.google.com/googleplay/android-developer/answer/13985936), [Google deletion policy](https://support.google.com/googleplay/android-developer/answer/13327111/)).
- Android first; confirm developer account type and current [Google closed-test requirements](https://support.google.com/googleplay/android-developer/answer/14151465) in Play Console. Plan for at least 15 consenting adults if the proposed 12 opted-in / 14 continuous days rule applies; private pilot alone does not satisfy that gate. iOS/TestFlight is a separate later gate. Reverify platform requirements and asset-delivery choices (Play Asset Delivery / Apple Background Assets).
- Draft seven real screenshot beats: Cabin at dusk, Creator, Worry Fire/first Keepsake, Quiet Together, Walk-With-Me **only if shipped**, Memory Journal, Wellness. 15–30s actual capture; captions work muted; licensed quiet ambience. Icon warm amber window/friendly adult Kindred against evening blue/plum; avoid childlike/romantic art. Unshipped screens must be omitted or replaced; never show a mockup as working footage.
- Organic growth: opt-in Focus Cards, cozy hearth clips, build behind-the-scenes as Geekett, approved waitlist and tester stories only with consent. No public posts, spending, outreach or submission without approval.
- First month after public launch: week 1 fix crashes/auth/device performance; week 2 fix top three feedback issues and review discovery; week 3 ship small decor improvement if ready; week 4 evaluate widgets and Keepsake Chapters. Measure Creator completion, time to first meaningful moment, Day 7/30 voluntary return, optional focus completion, trial starts/conversions/cancellations only when enabled, provider costs and privacy-safe aggregates. No distress-based targeting or tracking private content.
