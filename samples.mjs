import { starters, localStory } from "./stories.ts";
import { film } from "./film.mjs";
import { subtitles } from "./cinema.ts";
import { schedule } from "./story.ts";
import { writeFile } from "node:fs/promises";
for (const [i, aspect] of ["landscape", "portrait", "square"].entries()) {
  const p = localStory(starters[i]),
    f = {
      aspect,
      format: i === 2 ? "webm" : "mp4",
      seconds: [60, 54, 54][i],
      camera: true,
      captions: true,
      cards: true,
    };
  console.time(aspect);
  await writeFile("pilot/videos/" + aspect + "." + f.format, await film(p, f));
  await writeFile("pilot/videos/" + aspect + ".srt", subtitles(p, schedule(p), f));
  console.timeEnd(aspect);
}
