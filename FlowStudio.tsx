import { generateRequest, measure } from "./diagnostic.ts";
import { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  Play,
  Pause,
  Undo2,
  Redo2,
  RotateCcw,
  Plus,
  Copy,
  Trash,
  ArrowUp,
  ArrowDown,
  Download,
  SkipBack,
  SkipForward,
  Maximize,
} from "lucide-react";
import {
  type Flow,
  type Choices,
  type Scene,
  frame,
  timeline,
  validate,
  registry,
  actions,
  types,
  depths,
  glossary,
  expand,
} from "./flow.ts";
import { titles, type Kind } from "./engine.ts";
import { editFlow, changeScene } from "./flow-edit.ts";
import { narration } from "./compose.ts";
import { save, read, create, download } from "./store.ts";
import { FlowDiagram } from "./FlowDiagram.tsx";

export function FlowStudio({ initial }: { initial: Flow }) {
  const [, route, key] = location.pathname.split("/");
  const studio = route === "studio",
    embed = route === "embed";
  const [p, set] = useState(initial),
    [t, seek] = useState(0),
    [playing, play] = useState(false),
    [speed, pace] = useState(1);
  const [choices, choose] = useState<Choices>({}),
    [past, back] = useState<Flow[]>([]),
    [future, forward] = useState<Flow[]>([]);
  const [message, warn] = useState(""),
    [cmd, type] = useState(""),
    [exports, show] = useState(false),
    [ai, available] = useState(false),
    [busy, wait] = useState(false);
  const [initialDate] = useState(() => (studio ? read(key).at(-1)?.date : 0));
  const revision = useRef(initialDate);
  const stage = useRef<HTMLDivElement>(null);
  const { track, active, duration, states } = frame(p, t, choices);
  const index = track.indexOf(active),
    s = active.scene,
    prev = track[index - 1]?.scene;
  const gates = p.scenes.filter((x) => x.choice);
  const [pausedGate, prompt] = useState("");
  const [restart, restartClock] = useState(0);
  const previewEnd = useRef<number | null>(null);
  const [fit, scale] = useState(false);
  useEffect(() => {
    if (studio)
      fetch("/api/generate")
        .then((r) => r.json())
        .then((d) => available(d.enabled))
        .catch(() => {});
  }, []);
  useEffect(() => {
    if (!playing) {
      previewEnd.current = null;
      return;
    }
    if (studio) measure("playback");
    const start = performance.now(),
      offset = t;
    const gate = track.find(
      (e) => e.scene.choice && !choices[e.scene.id] && e.end > offset,
    );
    let handle = 0;
    function tick(now: number) {
      const next = offset + ((now - start) * speed) / 1000;
      if (previewEnd.current !== null && next >= previewEnd.current) {
        seek(previewEnd.current - 0.001);
        play(false);
        return;
      }
      if (gate && next >= gate.end) {
        seek(gate.end - 0.001);
        prompt(gate.scene.id);
        play(false);
        return;
      }
      seek(Math.min(duration, next));
      if (next < duration) handle = requestAnimationFrame(tick);
      else play(false);
    }
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [playing, speed, p, choices, restart]);
  useEffect(() => {
    const viewport = stage.current?.querySelector(".flow-view");
    const target = viewport?.querySelector(
      '[data-component="' + s.targets[0].id + '"]',
    );
    if (viewport && target) {
      const a = target.getBoundingClientRect(),
        b = viewport.getBoundingClientRect();
      if (
        a.left < b.left ||
        a.right > b.right ||
        a.top < b.top ||
        a.bottom > b.bottom
      )
        viewport.scrollBy(
          a.left - b.left + a.width / 2 - b.width / 2,
          a.top - b.top + a.height / 2 - b.height / 2,
        );
    }
  }, [s.id, p.direction]);
  function jump(id: string, q = p, opts = choices) {
    const step =
      q.scenes.find((x) => x.id === id) ??
      q.scenes[Math.min(p.scenes.indexOf(s), q.scenes.length - 1)];
    const next = step.condition
      ? { ...opts, [step.condition.gate]: step.condition.path }
      : opts;
    choose(next);
    seek(timeline(q, next).find((e) => e.scene === step)!.start);
    play(false);
    prompt("");
  }
  function commit(raw: Flow, action: string, id = s.id, remember = true) {
    try {
      const q = validate(raw);
      if (read(key).at(-1)?.date !== revision.current)
        throw Error("Changed in another tab. Reload before editing.");
      revision.current = save(key, q, action).at(-1)!.date;
      if (remember) {
        back([...past, p].slice(-50));
        forward([]);
      }
      set(q);
      jump(id, q);
      warn("");
      return true;
    } catch (e) {
      measure("failure");
      warn(e instanceof Error ? e.message : "Unable to save");
      return false;
    }
  }
  function patch(change: Partial<Scene>, generated = false) {
    commit(
      {
        ...p,
        scenes: p.scenes.map((x) => (x === s ? { ...x, ...change } : x)),
      },
      generated ? "Regenerate narration" : "Edit " + s.title,
    );
  }
  function operate(op: Parameters<typeof changeScene>[2]) {
    try {
      const q = changeScene(p, s.id, op);
      commit(
        q,
        op + " " + s.title,
        op === "duplicate" || op === "add"
          ? q.scenes[p.scenes.indexOf(s) + 1].id
          : s.id,
      );
    } catch (e) {
      warn(String(e));
    }
  }
  function pick(gate: string, path: "yes" | "no") {
    const opts = { ...choices, [gate]: path };
    const target = p.scenes.find(
      (x) => x.condition?.gate === gate && x.condition.path === path,
    )!;
    jump(target.id, p, opts);
  }
  function input(
    label: string,
    value: string,
    onChange: (v: string) => void,
    max = 58,
  ) {
    return (
      <label key={s.id + label + value}>
        {label}
        <input
          defaultValue={value}
          maxLength={max}
          onFocus={() => play(false)}
          onBlur={(e) => {
            const next = e.target.value.trim();
            if (next !== value) {
              onChange(next);
              e.target.value = value;
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
      </label>
    );
  }
  async function regenerate() {
    wait(true);
    try {
      const response = await generateRequest("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "scene",
          prompt: JSON.stringify({
            objective: p.objective.slice(0, 300),
            depth: p.depth,
            scene: s.title,
            example: p.example,
            targets: s.targets.map((x) => x.label),
          }),
        }),
      });
      if (!response.ok)
        throw Error("Scene generation failed. Existing text retained.");
      const result = await response.json();
      patch({ narration: result.narration }, true);
    } catch (e) {
      warn(String(e));
    } finally {
      wait(false);
    }
  }
  const detail = narration(p, s, prev);
  return (
    <div className="editor flow">
      {!embed && (
        <header>
          <a href="/projects">
            <ArrowLeft />
            Projects
          </a>
          {studio ? (
            input(
              "Title",
              p.title,
              (title) => commit({ ...p, title }, "Rename"),
              90,
            )
          ) : (
            <strong>{p.title}</strong>
          )}
          <div className="row">
            {studio ? (
              <>
                <small>Saved locally</small>
                <button
                  title="Undo"
                  disabled={!past.length || busy}
                  onClick={() => {
                    if (commit(past.at(-1)!, "Undo", s.id, false)) {
                      back(past.slice(0, -1));
                      forward([...future, p]);
                    }
                  }}
                >
                  <Undo2 />
                </button>
                <button
                  title="Redo"
                  disabled={!future.length || busy}
                  onClick={() => {
                    if (commit(future.at(-1)!, "Redo", s.id, false)) {
                      forward(future.slice(0, -1));
                      back([...past, p]);
                    }
                  }}
                >
                  <Redo2 />
                </button>
                <a href={"/play/" + key} target="_blank">
                  <Play />
                  Preview
                </a>
              </>
            ) : (
              <button onClick={() => create(p, "Remix")}>Edit copy</button>
            )}
            <button className="primary" onClick={() => show(!exports)}>
              <Download /> Export
            </button>
            {exports &&
              ["json", "svg", "png"].map((f) => (
                <button
                  key={f}
                  onClick={() =>
                    download(p, f).catch(() => warn("Download failed"))
                  }
                >
                  {f.toUpperCase()}
                </button>
              ))}
          </div>
        </header>
      )}
      {busy && <p role="status">Regenerating this scene…</p>}
      <div className="workspace" inert={busy}>
        {studio && (
          <aside>
            <h3>Storyboard · {p.scenes.length}</h3>
            {p.scenes.map((step, i) => (
              <button
                key={step.id}
                aria-pressed={step.id === s.id}
                onClick={() => jump(step.id)}
              >
                <small>{String(i + 1).padStart(2, "0")}</small>
                <span>
                  {step.title}
                  <small>
                    {step.condition
                      ? step.condition.path === "yes"
                        ? "✓ "
                        : "↳ Alternate · "
                      : ""}
                    {step.action} · {step.seconds}s
                  </small>
                </span>
              </button>
            ))}
          </aside>
        )}
        <section className="center">
          <div className="canvas" ref={stage}>
            <div className="cap between">
              <div className="row">
                <span className="live">{p.mode}</span>
                <strong>{p.domain}</strong>
              </div>
              <small>
                {p.source} · Illustrative · {p.example}
              </small>
            </div>
            <div className="dots flow-view">
              <div style={{ minWidth: fit ? 0 : 680 }}>
                <FlowDiagram
                  p={p}
                  t={t}
                  choices={choices}
                  select={(id) => jump(id)}
                  move={
                    !studio
                      ? undefined
                      : (id, x, y) =>
                          commit(
                            {
                              ...p,
                              scenes: p.scenes.map((step) => ({
                                ...step,
                                targets: step.targets.map((n) =>
                                  n.id === id
                                    ? { ...n, position: { x, y } }
                                    : n,
                                ),
                              })),
                            },
                            "Move component",
                          )
                  }
                />
              </div>
            </div>
            <div className="caption">
              <small>
                STEP {index + 1} / {track.length}
              </small>
              {s.title}
              <p>{detail}</p>
              {(s.annotation || s.action === "annotation") && (
                <blockquote>{s.annotation || s.data}</blockquote>
              )}
              <div className="badges">
                <span>
                  {s.action} · {s.data}
                </span>
                {s.targets.map((n) => (
                  <span key={n.id}>
                    {n.label} · {states[n.id]}
                  </span>
                ))}
              </div>
            </div>
            {gates.map((g) => (
              <div className="decision" key={g.id}>
                <button title="Return to decision" onClick={() => jump(g.id)}>
                  {pausedGate === g.id ? "Choose an outcome" : g.title}
                </button>
                {(["yes", "no"] as const).map((k) => (
                  <button
                    key={k}
                    aria-pressed={(choices[g.id] ?? "yes") === k}
                    onClick={() => pick(g.id, k)}
                  >
                    {g.choice![k]}
                  </button>
                ))}
              </div>
            ))}
            <div className="controls">
              <button
                className="primary"
                title={playing ? "Pause" : "Play"}
                onClick={() => {
                  if (t >= duration) seek(0);
                  if (pausedGate) {
                    pick(pausedGate, "yes");
                  }
                  play(!playing);
                }}
              >
                {playing ? <Pause /> : <Play />}
              </button>
              <button
                title="Replay selected outcome"
                onClick={() => {
                  previewEnd.current = null;
                  restartClock((x) => x + 1);
                  seek(0);
                  play(true);
                  prompt("");
                }}
              >
                <RotateCcw />
              </button>
              <button
                title="Previous"
                disabled={!index}
                onClick={() => jump(track[index - 1].scene.id)}
              >
                <SkipBack />
              </button>
              <input
                aria-label="Timeline"
                type="range"
                min={0}
                max={duration}
                step=".01"
                value={t}
                onChange={(e) => {
                  prompt("");
                  play(false);
                  seek(+e.target.value);
                }}
              />
              <button
                title="Next"
                disabled={index === track.length - 1}
                onClick={() => jump(track[index + 1].scene.id)}
              >
                <SkipForward />
              </button>
              <small>
                {Math.floor(t)} / {duration}s
              </small>
              <select
                aria-label="Speed"
                value={speed}
                onChange={(e) => pace(+e.target.value)}
              >
                {[0.5, 1, 1.5, 2].map((n) => (
                  <option key={n} value={n}>
                    {n}×
                  </option>
                ))}
              </select>
              <button onClick={() => jump(p.scenes[0].id, p, {})}>Reset</button>
              <button aria-pressed={fit} onClick={() => scale(!fit)}>
                Fit
              </button>
              <button
                title="Fullscreen"
                onClick={() =>
                  document.fullscreenElement
                    ? document.exitFullscreen()
                    : stage.current?.requestFullscreen()
                }
              >
                <Maximize />
              </button>
            </div>
          </div>
          {studio && (
            <form
              className="edit"
              onSubmit={(e) => {
                e.preventDefault();
                try {
                  const q = editFlow(p, cmd);
                  if (
                    commit(
                      q,
                      cmd,
                      q.scenes.find((x) => !p.scenes.some((y) => x.id === y.id))
                        ?.id,
                    )
                  )
                    type("");
                } catch (e) {
                  warn(String(e));
                }
              }}
            >
              <input
                aria-label="Workflow edit"
                required
                maxLength={140}
                value={cmd}
                onChange={(e) => type(e.target.value)}
                placeholder="Add approval before payment…"
              />
              <button className="primary">Apply</button>
            </form>
          )}
          {message && <p role="alert">{message}</p>}
          <details className="log" open={p.mode === "Explain"}>
            <summary>Lesson guide & glossary</summary>
            <h3>Objective</h3>
            <p>{p.objective}</p>
            <p>{p.assumption}</p>
            {!gates.length && (
              <p>
                Alternative · A failed handoff could pause this case for review.
                Add a failure branch to show a different route.
              </p>
            )}
            <h3>Glossary</h3>
            {p.scenes
              .flatMap((x) => x.targets)
              .map((n) => (
                <p key={n.id}>
                  <strong>{expand(n.label)}</strong> ·{" "}
                  {registry[n.type].description}
                </p>
              ))}
            {Object.entries(glossary)
              .filter(([k]) => p.example.includes(k))
              .map(([k, v]) => (
                <p key={k}>
                  {k} · {v}
                </p>
              ))}
            {Array.from(
              new Set(
                p.scenes.flatMap((x) =>
                  x.targets.map((n) => registry[n.type].binding),
                ),
              ),
            ).map(
              (k) =>
                k && (
                  <a key={k} href={"/play/" + k} target="_blank">
                    Explore related model · {titles[k as Kind]}
                  </a>
                ),
            )}
            <h3>Takeaway</h3>
            <p>{p.summary}</p>
          </details>
        </section>
        {studio && (
          <aside className="right">
            <fieldset disabled={busy}>
              <h3>Scene properties</h3>
              <div className="row">
                {(
                  [
                    ["add", Plus],
                    ["duplicate", Copy],
                    ["up", ArrowUp],
                    ["down", ArrowDown],
                    ["delete", Trash],
                  ] as const
                ).map(([op, Icon]) => (
                  <button
                    key={op}
                    title={op + " scene"}
                    onClick={() => operate(op)}
                  >
                    <Icon />
                  </button>
                ))}
              </div>
              <button
                onClick={() => {
                  previewEnd.current = active.end;
                  prompt("");
                  seek(active.start);
                  restartClock((x) => x + 1);
                  play(true);
                }}
              >
                <Play /> Preview scene
              </button>
              {input("Scene title", s.title, (title) =>
                patch({
                  title,
                  data: s.data === s.title ? title : s.data,
                  targets: s.targets.map((n) =>
                    n.label === s.title ? { ...n, label: title } : n,
                  ),
                }),
              )}
              <label>
                Narration
                <textarea
                  key={s.id + detail}
                  defaultValue={detail}
                  maxLength={650}
                  onFocus={() => play(false)}
                  onBlur={(e) => {
                    if (e.target.value !== detail)
                      patch({ narration: e.target.value });
                  }}
                />
              </label>
              {ai && (
                <button onClick={regenerate}>
                  Regenerate narration with OpenAI
                </button>
              )}
              {input(
                "Annotation",
                s.annotation,
                (annotation) => patch({ annotation }),
                130,
              )}
              {input("Data label", s.data, (data) => patch({ data }))}
              <label>
                Seconds
                <input
                  type="number"
                  min={1}
                  max={45}
                  key={s.id + s.seconds}
                  defaultValue={s.seconds}
                  onBlur={(e) => {
                    if (+e.target.value !== s.seconds)
                      patch({ seconds: +e.target.value });
                  }}
                />
              </label>
              <label>
                Transition
                <select
                  aria-label="Transition"
                  value={s.action}
                  onChange={(e) =>
                    patch({ action: e.target.value as Scene["action"] })
                  }
                >
                  {actions.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </label>
              {(["yes", "no"] as const).map(
                (k) =>
                  s.choice &&
                  input(
                    k === "yes" ? "Primary choice" : "Alternative",
                    s.choice[k],
                    (label) => patch({ choice: { ...s.choice!, [k]: label } }),
                  ),
              )}
              <h3>Visible components</h3>
              {s.targets.map((n, i) => (
                <div key={n.id}>
                  {input("Label " + (i + 1), n.label, (label) =>
                    patch({
                      targets: s.targets.map((x) =>
                        x === n ? { ...x, label } : x,
                      ),
                    }),
                  )}
                  <select
                    aria-label={"Component " + (i + 1)}
                    value={n.type}
                    onChange={(e) =>
                      patch({
                        targets: s.targets.map((x) =>
                          x === n ? { ...x, type: e.target.value } : x,
                        ),
                      })
                    }
                  >
                    {types.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </div>
              ))}
              <h3>Presentation</h3>
              {(["depth", "theme", "direction"] as const).map((k) => (
                <label key={k}>
                  {k}
                  <select
                    aria-label={k}
                    value={p[k]}
                    onChange={(e) =>
                      commit({ ...p, [k]: e.target.value }, "Change " + k)
                    }
                  >
                    {(k === "depth"
                      ? depths
                      : k === "theme"
                        ? ["Minimal technical", "Premium isometric"]
                        : ["horizontal", "vertical"]
                    ).map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              ))}
              <button
                onClick={() =>
                  commit(
                    {
                      ...p,
                      scenes: p.scenes.map((x) => ({
                        ...x,
                        targets: x.targets.map((n) => ({
                          ...n,
                          position: null,
                        })),
                      })),
                    },
                    "Reset layout",
                  )
                }
              >
                Reset layout
              </button>
            </fieldset>
          </aside>
        )}
      </div>
    </div>
  );
}
