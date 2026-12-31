import { useState } from "react";
import { ArrowRight, Plus, RotateCcw, Unplug } from "lucide-react";
import { compile, wire, type Project } from "./engine.ts";
import { same, topology, type Change } from "./connections.ts";

export function ConnectionEditor({
  p,
  selected,
  apply,
}: {
  p: Project;
  selected: number;
  apply: (q: Project, action: string) => void;
}) {
  const { nodes, links } = compile(p);
  const [from, source] = useState(nodes[selected]?.key ?? "n0");
  const [to, target] = useState("");
  const [error, warn] = useState("");
  const [editing, setEditing] = useState(false);
  const first = nodes.find((n) => n.key === from) ?? nodes[0];
  const choices = nodes.filter((n) => n !== first);
  const second = choices.find((n) => n.key === to) ?? choices[0];
  const pair = { from: first.key, to: second.key };
  const name = (key: string) => {
    const n = nodes.find((n) => n.key === key)!;
    return n.label + (n.worker ? " " + (n.id - 1) : "");
  };
  const active = links.find((c) => same(c, pair));
  const original = topology(p).base.some((c) => same(c, pair));
  const current = active?.event;
  const pool = p.kind === "load" || p.kind === "queue";
  const affectsRouting = pool && original && pair.to !== "n14";
  function change(c: Change) {
    try {
      const q = wire(p, c);
      apply(
        q,
        (c.action === "add" ? "Connect " : "Disconnect ") +
          name(c.from) +
          " → " +
          name(c.to),
      );
      warn("");
      setEditing(false);
    } catch {
      warn(
        "Check the time window and label. Up to 40 connection changes are allowed.",
      );
    }
  }
  return (
    <section className="wiring" aria-label="Connection editor">
      <div className="row">
        <label>
          From
          <select
            aria-label="From component"
            value={pair.from}
            onChange={(e) => {
              source(e.target.value);
              target("");
              warn("");
              setEditing(false);
            }}
          >
            {nodes.map((n) => (
              <option key={n.key} value={n.key}>
                {name(n.key)} · {n.key}
              </option>
            ))}
          </select>
        </label>
        <ArrowRight />
        <label>
          To
          <select
            aria-label="To component"
            value={pair.to}
            onChange={(e) => {
              target(e.target.value);
              warn("");
              setEditing(false);
            }}
          >
            {choices.map((n) => (
              <option key={n.key} value={n.key}>
                {name(n.key)} · {n.key}
              </option>
            ))}
          </select>
        </label>
      </div>
      <small>
        {affectsRouting
          ? "This link controls simulated routing. Changes replay from the start."
          : original
            ? "Diagram only. Hiding this link preserves the lesson and calculations."
            : "Illustrative transfer · Set its active window as a percentage of playback. Simulation metrics stay unchanged."}
      </small>
      {active && !editing ? (
        <div className="row">
          {current && (
            <button onClick={() => setEditing(true)}>
              {current.label} · {current.start}–{current.end}% · Edit
            </button>
          )}
          <button onClick={() => change({ ...pair, action: "remove" })}>
            <Unplug />
            Disconnect
          </button>
        </div>
      ) : (
        <form
          className="row"
          key={pair.from + pair.to}
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const event: Change = {
              ...pair,
              action: "add",
              label: String(data.get("label") ?? "Transfer"),
              start: Number(data.get("start")),
              end: Number(data.get("end") ?? 100),
            };
            if (editing && current) {
              try {
                apply(
                  wire(wire(p, { ...pair, action: "remove" }), event),
                  "Edit transfer",
                );
                warn("");
                setEditing(false);
              } catch {
                warn("Enter a label and an end time after the start.");
              }
            } else change(event);
          }}
        >
          {!original && (
            <>
              <label>
                Label
                <input
                  name="label"
                  required
                  maxLength={24}
                  defaultValue={current?.label ?? "Transfer"}
                />
              </label>
              <label>
                Start %
                <input
                  type="number"
                  name="start"
                  min="0"
                  max="99"
                  required
                  defaultValue={current?.start ?? 0}
                />
              </label>
              <label>
                End %
                <input
                  type="number"
                  name="end"
                  min="1"
                  max="100"
                  required
                  defaultValue={current?.end ?? 100}
                />
              </label>
            </>
          )}
          <button className="primary">
            <Plus />
            {editing ? "Update transfer" : original ? "Reconnect" : "Connect"}
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="links">
        {links.map((c) => (
          <button
            key={c.from + c.to}
            aria-pressed={same(c, pair)}
            onClick={() => {
              source(c.from);
              target(c.to);
              setEditing(false);
              warn("");
            }}
          >
            {name(c.from)} → {name(c.to)}
            {c.event && " · " + c.event.label}
          </button>
        ))}
      </div>
      {p.connections.length > 0 && (
        <button
          onClick={() => {
            apply({ ...p, connections: [] }, "Reset connections");
            setEditing(false);
            warn("");
          }}
        >
          <RotateCcw />
          Restore default connections
        </button>
      )}
    </section>
  );
}
