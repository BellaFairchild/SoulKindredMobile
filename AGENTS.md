# SoulKindred — Agent & Engineering Handbook

> **Calm. Caring. Connections.**
> Read this file and [ROADMAP.md](ROADMAP.md) before making changes. The roadmap is the source of truth for sequencing and growth; operational docs describe current contracts and labeled future work. Never infer launch approval from a draft.

## 1. Product Identity & Non-Negotiables

- **Audience**: Adults **18+ only** (initially English-speaking users in Canada and the US). Age eligibility is checked before sign-up; store only the adult eligibility flag, never raw birth dates.
- **Explicit AI boundaries**: Companions are explicitly AI—never human, sentient, romantic partners, therapists, or crisis services. Never claim the AI needs the user, misses them, or suffers when they leave. Never use guilt, jealousy, exclusivity, countdown pressure, or fake scarcity.
- **Anti-manipulation retention**: `Days Together` lifetime progress never resets. Streaks are optional; `Rest Mode` is free and pauses streaks without penalty. No paid streak repairs, no leaderboards, no relationship rankings, and no loot boxes.
- **Never paywall safety or ownership**: Crisis support (`Get Help`), privacy controls, memory editing/erasure, data export, account deletion, and core wellness tools are always free and accessible—even during provider outages or after cancellation.
- **Navigation baseline**: Preserve the four bottom tabs (`Home`, `Journal`, `Chat`, `Wellness` in `app/(drawer)/(tabs)/_layout.tsx`). Keep `Insights` secondary inside Wellness/Mood/Settings (real data only—never show fabricated metrics). Keep `Get Help` reachable before login and from Home, Chat, and Settings. Do not add a fifth bottom tab for Journeys (launch Journeys from Home).

## 2. Repository Map: Active Code vs. Legacy Quarantine

SoulKindred has a stabilized beta surface alongside older prototype files. **Always work in the active paths below and do not edit or import from quarantined legacy files into new features.**

### Active Source of Truth
- **Routing & Beta Screens**:
  - `app/_layout.tsx`, `app/index.tsx`, `app/(auth)/*`, `app/Onboarding/companion-setup.tsx`
  - `app/(drawer)/_layout.tsx`, `app/(drawer)/(tabs)/*` (`index.tsx`, `journal.tsx`, `chat.tsx`, `wellness.tsx`)
  - `app/(drawer)/profile.tsx`, `companion.tsx`, `mood.tsx`, `insights.tsx`, `settings.tsx`, `support.tsx`, `app/get-help.tsx`, `app/tools.tsx`, `app/legal/*`
- **Active UI & State**: `src/components/beta/*`, `src/components/chat/ChatScreen.tsx`, `src/components/chat/ChatBubble.tsx`, `src/components/help/GetHelpScreen.tsx`, `src/components/nav/SoulDrawerContent.tsx`, `src/components/tools/NotchedTabBar.tsx`, `src/context/AppTheme.tsx`, `src/context/AuthContext.tsx`, `src/constants/features.ts`, `src/constants/age.ts`, `src/hooks/useChat.ts`
- **Trusted Backend (Convex)**: `convex/schema.ts`, `convex/lib/auth.ts`, `convex/lib/safety.ts`, `convex/users.ts`, `convex/conversations.ts`, `convex/messages.ts`, `convex/chat.ts`, `convex/memories.ts`, `convex/reflections.ts`, `convex/rateLimit.ts`, `convex/account.ts`
- **Tests & Checklists**: `tests/safety.test.mjs`, `tests/beta.convex.test.js`, [docs/SERVICES_AND_KEYS.md](docs/SERVICES_AND_KEYS.md), [docs/BETA-FIX-VERIFICATION.md](docs/BETA-FIX-VERIFICATION.md), [docs/ANDROID-BETA-TEST-CHECKLIST.md](docs/ANDROID-BETA-TEST-CHECKLIST.md)

