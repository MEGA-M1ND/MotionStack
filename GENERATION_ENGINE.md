# Generation

Local generation extracts number words, counts, rates, duration and topic using English patterns. Explicit category overrides inference. Supported topics can be combined only through supported options such as an extra database. Unrecognized modifiers may be ignored. Review the compiled model before teaching from it.

The optional server adapter requests a JSON plan from gpt-4o-mini. The browser merges it with deterministic defaults and validates the result. Invalid plans are rejected with no automated repair. The server caps generation at five requests per minute globally, 350 output tokens per call and a 25 second timeout. These are basic local safeguards. Add user quotas before public use.

npm test runs deterministic cases. With credentials configured on the server and explicit consent to incur charges, RUN_LIVE=yes node evaluate-live.mjs checks three provider plans. Live evaluation is pending.

The server validates provider plans against an allowlist and the project schema. AI_DAILY_LIMIT defaults to 50 provider attempts per UTC day per SQLite database. Zero disables the provider. The ai_usage table holds daily attempts, measured responses and aggregate input and output token counts. Failures consume an attempt. Missing provider usage does not imply zero expense. These shared limits are not authenticated account budgets. No billing integration is enabled.

## V2 provider and local generation

Explain and Animate use the generic pipeline in COMPOSITION_ENGINE.md. The six registered models retain the original provider request and 350-token output limit. The V2 adapter uses the flowShape JSON Schema and requests strict structured output with up to 5200 output tokens per workflow attempt or 320 for a scene narration. A malformed or inconsistent response permits one correction. A transport failure stops the request. Each actual attempt passes server rate limiting and SQLite reservation separately. The server and client validate the result before use. User text and returned data are never executed as code.

Live quality and provider schema compatibility remain pending. The optional evaluation harness is described in EVALUATION_METHODOLOGY.md. No credentials are required for local parsing, examples, editing, tests or offline evaluation.
