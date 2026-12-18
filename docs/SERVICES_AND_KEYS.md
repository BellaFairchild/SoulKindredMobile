# Outside services and where each key lives

Two places hold settings:

- **App** (`EXPO_PUBLIC_...` in `.env.local` or EAS build settings). Anything here is packed inside the app, so anyone who has the app can read it. Only public or restricted values go here.
- **Convex dashboard** (server settings). Secret keys live only here. The phone can never read them.

| Service | What it does | App (public only) | Convex dashboard (secret) |
|---|---|---|---|
| Clerk | Sign-in | `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` | `CLERK_JWT_ISSUER_DOMAIN`; `CLERK_SECRET_KEY` (server only, same Clerk instance, required by account deletion; never in Expo) |
| Convex | Database and server code | `EXPO_PUBLIC_CONVEX_URL` | n/a |
| Anthropic (Claude) | Chat replies | none | `ANTHROPIC_API_KEY`, optional `ANTHROPIC_MODEL` |
| OpenAI | Memory search (embeddings) | none (removed) | `OPENAI_API_KEY` |
| LiveKit | Real-time WebRTC voice rooms & Agents (switched off for beta) | `EXPO_PUBLIC_LIVEKIT_URL` (public WSS URL only, needed when voice turns on) | `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` (server-only; Convex mints short-lived room tokens) |
| Inworld | Expressive TTS / STT voice models via LiveKit Agents (switched off for beta) | none | `INWORLD_API_KEY` (server/agent worker only, or managed via LiveKit Cloud Inference) |
| RevenueCat | Purchases & entitlements (off during beta; `BETA_PAYMENTS_ENABLED = false`) | `EXPO_PUBLIC_RC_IOS`, `EXPO_PUBLIC_RC_ANDROID` (public SDK keys only) | `REVENUECAT_SECRET_API_KEY` (server restore verification), `REVENUECAT_WEBHOOK_AUTH_TOKEN` (authenticated `POST /webhooks/revenuecat` verification) |
| Kill switches | Emergency spend & feature cutoffs | none | `VOICE_EMERGENCY_KILL_SWITCH`, `BILLING_EMERGENCY_KILL_SWITCH`, `PAID_AI_EMERGENCY_KILL_SWITCH`, `BILLING_SANDBOX_ENABLED` |
| Sentry | Crash reports (no replay, no personal data) | `EXPO_PUBLIC_SENTRY_DSN` (off if empty) | none |
| Google and Facebook sign-in | Buttons on the sign-in screens. They show a clear "not available yet" message until Clerk sign-in is added. | none yet | none |
| Ready Player Me, DiceBear | Avatar pictures | none (public web addresses) | none |
| Expo / EAS | Builds | project id in `app.json` (public) | none |

Never put these in the app: OpenAI, Inworld, LiveKit API secrets, Anthropic, RevenueCat secret/webhook keys, or Clerk secret keys.

## Local and CI secret check

Run `npm run check:secrets` before opening a PR. It scans client source, root app configuration, text assets, and local `.env*` files. Findings report only the file, line number and rule; never paste values into logs or PR comments. Newly proposed `EXPO_PUBLIC_*` names require an explicit review and update of the public-name allowlist. This guardrail catches known patterns and unapproved names, not every possible credential or git history. Keep actual provider secrets in the approved server's settings. CI requires no provider credentials and does not deploy.

## Rules for Convex code

Every query, mutation and action the phone can call must find out who is signed in
(`convex/lib/auth.ts`), and only touch records whose `userId` equals that person's Clerk id.
Work only our own server code should do is an `internal` function (saving messages,
saving memories, reading memories, rate limits). New tables (moods, journals) must follow the same rules.
