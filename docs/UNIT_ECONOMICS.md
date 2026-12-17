# Unit Economics — Soul Kindred

> **Scope:** Bottom-up AI COGS, infrastructure cost model, net store revenue, cohort gross margins, free-tier subsidy analysis, sensitivity modeling, LTV/CAC targets, and automated cost circuit-breakers grounded in Soul Kindred's actual technical stack.
> **Related Docs:** [MONETIZATION_STRATEGY.md](./MONETIZATION_STRATEGY.md) · [ENTITLEMENTS_AND_USAGE.md](./ENTITLEMENTS_AND_USAGE.md) · [REVENUECAT_INTEGRATION.md](./REVENUECAT_INTEGRATION.md) · [SERVICES_AND_KEYS.md](./SERVICES_AND_KEYS.md)

---

## 1. Cost Stack Ground Truth

Soul Kindred's variable costs are driven directly by its server-side providers configured in the Convex dashboard (`docs/SERVICES_AND_KEYS.md`, `convex/chat.ts`):

| Provider / Component | Model / Service | Unit Pricing Assumption (USD) | Notes |
|---|---|---|---|
| **Anthropic (Primary Chat)** | `claude-sonnet-4-5` (`DEFAULT_CLAUDE_MODEL`) | \$3.00 / 1M input · \$15.00 / 1M output · **\$0.30 / 1M cached input reads** | Prompt caching on static system prompt + notes cuts input token cost ~60–75%. |
| **Anthropic (Optional Free-Tier Routing)** | `claude-haiku-4-5` | \$1.00 / 1M input · \$5.00 / 1M output · \$0.10 / 1M cached reads | Key margin lever for scaling high-volume Free users without degrading warmth. |
| **OpenAI (Memory Embeddings)** | `text-embedding-3-small` (1536-dim) | \$0.02 / 1M tokens | ~100 tokens/turn → ~\$0.000002/turn (effectively \$0.00). |
| **ElevenLabs + STT (Phase 2 Voice)** | Conversational TTS + Whisper/Deepgram STT | **~\$0.14 / active voice minute** (range \$0.12–\$0.18/min) | Largest single COGS driver; **disabled in beta** (`VOICE_ENABLED = false`) and capped at 60 min/mo on Plus. |
| **Convex + Clerk + RevenueCat + Sentry + CDN** | Managed SaaS infrastructure | **~\$0.14 / MAU / mo** (10k–100k MAU blended) | RevenueCat free up to \$2.5k MTR, then 1% of MTR. |

---

## 2. Per-Turn Chat COGS Model

### Typical Chat Turn Token Profile (`convex/chat.ts`)
- System prompt + safety rules: ~260 tokens (cacheable)
- Retrieved semantic memories (3–6 snippets): ~240 tokens
- Recent conversation history (up to 10 turns via `recentMessagesIfOwner`): ~650 tokens
- Current user message: ~80 tokens
- **Total Input:** ~1,230 tokens (assuming ~50% cache hit rate on system+history prefix with Anthropic prompt caching)
- **Total Output (`max_tokens: 1024`, concise companion reply):** ~200 tokens

| Configuration | Input Cost / Turn | Output Cost / Turn | Total Cost / Turn | Cost per 100 Turns |
|---|---|---|---|---|
| **Sonnet 4.5 (Uncached — Current Code)** | \$0.00369 | \$0.00300 | **\$0.00669** | **\$0.67** |
| **Sonnet 4.5 (With Prompt Caching)** | \$0.00203 | \$0.00300 | **\$0.00503** | **\$0.50** |
| **Haiku 4.5 (With Prompt Caching — Optional Free Tier)** | \$0.00068 | \$0.00100 | **\$0.00168** | **\$0.17** |

> **Engineering Takeaway:** Adding Anthropic prompt caching (`cache_control: { type: "ephemeral" }`) to `convex/chat.ts` immediately reduces chat COGS by **~25%** with zero quality change. Routing Free-tier routine turns to `claude-haiku-4-5` reduces Free-tier COGS by **~75%** vs. uncached Sonnet!

---

