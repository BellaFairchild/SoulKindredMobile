# SoulKindred — Living Product Vision & Delivery Roadmap

> **Calm. Caring. Connections.**
> *Create your Kindred. Find your calm. Journey together.*
>
> **Living baseline**: Merges the ethical, safety, and engineering gates of Build Plan v4.0 with the 100x **Ambient Calm & Connection Platform** vision and the **stylized 3D environments first** architecture. See [AGENTS.md](AGENTS.md) for operational rules and repo layout.

---

## 1. North Star Vision (100x Platform)

SoulKindred is an adult (18+) AI companionship and calm-presence platform where **chat is part of the experience, not the entire experience**. Rather than trapping people inside an endless text loop, SoulKindred pairs a personalized AI best friend with living stylized 3D sanctuaries, quiet co-presence, user-owned memory, and gentle bridges back into the real world.

### Five Core Experience Pillars
| Pillar | Experience |
| :--- | :--- |
| **Create** | Shape a Kindred in four effortless steps—look, voice, personality, and name—with calm defaults and opt-in memory. |
| **Connect** | Text and natural voice conversation backed by transparent, user-controlled autobiographical memory. |
| **Journey** | Spend time together inside interactive living 3D sanctuaries and shared rituals (Cabin, Reflection Lake, Worry Fire, Serenity Garden, Resting Room). |
| **Unwind** | Optional mood check-in, private journal, breathing, tapping, body scan, affirmations, and real-data Insights. |
| **Circle** | Multiple Kindreds with distinct identities, private/shared memory boundaries, and future cozy shared spaces. |

### Five 100x Expansion Pillars
1. **Ambient Co-Presence & Body-Doubling**: Quiet presence beside you while working, studying, or winding down—including focus sessions by the hearth, desktop/tablet *Cozy Desk* mode, and *Walk-With-Me* audio mode (earbuds in, ambient soundscape + silence-tolerant voice while walking outside).
2. **Autobiographical Memory & Anti-Surveillance Vault**: Continuity across life chapters (gentle temporal follow-ups, seasonal keepsake books) paired with verifiable user ownership—transparent Memory Journal, one-tap true erasure, and portable open-format export.
3. **Real-World Bridge**: An AI companion designed to *expand* real life, not replace it—*Social Rehearsal & Courage Mode* (practicing hard conversations + 60-second grounding), opt-in real-world micro-quests/postcards, and future *Human + Kindred Cozy Spaces* where real long-distance friends can gather around a virtual campfire.
4. **Creator World Ecosystem**: A versioned `SceneManifest` SDK allowing curated indie 3D environment artists, lo-fi composers, and mindfulness guides to publish interactive **3D Journey World Packs** (e.g., *Kyoto Rain Teahouse*, *Midnight Sleeper Train*, *Pacific Northwest Ferry*) on a revenue share.
5. **B2B2C Well-Being & Aging-in-Place**: Explicitly non-clinical, privacy-first, anti-addictive positioning that unlocks university/remote-employer well-being partnerships and accessible voice-first companionship for older adults aging in place.

---

## 2. Decided Architecture vs. Unapproved Hypotheses

Keep these two lists strictly separate so planning hypotheses are never mistaken for committed specs or live features.

