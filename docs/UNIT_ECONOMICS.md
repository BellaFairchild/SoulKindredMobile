# Unit Economics — SoulKindred

> Aligned with [ROADMAP.md](../ROADMAP.md) (§6–7) and [AGENTS.md](../AGENTS.md), Dec 18, 2026. Current code is the implementation contract; future ideas require verification and approval.

## Measured cost gate, not a pricing promise
The growth plan proposes CAD $9.99–12.99 monthly / $79.99–99.99 annual Plus; CAD $9.99/$79.99 suggested test. Original $14.99/$119.99 is alternative; Circle $24.99/$199.99 later. Owner approval required. Historical USD/ElevenLabs models are superseded. Current code hypotheses are in `convex/lib/billing.ts`; no price constants changed by documentation. Avoid treating provider list prices, FX, store fees, caps or assumed usage as confirmed current rates.

## Cost measurement
- Text: Anthropic input/output/cache tokens + embeddings (if used) + Convex/Clerk/storage/network/monitoring. Measure typical and p95 users, retries, safety path and free-user subsidy separately.
- Voice: **Inworld TTS/STT + LiveKit room/agent/transport + LLM** including silence, interrupted/failed calls, audio egress and worker costs. Optimize based on measured p50/p95 session and monthly usage; never assume free minutes or old ElevenLabs rates.
- Ambient audio: rights-cleared locally bundled/cached loops have no live voice API usage; still budget disk, download/CDN and battery.
- Collect actual provider bills, exchange rates, platform/store commissions, taxes/refunds and payment fees before approving price. No secrets or private conversations in cost analytics.

## Sensitivity (illustrative only, CAD)
Net monthly revenue = verified collected price minus applicable store commissions, refunds and taxes, annual net divided by 12. At an illustrative flat 15% commission only, before other deductions, the 60% margin leaves the following **maximum total variable cost** (40% of net; not voice-only allocation).

| Draft monthly / annual | Net/mo monthly / annual | Max variable CAD/mo monthly / annual |
|---|---|---|
| $9.99 / $79.99 | $8.49 / $5.67 | $3.40 / $2.27 |
| $12.99 / $99.99 | $11.04 / $7.08 | $4.42 / $2.83 |
| $14.99 / $119.99 | $12.74 / $8.50 | $5.10 / $3.40 |

Evaluate actual contribution margin = (net revenue − variable costs)/net revenue; at least 60% for paid plan before selling; report free subsidy and overall runway separately, p95 tails and cap behavior. Recalculate for actual fees/currency. No claim these prices achieve the margin.

## Gates and controls
Keep voice and billing OFF in current beta. Before any paid provider test get approval and set budget, quota reservation/settlement/timeout release, per-account cap, provider spend alerts/kill switches and safe text fallback. Verify `tests/billing.convex.test.js` and `tests/voice.convex.test.js`, actual measured provider bills and on-device sessions before approval. Monitor trial conversion, cancels/refunds and per-user aggregate costs; never target vulnerability or gate core care.

**Engineering follow-up before approval:** existing `MONTHLY_SPEND_CAP_USD` Plus cap is $3.65 under the original monthly-price assumption; that can exceed the illustrative annual-plan or proposed lower-price budget. Recalculate per selected price/cycle and actual FX, including all provider costs, then test reservation/settlement with the stricter limit. Do not activate or change production caps just to match this document.