## 3. Net Revenue Per Paying Subscriber

Apple App Store Small Business Program & Google Play 15% tier (applies to first \$1M/yr net revenue; 30% standard tier modeled as sensitivity):

| Plan | Gross Price | Effective Monthly Gross | Net Monthly (15% Store Fee + 1% RC) | Net Monthly (30% Store Fee + 1% RC) |
|---|---|---|---|---|
| **Soul Plus Monthly** | \$12.99 / mo | \$12.99 | **\$10.91 / mo** | **\$8.96 / mo** |
| **Soul Plus Annual** | \$79.99 / yr | \$6.67 | **\$5.60 / mo** | **\$4.60 / mo** |
| **Blended Paying Sub (60% Annual / 40% Monthly)** | — | **\$9.20 / mo** | **\$7.72 / mo** | **\$6.34 / mo** |

---

## 4. Per-User Monthly COGS & Direct Subscriber Gross Margin

| User Cohort | Avg Turns / Mo | Avg Voice Min / Mo | AI COGS (Sonnet Cached) | Infra / MAU | Total Monthly COGS | Direct Sub Gross Margin (at \$7.72 Blended Net) |
|---|---|---|---|---|---|---|
| **Free — Typical MAU** (12 active days × 5 turns) | 60 | 0 | \$0.30 *(or \$0.10 on Haiku)* | \$0.14 | **\$0.44** *(or \$0.24)* | — (Subsidized) |
| **Free — Heavy MAU (p90)** (22 days × 15 turns) | 330 | 0 | \$1.66 *(or \$0.55 on Haiku)* | \$0.14 | **\$1.80** *(or \$0.69)* | — (Subsidized) |
| **Soul Plus — Text-Only Typical (Phase 1)** (20 days × 15 turns) | 300 | 0 | \$1.51 | \$0.20 | **\$1.71** | **77.8%** (+\$6.01/mo) |
| **Soul Plus — Phase 2 Typical (Text + 15 min Voice)** | 300 | 15 | \$1.51 + \$2.10 = \$3.61 | \$0.22 | **\$3.83** | **50.4%** (+\$3.89/mo) |
| **Soul Plus — Phase 2 Heavy (p90: 45 min Voice)** | 600 | 45 | \$3.02 + \$6.30 = \$9.32 | \$0.25 | **\$9.57** | **-24.0%** (negative — subsidized by average subs!) |
| **Soul Plus — Worst-Case Cap (150/day × 30d + 60m)** | 4,500 | 60 | \$22.64 + \$8.40 = \$31.04 | \$0.35 | **\$31.39** | Extreme outlier (<0.5% of subs) |

> **Critical Insight on Voice (Phase 2):** At 15% store fees, an Annual subscriber nets **\$5.60/mo**. Every 10 minutes of ElevenLabs voice consumes **\$1.40** (25% of annual net revenue). Therefore:
> 1. Launch Phase 1 **text-only** (`VOICE_ENABLED = false`) to lock in **~75%+ direct subscriber margin** and validate retention.
> 2. When Phase 2 Voice ships, enforce the **60 min/mo ceiling** strictly server-side, monitor average voice utilization closely (target `<= 18 min/mo` blended average), and explore lower-cost streaming TTS tiers or a dedicated **Soul Plus Voice Add-On (\$4.99 / +60 min)** if average utilization exceeds 25 min/mo.

---

## 5. Blended Platform Unit Economics (Including Free-Tier Subsidy)

In freemium AI products, the **Free-to-Paid ratio** governs overall company margin. At **5% conversion**, every 1 paying subscriber carries **19 Free MAUs**:

### Scenario Comparison (Per 1,000 MAU — Phase 1 Text-Only, 15% Store Fee, 60% Annual Mix)

