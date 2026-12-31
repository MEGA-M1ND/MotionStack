# Offline MotionStack pilot

The pilot combines a prebuilt browser client, a read-only Node server and the three [sample movies](videos/). It runs on the loopback interface without a provider key or network connection after packaging.

## Build the archive

Use Node.js 24, npm and Python 3 from the repository root. The packaging script includes the client assets, sample videos, subtitles, license notices and onboarding guide from an explicit file list.

```sh
npm ci
npm run build
python package-pilot.py
```

Extract the resulting `MotionStack-Pilot.zip` into an empty directory. Run the following **from the extracted directory**, where the packaged app assets live.

```sh
node server.mjs
```

Open [the review page](http://127.0.0.1:5261/review) or [the editor](http://127.0.0.1:5261/). The pilot supports local editing, existing movie previews and JSON downloads. It has no live AI, sharing or fresh video encoding endpoints. Use the [full app](../README.md) to render new videos.

For a local Chromium check, run `python pilot-check.py` from the repository root while the extracted server runs. Read the [five-minute guide](../CUSTOMER_PILOT_GUIDE.md) for the facilitator script and privacy notes.

## Refresh the samples

With FFmpeg, FFprobe and DejaVu Sans installed, run `node samples.mjs` followed by `bash verify-film.sh` from the repository root. This rewrites the current pilot samples. The original V3 reference exports are preserved in [videos](../videos/).