### Legacy Prototype Quarantine (Do Not Extend or Import)
The following older prototypes remain in the repo until approved for pruning in a dedicated cleanup PR:
- `src/components/livingWorld/*` (`CabinScene.tsx`, `FriendModel.tsx`, `LivingWorldCanvas.tsx`, etc.) and `assets/models/CabinScene.glb` (50 MB)
- `src/components/FriendChat/*`, `src/components/onboarding/OnboardingWizard.tsx`, `src/components/tools/LegacyBurnScreen.tsx`
- `src/utils/rpm.ts`, `src/utils/rpm2d.ts`, `src/services/cache/rpmIconCache.ts`, `src/utils/paymentService.js`, `src/utils/voiceService.ts`
- `src/services/ai/*`, `src/services/audio/*`, `src/context/ThemeContext.jsx`, `src/styles/glowEffects.js`, `src/state/useSoulKindred.ts` (Ready Player Me state)

## 3. Hard Engineering, Security & Privacy Rules

1. **Server-derived ownership only**: Every public Convex query and mutation must resolve the signed-in user via Clerk auth helpers in [convex/lib/auth.ts](convex/lib/auth.ts) (`requireUser`, `requireBetaUser`, `getOwnedConversation`). Actions must authenticate and delegate DB ownership checks to an internal query/mutation (actions cannot directly access the DB). Never accept or trust client-supplied `userId`, `ownerId`, balances, entitlements, or reward amounts.
2. **Internal-only sensitive mutations**: Keep arbitrary chat-turn/memory writes, raw ledger credit/debit, usage reservations and deletion purges inaccessible to clients. Authenticated public domain mutations (e.g. completing a Journey) may atomically compute and write server-owned ledger entries, never accept arbitrary rewards.
3. **Zero secrets in the mobile bundle**: Never put Anthropic, OpenAI, Inworld, LiveKit API secret, Meshy, RevenueCat secret, or Clerk secret keys in `EXPO_PUBLIC_*` or client code. Mobile voice sessions must connect only with short-lived, room-scoped LiveKit tokens minted server-side after ownership and quota checks. Follow [docs/SERVICES_AND_KEYS.md](docs/SERVICES_AND_KEYS.md).
4. **Crisis & sensitive data boundaries**:
   - Crisis detection ([convex/lib/safety.ts](convex/lib/safety.ts)) must never save or embed raw user crisis text—only category flags and the safe placeholder turn.
   - Never send private journal text, mood notes, or Worry Fire content to marketing analytics or unconsented third-party AI/voice providers.
   - Keep Sentry strictly scrubbed (no PII, no session replay, no breadcrumbs containing user text).
5. **Typed, deterministic server contracts**:
   - Use strict Convex validators (`v.object(...)`) instead of `v.any()` for new or updated inputs.
   - Use idempotency keys (`requestId`, `eventId`, provider webhook event IDs) and atomic mutations for chat sends, daily check-ins, Sparks ledgers, inventory grants, and usage reservations.
   - Companion responses may emit only typed, manifest-validated scene/expression cues—never arbitrary model-invented animation or command names.
6. **Feature flags & spend gates**:
   - Unfinished or paid features default **off** in [src/constants/features.ts](src/constants/features.ts) (`VOICE_ENABLED = false`, `BETA_PAYMENTS_ENABLED = false`) until tests, unit-economics checks, and owner sign-off pass.
   - Stop and ask the owner before enabling real purchases, triggering paid third-party API trials, running destructive schema migrations, or changing production/live deployments.

## 4. Visual Direction

