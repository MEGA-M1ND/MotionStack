import {
  changes,
  validateConnections,
  resolve,
  resize,
  disconnected,
  same,
  topology,
  type Change,
} from "./connections.ts";
import { z } from "zod";
export const titles = {
  web: "How the Internet Works",
  load: "Load Balancing",
  queue: "Message Queues",
  cache: "Database Caching",
  rag: "Retrieval-Augmented Generation",
  agent: "AI Agent Workflow",
};
export type Kind = keyof typeof titles;
const int = (n: number) => z.number().int().min(1).max(n);
export const schema = z
  .object({
    version: z.literal(1),
    connections: changes,
    positions: z
      .record(
        z.string().regex(/^n\d+$/),
        z.tuple([z.number().min(70).max(1030), z.number().min(65).max(1800)]),
      )
      .default({}),
    warm: z.boolean().default(false),
    dns: z.boolean().default(false),
    edge: z.boolean().default(false),
    delay: int(1000).default(80),
    kind: z.enum(Object.keys(titles) as Kind[]),
    title: z.string().trim().min(1).max(90),
    prompt: z.string().max(1500),
    count: int(12),
    rate: int(100),
    speed: int(50),
    capacity: int(500),
    offline: z.array(int(12)).max(12),
    db: z.boolean(),
    duration: int(300),
    technical: z.boolean(),
    enabled: z.boolean(),
    ttl: int(60),
    query: z.string().max(100),
    retry: z.boolean(),
    approval: z.boolean(),
    labels: z.record(z.string().regex(/^n\d+$/), z.string().max(24)),
    source: z.enum(["Local", "Sample", "AI assisted"]),
  })
  .superRefine(validateConnections)
  .refine(
    (p) =>
      p.offline.every((i) => i <= (p.kind === "rag" ? 4 : p.count)) &&
      new Set(p.offline).size === p.offline.length,
    "Invalid offline list",
  );
