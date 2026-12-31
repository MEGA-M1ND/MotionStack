# Video export verification

Story preview and server rendering share cinema.ts and schedule(). Each exported frame uses its index divided by 30 as the presentation time. Optional opening and closing cards each consume 8% of the chosen duration. SubRip times use the remaining 84% or the entire duration without cards. Burned captions and SRT text use the selected audience and current edited branch. No audio is generated.

| Download | Format | Picture | Duration | Decoded frames | Render time |
| --- | --- | --- | --- | --- | --- |
| [Dinner](videos/landscape.mp4) · [SRT](videos/landscape.srt) | MP4 H.264 | 1920 × 1080 | 60 s | 1,800 | 35.34 s |
| [Coding](videos/portrait.mp4) · [SRT](videos/portrait.srt) | MP4 H.264 | 1080 × 1920 | 54 s | 1,620 | 34.91 s |
| [Shopping](videos/square.webm) · [SRT](videos/square.srt) | WebM VP9 | 1080 × 1080 | 54 s | 1,620 | 18.58 s |

FFprobe reported 30/1 fps for every sample. Full FFmpeg decoding with error checks and blackdetect found no black intervals at the configured threshold. Across 34 timestamps including both cards and every default scene midpoint, the largest frame mean absolute channel error against a fresh reference draw was 1.498/255. SRT files matched the generated cues. Chromium downloaded a separate five-second square MP4 with 150 frames and an SRT file. [Raw results](evaluation/v3/evidence/video.txt).

Inspect [landscape](videos/landscape.jpg), [portrait](videos/portrait.jpg) and [square](videos/square.jpg) contact sheets. The split view and moving handoff were visible in sampled frames. Headings and main captions were readable at output size. Dense overview labels and portrait whitespace remain weak. No complete human real-time playback study, external player matrix or professional editorial review was conducted.

## Reproduce and operate

Use Node 24, npm ci, DejaVu Sans, FFmpeg and FFprobe on PATH with libx264 and libvpx-vp9 available. Run `node samples.mjs` to regenerate the sample files and `bash verify-film.sh` to decode, refresh contact sheets and compare references. Use `TEST_VIDEO=yes npm test` for a short encoding test. Browser MediaRecorder depends on browser codecs and real-time scheduling. The server uses a separate FFmpeg process and raw frames for fixed timing, with backpressure, temporary files and cleanup. The two canvas implementations can have different font metrics.

One active export per server, four starts per minute and 5–180 seconds per file. The encoder has a six-minute timeout. The server receives the story JSON, including its prompt, and buffers the final file in memory. There is no durable queue, resumable job or authenticated tenant boundary. V1 and V2 retain their original export menus.

The installed FFmpeg reports GPL terms. The canvas package lists MIT. Review the exact FFmpeg build, libx264, VP9 dependencies, fonts, container redistribution obligations, applicable H.264 patents and regional use with counsel before distributing or monetizing binaries. Invoking FFmpeg as a subprocess alone does not resolve distribution or patent questions. No commercial rights clearance is claimed.
