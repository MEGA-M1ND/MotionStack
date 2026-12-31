# Deployment

Use npm run build then npm start behind TLS on a trusted network. Keep SHARE_DB on persistent storage outside the served directories. Back up SQLite with its online backup API and verify restores. Public links grant read access to anyone who holds them. Revocation prevents new fetches but cannot recall downloaded copies. No worker process is needed.

Before public launch add authentication, tenant isolation, per-account quotas, abuse controls, server-side provider output validation, monitoring of request errors and spending, and tested retention and deletion policies. Avoid logging prompts, capability tokens or link IDs. Do not expose the Vite development server publicly.

Budget estimate for a low-traffic single instance with local SQLite and no paid generation is USD 5–20 per month for a small VM plus USD 1–5 for backups. Excludes operations, domain, taxes, egress overages and AI. Estimate provider fees from actual input and output tokens at current vendor rates.

## V3 controls

Use [the AI protocol](AI_EVALUATION_PROTOCOL.md) before configuring a provider. A key alone no longer enables calls. Story video generation requires a writable temporary directory and FFmpeg with the selected encoder. The Dockerfile adds FFmpeg and DejaVu Sans but has not been built here. Verify licensing, production timeouts, concurrency and storage before deployment. Restrict the rendering endpoint to a trusted local environment until authentication and tenant limits exist. Exclude videos and local evaluation ledgers from deployments.
