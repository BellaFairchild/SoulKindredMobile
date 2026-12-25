# Rewards and Monetization Test Plan — SoulKindred

> Aligned with [ROADMAP.md](../ROADMAP.md) (§6–7) and [AGENTS.md](../AGENTS.md), Dec 18, 2026; integration update Dec 24, 2026. Current code is the implementation contract; future ideas require verification and approval.

## Scope
Current private Android gate is [SK-003 Android checklist](ANDROID-BETA-TEST-CHECKLIST.md). This plan extends it as features land; no box or sandbox is marked as passed. Use disposable development adults/accounts; synthetic inputs, no real crisis outreach or private content in logs. Run existing `npm run test:safety`, `npm run test:beta`, `npx tsc --noEmit` and Android bundle on the pinned candidate. Do not invent runners or test counts. Real phone evidence is separate.

| Area | Required regression evidence |
|---|---|
| Progress (`tests/progress.convex.test.js`, `tests/checkinQueue.convex.test.js`) | one midnight-local calendar credit per user/day, lifetime never resets, optional streak/Rest Mode, DST and B.C. zone, bounded 48h offline, duplicate/invalid/future event, expectedAccount and account switching. A12 only dormant-card fixture. |
| Journeys/Sparks (`tests/journeys.convex.test.js`) | 40/day routine cap, one-time eligible discovery, actual completion vs abort/open, server price and atomic earned wallet, negative balance rejected, duplicate redemption, no paid Sparks/grace grants, no raw Worry Fire text in request/storage or analytics. |
| Creator/first moment | 18+, four steps and defaults, optional first Worry Fire and confirmed first Keepsake only, no forced disclosure/mic/payment, static fallback, restart/ownership. |
| Named 3D Kindred (AV-01 / AV-02, planned) | approved rights, hash/rig/clip/still; same saved identity/chat/memory across edits, old look fallback, wrong account denied; missing/corrupt asset, context loss and scene switching on physical Android. |
| Hearthside display (KS-01 / KS-02, planned) | canonical first ritual grant once, display genuine owned object/still after reconnect/relaunch, unearned hidden, skip safe, account A/B, correct deletion; Worry Fire text never retained. |
| Physical Boutique (BO-01 / BO-02, planned) | accurate preview + canonical price, no unready fake object, insufficient/unknown/duplicate/concurrent spend, event replay only same item/activity, idempotent desired equip, one per category until reviewed slot migration; no lost ownership/rebuy; static parity, distress suppress. |
| Cozy Pets (PET-01 / PET-02, planned) | free optional Ember independent of streak/payment; no pet default, choose/name/show/hide, one active, no feed/needs/AI calls/sounds by default, correct persistence/account switch/delete; static fallback; no additional species before gate. |
| Combined 3D (GS-QA-01, planned) | rights + authorized private distribution, manifest checksums/scale/anchors, ≤8 MB sanctuary / ≤4 MB rig / ≤50k visible triangles / ≤60 draw calls, 60 FPS target and 30 FPS battery saver, 15 minutes measured thermals/battery, corrupted/unavailable asset and model swap/fallback; no raw models or access links in public repo. |
| Quiet Together | timer pause/end and sound opt-in, completed focus event once, no background voice, 15-minute physical device thermals and fallback; Focus Card duration/art/wordmark only, local preview, explicit share and no automatic upload. |
| Memory and wellness | always-free core wellness/Creator/Cabin, own journal data, memory opt-in inspect/correct/export/erase, cross-user isolation and complete deletion. |
| Ethics | crisis help accessible offline and despite limits; no promotions/review prompts/celebrations during distress, no review after Worry Fire/error/startup, no reward for review, notifications opt-in and Rest Mode free. |
| Store readiness (later, before public launch) | consent before sending data to AI/voice, deliberate report on each AI reply, public privacy/deletion links, store disclosures and reviewer login; verify current platform rules and screenshots from shipped UI only. |
| Billing (`tests/billing.convex.test.js`, separately approved sandbox) | webhook auth, sandbox vs prod, replay/order, restore, purchase/cancel/grace/refund/expiry, cross-account switch, no loss of own data, owned cosmetics or progress. Exact localized trial terms/day-five consented neutral reminder/cancel path; no paid rewards. |
| Voice (`tests/voice.convex.test.js`, separately approved sandbox) | Inworld + LiveKit authenticated scoped tokens, reservation settlement/release, caps/kill switch, opt-in mic, interruption, text fallback, transcript safety and discarded metadata before normal reply/storage. |
| Release | private Android physical device signed off before further expansion; later separate Apple/Google sandbox device checks, documented costs >=60% paid contribution margin, public rollout owner sign-off. |

Report Pass/Fail/Blocked/Not run with SHA, device, date, sanitized evidence and blockers. Documentation changes alone are not QA or permission to deploy; keep voice/billing off until approved gates.