| Scenario | Paid Conversion | Paying Subs | Gross Revenue / 1k MAU | Net Revenue / 1k MAU | Free COGS (19× or eq.) | Paid COGS | Total COGS | **Blended Gross Margin** | **Gross Profit / 1k MAU** |
|---|---|---|---|---|---|---|---|---|---|
| **Base — Sonnet Cached All Tiers** | 5.0% | 50 | \$460 | \$386 | 950 × \$0.44 = \$418 | 50 × \$1.71 = \$86 | \$504 | **-30.6%** *(Underwater!)* | -\$118 |
| **Optimized — Haiku Free + Sonnet Plus** | 5.0% | 50 | \$460 | \$386 | 950 × \$0.24 = \$228 | 50 × \$1.71 = \$86 | \$314 | **+18.7%** | +\$72 |
| **Target — Haiku Free + 7% Conversion** | 7.0% | 70 | \$644 | \$540 | 930 × \$0.24 = \$223 | 70 × \$1.71 = \$120 | \$343 | **+36.5%** | +\$197 |
| **Strong — Haiku Free + 6% Conv + Lower Free Turns (40/mo)** | 6.0% | 60 | \$552 | \$463 | 940 × \$0.21 = \$197 | 60 × \$1.71 = \$103 | \$300 | **+35.2%** | +\$163 |

### Crucial Strategic Conclusions From This Model
1. **Prompt caching + Free-tier model tiering is mandatory before public scale.** Running uncached `claude-sonnet-4-5` for all Free users at 5% conversion produces negative blended gross margin.
2. **Concrete Engineering Levers to Keep Blended Margin > 40%:**
   - Enable **Anthropic Prompt Caching** in `convex/chat.ts` (saves ~25% immediately).
   - Route `free` tier text turns to **`claude-haiku-4-5`** (configurable via `ANTHROPIC_FREE_MODEL` in Convex dashboard) while `soul_plus` gets **`claude-sonnet-4-5`** (`ANTHROPIC_PLUS_MODEL`).
   - Enforce the **20 messages/day Free cap** in `convex/rateLimit.ts` (current un-tiered `300/day` exposes the company to >\$60/mo per abusive Free account!).
   - Keep **Ambient Soundscapes** as static audio loops (\$0 API COGS) rather than generated audio.
   - Keep **Boutique / Passport / Days Together** pure Convex DB operations (negligible COGS, high retention lift → boosts LTV without increasing AI spend!).

---

## 6. LTV, CAC & Payback Targets

| Metric | Formula / Basis | Target |
|---|---|---|
| **Paying Subscriber Average Lifetime** | Blended Monthly (5.5 mo) & Annual (15.5 mo) at 60/40 mix | **~11.5 months** |
| **Paying Subscriber Net LTV (Phase 1 Text)** | `11.5 mo × ($7.72 net - $1.71 COGS)` | **~\$69.10 / paid sub** |
| **Blended Per-Install LTV (at 5% Conv)** | `5% × $69.10 - Free COGS drag` | **~\$2.40 – \$3.10 / active user** |
| **Max Blended Paid CAC** | Target `LTV : CAC >= 3 : 1` | **<= \$22 / paid sub** (<= \$1.10 / install via organic/creator/ASO focus) |
| **Payback Period (Annual-Led)** | Annual collects \$67.19 net up front on Day 7 | **Immediate (< 1 month)** on annual conversions |

---

## 7. Automated Cost Circuit-Breakers

To prevent unexpected cloud/AI bill spikes:
1. **Per-User Daily Caps (`ENTITLEMENTS_AND_USAGE.md`):** Hard server limits (`20/day` Free, `150/day` Plus, `10/min` burst).
2. **Provider Hard Spend Limits:** Configure monthly hard spending caps & 50%/80%/95% alerts in Anthropic Console, OpenAI Platform, and ElevenLabs Dashboard.
3. **Kill Switches:**
   - `VOICE_ENABLED = false` (`src/constants/features.ts` + server env `CONVEX_VOICE_ENABLED`) instantly halts ElevenLabs COGS while keeping text chat online.
   - `ANTHROPIC_MODEL` / `ANTHROPIC_FREE_MODEL` env overrides in Convex dashboard allow instant model downgrade without an App Store release.
4. **Anomalous Usage Alert:** Daily Convex scheduled audit checks for any single `userId` exceeding 90% of Plus daily cap for 5 consecutive days (flags potential account sharing or automated scraping for review).
