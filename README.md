# MotionStack

MotionStack is a local-first studio for making interactive explanations of technical systems. Trace a single order through a delivery app, explore what happens when a restaurant declines it, or simulate how a queue responds to an offline worker.

![MotionStack Story Studio showing parallel food preparation and courier assignment](screenshots/v3-dinner.png)

[Try the offline pilot](pilot/README.md) · [Architecture](ARCHITECTURE.md) · [Test report](TEST_REPORT.md) · [Known limitations](KNOWN_LIMITATIONS.md)

## Run locally

Install **Node.js 24** with npm. Local generation works without an OpenAI key.

```sh
git clone https://github.com/MEGA-M1ND/MotionStack.git
cd MotionStack
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173/). Choose **Food delivery**, click **Generate animation** and press **Play**. Change **Meal accepted?** to **No** and select the order identifier to see how the payment hold changes. Use **Scene** to edit the narration and **Save scene** to keep it.

## Choose a mode

| Mode | Example input | What to expect |
| --- | --- | --- |
| Story | `Reserve → If accepted then Ship else Undo Reserve end` | An editable, branching animation with a synthetic record and four audience tracks |
| Animate | `Researcher → Manuscript → Editorial review` | A diagram with timed scenes and editable components |
| Explain | `Customer → Cart → Payment → Receipt` | A guided workflow with explanatory text |
| Simulate | `Show four application servers behind a load balancer` | A registered simulation with interactive settings and timeline controls |

Local Story recognizes ten authored topics and a controlled workflow grammar. It can miss details or reject unfamiliar subjects. In the [V3.1 evaluation](V3_1_VALIDATION_REPORT.md), eight of 50 questions produced a valid local Story and several changed the requested scenario. Check **Source & assumptions** and review each branch before presenting. [Live AI evaluation remains pending](LIVE_AI_SMOKE_TEST_REPORT.md).

For a workflow edit, try entering “Add a manager approval before issuing refunds” after generating a return and refund flow in Animate. In a load-balancer simulation, use **Connections** to disconnect a server and observe how the traffic changes. [Desktop example](screenshots/connections.png) · [Mobile example](screenshots/mobile-connections.png)

## Export and review

Story exports the active branch as a silent 30 fps video. Install FFmpeg and FFprobe with libx264 and libvpx-vp9 and make DejaVu Sans available on the app server. Rendering sends the project to that server. Download JSON to retain the editable project with all branches. Earlier project versions retain their own export menus.

| Sample | Video | Captions |
| --- | --- | --- |
| Food delivery | [Landscape MP4](pilot/videos/landscape.mp4) | [SRT](pilot/videos/landscape.srt) |
| Coding assistant | [Portrait MP4](pilot/videos/portrait.mp4) | [SRT](pilot/videos/portrait.srt) |
| Online order | [Square WebM](pilot/videos/square.webm) | [SRT](pilot/videos/square.srt) |

Open [the local review workspace](http://localhost:5173/review) to compare examples, score their usefulness and export ratings. [Reviewer instructions](HUMAN_REVIEW_GUIDE.md) · [Video quality findings](VIDEO_QUALITY_REVIEW.md)

## Configuration and privacy

| Setting | Behavior |
| --- | --- |
| `PORT` | Defaults to 5173 |
| `SHARE_DB` | Defaults to a SQLite file in the parent directory. Use a writable location outside the checkout. |
| `VITE_BRAND` | Optional public display name compiled into the client |
| `OPENAI_API_KEY` | Optional server credential. Keep it in your secret manager and out of client variables. |
| `ENABLE_PAID_AI` | Paid requests are disabled unless explicitly set to `yes` with credentials available. |

Projects and revisions live in the current browser profile and origin. Export JSON before clearing site data. Anyone using the same profile can open local projects. V1 share links allow access to anyone who has the URL. Use localhost or HTTPS for clipboard and browser UUID support.

The development server listens on network interfaces. Run it on a trusted machine. Review [deployment guidance](DEPLOYMENT.md), [provider settings](AI_EVALUATION_PROTOCOL.md) and [cost limits](GENERATION_COST_MODEL.md) before enabling any external services. Live tests require separate spend authorization.

## Build and test

```sh
npm test
npm run lint
npm run build
npm start
```

The build runs TypeScript checks and Vite. Stop the development server before starting the production build on the same port. For an optional real encoding test on Linux or macOS, run `TEST_VIDEO=yes npm test`.

The browser scripts use Python Playwright and Chromium at `/usr/bin/chromium`. With the app running, use a second Linux shell from the repository root.

```sh
python -m pip install playwright Pillow numpy
export BASE_URL=http://localhost:5173
export TEST_SHARING=no
python browser.py
python browser_v2.py
python browser_v3.py
python browser_v31.py
python review_browser.py
```

The scripts refresh screenshots. See [evaluation instructions](evaluation/README.md) for offline checks, [pilot packaging](pilot/README.md) for a portable build and [PowerShell setup](LIVE_AI_EVALUATION_GUIDE.md) for Windows.

## Code and design

| Area | Entry points | Reference |
| --- | --- | --- |
| Browser and project library | `main.tsx`, `projects.ts`, `store.ts` | [Architecture](ARCHITECTURE.md) |
| Simulations | `engine.ts`, `simulation.ts`, `connections.ts` | [Simulation engine](SIMULATION_ENGINE.md) |
| Workflows | `compose.ts`, `flow.ts`, `FlowStudio.tsx` | [Composition engine](COMPOSITION_ENGINE.md) |
| Stories | `stories.ts`, `story.ts`, `StoryStudio.tsx` | [Execution rules](GRAPH_EXECUTION_MODEL.md) |
| Rendering | `cinema.ts`, `film.mjs`, `server.mjs` | [Visual guide](VISUAL_STORYTELLING_GUIDE.md) |
| Evaluation | `benchmark.mjs`, `validation.mjs`, `Review.tsx` | [Commercial assessment](UPDATED_COMMERCIAL_REVIEW.md) |
