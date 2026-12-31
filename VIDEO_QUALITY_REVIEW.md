# V3.1 video quality review

I examined decoded frames, [the handoff sequence](evaluation/v31/transfer.jpg), captions, native drawing sizes and timing against the original story path. I measured consecutive frame brightness differences at one-tenth resolution, checked the original and revised subtitles and compared 34 new timestamps with reference renders. This is an engineering review, with no audience ratings or claim of continuous human screening.

| Movie and time | Observation and action |
| --- | --- |
| Dinner 00:04.80–00:09.84 | The menu introduction clearly anchors Maya. The 63 px title and 39 px captions read well at native size. The case label is less legible when shrunk. |
| Dinner 00:24.96–00:30.00 | The fork is understandable. The two paths share a source and diverge without crossing. Moving packets briefly overlap near the origin, then separate. No destination overlap was visible in the sampled transfer. The pan settles, leaving static reading time. |
| Dinner 00:35.04–00:40.08 | Sam appeared without an introduction. The revised caption identifies Sam as the rider. |
| Dinner 00:45.12–00:55.20 | Delivery and the following receipt use dense multi-component summaries. Six landscape columns with wider label gutters improve separation. Long labels can still compress. |
| Coding 00:19.44–00:24.48 | The file-selection caption is the fastest remaining cue at 17.26 characters/s. Portrait uses 34 px captions. Spoken terminology is absent. The repository and test terms still assume basic software knowledge. |
| Coding 00:34.56–00:44.64 | Checks precede human review. The yes/no comparison is subordinate to the active component pair. The cut replaces the whole context, which can feel abrupt. |
| Coding 00:44.64–00:49.68 | The original four-column overview squeezed adjacent labels and left the final component alone. The portrait layout now uses three centered columns. The closing caption explains the pull request without relying on the term merging. Its rate fell from 21.63 to 14.88 characters/s. |
| Shopping 00:19.44–00:24.48 | Payment and address checks run together. A broad heading compresses horizontally on square screens. The paths separate and no collision appeared at the sampled split. |
| Shopping 00:34.56 and 00:49.68 | Sharp scene change into packing, then the closing card. The largest low-resolution brightness changes coincide with deliberate cuts. No persistent camera shake was visible in the sampled sequence. The closing card repeats the last line. |

## Evidence

| Story | Original | Updated | Peak characters/s before → after |
| --- | --- | --- | --- |
| Dinner | [Movie](videos/landscape.mp4) · [Frame](evaluation/v31/before-landscape.jpg) | [Movie](pilot/videos/landscape.mp4) · [Frame](evaluation/v31/after-landscape.jpg) | 15.48 → 15.48 |
| Coding | [Movie](videos/portrait.mp4) · [Frame](evaluation/v31/before-portrait.jpg) | [Movie](pilot/videos/portrait.mp4) · [Frame](evaluation/v31/after-portrait.jpg) | 21.63 → 17.26 |
| Shopping | [Movie](videos/square.webm) · [Frame](evaluation/v31/before-square.jpg) | [Movie](pilot/videos/square.webm) · [Frame](evaluation/v31/after-square.jpg) | 15.67 → 15.67 |

Landscape and square split frames are controls at 25 and 20 seconds. The portrait pair demonstrates the correction at 47 seconds. See [original pickup cue](videos/landscape.srt) and [revised cue](pilot/videos/landscape.srt) for the narrative fix. Intro and outro cards occupy 8% each. All default scene intervals are 5.04 seconds. Cut times round to the next 30 fps frame. Captions and drawing share one clock. Cards have their own embedded text and no SRT entries.

The three new files retain 60, 54 and 54 seconds and 5,040 frames in total. Away from a 100 ms neighborhood of cue boundaries, the maximum consecutive mean absolute grayscale change was under 0.64 on a 0–255 scale. This measures global continuity only. It cannot detect every local hitch or certify reading comprehension. Worst sampled render comparison was 1.498/255 mean absolute channel difference. No blank intervals were detected.

Reproduce with node samples.mjs, bash verify-film.sh and python video_quality.py with NumPy and FFmpeg installed. Samples now write under pilot/videos and keep the historical videos folder untouched. [Analysis](evaluation/v31/video-analysis.json) · [Encoding and synchronization checks](evaluation/v31/video-verification.txt)