### Decided & Carried Forward
- **Core Stack**: Expo SDK 54 / React Native 0.81 / TypeScript / Expo Router 6 (`expo-dev-client`) + Clerk identity + Convex trusted backend (queries, mutations, actions, scheduled jobs, vector search) + **LiveKit** (WebRTC rooms & Agents for real-time voice) + **Inworld** (expressive low-latency TTS/STT via LiveKit Agents plugin) + RevenueCat (native billing, disabled during beta).
- **Navigation**: Four bottom tabs (`Home`, `Journal`, `Chat`, `Wellness`); `Insights` inside Wellness/Mood/Settings; `Journeys` launched from Home; `Get Help` reachable before login and from Home, Chat, and Settings.
- **Visual Direction (V2–V2.5+)**: **Stylized 3D environments first**—lightweight, compressed glTF/GLB 3D scenes with baked/stylized lighting, gentle camera presets, time-of-day shifts, subtle ambient particles, layered ambient audio stems, and expressive companion states targeting smooth performance within strict mobile memory/asset budgets on midrange Android, paired with a first-class static 2D fallback for reduced motion and low-power devices. Legacy unoptimized prototypes (`src/components/livingWorld/*`, 50 MB `CabinScene.glb`) remain quarantined and are never reused.
- **Server-Owned Economy & Access**: All check-ins, streaks, Rest Mode, milestones, Sparks ledgers, inventory, entitlements, LiveKit room tokens, and usage quotas are computed and enforced server-side in Convex from verified Clerk identity.
- **Ethical Boundaries**: Explicit AI identity, no clinical claims, no guilt/scarcity/paid streak repair, earned-only Sparks (no cash conversion, no loot boxes), and zero paywalls on crisis help, privacy, deletion, or core wellness.

### Open Hypotheses (Require Measured Data & Owner Sign-Off Before Launch)
- **Subscription Pricing (CAD)**: Free (\$0), Plus (\$14.99/mo or \$119.99/yr), Circle (\$24.99/mo or \$199.99/yr).
- **Voice Allowances & Unit Economics (Inworld + LiveKit)**: Switching from ElevenLabs to **Inworld TTS** (~US\$10–\$25 per 1M chars depending on Flash vs. Realtime TTS-2 tier, ~0.7¢–2¢/min of speech) + **LiveKit** (agent session + WebRTC transport) significantly improves margins compared to ElevenLabs, making 60–120 voice min/mo on Plus much more viable. **Gate**: still meter combined LiveKit + Inworld + LLM per-minute costs across 50th/95th percentile sessions in Phase 4–5 and verify ≥60% contribution margin (\$5.10 CAD/mo max variable cost on Plus monthly; \$3.40 on annual) before selling.
- **Sparks Economy & Boutique Catalog**: 40 Sparks/day routine cap, one-time discovery/milestone bonuses, cosmetic pricing, and direct-purchase Expansion / Makeover / Style / Voice Top-Up packs.
- **Growth & B2B2C Targets**: Creator completion (80%+), 3 days in week 1 (50%), D7/D30 retention (35%+/20%+), free-to-paid conversion (3–6%), monthly churn (<8%), and B2B2C pilot pricing.
- **Final Creative Names**: Curated preset names (`Best Friend`, `Gentle Soul`, `Playful Spirit`, `Wise Guide`), voice roster (`Serenity`, `Sunny`, `Sage`, `Ember`), and milestone titles.

---

## 3. Visual Architecture: The `SceneManifest` Contract

Every living world—whether first-party (Cabin, Reflection Lake, Worry Fire, Serenity Garden, Resting Room), a Horizon 3 Creator World Pack, or a Horizon 4 AR/XR spatial extension—conforms to one versioned `SceneManifest`:

- **Identity & Packaging**: `sceneId`, `manifestVersion`, `rendererType` (`"spatial-3d"` primary for live 3D environments; static 2D fallback asset required for every scene), compressed glTF/GLB + texture bundle refs (strict mobile size/VRAM budget), and device capability tier.
- **Atmosphere**: Stylized 3D environment meshes & baked/real-time lighting presets, gentle camera positions/bounds, time-of-day / season lighting variants, subtle ambient motion/particles (firelight, rain, water ripples), and layered ambient audio stems.
- **Companion & Interaction**: 3D anchor coordinates/bounds for companion placement, allowed expression/pose state IDs (`greet`, `idle`, `listen`, `speak`, `sit`, `rest`, `release_worry`, `toss_pebble`), interactive ritual hotspots, and participant capacity (`1` initially; `2–3` for Circle/shared rooms).
- **Accessibility**: Mandatory static 2D reduced-motion / low-power fallback, audio-only mode support, contrast-safe HUD overlays, and zero reliance on live 3D to reach chat or crisis help.

---

## 4. Phased Delivery Roadmap (Horizons 1 → 4)

