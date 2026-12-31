import { Review } from "./Review.tsx";
import { Diagnostics } from "./Diagnostics.tsx";
import {
  begin,
  enter,
  failed,
  generateRequest,
  measure,
} from "./diagnostic.ts";
import { StoryStudio } from "./StoryStudio.tsx";
import { starters, localStory, topic } from "./stories.ts";
import { audiences, type Story } from "./story.ts";
import { FlowStudio } from "./FlowStudio.tsx";
import { FlowDiagram } from "./FlowDiagram.tsx";
import { parseProject, type AnyProject } from "./projects.ts";
import { compose, examples } from "./compose.ts";
import { depths, type Flow, validate } from "./flow.ts";
import { ConnectionEditor } from "./ConnectionEditor.tsx";
import { resize } from "./connections.ts";
import { useEffect, useState, useRef, useMemo } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  Bot,
  ListOrdered,
  ArrowRight,
  ArrowLeft,
  Sun,
  Moon,
  Globe,
  Network,
  Database,
  Layers,
  Play,
  Pause,
  RotateCcw,
  Maximize,
  Minimize,
  Share2,
  Download,
  Undo2,
  Redo2,
  SlidersHorizontal,
  Sparkles,
  Plus,
  Minus,
  Folder,
  ChevronRight,
  SkipForward,
  SkipBack,
  X,
  Trash,
  Copy,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import {
  generate,
  compile,
  edit,
  titles,
  library,
  schema,
  type Kind,
  type Project,
} from "./engine.ts";
import { createPlayback, docs } from "./simulation.ts";
import { Diagram } from "./diagram.tsx";
import {
  create,
  save,
  read,
  snapshot,
  decode,
  download,
  libraryIndex,
} from "./store.ts";
const [, route, id] = location.pathname.split("/");
const brand = import.meta.env.VITE_BRAND || "MotionStack";
document.title = brand;
const kinds = Object.keys(titles) as Kind[];
const sample = (kind: Kind): Project => ({
  ...generate(titles[kind], kind),
  source: "Sample",
});
function Theme() {
  const [dark, set] = useState(localStorage.theme === "dark");
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  return (
    <button
      aria-label="Switch theme"
      onClick={() => {
        localStorage.theme = dark ? "light" : "dark";
        set(!dark);
      }}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}
function Logo() {
  return (
    <a className="logo" href="/">
      <img width="35" src="/logo.svg" />
      {brand}
    </a>
  );
}
function Header() {
  const latest = useMemo(() => libraryIndex().projects[0], []);
  return (
    <header>
      <Logo />
      <nav>
        {["Discover", "Create", "Templates", "Learn", "Pricing"].map((n) => (
          <a key={n} href={"/" + n.toLowerCase()}>
            {n}
          </a>
        ))}
      </nav>
      <div className="row">
        <Theme />
        <a aria-label="Projects" href="/projects">
          <Folder />
        </a>
        <a
          className="black"
          href={latest ? "/studio/" + latest.key : "/studio/web"}
        >
          Open Studio <ArrowUpRight />
        </a>
      </div>
    </header>
  );
}
const prompts = [
  "Explain how the internet works when I enter a URL",
  "Show four servers behind a load balancer",
  "Explain database caching with ten entries",
  'Visualize a RAG pipeline for "What is a cache?"',
  "Queue 25 messages per second with four consumers",
  "Show a weather agent using a tool",
];
function Composer() {
  const [preferred, prefer] = useState<
    Flow["mode"] | "Story" | "Simulate" | null
  >(null);
  const [reader, setReader] = useState<Story["audience"]>("Beginner");
  const [audience, depth] = useState<Flow["depth"]>("Beginner");
  const [visual, theme] = useState<Flow["theme"]>("Premium isometric");
  const [prompt, set] = useState(""),
    [options, toggle] = useState(false),
    [kind, choose] = useState(""),
    [tech, detail] = useState(false),
    [duration, length] = useState(""),
    [ai, available] = useState(false),
    [useAI, mode] = useState(false),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  const automatic =
    topic(prompt) ||
    /if originally |(?:reserves|holds|books) .+\. if .+(?:otherwise|else) /i.test(
      prompt,
    ) ||
    /\bif\b.*\bthen\b.*\belse\b.*\bend\b|→.*\+|->.*\+/i.test(prompt);
  const chosen =
    preferred ??
    (automatic
      ? "Story"
      : /→|->|[.;]\s+\w|\b(submits|checks|reserves|calls|sends|approves|reviews|validates|issues|in parallel)\b/i.test(
            prompt,
          ) && !/\b(servers?|consumers?|balanc\w*)\b/i.test(prompt)
        ? "Animate"
        : "Simulate");
  const workflow = chosen !== "Simulate";
  useEffect(() => {
    fetch("/api/generate")
      .then((r) => r.json())
      .then((x) => available(x.enabled))
      .catch(() => {});
  }, []);
  async function submit() {
    begin(prompt, chosen, useAI);
    wait(true);
    warn("");
    try {
      if (chosen === "Story") {
        if (!useAI) return create(localStory(prompt, reader));
        const response = await generateRequest("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: chosen, depth: reader, prompt }),
        });
        if (!response.ok)
          throw Error(
            "No validated story returned. Check provider availability, request limits or try a local topic.",
          );
        return create(parseProject(await response.json()));
      }
      if (chosen !== "Simulate") {
        if (!useAI) return create(compose(prompt, chosen, audience, visual));
        const response = await generateRequest("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt, mode: chosen, depth: audience }),
        });
        if (!response.ok)
          throw Error(
            "No valid workflow was returned. Check the provider limit or try local generation.",
          );
        return create(
          validate({
            ...(await response.json()),
            prompt,
            mode: chosen,
            theme: visual,
            depth: audience,
            source: "AI assisted",
          }),
        );
      }
      let p: Project;
      if (useAI) {
        const r = await generateRequest("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt }),
        });
        if (r.status === 429)
          throw Error("AI generation limit reached. Try local generation.");
        const data = await r.json();
        if (!r.ok || !kinds.includes(data.kind))
          throw Error(
            "Provider could not generate this scene. Try another prompt or local generation.",
          );
        p = schema.parse({
          ...generate("", data.kind),
          ...data,
          prompt,
          source: "AI assisted",
        });
      } else p = generate(prompt, (kind as Kind) || undefined);
      create({
        ...p,
        technical: tech || p.technical,
        duration: Number(duration) || p.duration,
      });
    } catch (e) {
      failed();
      warn(
        e instanceof Error && e.name !== "ZodError"
          ? e.message
          : "Check the counts and duration. Use 1–12 workers and 1–300 seconds.",
      );
      wait(false);
    }
  }
  return (
    <>
      <div className="composer">
        <div className="modes">
          {(["Explain", "Animate", "Simulate", "Story"] as const).map(
            (option) => (
              <button
                key={option}
                aria-pressed={chosen === option}
                onClick={() => {
                  prefer(option);
                  warn("");
                }}
              >
                {option}
              </button>
            ),
          )}
          <small>
            {chosen === "Story"
              ? "Cinematic lesson"
              : chosen === "Simulate"
                ? "Six registered models"
                : chosen === "Explain"
                  ? "Guided lesson"
                  : "Illustrative workflow"}
          </small>
        </div>
        <textarea
          aria-label="Describe a system"
          maxLength={1500}
          value={prompt}
          onChange={(e) => {
            enter();
            set(e.target.value);
            warn("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !busy && prompt.trim()) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={
            chosen === "Story"
              ? "Explain how a food delivery app works"
              : workflow
                ? "Customer → Order → Payment. If approved, create shipment. Otherwise notify customer."
                : "Try “Route 30 requests per second across five servers”"
          }
        />
        {options && (
          <div className="row opts">
            {chosen === "Story" ? (
              <select
                aria-label="Story audience"
                value={reader}
                onChange={(e) => setReader(e.target.value as Story["audience"])}
              >
                {audiences.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            ) : workflow ? (
              <>
                <select
                  aria-label="Audience"
                  value={audience}
                  onChange={(e) => depth(e.target.value as Flow["depth"])}
                >
                  {depths.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <select
                  aria-label="Visual theme"
                  value={visual}
                  onChange={(e) => theme(e.target.value as Flow["theme"])}
                >
                  {["Premium isometric", "Minimal technical"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </>
            ) : (
              <>
                <small className="model-help">
                  {useAI
                    ? "OpenAI plans a scene in one of the same six models. The prompt is sent to the provider."
                    : "Six local models. Unrecognized details can be ignored. Check the generated settings before presenting."}
                </small>
                {!useAI && (
                  <select
                    aria-label="Category"
                    value={kind}
                    onChange={(e) => choose(e.target.value)}
                  >
                    <option value="">Auto category</option>
                    {kinds.map((k) => (
                      <option key={k} value={k}>
                        {titles[k]}
                      </option>
                    ))}
                  </select>
                )}
                <select
                  aria-label="Duration"
                  onChange={(e) => length(e.target.value)}
                  value={duration}
                >
                  <option value="">Auto duration</option>
                  {[15, 30, 60, 90].map((v) => (
                    <option key={v} value={v}>
                      {v} seconds
                    </option>
                  ))}
                </select>
                <label>
                  <input
                    type="checkbox"
                    checked={tech}
                    onChange={() => detail(!tech)}
                  />{" "}
                  Technical
                </label>
              </>
            )}{" "}
            {ai && (
              <label>
                <input
                  type="checkbox"
                  checked={useAI}
                  onChange={() => mode(!useAI)}
                />{" "}
                Send to OpenAI
              </label>
            )}
          </div>
        )}
        <div className="between">
          <button
            onClick={() => toggle(!options)}
            title="Generation settings"
            aria-expanded={options}
          >
            <SlidersHorizontal />
            {useAI ? "OpenAI" : "Local generation"}{" "}
            <span className="optional">
              · {workflow ? "Controlled English" : "Supported concepts only"}
            </span>
          </button>
          <button
            className="primary"
            disabled={busy}
            onClick={() =>
              prompt.trim()
                ? submit()
                : warn("Describe a system or choose an example below.")
            }
          >
            <Sparkles />
            {busy ? "Generating…" : "Generate animation"}
          </button>
        </div>
      </div>
      {error && (
        <>
          <p role="alert">{error}</p>
          <Diagnostics id="lastFailure" />
        </>
      )}
      <div className="storylinks">
        <b>Try a story</b>
        {starters.map((x, i) => (
          <button
            key={x}
            onClick={() => {
              prefer("Story");
              set(x);
              warn("");
            }}
          >
            {["Food delivery", "Coding assistant", "Online order"][i]}
          </button>
        ))}
      </div>
      {chosen === "Story" ? (
        <small>
          {useAI
            ? "Illustrative OpenAI plan. Check all assumptions."
            : "Local stories use authored examples. Also try support tickets, message queues, invoices, recommendations, ride booking, late events, software updates or A → B + C → D. For decisions try Reserve → If approved then Ship else Undo Reserve end."}
        </small>
      ) : workflow ? (
        <div className="chips">
          {[0, 2, 4, 5].map((i) => (
            <button
              key={i}
              onClick={() => {
                prefer(chosen);
                set(examples[i][1]);
                warn("");
              }}
            >
              {
                [
                  "Order flow",
                  "",
                  "Invoice approval",
                  "",
                  "Data pipeline",
                  "AI assistant",
                ][i]
              }
            </button>
          ))}
        </div>
      ) : (
        <div className="chips">
          {[
            "Internet",
            "Load balancing",
            "Caching",
            "RAG pipeline",
            "Queue",
            "Agent",
          ].map((v, i) => {
            const Icon = [Globe, Network, Database, Layers, ListOrdered, Bot][
              i
            ];
            return (
              <button
                key={v}
                onClick={() => {
                  set(prompts[i]);
                  document.querySelector("textarea")?.focus();
                  choose("");
                  warn("");
                }}
              >
                <Icon />
                {v}
              </button>
            );
          })}
        </div>
      )}
      <small className="composer-note">
        {workflow
          ? "Use arrows for steps, + for parallel tasks, and If … Otherwise … for choices."
          : "For a custom workflow, choose Animate. For a guided lesson, choose Explain."}
      </small>
    </>
  );
}
function Home() {
  return (
    <>
      <Header />
      <main className="home">
        <section className="hero">
          <h1>
            Turn complex ideas into
            <br />
            <em>interactive experiences.</em>
          </h1>
          <p>Describe a system. Watch it come alive. Explore how it works.</p>
          <Composer />
        </section>
        <Player initial={sample("web")} demo />
        <div className="between section">
          <h2>Featured creations</h2>
          <a href="/discover">
            Explore examples <ArrowRight />
          </a>
        </div>
        <Gallery list={["load", "queue", "rag"]} />
        <section className="info">
          <h2>From prompt to lesson</h2>
          <p>
            Describe the architecture, adjust its behavior in Studio, then share
            an interactive snapshot. Teach a class, walk through a design review
            or export a diagram for your docs.
          </p>
          <a href="/pricing">
            Free local tools & plans <ArrowRight />
          </a>
        </section>
        <footer>
          <Logo />
          <a href="/docs">Docs</a>
          <a href="/settings">Settings</a>
          <a href="/projects">Projects</a>
        </footer>
      </main>
    </>
  );
}
function Gallery({ list = kinds }: { list?: Kind[] }) {
  return (
    <div className="grid">
      {list.length === 0 && (
        <p>No matching examples. Try “cache” or “queue”.</p>
      )}
      {list.map((k) => (
        <a
          className="card"
          href={(route === "templates" ? "/studio/" : "/play/") + k}
          key={k}
        >
          <div className="dots" inert>
            <Diagram
              p={sample(k)}
              t={1}
              select={() => {}}
              selected={-1}
              target={2}
            />
          </div>
          <strong>
            {titles[k]}
            <ArrowUpRight />
          </strong>
        </a>
      ))}
    </div>
  );
}
const simple = [
  "The browser gets ready to visit a site.",
  "Type the address of the page you want.",
  "The browser looks for a saved copy first.",
  "A directory service finds the address of the site.",
  "The browser opens a connection.",
  "The browser checks the identity of the site and sets up encryption.",
  "The browser asks for the page.",
  "A nearby server checks for a copy. Here it has none.",
  "A traffic manager selects an available server.",
  "The chosen server starts building the page.",
  "The server fetches stored information.",
  "The server puts the page together.",
  "The page travels back to your device.",
  "The browser displays the page and fills in images.",
];
function Player({
  initial,
  demo = false,
}: {
  initial: Project;
  demo?: boolean;
}) {
  const studio = route === "studio",
    local = studio && !kinds.includes(id as Kind);
  const [key] = useState(local ? id : crypto.randomUUID()),
    [history, record] = useState(local ? read(id) : []),
    [p, set] = useState(initial),
    [past, back] = useState<Project[]>([]),
    [future, forward] = useState<Project[]>([]);
  const [t, seek] = useState(0),
    [playing, play] = useState(
      !matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
    [speed, pace] = useState(1),
    [selected, pick] = useState(-1),
    [wiring, toggleWiring] = useState(false),
    [zoom, scale] = useState(1),
    [fit, fitWidth] = useState(false),
    [panel, show] = useState(""),
    [cmd, type] = useState(""),
    [msg, notify] = useState(""),
    [full, expand] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const playback = useMemo(() => createPlayback(p), [p]);
  const { nodes, steps, order, links } = useMemo(() => compile(p), [p]),
    node = nodes[selected],
    sim = useMemo(() => playback(t), [playback, t]);
  const index = Math.min(
    steps.length - 1,
    Math.floor((t / p.duration) * steps.length),
  );
  const pool = ["load", "queue"].includes(p.kind);
  useEffect(() => {
    if (!playing) return;
    if (studio) measure("playback");
    let frame = 0,
      last = performance.now();
    function tick(now: number) {
      const delta = (now - last) / 1000;
      if (delta >= 0.033) {
        last = now;
        seek((v) => Math.min(p.duration, v + delta * speed));
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed, p.duration]);
  useEffect(() => {
    if (t >= p.duration) {
      if (demo && playing) seek(0);
      else play(false);
    }
  }, [t, p.duration, playing]);
  useEffect(() => {
    function handle() {
      expand(!!document.fullscreenElement);
    }
    document.addEventListener("fullscreenchange", handle);
    return () => document.removeEventListener("fullscreenchange", handle);
  }, []);
  function update(change: Partial<Project>, action = "Edit", track = true) {
    try {
      const merged = { ...p, ...change };
      const q = schema.parse(
        merged.count !== p.count || merged.db !== p.db
          ? resize(merged)
          : merged,
      );
      if (studio) {
        if (read(key).at(-1)?.date !== history.at(-1)?.date) {
          notify("This project changed in another tab. Reload before editing.");
          return false;
        }
        record(save(key, q, action));
        window.history.replaceState(null, "", "/studio/" + key);
      }
      if (track) {
        back([...past, p].slice(-50));
        forward([]);
      }
      if (nodes[selected]?.key !== compile(q).nodes[selected]?.key) pick(-1);
      set(q);
      notify("");
      if (t > q.duration) seek(q.duration);
      return true;
    } catch {
      measure("failure");
      notify(
        "Edit was not saved. Check the values and available browser storage.",
      );
      return false;
    }
  }
  function jump(i: number) {
    seek(
      (Math.max(0, Math.min(steps.length - 1, i)) * p.duration) / steps.length +
        0.001,
    );
    play(false);
    const next = steps[Math.max(0, Math.min(steps.length - 1, i))][0];
    const stage = box.current?.querySelector(".stage");
    const element = stage?.querySelectorAll("g[role=button]")[next];
    if (stage && element) {
      const bounds = stage.getBoundingClientRect(),
        dest = element.getBoundingClientRect();
      stage.scrollBy(
        dest.left + dest.width / 2 - bounds.left - bounds.width / 2,
        dest.top + dest.height / 2 - bounds.top - bounds.height / 2,
      );
    }
  }
  function number(
    field:
      "count" | "rate" | "capacity" | "duration" | "speed" | "ttl" | "delay",
    label: string,
    max: number,
  ) {
    return (
      <label key={field}>
        {label}
        <input
          type="number"
          min="1"
          max={max}
          key={field + p[field]}
          defaultValue={p[field]}
          onBlur={(e) => {
            const n = Number(e.target.value);
            if (n === p[field]) return;
            if (n >= 1 && n <= max && Number.isInteger(n))
              update(
                {
                  [field]: n,
                  ...(field === "count" && pool
                    ? { offline: p.offline.filter((i) => i <= n) }
                    : {}),
                },
                label,
              );
            else {
              e.target.value = String(p[field]);
              notify(label + ": enter a whole number from 1 to " + max);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
      </label>
    );
  }
  function check(
    field:
      | "technical"
      | "enabled"
      | "retry"
      | "approval"
      | "db"
      | "warm"
      | "dns"
      | "edge",
    label: string,
  ) {
    return (
      <label>
        {label}
        <input
          type="checkbox"
          checked={p[field]}
          onChange={() => update({ [field]: !p[field] }, label)}
        />
      </label>
    );
  }
  function worker(i: number, label: string) {
    const off = p.offline.includes(i);
    return (
      <button
        className="worker"
        key={i}
        onClick={() =>
          update(
            {
              offline: off
                ? p.offline.filter((x) => x !== i)
                : [...p.offline, i],
            },
            (off ? "Restore " : "Disable ") + label,
          )
        }
      >
        <b className={off ? "red" : ""} />
        {label}{" "}
        {pool &&
          (nodes[i + 1]?.unwired ? " · Unlinked" : " · " + sim.assigned[i - 1])}
        <small>{off ? "Restore" : "Disable"}</small>
      </button>
    );
  }
  function replay() {
    seek(0);
    play(true);
  }
  const [shared, share] = useState("");
  return (
    <div className={demo ? "demo" : "editor"}>
      {!demo && route !== "embed" && (
        <header>
          <a href="/projects">
            <ArrowLeft /> Projects
          </a>
          {studio ? (
            <input
              className="title"
              aria-label="Project name"
              defaultValue={p.title}
              key={p.title}
              onBlur={(e) => {
                if (
                  e.target.value !== p.title &&
                  !update({ title: e.target.value }, "Rename")
                )
                  e.target.value = p.title;
              }}
            />
          ) : (
            <strong>{p.title}</strong>
          )}
          <div className="row">
            {studio ? (
              <>
                <small>{history.length ? "Saved locally" : "Sample"}</small>
                <button
                  title="Undo"
                  disabled={!past.length}
                  onClick={() => {
                    if (!update(past.at(-1)!, "Undo", false)) return;
                    forward([...future, p]);
                    back(past.slice(0, -1));
                  }}
                >
                  <Undo2 />
                </button>
                <button
                  title="Redo"
                  disabled={!future.length}
                  onClick={() => {
                    if (!update(future.at(-1)!, "Redo", false)) return;
                    back([...past, p]);
                    forward(future.slice(0, -1));
                  }}
                >
                  <Redo2 />
                </button>
                <button
                  onClick={() => {
                    if (update({}, "Save", false))
                      notify("Saved in this browser.");
                  }}
                >
                  Save
                </button>
                <a target="_blank" href={"/play/view#" + snapshot(p)}>
                  <Play /> Preview
                </a>
              </>
            ) : (
              <button onClick={() => create(p, "Remix")}>Edit copy</button>
            )}
            <Theme />
            <button onClick={() => show("Export")}>
              <Download /> Export
            </button>
            <button
              className="primary"
              onClick={() => {
                share("");
                show("Share");
              }}
            >
              <Share2 /> Share
            </button>
          </div>
        </header>
      )}
      <div className="workspace">
        {studio && (
          <aside>
            <h3>Storyboard</h3>
            {steps.map((s, i) => (
              <button
                className={index === i ? "active" : ""}
                key={i}
                onClick={() => jump(i)}
              >
                <small>{String(i + 1).padStart(2, "0")}</small>
                {s[1]}
              </button>
            ))}
            <h3>Revisions</h3>
            {history
              .slice()
              .reverse()
              .map((r, i) => (
                <button
                  key={i}
                  onClick={() => update(schema.parse(r.p), "Restore revision")}
                >
                  {r.action}
                </button>
              ))}
          </aside>
        )}
        <section className="center">
          <div className="canvas" ref={box}>
            <div className="between cap">
              <div className="row">
                <span className="live">
                  <b />
                  {playing ? "LIVE" : "PAUSED"}
                </span>
                <strong>{p.title}</strong>
              </div>
              {demo ? (
                <a href="/studio/web">
                  Open in Studio <ArrowUpRight />
                </a>
              ) : (
                <div className="row">
                  <button
                    hidden={!studio}
                    aria-pressed={wiring}
                    onClick={() => {
                      toggleWiring(!wiring);
                      if (wiring) pick(-1);
                    }}
                  >
                    <Network /> Connections
                  </button>
                  <button
                    title="Zoom out"
                    disabled={zoom <= 0.5}
                    onClick={() => scale(Math.max(0.5, zoom - 0.25))}
                  >
                    <Minus />
                  </button>
                  <button
                    title="Reset zoom"
                    onClick={() => {
                      scale(1);
                      fitWidth(false);
                    }}
                  >
                    {zoom * 100}%
                  </button>
                  <button
                    title="Fit diagram to width"
                    aria-pressed={fit}
                    onClick={() => {
                      fitWidth(!fit);
                      scale(1);
                    }}
                  >
                    Fit
                  </button>
                  <button
                    title="Zoom in"
                    disabled={zoom >= 3}
                    onClick={() => scale(Math.min(3, zoom + 0.25))}
                  >
                    <Plus />
                  </button>
                </div>
              )}
            </div>
            {studio && wiring && (
              <ConnectionEditor
                key={String(selected) + ":" + p.count + ":" + p.db}
                selected={selected}
                p={p}
                apply={update}
              />
            )}
            <div className="dots stage">
              <div
                style={{
                  width: zoom * 100 + "%",
                  minWidth: demo ? 680 : fit ? 0 : 760 * zoom,
                  margin: "auto",
                }}
              >
                <Diagram
                  p={p}
                  t={t}
                  target={sim.target}
                  selected={selected}
                  select={pick}
                  move={
                    studio
                      ? (i, x, y) => {
                          const positions = {
                            ...p.positions,
                            [nodes[i].key]: [x, y] as [number, number],
                          };
                          const q = schema.safeParse({ ...p, positions });
                          if (
                            !q.success ||
                            compile(q.data).nodes[i].x !== x ||
                            compile(q.data).nodes[i].y !== y
                          ) {
                            notify(
                              "Keep components within the canvas and clear of other components.",
                            );
                            return;
                          }
                          update({ positions }, "Move " + nodes[i].label);
                        }
                      : undefined
                  }
                />
              </div>
            </div>
            {node && !wiring && (
              <div className="inspect">
                <button aria-label="Close" onClick={() => pick(-1)}>
                  <X />
                </button>
                <strong>{node.label}</strong>
                <p>{library[node.role]}</p>
                {studio && (
                  <input
                    aria-label="Component label"
                    maxLength={24}
                    key={node.key + node.label}
                    defaultValue={node.label}
                    onBlur={(e) =>
                      e.target.value !== node.label &&
                      update(
                        {
                          labels: {
                            ...p.labels,
                            [node.key]: e.target.value,
                          },
                        },
                        "Relabel",
                      )
                    }
                  />
                )}
                {node.worker &&
                  worker(selected - 1, node.role + " " + (selected - 1))}
              </div>
            )}
            {links.some((c) => c.event) && (
              <div className="event-strip">
                {links.map(
                  ({ event }) =>
                    event && (
                      <span
                        key={event.from + event.to}
                        className={
                          (100 * t) / p.duration >= event.start &&
                          (100 * t) / p.duration <= event.end &&
                          !nodes.some(
                            (n) =>
                              n.off &&
                              (n.key === event.from || n.key === event.to),
                          )
                            ? "active"
                            : ""
                        }
                      >
                        {event.label} · {event.start}–{event.end}%
                      </span>
                    ),
                )}
              </div>
            )}
            {!fit && <div className="hint">Scroll sideways to explore →</div>}
            <div className="caption">
              <small>
                STEP {index + 1} / {steps.length}
              </small>{" "}
              {steps[index][1]}
              {(p.technical || !demo) && (
                <p>
                  {p.technical || p.kind !== "web" || p.warm || p.dns || p.edge
                    ? steps[index][2]
                    : simple[order[index]]}
                </p>
              )}
            </div>
            <div className="controls">
              <button
                className="primary"
                title={playing ? "Pause" : "Play"}
                onClick={() => (t >= p.duration ? replay() : play(!playing))}
              >
                {playing ? (
                  <Pause fill="currentColor" />
                ) : (
                  <Play fill="currentColor" />
                )}
              </button>
              <button title="Replay" onClick={replay}>
                <RotateCcw />
              </button>
              <button
                disabled={index === 0}
                title="Previous"
                onClick={() => jump(index - 1)}
              >
                <SkipBack />
              </button>
              <input
                type="range"
                aria-label="Timeline"
                min="0"
                max={p.duration}
                step=".01"
                value={t}
                onChange={(e) => {
                  play(false);
                  seek(+e.target.value);
                }}
              />
              <button
                disabled={index === steps.length - 1}
                title="Next"
                onClick={() => jump(index + 1)}
              >
                <SkipForward />
              </button>
              <small>
                {playing ? Math.floor(t) : Number(t.toFixed(2))} / {p.duration}s
              </small>
              <select
                aria-label="Speed"
                value={speed}
                onChange={(e) => pace(+e.target.value)}
              >
                {[0.5, 1, 1.5, 2].map((s) => (
                  <option key={s} value={s}>
                    {s}×
                  </option>
                ))}
              </select>
              <button
                title="Fullscreen"
                onClick={() =>
                  full
                    ? document.exitFullscreen()
                    : box.current?.requestFullscreen()
                }
              >
                {full ? <Minimize /> : <Maximize />}
              </button>
            </div>
          </div>
          {!demo && (
            <>
              {studio && (
                <form
                  className="edit"
                  onSubmit={(e) => {
                    e.preventDefault();
                    try {
                      if (update(edit(p, cmd), cmd)) type("");
                    } catch {
                      notify(
                        "Check the command and component IDs. Try “connect n2 to n0” or “duration 45 seconds”.",
                      );
                    }
                  }}
                >
                  <input
                    required
                    maxLength={140}
                    placeholder="Local edit · e.g. change duration to 45 seconds"
                    value={cmd}
                    onChange={(e) => type(e.target.value)}
                  />
                  <button className="primary">
                    Apply <ArrowRight />
                  </button>
                </form>
              )}
              {studio && (
                <details className="edit-tips">
                  <summary>What can I edit?</summary>
                  <p>
                    Apply one command at a time. Select a component to rename
                    it. Drag with a mouse to reposition.
                  </p>
                  <div className="row">
                    {[
                      "duration 45 seconds",
                      ...(pool
                        ? [
                            "add a server",
                            "disable server 1",
                            "change rate to 25",
                            "restore all",
                            "add a database",
                          ]
                        : p.kind === "cache"
                          ? ["disable cache", "set ttl to 10"]
                          : []),
                      "connect n1 to n0",
                    ].map((example) => (
                      <button
                        key={example}
                        onClick={() => {
                          type(example);
                          document
                            .querySelector<HTMLInputElement>(".edit input")
                            ?.focus();
                        }}
                      >
                        {example}
                      </button>
                    ))}
                  </div>
                </details>
              )}
              {msg && <p role="alert">{msg}</p>}
              <div className="metrics">
                {Object.entries(sim.metrics).map(([k, v]) => (
                  <div key={k}>
                    <small>{k}</small>
                    <h2>{v}</h2>
                  </div>
                ))}
              </div>
              <div className="log">
                <h3>
                  {p.kind === "web" ? "About this example" : "Simulation log"}
                </h3>
                {p.kind === "web"
                  ? "One possible HTTPS path. DNS is a separate lookup. CDN, load balancing and database access are optional."
                  : sim.log.map((s, i) => <p key={i}>{s}</p>)}
              </div>
            </>
          )}
        </section>
        {!demo && (
          <aside className="right">
            <h3>Simulation</h3>
            {p.prompt && (
              <details className="prompt-info">
                <summary>Original prompt</summary>
                <p>{p.prompt}</p>
              </details>
            )}
            <small>
              {p.source} · Educational model
              <br />
              Changes recalculate from time zero. Packets illustrate paths.
              {p.kind === "rag" &&
                " Offline keyword search over four texts. Results previewed immediately."}
              {p.kind === "agent" &&
                " Simulated lookup. Results previewed immediately."}
            </small>
            {check("technical", "Technical detail")}
            {number("duration", "Duration (s)", 300)}
            {p.kind === "web" && (
              <>
                {check("warm", "Fresh browser cache")}
                {check("dns", "Cached DNS")}
                {check("edge", "CDN hit")}
                {number("rate", "Page loads /s", 100)}
                {number("delay", "Database delay (ms)", 1000)}
                <small>
                  Independent clients with identical initial caches.
                </small>
              </>
            )}
            {(pool || p.kind === "cache") &&
              number("rate", "Arrival rate /s", 100)}
            {pool && (
              <>
                {number(
                  "count",
                  p.kind === "load" ? "Servers" : "Consumers",
                  12,
                )}
                {number("speed", "Capacity /s each", 50)}
                {number("capacity", "Queue limit", 500)}
                {check("db", "Database layer")}
                <h3>Round robin · assigned</h3>
                {sim.assigned.map((_, i) =>
                  worker(
                    i + 1,
                    (p.kind === "load" ? "Server " : "Consumer ") + (i + 1),
                  ),
                )}
                <button
                  onClick={() =>
                    update(
                      {
                        offline: p.offline.length
                          ? []
                          : sim.assigned.map((_, i) => i + 1),
                      },
                      "Availability",
                    )
                  }
                >
                  {p.offline.length ? "Restore all" : "Disable all"}
                </button>
              </>
            )}
            {p.kind === "cache" && (
              <>
                {check("enabled", "Cache enabled")}
                {number("capacity", "FIFO entries", 500)}
                {number("ttl", "Expiry (s)", 60)}
                {number("speed", "Miss cost (ms)", 50)}
              </>
            )}
            {["cache", "rag"].includes(p.kind) && (
              <>
                <h3>
                  {p.kind === "cache" ? "Keys (comma separated)" : "Question"}
                </h3>
                <input
                  maxLength={100}
                  key={p.query}
                  defaultValue={p.query}
                  onBlur={(e) =>
                    e.target.value !== p.query &&
                    update({ query: e.target.value }, "Query")
                  }
                />
              </>
            )}
            {p.kind === "rag" && (
              <>
                {check("enabled", "Retrieve excerpts")}
                {number("count", "Top K", 12)}
                {docs.map((d, i) => (
                  <div key={d}>
                    {worker(i + 1, "Source " + (i + 1))}
                    <small>{d}</small>
                  </div>
                ))}
              </>
            )}
            {p.kind === "agent" && (
              <>
                <select
                  aria-label="Task"
                  value={p.query}
                  onChange={(e) => update({ query: e.target.value })}
                >
                  <option value="A">Inventory</option>
                  <option>Weather</option>
                </select>
                {check("enabled", "Tool succeeds")}
                {check("retry", "Retry once")}
                {check("approval", "Human approval")}
              </>
            )}
            <h3>Components</h3>
            {studio && (
              <button
                onClick={() => update({ positions: {} }, "Automatic layout")}
              >
                Reset layout
              </button>
            )}
            {nodes.map((n) => (
              <button key={n.id} onClick={() => pick(n.id)}>
                {n.label} {n.worker && n.id - 1}
                <ChevronRight />
              </button>
            ))}
          </aside>
        )}
      </div>
      {panel && (
        <div
          className="overlay"
          onClick={() => show("")}
          onKeyDown={(e) => {
            if (e.key === "Escape") show("");
          }}
        >
          <div
            className="dialog"
            role="dialog"
            aria-label={panel}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="between">
              <h2>{panel}</h2>
              <button
                autoFocus
                aria-label="Close dialog"
                onClick={() => show("")}
              >
                <X />
              </button>
            </div>
            {panel === "Share" ? (
              <Sharing p={p} shared={shared} share={share} />
            ) : (
              ["json", "svg", "png"].map((f) => (
                <button
                  key={f}
                  onClick={() =>
                    download(p, f).catch(() => {
                      show("");
                      notify("Export failed");
                    })
                  }
                >
                  <Download />
                  {f.toUpperCase()}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
function Sharing({
  p,
  shared,
  share,
}: {
  p: Project;
  shared: string;
  share: (s: string) => void;
}) {
  const [error, warn] = useState("");
  const [links, refresh] = useState(() =>
    Object.keys(localStorage).filter((k) => k.startsWith("published:")),
  );
  const link = location.origin + "/share/" + shared;
  async function publish() {
    try {
      const r = await fetch("/api/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...p, prompt: "" }),
      });
      if (!r.ok) throw Error();
      const data = await r.json();
      localStorage.setItem(
        "published:" + data.id,
        JSON.stringify({ token: data.token, title: p.title }),
      );
      refresh([...links, "published:" + data.id]);
      share(data.id);
    } catch {
      warn("Unable to publish. Check storage and try again later.");
    }
  }
  return (
    <>
      <p>
        Anyone with the link can view and remix this snapshot. It includes
        labels and simulation inputs. The original prompt is removed. Keep this
        browser’s data to revoke access.
      </p>
      {!shared ? (
        <button className="primary" onClick={publish}>
          Create public link
        </button>
      ) : (
        <>
          {[
            link,
            '<iframe width="100%" height="720" src="' +
              link.replace("/share/", "/embed/") +
              '"></iframe>',
          ].map((v, i) => (
            <label key={i}>
              {i ? "Embed" : "Snapshot link"}
              <input readOnly value={v} onFocus={(e) => e.target.select()} />
              <button
                onClick={async (e) => {
                  const b = e.currentTarget;
                  try {
                    await navigator.clipboard.writeText(v);
                    b.textContent = "Copied";
                  } catch {
                    b.textContent = "Select and copy manually";
                  }
                }}
              >
                <Copy /> Copy
              </button>
            </label>
          ))}
          <a href={"/embed/" + shared} target="_blank">
            Preview embed
          </a>
        </>
      )}
      <h3>Published from this browser</h3>
      {links.map((k) => {
        const data = JSON.parse(localStorage.getItem(k)!),
          sid = k.slice(10);
        return (
          <div className="between" key={k}>
            <a href={"/share/" + sid}>
              {data.title} · {sid.slice(0, 5)}
            </a>
            <button
              onClick={async () => {
                try {
                  const r = await fetch("/api/shares/" + sid, {
                    method: "DELETE",
                    headers: { Authorization: data.token },
                  });
                  if (!r.ok) throw Error();
                  localStorage.removeItem(k);
                  refresh(links.filter((x) => x !== k));
                  if (sid === shared) share("");
                } catch {
                  warn("Revocation failed. Check access.");
                }
              }}
            >
              Revoke
            </button>
          </div>
        );
      })}
      {error}
    </>
  );
}
function OpenProject({ initial }: { initial: AnyProject }) {
  if (initial.version === 3) return <StoryStudio initial={initial} id={id} />;
  return initial.version === 2 ? (
    <FlowStudio initial={initial} />
  ) : (
    <Player initial={initial} />
  );
}
function PublicPlayer() {
  const [project, load] = useState<AnyProject>(),
    [failed, fail] = useState(false);
  useEffect(() => {
    fetch("/api/shares/" + encodeURIComponent(id))
      .then((r) => r.json())
      .then((x) => load(parseProject(x)))
      .catch(() => fail(true));
  }, []);
  return project ? (
    <OpenProject initial={project} />
  ) : (
    <main className="page">
      {failed ? "Link unavailable or revoked" : "Loading snapshot…"}
    </main>
  );
}
function App() {
  const [filter, query] = useState("");
  const { projects, damaged } = useMemo(
    () =>
      route === "projects" || id === "usage"
        ? libraryIndex()
        : { projects: [], damaged: [] },
    [],
  );
  if (!route) return <Home />;
  if (route === "review") return <Review />;
  if (route === "share" || route === "embed") return <PublicPlayer />;
  if (["studio", "play", "share", "embed"].includes(route)) {
    try {
      return (
        <>
          <Diagnostics id={id} />
          <OpenProject
            initial={
              id === "view"
                ? decode()
                : kinds.includes(id as Kind)
                  ? sample(id as Kind)
                  : parseProject(read(id).at(-1)?.p)
            }
          />
        </>
      );
    } catch {
      return (
        <>
          <Header />
          <main>
            Invalid snapshot or missing local project.{" "}
            <a href="/projects">Projects</a>
          </main>
        </>
      );
    }
  }
  const [sort, sortBy] = useState("Recent");
  const page = id === "usage" ? "usage" : route;
  return (
    <>
      <Header />
      <main className="page">
        <h1>
          {page === "usage"
            ? "Local project history"
            : page[0].toUpperCase() + page.slice(1)}
        </h1>
        {page === "create" ? (
          <Composer />
        ) : ["discover", "learn", "templates"].includes(page) ? (
          <>
            <input
              type="search"
              placeholder="Search samples…"
              onChange={(e) => query(e.target.value)}
            />
            <h2>Composed workflows</h2>
            <div className="grid samples">
              {examples.map(([title, script]) => {
                if (!title.toLowerCase().includes(filter.toLowerCase()))
                  return null;
                const flow: Flow = {
                  ...compose(script, route === "learn" ? "Explain" : "Animate"),
                  title,
                  source: "Sample",
                };
                return (
                  <button
                    className="card"
                    key={title}
                    onClick={() => create(flow, "Sample")}
                  >
                    <div className="dots" inert>
                      <FlowDiagram
                        p={flow}
                        t={6}
                        choices={{}}
                        select={() => {}}
                      />
                    </div>
                    <strong>
                      {title}
                      <ArrowUpRight />
                    </strong>
                  </button>
                );
              })}
            </div>
            <h2>Simulation library</h2>
            <Gallery
              list={kinds.filter((k) =>
                titles[k].toLowerCase().includes(filter.toLowerCase()),
              )}
            />
          </>
        ) : ["projects", "usage"].includes(page) ? (
          <>
            <div className="row">
              <a className="primary" href="/create">
                New project
              </a>
              <label>
                Import JSON{" "}
                <input
                  type="file"
                  accept=".json"
                  onChange={async (e) => {
                    try {
                      const file = e.target.files![0];
                      if (file.size > 524288) throw Error();
                      create(
                        parseProject(JSON.parse(await file.text())),
                        "Import",
                      );
                    } catch {
                      alert("Invalid project file");
                    }
                  }}
                />
              </label>
            </div>
            <p>
              {projects.length} projects stored in this browser. Anyone sharing
              this browser profile can open them.
            </p>
            {damaged.length > 0 && (
              <p role="alert">
                {damaged.length} unreadable project record(s) skipped. Original
                data retained.
              </p>
            )}
            <div className="row">
              <input
                type="search"
                placeholder="Search projects…"
                onChange={(e) => query(e.target.value)}
              />
              <select
                aria-label="Sort"
                onChange={(e) => sortBy(e.target.value)}
              >
                <option>Recent</option>
                <option>Title</option>
              </select>
            </div>
            {projects
              .filter((r) =>
                r.p.title.toLowerCase().includes(filter.toLowerCase()),
              )
              .sort((a, b) =>
                sort === "Title"
                  ? a.p.title.localeCompare(b.p.title)
                  : b.date - a.date,
              )
              .map((r) => (
                <div className="between item" key={r.key}>
                  <a href={"/studio/" + r.key}>{r.p.title}</a>
                  <small>
                    {r.p.source} · {new Date(r.date).toLocaleString()}
                  </small>
                  <button
                    title="Duplicate"
                    onClick={() => create(r.p, "Duplicate")}
                  >
                    <Copy />
                  </button>
                  <button
                    title="Delete"
                    onClick={() => {
                      if (confirm("Delete project and revisions?")) {
                        localStorage.removeItem("ms:" + r.key);
                        localStorage.removeItem("diagnostic:" + r.key);
                        location.reload();
                      }
                    }}
                  >
                    <Trash />
                  </button>
                </div>
              ))}
          </>
        ) : page === "settings" ? (
          <>
            <Theme />
            <a href="/settings/usage">Project history</a>
          </>
        ) : page === "pricing" ? (
          <>
            <h2>Local studio · Free</h2>
            <p>
              Unlimited local edits and image exports within browser storage
              limits. Optional provider charges apply. Hosted team plans are
              under consideration.
            </p>
          </>
        ) : (
          <>
            <h2>Using {brand}</h2>
            <p>
              Choose a template or describe a system in Create. Select
              components to inspect them. Studio saves changes in this browser.
              Export JSON for backups.
            </p>
            <p>
              Local edits support server counts, availability, rate, capacity
              and duration. Try “add two servers” or “disable server 1”.
            </p>
            <a href="/templates">Browse templates</a>
          </>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
