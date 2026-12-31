# Verification

Node 24.22.3 on Linux. Clean npm ci, npm run lint, npm test and npm run build passed. Vite emitted nonfatal Lucide use-client directive warnings. The final offline suite ran in 27 ms excluding process startup. It exercises 72 parameterized prompts across six topics, six expected invalid or unsupported requests, schema parsing, graph references, node spacing, count extraction, sequential edits, deterministic replay, conservation, routing, cache expiry, web experiments and offline retrieval and tool outcomes. This measures deterministic fixtures only. No provider quality or cost measurements were made.

Chromium passed browser.py in both development and built-server modes. A final development rerun after reserving the database override key also passed. Coverage includes flagship navigation, the four-server prompt, disable, undo, redo, inspect, add a worker, rate change, save, reload, replay, JSON round trip, PNG signature, SVG parsing, share, embed, revoke, unavailable link, route smoke checks, and a 390px home overflow check. No uncaught page exceptions were recorded. Desktop and mobile screenshots are under screenshots/.

Visual review found narrow-screen diagrams need horizontal navigation. A scroll hint was added. Large topologies can require vertical scrolling. Live AI, Docker, drag interactions, complete keyboard and screen reader support, browser compatibility beyond Chromium, extended load, and production security are unverified. No launch readiness is implied.

## Connection authoring phase

The existing unit and Chromium workflows passed before implementation. Reinstalled dependencies with npm ci. Final npm test, npm run lint and npm run build passed on Node 24.22.3. The build retains the nonfatal Lucide warnings. The 72 positive and six negative generation fixtures remain separate from new connection assertions.

New checks cover legacy v1 defaults, missing endpoints, duplicate and invalid edits, self-links, invalid labels and windows, oversized arrays and counts, worker disconnection, input rejection, queue buffering, stable web route indexes, database ID preservation and pruning. The final generation timing printed by the runner was 34 ms, excluding later assertions.

Chromium passed the expanded browser.py on the development server (5180) and built app (5181) with temporary SQLite storage. Tests verify disconnect, undo, redo, reconnect, transfer creation, invalid timing rejection, editing, inactive and active timeline positions, worker addition, reload, JSON export/import, shared and embedded links, revocation and mobile page width. The production run preceded the final oversized-count guard. The final build and development browser run included that guard. Reviewed screenshots/connections.png and screenshots/mobile-connections.png. Adjusted curve geometry and mobile form wrapping. Dense arbitrary links can still overlap.

No paid model calls, external publishing, Docker runs, cross-browser matrix or production load tests were performed.

## Independent commercial review

Baseline npm test and production build passed before changes. Separate probes reproduced false intent matches, lost workers on rename, inaccurate subsecond seeks and failure to render the library after malformed JSON. The original template suite missed these cases.

Final npm test, npm run lint and npm run build passed. audit.mjs adds unseen prompts, ambiguous commands, six sequential edits, 126 time comparisons, 50 sustained overload checks, provider plan fixtures and SQLite accounting. Chromium against the production build passed browser.py with sharing disabled and review_browser.py with Pillow. The latter checks four failed generations without project creation, 0.09 s state and SVG restoration, reload, invalid edit, independent profile, damaged record, dark theme, mobile zoom and fit, PNG and SVG decoding, desktop drag and reset, technical detail, speed selection, fullscreen and a stale tab. No page errors were recorded. See COMMERCIAL_REVIEW.md for evaluation limits.

No share or embed was published during this review. Sharing and revocation were explicitly skipped. Earlier results for those paths are historical. Real AI, costs, cross-browser support, real touch input, accessibility conformance, customer comprehension and willingness to pay remain unverified.

## Generation Engine V2

The baseline npm test passed before new generation work. The frozen 100-case evaluation and first-pass results are preserved under evaluation/. Final npm test, npm run lint and npm run build passed with the existing nonfatal bundler warnings about Lucide directives. test-flow.mjs checks the return workflow, unchanged steps after insertion, outcome paths, dependencies, timing boundaries, concurrent tasks, versions, invalid IDs, references, layout conflicts, sample compilations, depths, offline repair limits, narration fixtures and persistence across reopening SQLite. Original simulation checks include 126 replay comparisons and 50 saturation checks.

The production build on port 5203 passed browser_v2.py, browser.py with sharing disabled, and review_browser.py. V2 exercised both outcomes, undo, redo, reload, manager insertion, annotations, duplicate/delete, export, import, sample selection, mobile width, theme switching, automatic decision pause, replay, step preview, narration, add, reorder, transition and component replacement. The return demo produced a 5,372-byte JSON, 20,822-byte SVG and 349,988-byte PNG on the final run. V2 browser tests checked download completion, JSON reimport and PNG signature. Independent V1 export decoding remains covered by review_browser.py. No publication endpoint or provider POST was invoked.