- **Stylized real-time 3D first**: Build stylized, cozy real-time 3D sanctuaries and rigged companions (`three` / React Three Fiber + `expo-gl` on mobile WebGL, with native renderer options behind the same contract) targeting **60 FPS on midrange Android** (30 FPS battery-saver cap in Quiet Together co-presence).
- **Strict mobile 3D asset budgets**: Never bundle raw multi-tens-of-MB prototypes (keep the legacy 50 MB `assets/models/CabinScene.glb` quarantined). Ship compressed glTF/GLB assets (Draco/Meshopt geometry + KTX2/WebP textures) within **≤ 8 MB per sanctuary**, **≤ 4 MB per companion rig**, **≤ 50k visible triangles**, and **≤ 60 draw calls**; load non-default worlds via cached versioned asset bundles.
- **Private 3D assets**: New 3D source and distributable model files (including pets, keepsakes, props, companions, and sanctuaries) belong in owner-controlled private storage. Public GitHub changes may include approved still previews and asset documentation only, unless Geekett separately approves public distribution of the specific model. Never commit private download links, credentials, or private archive files. Keep existing tracked assets untouched unless a separate cleanup is approved.
- **Renderer abstraction & mandatory fallback**: Drive every 3D scene, camera rig, lighting preset, ritual hotspot, ambient audio stem, and companion animation state through the versioned `SceneManifest` contract (`rendererType: "spatial-3d"` primary, with mandatory static 2D fallback for reduced motion, web, missing GLB, WebGL context loss, or low-tier devices). Quiet Together battery-saver stays in 3D at a 30 FPS cap. Chat and `Get Help` must never depend on live 3D to load.

## 5. Agent Workflow & Verification

Optional: use the [AI workflow starter kit](docs/ai-workflow/README.md) for ticket templates and the [skill menu](skills.md) for task-specific instructions. These do not replace the required rules or roadmap.

1. **Scope**: Review the repo first, pick the smallest safe change, and work on a dedicated feature branch off `main`.
2. **Preserve baseline**: Do not break auth, 18+ gating, crisis help, journal/mood isolation, or account deletion. Keep migrations additive and reversible.
3. **Verify before reporting**:
   ```bash
   npm ci --legacy-peer-deps --no-audit --no-fund
   npm run test:safety
   npm run test:beta
   npx tsc --noEmit
   CI=1 EXPO_OFFLINE=1 npx expo export --platform all --output-dir /tmp/soulkindred-export && rm -rf /tmp/soulkindred-export
   ```
4. **Evidence over claims**: Report exact commands run, test counts, what was **not** run, and any blockers. Never claim real-device QA from unit tests, bundle exports, or emulator runs alone—use [docs/ANDROID-BETA-TEST-CHECKLIST.md](docs/ANDROID-BETA-TEST-CHECKLIST.md) for Android device sign-off.
5. **Approval**: Open a pull request against `main` with summary + verification evidence. **Never merge to `main` without owner consent.**

## 6. Documentation Discipline

This repo uses a **2-file root context pack** (`AGENTS.md` + [ROADMAP.md](ROADMAP.md)) plus specialized technical, QA, and commercial docs in `docs/`. Roadmap sections 6–7 govern release sequencing and growth; check actual code before implementing a spec. Older names and numerical proposals are not migration instructions. The replaced prototype specifications remain in Git history for reference, not as current requirements. When an architecture decision, schema contract, or release gate changes, update the relevant section here or in `ROADMAP.md` in the same PR rather than adding new overlapping Markdown files.

## 7. Growth and launch acceptance

- First Three Minutes: skippable four-step Creator → Cabin → optional Worry Fire → genuine first Keepsake. No simulated rewards, paywall, or live mic; fallback is required.
- Quiet Together and Cozy Desk: optional timer/audio, quiet stop, preview-only share until explicit user action. Focus Card contains duration, approved art and wordmark only. No private data, shame or review incentives.
- Keep all core wellness, Cabin/Creator, privacy, memory controls, deletion and Get Help free. Sparks earned only (40 routine/day); no paid currency or streak repairs. Plus prices and trial are proposed CAD numbers, not live products; Circle later.
- Add a consent gate before external AI/voice sharing, in-app reporting on AI replies, public privacy/deletion links and accurate store disclosures before public submission. Never claim features not present in the exact build. Retain 18+ no romance/clinical claims.
- App Store, Google Play, marketing, testing invites, paid integrations and production activation require separate owner approvals. Follow Android-first physical device gates; verify current official store requirements at release time.
- Cozy audio: approved **Soft Ember Glow** reference is gentle fireplace, faint window rain, no sharp pops. Audio off by default, opt-in volume and stop/background/sign-out handling, local/validated licensed loops (not live TTS). See [asset rights](docs/3D_ASSET_LICENSES.md).
