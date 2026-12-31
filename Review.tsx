import { useEffect, useMemo, useState, useRef } from "react";
import { localStory, starters } from "./stories.ts";
import { schedule, inspect, validateStory, type Story } from "./story.ts";
import { draw } from "./cinema.ts";
import "./review.css";
const scores = [
  "Technical accuracy",
  "Clarity",
  "Visual quality",
  "Animation quality",
  "Storytelling",
  "Completeness",
  "Readability",
  "Professional usefulness",
];
const questions = [
  "Would you watch this until the end?",
  "Would you use this in a presentation?",
  "Would you publish this video?",
  "How much editing is required?",
  "Would you pay for this output?",
];
type Item = { id: number; method: string; project: Story; preview?: string };
type Rating = Record<string, string>;
const samples = starters.map((s, i) => ({
  id: i + 1,
  method: "A",
  project: localStory(s),
  preview:
    "/pilot/videos/" + ["landscape.mp4", "portrait.mp4", "square.webm"][i],
}));
function randomize(items: Item[]) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
function output(rows: Rating[], csv: boolean) {
  const keys = Object.keys(rows[0]);
  function escape(v: string) {
    return (
      '"' + (/^[\s]*[=+@-]/.test(v) ? "'" : "") + v.replaceAll('"', '""') + '"'
    );
  }
  const data = csv
    ? [keys, ...rows.map((row) => keys.map((k) => row[k]))]
        .map((r) => r.map(escape).join(","))
        .join("\r\n")
    : JSON.stringify(rows, null, 2);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([data], { type: csv ? "text/csv" : "application/json" }),
  );
  a.download = "review." + (csv ? "csv" : "json");
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
function Screening({ item }: { item: Item }) {
  const [p, choose] = useState(item.project),
    [t, seek] = useState(0),
    [playing, play] = useState(false);
  const b = useMemo(() => schedule(p), [p]),
    end = b.at(-1)!.end,
    scene = inspect(p, b, t).active.step,
    canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    draw(
      canvas.current!.getContext("2d")!,
      p,
      b,
      t,
      {
        aspect: "landscape",
        seconds: end,
        camera: true,
        captions: true,
        cards: false,
        format: "mp4",
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  }, [p, b, t, end]);
  useEffect(() => {
    if (!playing) return;
    const start = performance.now();
    let timer = 0;
    function tick(now: number) {
      const at = Math.min(end, t + (now - start) / 1000);
      seek(at);
      if (at === end) play(false);
      else timer = requestAnimationFrame(tick);
    }
    timer = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(timer);
  }, [playing, end]);
  return (
    <section>
      <h2>{p.prompt}</h2>
      <canvas
        ref={canvas}
        width={1920}
        height={1080}
        aria-label={scene.lines[p.audience]}
      />
      <div className="row">
        <button
          className="primary"
          onClick={() => {
            if (t >= end) seek(0);
            play(!playing);
          }}
        >
          {playing ? "Pause" : "Play"}
        </button>
        <button
          onClick={() => {
            play(false);
            seek(0);
          }}
        >
          Restart
        </button>
        <input
          aria-label="Review timeline"
          type="range"
          min="0"
          step=".01"
          max={end}
          value={t}
          onChange={(e) => {
            play(false);
            seek(+e.target.value);
          }}
        />
        <small>
          {Math.floor(t)} / {end}s
        </small>
      </div>
      <p>{scene.lines[p.audience]}</p>
      {b
        .filter((x) => x.step.question)
        .map((x) => {
          const key = x.step.jobs[0].id;
          return (
            <label key={key}>
              {x.step.question}
              <select
                value={x.yes ? "Yes" : "No"}
                onChange={() => {
                  play(false);
                  seek(x.end);
                  choose({
                    ...p,
                    choices: x.yes
                      ? [...p.choices, key]
                      : p.choices.filter((k) => k !== key),
                  });
                }}
              >
                <option>Yes</option>
                <option>No</option>
              </select>
            </label>
          );
        })}
      <h3>Explanation and assumptions</h3>
      <p>{p.objective}</p>
      <ul>
        {[
          ...p.assumptions,
          ...p.missing.map((x) => "Unspecified · " + x),
          ...p.unsupported,
        ].map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ul>
      {item.preview && (
        <details>
          <summary>Exported preview · default outcome</summary>
          <video controls muted preload="none" src={item.preview} />
        </details>
      )}
    </section>
  );
}
export function Review() {
  const [items, set] = useState<Item[]>(() => randomize([...samples])),
    [index, jump] = useState(0),
    [warning, warn] = useState("");
  const [ratings, rate] = useState<Record<number, Rating>>({});
  const item = items[index],
    saved = ratings[index],
    rows = Object.values(ratings);
  async function load(files: File[]) {
    try {
      const all: Item[] = [];
      for (const file of files) {
        if (file.size > 20000000) throw Error();
        for (const row of JSON.parse(await file.text()).rows) {
          if (!row.project) continue;
          if (
            !Number.isSafeInteger(row.id) ||
            !["A", "B", "C"].includes(row.method)
          )
            throw Error();
          const project = validateStory(row.project);
          if (project.prompt !== row.prompt) throw Error();
          all.push({ project, id: row.id, method: row.method });
        }
      }
      if (!all.length) throw Error();
      if (
        rows.length &&
        !confirm("Replace this session? Export ratings before continuing.")
      )
        return;
      set(randomize(all));
      jump(0);
      rate({});
      warn("");
    } catch {
      warn(
        "Choose benchmark JSON files with validated projects. Failed generations are skipped.",
      );
    }
  }
  return (
    <main className="review">
      <div className="between">
        <strong>MotionStack · Blind review</strong>
        <label>
          Load results
          <input
            type="file"
            accept=".json"
            multiple
            onChange={(e) => {
              load(Array.from(e.target.files ?? []));
              e.target.value = "";
            }}
          />
        </label>
      </div>
      <div className="between">
        <div className="row">
          <button disabled={!index} onClick={() => jump(index - 1)}>
            Previous
          </button>
          <span>
            {index + 1} / {items.length}
          </span>
          <button
            disabled={index === items.length - 1}
            onClick={() => jump(index + 1)}
          >
            Next
          </button>
        </div>
        <div className="row">
          {rows.length} scored
          {["CSV", "JSON"].map((x) => (
            <button
              key={x}
              disabled={!rows.length}
              onClick={() => output(rows, x === "CSV")}
            >
              Export {x}
            </button>
          ))}
        </div>
      </div>
      {warning && <p role="alert">{warning}</p>}
      <div className="assessment">
        <Screening key={index + JSON.stringify(item.project)} item={item} />
        <form
          key={"score-" + index + JSON.stringify(item.project)}
          onSubmit={(e) => {
            e.preventDefault();
            if (saved) return;
            const values: Rating = {
              caseId: String(item.id),
              prompt: item.project.prompt,
              method: item.method,
            };
            new FormData(e.currentTarget).forEach(
              (v, k) => (values[k] = String(v)),
            );
            rate({ ...ratings, [index]: values });
          }}
        >
          <h3>
            {saved
              ? "Saved · " +
                (
                  {
                    A: "Local",
                    B: "First AI response",
                    C: "Validated AI",
                  } as Record<string, string>
                )[item.method]
              : "Rate this experience"}
          </h3>
          <p>
            1 = poor · 5 = excellent. Export before leaving. Ratings stay in
            this tab only.
          </p>
          <fieldset disabled={!!saved}>
            {scores.map((s) => (
              <label key={s}>
                {s}
                <select name={s} required defaultValue={saved?.[s] ?? ""}>
                  <option value="">—</option>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
            ))}
            {questions.map((q, i) => (
              <label key={q}>
                {q}
                <select required name={q} defaultValue={saved?.[q] ?? ""}>
                  <option value="">—</option>
                  {(i === 3
                    ? ["None", "Minor", "Major", "Rewrite"]
                    : ["Yes", "No", "Unsure"]
                  ).map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            ))}
            <textarea
              aria-label="Feedback"
              name="Feedback"
              placeholder="Optional feedback"
              defaultValue={saved?.Feedback}
            />
            {!saved && <button className="primary">Submit scores</button>}
          </fieldset>
        </form>
      </div>
    </main>
  );
}
