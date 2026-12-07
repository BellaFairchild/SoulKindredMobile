# Outside services and where each key lives

Two places hold settings:

- **App** (`EXPO_PUBLIC_...` in `.env.local` or EAS build settings). Anything here is packed inside the app, so anyone who has the app can read it. Only public or restricted values go here.
- **Convex dashboard** (server settings). Secret keys live only here. The phone can never read them.

| Service | What it does | App (public only) | Convex dashboard (secret) |
|---|---|---|---|
| Clerk | Sign-in | `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` | `CLERK_JWT_ISSUER_DOMAIN` (the Clerk "secret" key is never needed in the app) |
| Convex | Database and server code | `EXPO_PUBLIC_CONVEX_URL` | n/a |
| Anthropic (Claude) | Chat replies | none | `ANTHROPIC_API_KEY`, optional `ANTHROPIC_MODEL` |
| OpenAI | Memory search (embeddings) now; voice transcription later | none (removed) | `OPENAI_API_KEY` |
| ElevenLabs | Spoken voice (switched off for the beta) | none (removed) | `ELEVENLABS_API_KEY` (needed only when voice comes back) |
| RevenueCat | Purchases (paid plan comes later) | `EXPO_PUBLIC_RC_IOS`, `EXPO_PUBLIC_RC_ANDROID` (public SDK keys) | none yet |
| Sentry | Crash reports (no replay, no personal data) | `EXPO_PUBLIC_SENTRY_DSN` (off if empty) | none |
| Firebase (old, being moved to Convex) | Old companion, user, mood and chat code | `EXPO_PUBLIC_FIREBASE_API_KEY` plus the other `EXPO_PUBLIC_FIREBASE_*` ids. Must be restricted in the Google console. | none |
| Google Sign-In | "Sign in with Google" button (moves after the beta starts) | set up in its own config later | none |
| Ready Player Me, DiceBear | Avatar pictures | none (public web addresses) | none |
| reCAPTCHA (web only) | Web sign-up check | `EXPO_PUBLIC_RECAPTCHA_SITE_KEY` (public by design) | none |
| Expo / EAS | Builds | project id in `app.json` (public) | none |

Never put these in the app: OpenAI, ElevenLabs, Anthropic or Clerk secret keys.

## Rules for Convex code

Every query, mutation and action the phone can call must find out who is signed in
(`convex/lib/auth.ts`), and only touch records whose `userId` equals that person's Clerk id.
Work only our own server code should do is an `internal` function (saving messages,
saving memories, reading memories, rate limits). New tables (moods, journals) must follow the same rules.
