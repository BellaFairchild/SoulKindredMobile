# Monetization Strategy — Soul Kindred

> **Scope:** Pricing model, tier architecture, paywall timing & psychology, trial lifecycle, ethical conversion boundaries, and revenue KPIs for Soul Kindred.
> **Related Docs:** [REVENUECAT_INTEGRATION.md](./REVENUECAT_INTEGRATION.md) · [ENTITLEMENTS_AND_USAGE.md](./ENTITLEMENTS_AND_USAGE.md) · [UNIT_ECONOMICS.md](./UNIT_ECONOMICS.md) · [ETHICAL_ENGAGEMENT.md](./ETHICAL_ENGAGEMENT.md) · [KINDRED_BOUTIQUE.md](./KINDRED_BOUTIQUE.md)

---

## 1. Model Selection & Rollout Phasing

Soul Kindred uses a **Freemium + Auto-Renewing Subscription** model (**Free** + **Soul Kindred Plus**), with optional transparent non-consumable/voice-top-up IAPs deferred to Phase 2.

| Release Phase | `BETA_PAYMENTS_ENABLED` | `VOICE_ENABLED` | Monetization Scope |
|---|---|---|---|
| **Phase 0: Closed Private Beta (Current)** | `false` (`src/constants/features.ts`) | `false` | Purchases disabled; full safety, chat, journal, and mood stability verified. |
| **Phase 1: Public Launch (v1.0 — Text + Sanctuary)** | `true` | `false` | **Free** + **Soul Kindred Plus** (Monthly & Annual w/ 7-day free trial) via RevenueCat (`iOS` + `Android`). |
| **Phase 2: Voice & Sanctuary Expansion (v1.1+)** | `true` | `true` (server-side Convex) | Adds 60 included voice minutes/month to Soul Plus + optional **+60 Voice Min Add-On (\$4.99)** + optional **Direct Cosmetic Keepsake Packs (\$2.99–\$4.99)**. |

> **Why No Ads, Ever:** Advertising inside an emotional wellness app erodes psychological safety, conflicts with our zero-PII privacy stance, and yields poor ARPU relative to subscription LTV.

---

## 2. Subscription Tiers & Pricing (USD — US Storefront)

### 2.1 Pricing Architecture

| Plan | Product ID Convention | Price (USD) | Effective Monthly | Trial | Strategic Role |
|---|---|---|---|---|---|
| **Free** (`free`) | — | \$0 | \$0.00 | — | Acquisition, trust building, habit formation, organic word-of-mouth |
| **Soul Plus Monthly** (`soul_plus`) | `sk_plus_monthly_1299` | **\$12.99 / mo** | \$12.99 | None (or 7d test) | Low-commitment entry & clear price anchor |
| **Soul Plus Annual** (`soul_plus`) | `sk_plus_annual_7999` | **\$79.99 / yr** | **\$6.67 / mo** | **7-day free trial** | Primary recommended plan (**Save 49%**, highest LTV & cash flow) |
| **Founding Member Annual** *(Beta Alumni Intro Offer)* | `sk_plus_annual_founder_5999` | **\$59.99 / yr** | \$5.00 / mo | 7-day free trial | Reward early private-beta testers with a respectful loyalty rate |

> **Pricing Rationale:** Positioned squarely within the Health & Wellness / AI Companion category benchmark (\$9.99–\$14.99/mo, \$49.99–\$89.99/yr) while protecting **70–78% gross margin** on text-only Plus usage and **~45–55% blended margin** once ElevenLabs voice is enabled ([UNIT_ECONOMICS.md](./UNIT_ECONOMICS.md)).

### 2.2 Value Separation: Free vs. Soul Kindred Plus

| Capability | Free (`free`) | Soul Kindred Plus (`soul_plus`) |
|---|---|---|
| **Companion Text Chat** | 20 messages / day | 150 messages / day (generous fair use) |
| **Semantic Memory Continuity** | Last 30 days (up to 15 facts, top-3 recall) | Full long-term Memory Garden (unlimited facts, top-6 recall) |
| **Daily Mood Check-In & Text Journaling** | Unlimited | Unlimited |
| **Soul Vault Archive** | Last 30 days viewable (older safely kept & exportable) | Full searchable lifetime Vault archive |
| **Insights & Emotional Rhythm** | 7-day rhythm view | 30-day & 90-day rhythm trends + Weekly Reflection Summaries |
| **Wellness Toolbox** | Internal Peace (Breathe) + Text Burn Worries + 1 Audio Burn/day | All tools unlocked: Breathe, EFT Tapping, Body Scan, unlimited Text & Audio Burn |
| **Voice Companion (Phase 2)** | 3-min one-time taste (when `VOICE_ENABLED = true`) | **60 voice minutes / month** included |
| **Days Together, Passport & Rest Mode** | Full access (never resets; 2→3 Grace Days) | Full access + 2 Bonus Grace Days/mo (cap 5) |
| **Kindred Sparks & Boutique** | 1.0x earn rate; 100% Spark catalog reachable | 1.0x earn rate + **+150 Sparks / month stipend** + seasonal Plus Sanctuary Scene rotation |
| **Crisis Safety, 988/911 Get Help, Data Export, Account Deletion** | **Always 100% Free & Unblocked** | **Always 100% Free & Unblocked** |

---

## 3. Paywall Timing & Placement Strategy

Retention precedes monetization. Pushing a hard paywall before the user experiences a single calming interaction kills conversion and trust.

### 3.1 Approved Paywall Entry Points

