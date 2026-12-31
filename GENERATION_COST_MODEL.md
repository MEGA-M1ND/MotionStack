# V3.1 cost controls

**Prepared ceiling ₹1,000. Authorized and spent in this sprint ₹0.** No live rate was verified. The example pricing file deliberately fails validation until configured. No forecast or vendor invoice is represented by synthetic fixture prices.

## Scope and units

The new CLI reads an approved model, ISO date, public price source and positive input and output INR rates per million tokens. Its report includes that configuration. Supply conservative rates for the exact model, accounting for conversion, tax and fees. No caching discount is assumed. Use only token-priced text generation without paid tools or per-request fees.

For input tokens I, output tokens O and rates P and Q, estimated rupees are (I × P + O × Q) / 1,000,000. Missing usage yields unknown cost, including a failed response without usage. The normal server can read the same pricing JSON via AI_PRICING_FILE if the model matches AI_MODEL. Server and legacy evaluators are outside the V3.1 CLI budget. Never use them as alternate spend paths.

## Hard reservation ledger

Before each provider fetch, including a repair, the CLI serializes the real request. The reservation in millionths of a rupee is the ceiling of (UTF-8 request bytes + 2,048 framing tokens + maximum output tokens) × max(P,Q). Byte count deliberately overestimates normal text tokenization. Repair context is included. The single SQLite INSERT checks the cumulative sum and count atomically. No refund occurs for a timeout, provider rejection, interrupted call or smaller actual response.

The ledger is ../motionstack-v31.sqlite relative to the repository root. It stores aggregate reservations, individual usage and per-case results. The guard stops before adding a reservation beyond the configured spending or call cap. The default maximum is 100 requests including repairs. CLI limits allow 1–300 total requests, 0–2 content repairs, 1–8,000 output tokens per request, 1–180,000 ms timeout and 1–4 concurrent cases. The smoke command uses serial execution. Network errors halt new work. Previously in-flight requests are already reserved. Only one CLI process should manage a run.

After smoke, the selection cycles over everyday, architecture, agents, business and engineering one case at a time. If the next reservation does not fit, stop and report the actual counts per category. For equal-stratum comparisons use the complete five-case rounds only and list the remainder separately. Individual or category runs are exploratory and should not be presented as balanced samples.

## Interpretation

B is the same first request used by C. Do not sum B and C. Use the ledger total for the conservative cumulative exposure. The per-method estimated totals divide by attempts or accepted projects only with measured usage. Invalid or failed attempts remain in the numerator. Missing usage prevents a precise estimate. No actual per-accepted live cost exists yet.

The hard cap applies to the local reservations under the supplied pricing and overhead assumptions. It cannot control a provider's changed rate, unexpected fees, other clients, copies of the database or work in a different directory. Confirm pricing and enforce a provider-side cap before authorizing charges. Never infer a safe budget from prompt count alone.
