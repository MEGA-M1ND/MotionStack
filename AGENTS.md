# Development

Use the current checkout. Read README.md and IMPLEMENTATION_STATUS.md first. Keep the pure compiler and simulator independent of React. Validate untrusted JSON and preserve existing versioned imports. Never execute generated code or put credentials in client bundles. Use synthetic prompts for tests. Do not run live paid evaluation without authorization.

Use Node 24. Run npm ci, npm test, npm run lint, npm run build and npm run dev. Verify UI changes with python browser.py and review the generated screenshots. Update TEST_REPORT.md with observed results.
