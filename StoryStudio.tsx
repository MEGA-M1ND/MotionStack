import { measure } from "./diagnostic.ts";
import { useState, useEffect, useMemo, useRef } from "react";
import {
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  Download,
  Undo2,
  Maximize,
} from "lucide-react";
import {
  validateStory,
  subprocesses,
  shots,
  schedule,
  inspect,
  editStory,
  audiences,
  type Story,
} from "./story.ts";
import { draw, sizes, subtitles, type Film } from "./cinema.ts";
import { save, read, download } from "./store.ts";
import "./story.css";
function file(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}
export function StoryStudio({ initial, id }: { initial: Story; id: string }) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [p, set] = useState(initial),
    [playing, play] = useState(false),
    [t, seek] = useState(0),
    [error, warn] = useState(""),
    [command, type] = useState(""),
    [panel, open] = useState("Scene"),
    [busy, wait] = useState(false),
    [undo, remember] = useState<Story[]>(() =>
      id === "view"
        ? []
        : read(id)
            .slice(0, -1)
            .map((r) => r.p)
            .filter((x) => x.version === 3),
    ),
    [camera, auto] = useState(!reduced);
  const canvas = useRef<HTMLCanvasElement>(null);
  const b = useMemo(() => schedule(p), [p]),
    total = b.at(-1)!.end,
    data = inspect(p, b, t),
    a = data.active,
    s = a.step,
    index = b.indexOf(a);
  const [film, configure] = useState<Film>({
    aspect: "landscape",
    format: "mp4",
    seconds: Math.min(180, Math.max(5, total)),
    camera,
    cards: false,
    captions: true,
  });
  const f = { ...film, camera };
  const [small, compact] = useState(window.innerWidth < 600);
  useEffect(() => {
    const resize = () => compact(window.innerWidth < 600);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  const aspect = panel === "Export" ? f.aspect : small ? "square" : "landscape";
  const [w, h] = sizes[aspect];
  useEffect(() => {
    draw(
      canvas.current!.getContext("2d")!,
      p,
      b,
      t,
      {
        aspect,
        format: "mp4",
        seconds: total,
        cards: false,
        captions: panel !== "Export" || film.captions,
        camera,
      },
      reduced,
    );
  }, [t, p, b, total, aspect, camera, reduced, panel, film.captions]);
  useEffect(() => {
    if (!playing) return;
    measure("playback");
    let frame = 0;
    const start = performance.now();
    function tick(now: number) {
      const time = Math.min(total, t + (now - start) / 1000);
      seek(time);
      if (time >= total) play(false);
      else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // Capture the initial playhead once per uninterrupted playback.
  }, [playing, total]);
  function go(n: number) {
    play(false);
    seek(n);
  }
  function commit(
    action: string,
    change: (q: Story) => void | Story,
    next = t,
    back = false,
  ) {
    try {
      const copy = structuredClone(p),
        q = validateStory(change(copy) ?? copy);
      if (id === "view") throw Error("Open a local project to edit.");
      save(id, q, action);
      remember(back ? undo.slice(0, -1) : [...undo, p].slice(-49));
      set(q);
      go(Math.min(next, schedule(q).at(-1)!.end));
      warn("");
      type("");
    } catch (e) {
      measure("failure");
      warn(
        e instanceof Error && e.name !== "ZodError"
          ? e.message
          : "Check component names, nonempty narration and durations (1–15 seconds). The last saved revision is unchanged.",
      );
    }
  }
  async function render() {
    const at = Date.now();
    wait(true);
    warn("");
    play(false);
    try {
      const r = await fetch("/api/film", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ project: p, options: f }),
      });
      if (!r.ok || !r.headers.get("Content-Type")?.startsWith("video/"))
        throw Error();
      file(await r.blob(), p.title + "." + f.format);
      measure("export", Date.now() - at);
    } catch {
      measure("failure", Date.now() - at);
      warn(
        "Video unavailable. The server requires FFmpeg and accepts one render at a time. Check your connection and retry.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <div className="cinema">
      <header>
        <a href="/projects">
          <ArrowLeft /> Projects
        </a>
        <strong>{p.title}</strong>
        <div className="row">
          <small>{id === "view" ? "Snapshot" : "Saved locally"}</small>
          <button
            title="Undo"
            disabled={!undo.length}
            onClick={() => commit("Undo", () => undo.at(-1)!, 0, true)}
          >
            <Undo2 />
          </button>
          <button
            className="primary"
            onClick={() => {
              play(false);
              open("Export");
            }}
          >
            <Download /> Export
          </button>
        </div>
      </header>
      <div className="story-workspace">
        <section className="chapters">
          <b>Storyboard · {b.length}</b>
          {b.map((beat, i) => (
            <button
              key={beat.start}
              className={
                error.includes("[" + beat.step.jobs[0].id + "]")
                  ? "invalid"
                  : i === index
                    ? "active"
                    : ""
              }
              onClick={() => {
                go(beat.start);
                open("Scene");
              }}
            >
              <small>{String(i + 1).padStart(2, "0")}</small>
              <span>
                {beat.step.jobs.map((j) => j.label).join(" + ")}
                <small>
                  {beat.end - beat.start}s · {beat.step.kind}
                </small>
              </span>
            </button>
          ))}
        </section>
        <section className="screen">
          <div className="between">
            <small>{p.source} · Illustrative</small>
            <select
              aria-label="Audience"
              value={p.audience}
              onChange={(e) =>
                commit("Audience", (q) => {
                  q.audience = e.target.value as Story["audience"];
                })
              }
            >
              {audiences.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </div>
          <canvas
            ref={canvas}
            width={w}
            height={h}
            aria-label={s.lines[p.audience]}
          />
          <div className="transport">
            <button
              className="primary"
              title={playing ? "Pause" : "Play"}
              onClick={() => {
                if (t >= total) seek(0);
                play(!playing);
              }}
            >
              {playing ? <Pause /> : <Play />}
            </button>
            <button
              title="Replay"
              onClick={() => {
                go(0);
                requestAnimationFrame(() => play(true));
              }}
            >
              <RotateCcw />
            </button>
            <input
              aria-label="Timeline"
              type="range"
              min={0}
              max={total}
              step={0.01}
              value={t}
              onChange={(e) => go(+e.target.value)}
            />
            <small>
              {Math.floor(t)} / {total}s
            </small>
            <button
              title="Fullscreen"
              onClick={() => canvas.current?.requestFullscreen()}
            >
              <Maximize />
            </button>
          </div>
          <div className="between">
            <button className="active" onClick={() => open("Data")}>
              {data.id} · {data.state}
            </button>
            <label>
              <input
                type="checkbox"
                checked={camera}
                disabled={reduced}
                onChange={() => auto(!camera)}
              />
              Auto camera
            </label>
          </div>
          <p>{t === 0 ? p.objective : s.lines[p.audience]}</p>
          {b.some((x) => x.step.question) && (
            <div className="paths">
              {b
                .filter((x) => x.step.question)
                .map((x) => {
                  const key = x.step.jobs[0].id;
                  return (
                    <label key={key}>
                      {x.step.question}
                      <select
                        aria-label={x.step.question!}
                        value={x.yes ? "Yes" : "No"}
                        onChange={() =>
                          commit(
                            "Branch",
                            (q) => {
                              q.choices = x.yes
                                ? [...q.choices, key]
                                : q.choices.filter((k) => k !== key);
                            },
                            x.end,
                          )
                        }
                      >
                        <option>Yes</option>
                        <option>No</option>
                      </select>
                    </label>
                  );
                })}
            </div>
          )}
          <details>
            <summary>Explore subprocesses</summary>
            {[...subprocesses(b)].map(([path, span]) => (
              <button key={path} onClick={() => go(span.start)}>
                {path} · {span.start}–{span.end}s
              </button>
            ))}
          </details>
          <details>
            <summary>Source & assumptions</summary>
            <p>Request · {p.prompt}</p>
            <p>{p.objective}</p>
            {[
              ...p.assumptions,
              ...p.missing.map((x) => "Unspecified · " + x),
              ...p.unsupported,
            ].map((x, i) => (
              <p key={i}>{x}</p>
            ))}
            <p>
              Illustrative workflow with synthetic data. No registered numerical
              simulation runs here.
            </p>
          </details>
        </section>
        <section className="properties">
          <div className="row">
            {["Scene", "Data", "Export"].map((x) => (
              <button
                key={x}
                className={panel === x ? "active" : ""}
                onClick={() => open(x)}
              >
                {x}
              </button>
            ))}
          </div>
          {error && <p role="alert">{error}</p>}
          {panel === "Scene" ? (
            <div key={JSON.stringify([index, p])}>
              <h3>
                Scene {index + 1} · {s.shot}
              </h3>
              <form
                onFocus={() => play(false)}
                onSubmit={(e) => {
                  e.preventDefault();
                  const d = new FormData(e.currentTarget);
                  commit(
                    "Edit scene",
                    (q) => {
                      const step = q.steps[p.steps.indexOf(s)];
                      step.jobs.forEach((j, i) => {
                        j.label = String(d.get("label" + i));
                        j.seconds = Number(d.get("time" + i));
                      });
                      step.lines[p.audience] = String(d.get("line"));
                      step.shot = d.get("shot") as typeof step.shot;
                    },
                    a.start,
                  );
                }}
              >
                {s.jobs.map((j, i) => (
                  <div key={j.id}>
                    <label>
                      Component · {j.role}
                      <input
                        aria-label={"Component " + (i + 1)}
                        name={"label" + i}
                        maxLength={38}
                        defaultValue={j.label}
                        required
                      />
                    </label>
                    <label>
                      Seconds per attempt
                      <input
                        type="number"
                        min="1"
                        max="15"
                        name={"time" + i}
                        defaultValue={j.seconds}
                      />
                    </label>
                  </div>
                ))}
                <label>
                  Narration · {p.audience}
                  <textarea
                    name="line"
                    required
                    maxLength={180}
                    defaultValue={s.lines[p.audience]}
                  />
                </label>
                <label>
                  Camera shot
                  <select name="shot" defaultValue={s.shot}>
                    {shots.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                <button className="primary">Save scene</button>
              </form>
              <p>
                Inputs ·{" "}
                {a.inputs
                  .map(
                    (x) =>
                      p.steps.flatMap((row) => row.jobs).find((j) => j.id === x)
                        ?.label,
                  )
                  .join(", ") || "Start"}
              </p>
              {s.jobs.length > 1 && (
                <p>
                  Wait for {s.join} · {a.cancelled.length} cancelled
                </p>
              )}
              <form
                onFocus={() => play(false)}
                onSubmit={(e) => {
                  e.preventDefault();
                  commit("Edit", (q) => editStory(q, command));
                }}
              >
                <label>
                  Quick edit
                  <input
                    placeholder="Rename A to B"
                    value={command}
                    onChange={(e) => type(e.target.value)}
                  />
                </label>
                <small>Or “Set A to 6 seconds”</small>
                <button>Apply edit</button>
              </form>
              <details>
                <summary>Advanced graph editor</summary>
                <p>
                  Change dependencies, join rules and outcomes. All branches are
                  checked before saving.
                </p>
                <form
                  onFocus={() => play(false)}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const raw = String(
                      new FormData(e.currentTarget).get("graph"),
                    );
                    commit(
                      "Graph edit",
                      (q) => {
                        q.steps = JSON.parse(raw);
                      },
                      0,
                    );
                  }}
                >
                  <textarea
                    className="graph"
                    aria-label="Graph steps"
                    name="graph"
                    defaultValue={JSON.stringify(p.steps, null, 2)}
                  />
                  <button>Validate and save</button>
                </form>
              </details>
            </div>
          ) : panel === "Data" ? (
            <>
              <h3>
                {data.name} · {data.id}
              </h3>
              <small>Synthetic example</small>
              {data.fields.map((x) => (
                <p key={x.key}>
                  {x.key} · {x.value}
                </p>
              ))}
              <p>At {data.location}</p>
              <b>{data.state}</b>
              <h3>Transition history</h3>
              {data.history.map((x) => (
                <button key={x.time} onClick={() => go(x.time)}>
                  {x.time}s · {x.state}
                </button>
              ))}
            </>
          ) : (
            <>
              <h3>Video · 30 fps</h3>
              <label>
                Frame
                <select
                  value={f.aspect}
                  onChange={(e) =>
                    configure({
                      ...f,
                      aspect: e.target.value as Film["aspect"],
                    })
                  }
                >
                  {Object.entries(sizes).map(([k, v]) => (
                    <option key={k} value={k}>
                      {k} · {v.join(" × ")}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Format
                <select
                  value={f.format}
                  onChange={(e) =>
                    configure({
                      ...f,
                      format: e.target.value as Film["format"],
                    })
                  }
                >
                  <option>mp4</option>
                  <option>webm</option>
                </select>
              </label>
              <label>
                Duration in seconds
                <input
                  type="number"
                  min={5}
                  max={180}
                  value={f.seconds || ""}
                  onChange={(e) =>
                    configure({ ...f, seconds: +e.target.value })
                  }
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={f.cards}
                  onChange={() => configure({ ...f, cards: !f.cards })}
                />
                Opening and closing cards
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={f.captions}
                  onChange={() => configure({ ...f, captions: !f.captions })}
                />
                Burn in captions
              </label>
              {f.captions &&
                b.some(
                  (x) =>
                    x.step.lines[p.audience].length >
                    ((20 * (x.end - x.start)) / total) *
                      f.seconds *
                      (f.cards ? 0.84 : 1),
                ) && (
                  <p>
                    Some captions exceed 20 characters per second. Consider a
                    longer video.
                  </p>
                )}
              <p>
                Rendering sends this story to the app server. Silent video,
                current branch only. Duration includes cards.
              </p>
              <button
                disabled={
                  busy ||
                  !Number.isInteger(f.seconds) ||
                  f.seconds < 5 ||
                  f.seconds > 180
                }
                className="primary"
                onClick={render}
              >
                {busy ? "Rendering…" : "Download video"}
              </button>
              <button
                disabled={
                  !Number.isInteger(f.seconds) ||
                  f.seconds < 5 ||
                  f.seconds > 180
                }
                onClick={() =>
                  file(new Blob([subtitles(p, b, f)]), p.title + ".srt")
                }
              >
                Download subtitles
              </button>
              <button onClick={() => download(p, "json")}>
                Save project JSON
              </button>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