The first frozen run scored 95/100. The post-correction run scored 99/100. See EVALUATION_METHODOLOGY.md for the limits of the checks. Live model quality, actual costs, screen-reader behavior, real touch devices and other browser engines were not verified.

## V3 offline verification

Node 24.22.3 on Linux. Installed from the lockfile with npm ci. Baseline V1 and V2 passed before implementation. After changes, TEST_VIDEO=yes npm test, npm run lint and npm run build passed. TypeScript runs as part of build. Vite emitted non-fatal Lucide module-directive warnings. [Test output](evaluation/v3/evidence/tests.txt).

* Legacy coverage includes 72 accepted examples, six expected rejections, 126 seek comparisons, 50 sustained overload checks, connection routing, V2 scene edits, provider fixtures and SQLite reopen.
* test-story.mjs adds nested and independent decisions, bounded retries, state guards, cancellation, three join policies, failure compensation, invalid dependencies, missing outcomes, version round trips, bidirectional seeking, stable identity, sequential edits, content repair, quotas, SRT timing and optional actual encoding with FFprobe. The suite uses synthetic data.
* Ran npm run dev and the production server with an in-memory share database. The first development checks reported a WebSocket lifecycle error. Attaching Vite HMR to the application HTTP server fixed it. Python Playwright Chromium passed browser.py, review_browser.py, browser_v2.py and browser_v3.py on both server modes. Set BASE_URL to the test server and leave TEST_SHARING unset. No publishing, provider spending or billing tests ran.
* Story browser checks cover 1440 × 960 desktop, 1280 × 780 laptop and 390 × 844 mobile viewports, playback, branch changes, audience, saved component and narration edits, reload, inspector, real downloads and unsupported input. The separate UI MP4 decoded as 150 frames at 1080 × 1080 and 30 fps.
* Run npm run evaluate:v3 and node evaluate-layout.mjs for [offline results](V3_EVALUATION_RESULTS.md). Recreate sample exports with node samples.mjs and bash verify-film.sh. [Video verification](EXPORT_VERIFICATION.md) covers all 5,040 decoded sample frames. Browser evidence and measurements are in evaluation/v3/evidence.

No paid integration, hardware device, Safari, Firefox, Docker image, load-balanced deployment or independent customer acceptance test was verified.

## V3.1 product validation

The original npm test baseline passed after npm ci on Node 24.22.3. TEST_VIDEO=yes npm test passed with the additional V3.1 tests for the frozen selection, explicit live gate, cumulative request and spend reservations, failed calls, missing usage and bounded repair on synthetic provider responses. npm run lint and npm run build passed. TypeScript is part of the build. Vite retained nonfatal module directive notices. [Log](evaluation/v31/tests.txt).

* Exercised dry-run smoke selection, individual case 10, the business category, the full local set and resume. Checked the V3.1 and V3 frozen hashes and original MP4, WebM and SRT hashes. No live request was made.
* Ran npm run dev on port 5241. The new review and diagnostic script checked playback, switching datasets, one canvas after import, required responses, disposable test exports, mobile width, persisted measurements and a failed prompt. A duplicate React key initially left the previous player visible after importing another set. Distinct keys and a regression assertion fixed it. Temporary form values were discarded.
* The production build on port 5250 passed browser.py, browser_v2.py, browser_v3.py, review_browser.py and browser_v31.py, with sharing and paid generation disabled. [Review desktop](screenshots/v31-review.png) and [mobile](screenshots/v31-review-mobile.png). Logs are in evaluation/v31.
* The independently extracted ZIP on 127.0.0.1 port 5261 passed pilot-check.py. All three movie metadata loads, local generations, JSON exports and reloads succeeded with only loopback requests. [Pilot result](evaluation/v31/pilot.txt).
* FFmpeg and FFprobe verified the three regenerated videos. python video_quality.py sampled all frames in both generations and compared the cue timing and grayscale motion. node evaluate-layout.mjs local tested 144 default scene midpoints without text box intersections. [Video findings](VIDEO_QUALITY_REVIEW.md).

Windows PowerShell commands are provided but were not run on Windows. No independent customer trials or live provider calls were performed. The scripted reviewer control test supplies no human evidence.

## Initial GitHub import verification

On Node 24.22.3, `npm ci`, `TEST_VIDEO=yes npm test`, `npm run lint` and `npm run build` passed. All five browser scripts (browser.py, browser_v2.py, browser_v3.py, browser_v31.py and review_browser.py) exited successfully against the local development server with paid inference disabled, in-memory storage and TEST_SHARING=no. Inspected the Story Studio split scene shown in the README. This run did not verify public sharing or live AI.
