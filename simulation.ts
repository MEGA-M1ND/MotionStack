import { disconnected } from "./connections.ts";
import type { Project } from "./engine.ts";
export const docs = [
  "A cache stores recent responses to reduce latency.",
  "DNS translates a hostname into an IP address.",
  "A queue buffers messages until workers are free.",
  "A load balancer routes requests to healthy servers.",
];
// Cache only forward progress for a single immutable project.
// Backward seeks construct a new run. Never expose mutable state to callers.
export function createPlayback(p: Project) {
  let run = initialize(p),
    previous = 0;
  return (t: number) => {
    if (!Number.isFinite(t) || t < 0 || t > 300)
      throw Error("Invalid playback time");
    if (t < previous) run = initialize(p);
    previous = t;
    return run(t);
  };
}
export function simulate(p: Project, t: number) {
  return createPlayback(p)(t);
}
function initialize(p: Project) {
  const log: string[] = [],
    metrics: Record<string, string | number> = {},
    assigned = Array(p.count).fill(0) as number[];
  let target = -1;
  const snapshot = () => ({
    metrics: { ...metrics },
    assigned: [...assigned],
    target,
    log: log.slice(-5),
  });
  if (p.kind === "web")
    return (t: number) => {
      const requests = Math.floor(t * p.rate + 1e-9);
      const origin = p.warm || p.edge ? 0 : requests;
      Object.assign(metrics, {
        "Page loads": requests,
        "DNS lookups": p.warm || p.dns ? 0 : requests,
        "Origin requests": origin,
        "DB time per load": (origin ? p.delay : 0) + " ms",
      });
      return snapshot();
    };
  if (p.kind === "load" || p.kind === "queue") {
    const blocked = assigned.map(
      (_, i) => p.offline.includes(i + 1) || disconnected(p, i + 1),
    );
    const down = blocked.every(Boolean);
    const noIngress = p.connections.some(
      (c) => c.action === "remove" && c.from === "n0" && c.to === "n1",
    );
    const jobs: number[] = [],
      busy = assigned.map(() => 0);
    let received = 0,
      completed = 0,
      rejected = 0,
      cursor = 0,
      latency = 0;
    return (t: number) => {
      // Advance between arrivals and service completions, finishing ties first.
      while (true) {
        const arrival = (received + 1) / p.rate;
        const at = Math.min(arrival, ...busy.filter(Boolean));
        if (at > t + 1e-11) break;
        busy.forEach((end, i) => {
          if (end && end <= at + 1e-9) {
            completed++;
            busy[i] = 0;
            log.push("Completed · " + (i + 1));
          }
        });
        const incoming = arrival <= at + 1e-9;
        if (incoming) {
          received++;
          if (noIngress) {
            rejected++;
            log.push("Rejected · input disconnected");
          } else jobs.push(at);
        }
        for (let k = 0; k < p.count && jobs.length; k++) {
          const i = cursor;
          cursor = (cursor + 1) % p.count;
          if (busy[i] || blocked[i]) continue;
          busy[i] = at + 1 / p.speed;
          latency += busy[i] - jobs.shift()!;
          assigned[i]++;
          target = i + 2;
          log.push("Assigned → " + (i + 1));
        }
        if (
          jobs.length > p.capacity ||
          (p.kind === "load" && down && incoming && !noIngress)
        ) {
          jobs.pop();
          rejected++;
          log.push("Rejected");
        }
        if (log.length > 20) log.splice(0, 10);
      }
      const active = busy.filter(Boolean).length;
      Object.assign(metrics, {
        Received: received,
        Completed: completed,
        Pending: jobs.length,
        Active: active,
        Rejected: rejected,
        "Busy now": Math.round((active / p.count) * 100) + "%",
        "Mean assigned latency":
          Math.round((1000 * latency) / Math.max(1, completed + active)) +
          " ms",
        Throughput: (completed / Math.max(0.01, t)).toFixed(1) + "/s",
      });
      return snapshot();
    };
  }
  if (p.kind === "cache") {
    const map = new Map<string, number>(),
      keys = p.query.split(",");
    let hits = 0,
      processed = 0;
    return (t: number) => {
      const total = Math.floor(t * p.rate + 1e-9);
      for (let i = processed; i < total; i++) {
        const key = keys[i % keys.length],
          now = i;
        for (const [k, end] of map)
          if (end <= now) {
            map.delete(k);
            log.push("Expired " + k);
          }
        const hit = map.has(key);
        if (hit) hits++;
        else if (p.enabled) {
          if (map.size >= p.capacity) map.delete([...map.keys()][0]);
          map.set(key, now + p.ttl * p.rate);
        }
        log.push(key + (hit ? " · Hit" : " · Miss → database"));
        target = hit ? 1 : 2;
        if (log.length > 20) log.splice(0, log.length - 5);
      }
      Object.assign(metrics, {
        Lookups: total,
        Hits: hits,
        Misses: total - hits,
        "Hit ratio": Math.round((hits / Math.max(total, 1)) * 100) + "%",
        "Mean lookup": total
          ? ((hits + (total - hits) * p.speed) / total).toFixed(1) + " ms"
          : "—",
      });
      processed = total;
      return snapshot();
    };
  }
  if (p.kind === "rag") {
    const words = new Set(p.query.toLowerCase().match(/[a-z]{3,}/g));
    const ranked = docs
      .map((d, i) => ({
        d,
        i,
        score: d
          .toLowerCase()
          .split(/\W+/)
          .filter((w) => words.has(w)).length,
      }))
      .filter((x) => x.score && p.enabled && !p.offline.includes(x.i + 1))
      .sort((a, b) => b.score - a.score)
      .slice(0, p.count);
    log.push(...ranked.map((x) => "[" + (x.i + 1) + "] " + x.d));
    if (!log.length) log.push("No matching sources");
    metrics["Keyword matches"] = ranked.length;
  } else if (p.kind === "agent") {
    log.push(
      "Plan → offline lookup: " + p.query,
      p.enabled
        ? "Lookup succeeded"
        : p.retry
          ? "First attempt failed → retry succeeded"
          : "Tool failed",
      !p.enabled && !p.retry
        ? "Stopped"
        : p.approval
          ? "Approved → " + (p.query === "Weather" ? "Sunny" : "In stock")
          : "Approval withheld",
    );
  }
  return snapshot;
}
