# MotionStack V3.1 targeted recovery smoke test

**Stopped at preflight. No inference requests were sent.** The authorized ceiling is ₹100 for five prompts only. Observed provider submissions, repairs and billed-token exposure from this run are zero. Estimated expenditure is ₹0. No live result, provider latency, invoice or human assessment exists.

## Selection and scope

Before any inference, I selected the lowest numbered previously rejected local Story prompt in each category, using evaluation/v31/local.json. [Selection](LIVE_AI_OUTPUTS/selection.json) and [checksum](LIVE_AI_OUTPUTS/selection.sha256) preserve this choice. The original benchmark SHA-256 remains 7af11279289e30bd0e235b702434adc3fb05e74ea542cdf871d1b63e013277b6. Only IDs 1, 12, 22, 32 and 41 were evaluated locally. This is a targeted failure-recovery sample. It cannot estimate overall accuracy.

## Preflight findings

- OPENAI_API_KEY was absent in the execution environment. The check returned a presence flag only. No credential was printed, captured or requested in chat. No authentication attempt was made.
- The default candidate in story-provider.mjs is gpt-4o-mini. No pricing file or model override was configured. Public OpenAI [model documentation](https://developers.openai.com/api/docs/models/gpt-4o-mini/) and [pricing](https://developers.openai.com/api/docs/pricing/) and alternate OpenAI public pages returned HTTP 403 through this environment. Current model availability, supported schema subset, official prices and a conservative all-in INR conversion remain unverified. No historical price was substituted.
- The offline harness intercepted the shared request builder before transport. All five requests used strict json_schema with seven closed object schemas, all declared properties required, the original prompt and an 8,000 output-token setting. The first request bodies were 4,515–4,530 UTF-8 bytes. Byte counts are not measured tokens. No provider accepted or rejected the schema. The normal response path uses planSchema, validateStory, exhaustive graph checks and limited narrative checks. No local lesson is called as a provider fallback.
- The existing CLI defaults to ₹1,000 and selects 1, 11, 21, 31 and 41. **Do not run the existing smoke example for this authorization.** It would select three different cases. No production code or benchmark fixture was modified.
- The current ledger reserves each attempt before transport, including content retries, and keeps failed reservations. In an isolated in-memory test configured at ₹100, two synthetic reservations reached the exact boundary and the next was blocked. These test units carry no monetary cost. This verifies ledger arithmetic only. The CLI bounds output tokens but uses request bytes plus 2,048 framing units as an input estimate without a separate hard input-token rejection. It also lacks a fail-closed check for missing usage and secure retention of original failed responses. End-to-end budget enforcement for this run is unverified.
- No live outputs, screenshots, storyboards, videos or editable generated projects exist. The package includes the five actual local rejection records, request-shape diagnostics and cost report. No substitutes or invented scores were used.

## Secure Windows PowerShell setup

Use a private, non-transcribed PowerShell session at the repository root. Run this only to configure and verify the key in the current process. It does not contact OpenAI. Do not put the key in a command, a file, chat, a VITE variable or source control.

```powershell
Remove-Item Env:RUN_LIVE,Env:ENABLE_PAID_AI -ErrorAction SilentlyContinue
$secret = Read-Host 'OpenAI API key' -AsSecureString
try {
    $env:OPENAI_API_KEY = [System.Net.NetworkCredential]::new('', $secret).Password
    node -e "if (!process.env.OPENAI_API_KEY?.trim()) process.exit(1)"
    if ($LASTEXITCODE -ne 0) { throw 'Provider credential unavailable' }
    Write-Host 'Credential present in this shell. No request sent.'
} finally {
    $secret.Dispose()
}
```

The environment value is plaintext in this process and inherited by child processes. Do not start the development server or unrelated programs from this shell. Remove it when finished.

```powershell
Remove-Item Env:OPENAI_API_KEY -ErrorAction SilentlyContinue
```

A local Windows shell does not configure a remote workspace. For a cloud run, supply OPENAI_API_KEY using the environment's private runtime secret settings and ensure it is available to the evaluation process. Do not send the value in a message.

## Recommendation

Do not expand to the other 45 prompts. Before retrying these five, verify the model and all-in pricing from official sources, constrain the evaluation harness to the frozen selection and ₹100 cumulative ceiling, enforce input and output bounds, reserve every retry and stop on unknown usage. Store original responses privately before validation. Accept only technically relevant results after review. A larger benchmark would require separate authorization.