export type Project = z.infer<typeof schema>;
function normalize(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ")
    .replace(/(\d)-(?=[a-z])/g, "$1 ")
    .replace(
      /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)\b/g,
      (w) =>
        String(
          "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty"
            .split(" ")
            .indexOf(w),
        ),
    );
}
export function generate(prompt: string, selected?: Kind) {
  const s = normalize(prompt.replace(/"[^"]*"/g, " "));
  const kind =
    selected ??
    (/\b(internet|websites?|urls?|dns|browsers?)\b/.test(s)
      ? "web"
      : /\b(queues?|queuing|queueing|consumers?|producers?)\b/.test(s)
        ? "queue"
        : /\b(rag|retrieval|retrieving documents|vector search)\b/.test(s)
          ? "rag"
          : /\b(agents?|tool calls?|tool use)\b/.test(s)
            ? "agent"
            : /\b(load[ -]?balanc(?:er|ers|ing|e)|servers?|distributed application)\b/.test(
                  s,
                )
              ? "load"
              : /\b(caches?|caching|cached)\b/.test(s)
                ? "cache"
                : null);
  if (
    /\d[.,]\d|[-−]\s*\d|\b(?:thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand)\b|\d+ \d+ (?:servers?|consumers?)/.test(
      s,
    )
  )
    throw Error("Enter whole numbers using digits, with at most 12 workers.");
  if (
    /\b(?:least[ -]connections?|weighted|kubernetes|blockchain|invoice approval|lru|per minute)\b/.test(
      s,
    )
  )
    throw Error(
      "That scenario is outside the local models. Try round-robin routing or FIFO caching.",
    );
  if (!kind)
    throw Error(
      "Try a supported topic like DNS, servers, queues, caching, RAG or agents.",
    );
  const pool = kind === "load" || kind === "queue";
  const down = pool
    ? Number(
        s.match(
          /(?<!server )(?<!worker )(?<!consumer )(\d+) (?:unavailable|offline|disabled)\b/,
        )?.[1] ?? 0,
      )
    : 0;
  const explicitOffline = pool
    ? [
        ...s.matchAll(
          /(?:disable|take down) (?:server|worker|consumer) (\d+)|(?:server|worker|consumer) (\d+) (?:is )?(?:offline|unavailable|disabled)/g,
        ),
      ].map((m) => Number(m[1] ?? m[2]))
    : [];
  const counts = [
    ...s.matchAll(
      /(\d+) (?:application |app |web |backend )?(?:servers?|consumers?|workers?)\b/g,
    ),
  ];
  if (pool && counts.length > 1)
    throw Error("Give one total worker count and an optional offline count.");
  const count = Number(
    kind === "rag"
      ? (s.match(/top[ -]?(\d+)/)?.[1] ?? 3)
      : pool
        ? (counts[0]?.[1] ?? Math.max(down, 3))
        : 3,
  );
  if (count < 1 || count > 12 || down > count)
    throw Error("Use 1–12 workers and no more offline workers than the total.");
  const expiry =
    kind === "cache"
      ? s.match(
          /\b(?:ttl|expiry|expires? after)[: ]+(?:of )?(\d+)\s*(?:seconds?|secs?|s)?\b|\b(\d+) (?:seconds?|s) (?:ttl|expiry)\b/,
        )
      : null;
  const timing = expiry ? s.replace(expiry[0], "") : s;
  const keys = s.match(/\bkeys?[: ]+([a-z0-9_-]+(?:,\s*[a-z0-9_-]+)*)/i)?.[1];
  return schema.parse({
    version: 1,
    kind,
    title: titles[kind],
    prompt,
    count,
    rate: Number(s.match(/(\d+) (?:requests|messages|rps)/)?.[1] ?? 6),
    speed: Number(
      s.match(
        /(?:processing speed|miss cost|each handling|each processing)[: ]+(\d+)/,
      )?.[1] ?? 3,
    ),
    capacity: Number(
      s.match(/capacity[: ]+(?:of )?(\d+)/)?.[1] ??
        s.match(/(\d+) (?:entries|slots)/)?.[1] ??
        10,
    ),
    offline: [
      ...new Set([
        ...Array.from({ length: down }, (_, i) => i + 1),
        ...explicitOffline,
      ]),
    ],
    db:
      /\b(database|db)\b/.test(s) &&
      !/\b(?:without|no) (?:a )?(?:database|db)\b/.test(s),
    duration: Number(
      timing.match(/(\d+)\s*(?:seconds?|secs?|s)\b/)?.[1] ??
        (kind === "web" ? 56 : 30),
    ),
    technical: /technical|advanced/.test(s),
    enabled: true,
    ttl: Number(expiry?.[1] ?? expiry?.[2] ?? 5),
    query:
      kind === "rag"
        ? (prompt.match(/"([^"]+)"/)?.[1] ?? "How does a cache work?")
        : kind === "agent" && s.includes("weather")
          ? "Weather"
          : kind === "cache" && keys
            ? keys.replaceAll(" ", "")
            : "A",
    retry: true,
    approval: true,
    labels: {},
    source: "Local",
  });
}
export function wire(p: Project, c: Change) {
  const existing = p.connections.find((x) => same(c, x));
  const remaining = p.connections.filter((x) => !same(c, x));
  if (!topology(p).keys.includes(c.from) || !topology(p).keys.includes(c.to))
    throw Error("Invalid endpoint");
  if (existing?.action === c.action) throw Error("Connection already edited");
  return schema.parse({
    ...p,
    connections: existing ? remaining : [...remaining, c],
  });
}
export function edit(p: Project, cmd: string) {
  const s = normalize(cmd),
    q = { ...p };
  const match = s.match(/^(connect|disconnect) (n\d+) (?:to|from) (n\d+)$/);
  if (match) {
    const [, action, from, to] = match;
    return wire(
      p,
      action === "connect"
        ? { action: "add", from, to, label: "Transfer", start: 0, end: 100 }
        : { action: "remove", from, to },
    );
  }
  const pool = p.kind === "load" || p.kind === "queue";
  const config = s.match(
    /^(?:(?:set|change|increase|decrease) (?:the )?)?(?:request |arrival |queue |cache )?(rate|duration|capacity|ttl|speed)(?: to| of)? (\d+)(?: seconds?|s| rps| requests?(?: per second)?| entries| slots)?$/,
  );
  const count = s.match(
    /^(add|remove|set|use|make it|change to) (?:another |an? |(\d+) )?(?:app |application |web )?(?:servers?|workers?|consumers?)$/,
  );
  const availability = s.match(
    /^(disable|enable|restore) (?:server|consumer|worker) (\d+)$/,
  );
  const rename = cmd
    .trim()
    .match(/^rename (?:server|worker|consumer) (\d+) (?:to )?(.+)$/i);
  const duration = s.match(/^(?:make it |set to )?(\d+) seconds?$/);
  const rate = s.match(
    /^(?:set to )?(\d+) (?:rps|(?:requests|messages)(?: per second|\/s)?)$/,
  );
  if (pool && rename && +rename[1] >= 1 && +rename[1] <= p.count)
    q.labels = { ...p.labels, ["n" + (+rename[1] + 1)]: rename[2].trim() };
  else if (
    pool &&
    /^(?:add|remove) (?:a |the )?database(?: after the application layer)?$/.test(
      s,
    )
  )
    q.db = s.startsWith("add");
  else if (duration) q.duration = +duration[1];
  else if (rate && (pool || p.kind === "cache" || p.kind === "web"))
    q.rate = +rate[1];
  else if (config) {
    const field = config[1] as
      "duration" | "speed" | "rate" | "ttl" | "capacity";
    const supported =
      field === "duration" ||
      p.kind === "cache" ||
      (pool && field !== "ttl") ||
      (p.kind === "web" && field === "rate");
    if (!supported) throw Error("This model has no such setting.");
    q[field] = Number(config[2]);
  } else if (pool && availability) {
    const i = +availability[2];
    if (i < 1 || i > p.count) throw Error("Unknown worker");
    q.offline = p.offline.filter((x) => x !== i);
    if (availability[1] === "disable") q.offline.push(i);
  } else if (
    pool &&
    /^(restore|enable|disable) all(?: servers| consumers| workers)?$/.test(s)
  ) {
    q.offline = s.startsWith("disable")
      ? Array.from({ length: p.count }, (_, i) => i + 1)
      : [];
  } else if (
    pool &&
    count &&
    (count[2] || ["add", "remove"].includes(count[1]))
  ) {
    const n = Number(count[2] ?? 1);
    if (!n) throw Error("Use a positive count");
    q.count =
      count[1] === "add"
        ? p.count + n
        : count[1] === "remove"
          ? p.count - n
          : n;
    q.offline = p.offline.filter((i) => i <= q.count);
  } else if (p.kind === "cache" && /^(enable|disable) cach(e|ing)$/.test(s))
    q.enabled = s.startsWith("enable");
  else throw Error("Unsupported or ambiguous edit");
  return schema.parse(resize(q));
}
export const library = {
  Browser: "The browser requests resources and renders the page.",
  DNS: "A resolver looks up the IP address for a hostname.",
  CDN: "An optional edge network can serve cached resources.",
  Balancer: "The load balancer forwards requests to healthy servers.",
  Server: "An application server processes requests and builds responses.",
  Database: "Persistent storage supplies records.",
  Clients: "Clients submit requests to the system.",
  Producer: "A producer publishes messages.",
  Queue: "A bounded buffer holds waiting messages.",
  Consumer: "A worker receives and processes messages.",
  Cache: "Temporary storage keeps recent results.",
  Question: "The user supplies a question.",
  Tokens: "Split text into lowercase keywords.",
  Index: "Rank documents by shared keywords.",
  Context: "Pass retrieved passages with the question.",
  Answer: "Return excerpts with source identifiers.",
  Goal: "Choose a simulated task.",
  Planner: "Select the lookup tool.",
  Tool: "Run an offline lookup.",
  Review: "Validate output and check approval.",
  Result: "Report the observed outcome.",
};
type Role = keyof typeof library;
const web: [number, string, string][] = [
  [0, "Open a browser", "The browser starts a navigation session."],
  [
    0,
    "Enter a website address",
    "Parse https://example.org into scheme, host and path.",
  ],
  [
    0,
    "Check local caches",
    "Assume no reusable response or cached DNS record.",
  ],
  [
    1,
    "Find the website address",
    "A DNS resolver returns an IP address for the host.",
  ],
  [2, "Connect to the edge", "This example uses a TCP handshake on port 443."],
  [
    2,
    "Secure the connection",
    "TLS authenticates the site and negotiates session keys.",
  ],
  [
    2,
    "Send a page request",
    "The browser sends an encrypted HTTP GET request.",
  ],
  [
    2,
    "Check the edge cache",
    "An optional CDN checks its cache. Assume a miss.",
  ],
  [
    3,
    "Route to the origin",
    "An optional load balancer chooses a healthy backend.",
  ],
  [
    4,
    "Process the request",
    "Application code determines which data it needs.",
  ],
  [
    5,
    "Read the data",
    "Here the application queries a database. A cache could avoid this read.",
  ],
  [4, "Build the response", "The server constructs HTTP headers and HTML."],
  [
    0,
    "Return the response",
    "The response travels back through the edge to the client.",
  ],
  [
    0,
    "Render the page",
    "The browser parses HTML, fetches assets and paints pixels.",
  ],
];
function technicalNote(p: Project) {
  switch (p.kind) {
    case "load":
    case "queue":
      return (
        "Round robin skips busy or unavailable workers. Each assignment takes 1/" +
        p.speed +
        " s. The FIFO buffer holds " +
        p.capacity +
        "."
      );
    case "cache":
      return p.enabled
        ? "FIFO eviction, " +
            p.ttl +
            " s expiry, 1 ms hits and " +
            p.speed +
            " ms misses."
        : "Every lookup bypasses storage and costs " + p.speed + " ms.";
    case "rag":
      return p.enabled
        ? "Rank by keyword overlap and return at most " +
            p.count +
            " excerpts. No embedding model runs."
        : "Retrieval is disabled.";
    case "agent":
      return (
        "Simulated lookup with " +
        (p.retry ? "one retry" : "no retry") +
        " on failure. Approval is " +
        (p.approval ? "granted." : "withheld.")
      );
    default:
      return "";
  }
}
export function compile(p: Project) {
  const pool = p.kind === "load" || p.kind === "queue";
  const roles: Role[] =
    p.kind === "web"
      ? ["Browser", "DNS", "CDN", "Balancer", "Server", "Database"]
      : pool
        ? [
            ...(p.kind === "queue"
              ? ["Producer", "Queue"]
              : ["Clients", "Balancer"]),
            ...Array(p.count).fill(p.kind === "queue" ? "Consumer" : "Server"),
            ...(p.db ? ["Database"] : []),
          ]
        : p.kind === "cache"
          ? ["Clients", "Cache", "Database"]
          : p.kind === "rag"
            ? ["Question", "Tokens", "Index", "Context", "Answer"]
            : ["Goal", "Planner", "Tool", "Review", "Result"];
  const height = pool ? Math.max(330, p.count * 148) : 340;
  const nodes = roles.map((role, i) => {
    const worker = pool && i >= 2 && i < 2 + p.count;
    const key = pool && role === "Database" ? "n14" : "n" + i;
    return {
      role,
      id: i,
      key,
      label:
        p.labels[key] ||
        (
          {
            Balancer: "Load balancer",
            Server: "App server",
            DNS: "DNS resolver",
          } as Partial<Record<Role, string>>
        )[role] ||
        role,
      x: pool
        ? [155, 435, 755, 1015][worker ? 2 : i < 2 ? i : 3]
        : 100 + (i * 900) / (roles.length - 1),
      y: worker ? height / 2 + (i - 2 - (p.count - 1) / 2) * 148 : height / 2,
      worker,
      unwired: worker && disconnected(p, i - 1),
      off: worker && (p.offline.includes(i - 1) || disconnected(p, i - 1)),
    };
  });
  for (const n of nodes) {
    const pos = p.positions[n.key];
    if (
      pos &&
      pos[1] <= height - 82 &&
      !nodes.some(
        (other) =>
          other !== n &&
          Math.abs(other.x - pos[0]) < 140 &&
          Math.abs(other.y - pos[1]) < 140,
      )
    ) {
      n.x = pos[0];
      n.y = pos[1];
    }
  }
  const { links, edges } = resolve(p);
  const steps: [number, string, string][] =
    p.kind === "web"
      ? web
      : nodes.map((n) => [
          n.id,
          n.label + (n.worker ? " " + (n.id - 1) : ""),
          n.unwired
            ? "Disconnected from the dispatcher. Reconnect to resume routing."
            : n.off
              ? "Offline. No new work is assigned here."
              : library[n.role] + (p.technical ? " " + technicalNote(p) : ""),
        ]);
  if (p.kind === "web") {
    const story = web
      .map((step, i) => ({ step, i }))
      .filter(({ i }) => {
        if (p.warm) return i <= 2 || i === 13;
        if (p.dns && i === 3) return false;
        if (p.edge && i >= 8 && i <= 11) return false;
        return true;
      });
    const revised = story.map(({ step, i }): [number, string, string] => {
      if (i === 2 && p.warm)
        return [
          0,
          "Reuse the local copy",
          "A fresh browser cache entry avoids a network request.",
        ];
      if (i === 2 && p.dns)
        return [
          0,
          "Reuse the saved address",
          "The DNS record is still valid. Skip the network lookup.",
        ];
      if (i === 7 && p.edge)
        return [
          2,
          "Serve from the edge",
          "A fresh CDN copy avoids a trip to the origin.",
        ];
      return step;
    });
    return {
      nodes,
      edges,
      links,
      steps: revised,
      height,
      order: story.map((x) => x.i),
    };
  }
  return { nodes, edges, links, steps, height, order: steps.map((_, i) => i) };
}