| Trigger Moment | Paywall Type | Expected Conversion | UX Behavior |
|---|---|---|---|
| **After Aha Moment (Day 2–3 or Post-First-Journal)** | Soft invitation card (dismissible) | 5–8% | Subtle calm banner in Insights/Home—never interrupts onboarding or chat. |
| **Feature Gate: Locked Wellness Tool** (`app/tools.tsx`: EFT Tap / Body Scan) | Contextual sheet → `app/paywall.tsx` | 8–12% | Explains the specific tool benefit before opening RevenueCat Paywall. |
| **Feature Gate: Audio Burn Daily Limit** (`app/burn.tsx`) | Contextual sheet → `app/paywall.tsx` | 6–10% | Clarifies that Text Burn remains free and unlimited right now; Plus unlocks unlimited Audio Burn. |
| **Metered Gate: Free Daily Chat Cap (20/20)** | Inline calm card in Chat | 8–14% | Warm copy: *"We've shared 20 messages today. You can return tomorrow, journal anytime, or explore Soul Plus for deeper daily conversations."* |
| **Vault History Gate (>30 Days)** (`app/(drawer)/vault.tsx`) | Inline footer card | 6–10% | Reassures user nothing is deleted; Plus unlocks full archive search. |
| **Settings Membership** (`app/(drawer)/settings.tsx`) | Direct nav to `app/paywall.tsx` & `app/customer-center.tsx` | High intent | Always visible, plus **Restore Purchases** and **Manage Subscription**. |

### 3.2 Mandatory Paywall Blackout Rules (Hard Ethical Gates)
Paywalls and upgrade banners are **programmatically suppressed** whenever:
1. `BETA_PAYMENTS_ENABLED === false` (private beta).
2. `now < user_progression.gamificationBlackoutUntil` (24 hours after any crisis safety flag in `convex/lib/safety.ts`).
3. The user just logged an acute high-distress mood (`panic`, or intensity `>= 9` for `anxious`/`sad`) within the current session.
4. The user has already dismissed a soft paywall banner in the last 72 hours (explicit feature-gate taps initiated by the user still work).

---

## 4. Paywall Design & Compliance Anatomy (`app/paywall.tsx`)

Rendered via `RevenueCatUI.Paywall` (remote-configurable templates in RevenueCat Dashboard with our brand palette):
1. **Benefit-Driven Headline:** *"Deepen Your Sanctuary with Soul Plus"* (not generic *"Go Premium"*).
2. **3–4 Scannable Outcomes:** Deeper daily conversations · Full memory continuity · All grounding tools & full Vault · 150 monthly Sparks & seasonal scenes.
3. **Plan Cards:** Annual (\$79.99/yr — *"Best Value · Save 49% · 7 Days Free"*) selected by default; Monthly (\$12.99/mo) shown alongside as anchor.
4. **Clear CTA:** *"Start 7-Day Free Trial"* (annual) / *"Continue Monthly"* (monthly).
5. **Required Store Compliance Elements:**
   - Visible top-right **Close (`X`) button** (`displayCloseButton: true`) from second 0—no delayed close buttons.
   - Explicit auto-renewal terms & price disclosure below CTA.
   - **Restore Purchases** link + **Terms of Service** (`/legal/terms`) + **Privacy Policy** (`/legal/privacy`) links.
   - **Customer Center** (`/customer-center`) accessible in Settings for frictionless cancellation, billing updates, and refunds (builds trust and reduces chargebacks/1-star reviews).

---

## 5. Free Trial Lifecycle (7-Day Annual Trial)

| Trial Day | Action | Ethical Constraint |
|---|---|---|
| **Day 0** | Trial starts; `soul_plus` entitlement active immediately; Welcome +150 Sparks granted **only upon first paid conversion** (prevents free-trial Spark farming, clearly disclosed) OR modest +50 trial welcome with +100 on conversion. *Canonical rule: Stipend grants on first paid conversion & each paid renewal.* | Instant access to all Plus features; no surprise charges. |
| **Day 2** | Optional gentle in-app tip highlighting Full Vault / Body Scan / Memory Garden. | Skipped if crisis blackout active. |
| **Day 5** | Transparent reminder (if notifications opted in): *"Your 7-day Soul Plus trial ends in 2 days. Manage anytime in Settings."* | Radical transparency reduces involuntary billing refunds & boosts App Store rating. |
| **Day 7** | Converts to paid Annual (\$79.99) → RevenueCat `RENEWAL` / `INITIAL_PURCHASE` conversion webhook fires → +150 Sparks stipend credited. | If cancelled, user seamlessly returns to `free`, keeping all Journals, Passport Stamps, Sparks, and owned Boutique cosmetics. |

---

## 6. Target Commercial KPIs

| Metric | Launch Target (Months 1–3) | Mature Target (Month 12+) |
|---|---|---|
| **Free → Trial Start Rate (30d)** | 7% – 10% | 10% – 14% |
| **Trial → Paid Conversion Rate** | 40% – 50% | 50% – 60% |
| **Blended Free → Paid Conversion** | 3.0% – 5.0% | 5.0% – 7.5% |
| **Annual Plan Share of New Paid** | >= 55% | >= 65% |
| **Monthly Subscriber M3 Retention** | >= 45% | >= 55% |
| **Annual Renewal Rate (Year 2)** | — | >= 55% |
| **Refund / Chargeback Rate** | < 3.0% | < 1.5% |
| **LTV : CAC Ratio** | >= 2.5 : 1 | >= 3.5 : 1 |