### Horizon 1 — Trustworthy Habit, Living 3D Sanctuary & Memory *(Now → 3 Months)*

| Phase | Target | Scope & Deliverables | Exit Gate / Evidence |
| :--- | :--- | :--- | :--- |
| **Phase 0 • Baseline** *(In Progress)* | Beta | Cloud env setup (PR #7), companion persona wired into chat + stricter onboarding validation + Android storage permission cleanup (PR #8), legacy prototype pruning PR, and real-device Android beta QA ([checklist](docs/ANDROID-BETA-TEST-CHECKLIST.md)). | Local checks pass (`test:safety`, `test:beta`, `tsc`, `expo export`), Android A01–A07 & A10 pass on real test device, owner sign-off. |
| **Phase 1 • Daily Progress** *(Next — V1)* | V1 | Pressure-free check-in engine: cumulative `Days Together` (never resets), optional consecutive streak, free `Rest Mode` (pauses streak, suppresses reminders), milestone registry (`1, 3, 7, 14, 30, 60, 90, 180, 365` lifetime days), and dormant ledger/entitlement interfaces. **No billing.** | Server deduplication, timezone/DST/midnight/travel/offline bounded-sync (48h) & ownership tests pass in Convex; navigation, journal, privacy, and crisis support unchanged. |
| **Phase 2 • 3D Living Sanctuary & Creator** *(V2)* | V2 | Build the `SceneManifest` runtime + stylized, optimized **3D Companion Cabin** (compressed glTF/GLB with time-of-day lighting, gentle camera framing, and instant static 2D fallback for reduced motion/low-power devices); ship the **Four-Step Kindred Creator** (Look presets, Voice previews, 4 Personalities, Name & explicit opt-in Memory consent) with draft resume and non-destructive editing. | Smooth FPS & memory/thermal compliance on midrange Android, instant 2D fallback with reduced motion or low-power mode, Creator finishes with defaults, editing companion preserves ID/chat/memory. |
| **Phase 3 • Autobiographical Memory & Vault** *(V2)* | V2 | Structured memory extraction (source ID, category, confidence, sensitivity, expiration), temporal follow-up arcs, **Memory Journal** UI (inspect, correct, pin, pause, portable export, forget, erase all), and strict private-journal exclusion by default. | New-session recall accuracy, cross-user & cross-companion isolation tests, cascading deletion removes embeddings/summaries immediately and blocks re-extraction. |

### Horizon 2 — Voice, Ambient Co-Presence & Sustainable Revenue *(3 → 9 Months)*

| Phase | Target | Scope & Deliverables | Exit Gate / Evidence |
| :--- | :--- | :--- | :--- |
| **Phase 4 • Voice Studio & Walk-With-Me** *(V2)* | V2 | **LiveKit** WebRTC rooms (`@livekit/react-native` + Expo dev build) + LiveKit Agents worker with **Inworld TTS/STT** plugin; Convex mints short-lived room tokens after Clerk auth & quota checks; cached voice previews, push-to-talk + duplex barge-in, canonical text transcript/captions, interruption/call handling, and **Walk-With-Me Audio Mode** (ambient soundscape mix + silence-tolerant voice). Explicit mic opt-in; no background recording. | All 4 curated synthetic Inworld voices play/interrupt/recover cleanly over LiveKit; chat remains usable without voice; combined LiveKit + Inworld + LLM costs measured across 50th/95th percentile usage. |
| **Phase 5 • Kindred Plus Billing & Usage Guardrails** *(V2)* | V2 | Native RevenueCat sandbox (Apple/Google) bound to Clerk user ID, authenticated webhook deduplication & out-of-order reconciliation, atomic usage reservations/settlements, monthly spend caps, and emergency kill switches. | Sandbox purchase, restore, cancel, grace period, refund, webhook replay, and login-switch tests pass; **owner approves measured ≥60% paid contribution margin before production.** |
| **Phase 6 • Calm 3D Journeys, Co-Presence & Sparks** *(V2.5)* | V2.5 | Living stylized 3D **Reflection Lake**, **Worry Fire** (ephemeral release by default), **Serenity Garden**, and **Resting Room** (each with a static 2D fallback); **Quiet Together / Focus Co-Presence** timer; earned-only **Sparks** ledger (40/day cap), **Journey Passport**, **Keepsakes**, and **Kindred Boutique**. | Atomic earn/spend ledger (never negative, idempotent, offline-safe), zero paywalls on distress/wellness, and device battery/thermal/FPS checks in 15-min 3D co-presence sessions. |

### Horizon 3 — Real-World Bridge, Circle & Creator Ecosystem *(9 → 18 Months)*

| Phase | Target | Scope & Deliverables | Exit Gate / Evidence |
| :--- | :--- | :--- | :--- |
| **Phase 7 • Real-World Bridge & Kindred Circle** *(V3)* | V3 | **Social Rehearsal & Courage Mode** + opt-in **Real-World Postcards**; **Kindred Circle** (2–3 companions sharing a 3D sanctuary & LiveKit room with server turn coordinator, distinct Inworld voices, strictly isolated private vs. explicitly approved shared group memory, safe downgrade archiving) + Circle tier. | Zero private-memory leakage into group context, no runaway AI loops, safe downgrade preserves archived companions/memories, and Circle unit economics approved. |
| **Phase 8 • 3D Creator World Packs & Cozy Desk** *(V3.5)* | V3.5 | **Scene Manifest SDK** & review pipeline for curated indie 3D artist/composer Journey Worlds (revenue share, automated poly/texture/bundle validation + rights verification); **Cozy Desk** ambient 3D mode on tablet/web/desktop for low-cost workday body-doubling. | External creator 3D pack validates cleanly against `SceneManifest`, passes mobile memory/VRAM/FPS budget + 2D fallback checks, and fulfills permanent-ownership entitlements cleanly. |

### Horizon 4 — Shared Human Spaces, B2B2C & Spatial XR *(18 Months+)*

| Phase | Target | Scope & Deliverables | Exit Gate / Evidence |
| :--- | :--- | :--- | :--- |
| **Phase 9 • Human + Kindred Spaces, B2B2C & Spatial XR** *(V4+)* | V4+ | Invite-only **Human + Kindred Cozy Rooms** (two real friends/partners sharing a 3D campfire space & LiveKit audio room with optional Kindred prompts); **B2B2C pilots** (universities, remote employers, voice-first aging-in-place with accessibility certification); optional **AR/XR/headset spatial mode** extending the existing 3D `SceneManifest` renderer if device benchmarks justify complexity. | Independent security/privacy review for multi-human rooms, institutional compliance/accessibility sign-off, and proven device performance for any AR/XR spatial add-on. |

---

## 5. Non-Negotiable Release Blockers

Any of the following blocks a release across all horizons:
- Cross-account or cross-companion data access or memory leakage
- Exposed provider secret or client-trusted balance/entitlement/owner ID
- Broken account deletion or incomplete memory/embedding purge
- Unsafe crisis behavior, missing offline `Get Help`, or paywalls shown during distress
- Uncontrolled paid API spend (missing quota reservation, idempotency, or kill switch)
- Crash loops or unverified real-device claims

---

## 6. Immediate Next Ticket (Phase 1 — V1 Rewards Foundation)

Once Phase 0 PRs and Android beta checks are approved:
1. Audit existing user/progress schema in [convex/schema.ts](convex/schema.ts).
2. On a new feature branch, add `dailyCheckins`, `userProgress`, and `userMilestones` tables/functions in Convex implementing cumulative `Days Together`, optional consecutive streak, free `Rest Mode`, and the milestone registry.
3. Add comprehensive tests for Clerk ownership, duplicate check-in idempotency, IANA timezone/DST/midnight boundaries, bounded offline late sync (48h), and Rest Mode freeze behavior.
4. Prepare—but do **not** activate—Sparks ledger and entitlement interfaces; keep billing off and preserve existing navigation, journal, privacy, and crisis support.
5. Open a PR with full verification evidence for owner review.
