# MotionStack private offline pilot

## Start locally

Use a laptop with Node.js 24 installed and a current Chromium browser. The archive contains a prebuilt application, a loopback web server, three silent exported videos with separate SRT captions and third-party notices. It requires no npm install, account, provider key or internet connection to run. Open PowerShell in the folder holding the archive.

```powershell
Expand-Archive -LiteralPath .\MotionStack-Pilot.zip -DestinationPath .\MotionStack-Pilot
Set-Location .\MotionStack-Pilot
node .\server.mjs
```

Leave that window open. In a second PowerShell window run the following.

```powershell
Start-Process 'http://127.0.0.1:5261/review'
Start-Process 'http://127.0.0.1:5261/'
```

Use Ctrl+C in the first window to stop. For the full source app with fresh video rendering see LIVE_AI_EVALUATION_GUIDE.md in the repository. The portable pilot serves existing movies only. Uploads, sharing, live generation and new video rendering are disabled on its server. Those controls can still appear in the shared client.

## Five minutes to learn the basics

| Time | Try this |
| --- | --- |
| 0–1 min | In Review press Play and drag the time slider. Read the assumptions before judging accuracy. |
| 1–2 min | Change a yes/no choice. Compare the consequences. Open Exported preview to see the original default route. |
| 2–3 min | On the home page choose Food delivery and Generate animation. Watch Maya's dinner travel from restaurant to rider. |
| 3–4 min | Select Engineer. Click the order identifier to inspect history. In Scene change one sentence and press Save scene. |
| 4–5 min | Replay. Use Export and Save project JSON. Reopen the saved project from Projects. Try Coding assistant or Online order. |

The three sample files are videos/landscape.mp4, videos/portrait.mp4 and videos/square.webm. Each has matching subtitles. All names and transactions are fictional.

## Facilitator script

Use a fresh temporary browser profile. Obtain informed consent before collecting answers. Use only synthetic scenarios. Do not explain which generation method created a case until after scoring. The reviewer should start with the review page before reading the technical notes if blinding matters.

1. Say “Imagine you need to teach this topic in a short presentation. Tell me what you think will happen.” Record prior familiarity.
2. Ask the participant to watch once and explain the result in their own words. Ask which assumptions could change it. Avoid coaching.
3. Ask them to find an alternate outcome, change a component, switch audience, edit a sentence, preview the result and save a project copy.
4. Record time to first visible diagram, the participant's own acceptance decision, edits, retries, errors, abandonment and help requests. If no result is acceptable, record that explicitly.
5. Ask them to identify the most misleading frame and the first change they would make. Offer the questionnaire. Export only consented responses. No automatic collection takes place.

## Feedback questionnaire

Rate each item from 1 (unusable) through 3 (needs work) to 5 (ready for your use).

- Technical accuracy, clarity, visual quality, animation quality
- Storytelling, completeness, readability, professional usefulness

Would you watch to the end, use it in a presentation, publish it, or pay for this result? Answer yes, no or unsure separately. How much editing would you need (none, minor, major or rewrite)? What specifically would need changing? What would you use instead? What price, if any, would be justified for your actual workload?

## Technical limits and privacy

The portable app runs on 127.0.0.1 and serves bundled assets to this computer. It has no user accounts or provider integration enabled. The examples are authored teaching material. Local prompt recognition is narrow and may substitute illustrative details. A synthetic record, timing and choice do not prove the behavior of a real company. Browser and video fonts can differ.

Projects, prompts, revisions and diagnostic records are stored in this browser profile, which can be read by other people using the same profile. No analytics are transmitted. Review scores remain in tab memory until exported or lost on refresh. Downloaded files can contain original prompts and comments. Avoid sensitive input. Delete downloads and the temporary profile after the agreed retention period. The full source app differs because optional AI sends prompts to a provider, video rendering sends project JSON to the app server and existing V1 share links grant access to holders.
