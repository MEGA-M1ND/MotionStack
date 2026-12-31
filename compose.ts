import {
  expand,
  registry,
  types,
  validate,
  type Flow,
  type Scene,
  type Node,
} from "./flow.ts";
const patterns: [RegExp, string][] = [
  [/approval|approve/, "Approval"],
  [/decision|eligibility/, "Decision"],
  [/payment|refund|deposit/, "Payment"],
  [/notif|alert|email|reminder|letter/, "Notification"],
  [/reviewer|manager|clerk|finance department/, "Reviewer"],
  [/employee|worker|courier/, "Employee"],
  [/customer|buyer|diner|applicant/, "Customer"],
  [
    /user|patient|author|client|member|analyst|researcher|developer|candidate/,
    "User",
  ],
  [/gateway/, "API gateway"],
  [/\bapi\b/, "API"],
  [/service|backend/, "Microservice"],
  [/app\b|browser|portal/, "Web application"],
  [/database|table|index\b/, "Database"],
  [/queue/, "Queue"],
  [/cache/, "Cache"],
  [/agent|assistant|chatbot/, "AI agent"],
  [/llm|language model/, "Language model"],
  [/embedding/, "Embedding model"],
  [/retriev/, "Retriever"],
  [/server|compute/, "Server"],
  [/dns|switch|router|firewall|network/, "Network"],
  [/verification|check|inspection|review|test/, "Verification"],
  [/invoice|file|report|request|form|document/, "Document"],
  [/ticket|record|order/, "Record"],
  [/store|archive/, "Object storage"],
  [/shipment|pickup|task|delivery|job/, "Task"],
  [/log|message|result|token|data/, "Data object"],
];
export function classify(label: string) {
  const s = label.toLowerCase();
  return (
    types.find((t) => t.toLowerCase() === s) ??
    patterns.find(([r]) => r.test(s))?.[1] ??
    "Custom"
  );
}
function clean(s: string) {
  return s
    .trim()
    .replace(/^(?:the |an? |then |and |next,? |finally,? |to )+/i, "")
    .replace(
      /\s+(?:is|are) (?:scheduled|created|sent|issued|approved|processed|completed|reserved|requested|stored)$/i,
      "",
    )
    .replace(/[.,;:]+$/, "")
    .trim()
    .replace(/^./, (m) => m.toUpperCase());
}
export function makeNode(id: string, label: string): Node {
  const name = clean(label);
  return { id, label: name, type: classify(name), position: null };
}
export function makeScene(
  id: string,
  labels: string[],
  action?: Scene["action"],
): Scene {
  const targets = labels.map((label, i) => makeNode(id + "n" + i, label));
  const title = targets[0].label;
  return {
    id,
    title,
    targets,
    narration: "",
    annotation: "",
    data: title,
    seconds: 4,
    condition: null,
    choice: null,
    action:
      action ??
      (labels.length > 1
        ? "parallel"
        : /approval/i.test(title)
          ? "approve"
          : /request|payment/i.test(title)
            ? "request"
            : /response|refund/i.test(title)
              ? "response"
              : "transfer"),
  };
}
const verbs =
  /^(.+?)\s+(submits?|places?|checks?|confirms?|validates?|reviews?|verif(?:y|ies)|creates?|issues?|books?|sends?|receives?|pays?|starts?|calls?|requests?|writes?|queries|stores?|publishes|processes|returns?|delivers?|scans?|records?|uploads?|extracts?|indexes|generates?|asks?|retrieves?|cites?|reads?|rejects?|forwards?|reserves?|opens?|approves?|schedules?|runs?|routes?|authorizes?|builds?)\s+(.+)$/i;
const imperative =
  /^(?:send|return|create|open|start|issue|process|schedule|request|reserve|archive|publish|load|save|show|forward to|use|cancel|retry|reject|deliver|approve|release|validate|reimburse|report|drop|highlight|deny|quarantine)\s+/i;
type Clause = { labels: string[]; action?: Scene["action"]; verb: string };
function extract(raw: string): Clause[] {
  const s = raw.trim().replace(/^(the |an? )/i, "");
  const match = verbs.exec(s);
  const verb = match?.[2] ?? s.match(imperative)?.[0] ?? "";
  const object = match?.[3] ?? s;
  const action: Scene["action"] | undefined = /retry/i.test(verb)
    ? "retry"
    : /reject|deny|cancel|drop/i.test(verb)
      ? "reject"
      : /returns?|sends?/i.test(verb)
        ? "response"
        : /call|request|submit|quer/i.test(verb)
          ? "request"
          : /check|validat|review|process|verif/i.test(verb)
            ? "process"
            : undefined;
  const out: Clause[] = match ? [{ labels: [match[1]], verb: "" }] : [];
  if (/in parallel|simultaneously|\s\+\s/i.test(object)) {
    out.push({
      labels: object
        .replace(/in parallel|simultaneously/gi, "")
        .split(/\s+(?:and|\+)\s+/i),
      verb,
      action: "parallel",
    });
  } else {
    const split = object
      .replace(/^forward to /i, "")
      .split(/\s+to\s+(?=(?:the |an? )?[\w -]+$)/i);
    for (const part of split)
      out.push({
        labels: [
          part
            .replace(
              /^notify\s+(.+?)(?: with (.+))?$/i,
              (_, who, why) =>
                "Notification to " + who + (why ? " with " + why : ""),
            )
            .replace(imperative, ""),
        ],
        action,
        verb,
      });
  }
  return out;
}
export const examples = [
  [
    "E-commerce order fulfillment",
    "Customer -> Order -> Inventory reservation -> Payment. If successful, create shipment. Otherwise send a payment notification.",
  ],
  [
    "Food delivery order processing",
    "Diner -> Mobile application -> Restaurant -> Meal preparation + Courier assignment -> Delivery -> Notification",
  ],
  [
    "Enterprise invoice approval",
    "Supplier -> Invoice -> Finance review. If approved, issue payment. If rejected, request correction.",
  ],
  [
    "Loan application review",
    "Applicant -> Loan application -> Identity verification + Credit review -> Decision. If approved, create loan agreement. Otherwise send rejection letter.",
  ],
  [
    "Data engineering pipeline",
    "Event stream -> Object storage -> Processing engine -> Data warehouse -> Dashboard",
  ],
  [
    "AI coding assistant workflow",
    "Developer -> AI agent -> Retriever + Tool -> Language model -> Code review. If approved, create patch. Otherwise request revisions.",
  ],
  [
    "Customer support escalation",
    "Customer -> Support ticket -> Triage. If resolved, send notification. Otherwise forward to specialist.",
  ],
  [
    "Software deployment approval",
    "Developer -> Build server -> Verification + Test report -> Human approval. If approved, start deployment. Otherwise notify developer.",
  ],
  [
    "Enterprise vulnerability remediation lifecycle",
    "Security report -> Risk review -> Remediation task -> Verification. If verified, archive record. Otherwise request additional review.",
  ],
  [
    "Distributed application request processing",
    "Web application -> API gateway -> Catalog service + Pricing service -> Response assembly -> Customer",
  ],
] as const;
export function compose(
  prompt: string,
  mode: Flow["mode"] = "Animate",
  depth: Flow["depth"] = "Beginner",
  theme: Flow["theme"] = "Premium isometric",
): Flow {
  const text = prompt
    .trim()
    .replace(
      /^.*?\b(?:path|route|flow) from (.+? through .+? to .+)$/i,
      (_, chain) => chain.replace(/\s+(?:through|via|to)\s+/gi, " -> "),
    )
    .replace(/\s+/g, " ")
    .replace(/^(?:explain|animate|visualize|show) (?:how )?/i, "");
  if (/\d\.\d|\bnegative (?:capacity|duration|rate)\b/.test(text))
    throw Error(
      "Use descriptive steps for a workflow. Numerical settings require a supported simulation.",
    );
  if (
    !text ||
    /^(?:predict|calculate|simulate|write executable|prove|run code)\b/i.test(
      text,
    )
  )
    throw Error(
      "For illustrated workflows, describe steps or use A → B → C. Calculations require a registered simulation.",
    );
  const scenes: Scene[] = [];
  let gate: Scene | undefined,
    path: Scene["condition"] = null;
  const push = (part: Clause) => {
    const last = scenes.at(-1);
    if (
      !part.verb &&
      last?.title === clean(part.labels[0]) &&
      part.labels.length === 1
    )
      return;
    const s = makeScene("s" + (scenes.length + 1), part.labels, part.action);
    s.condition = path;
    if (part.verb) s.data = (part.verb.trim() + " " + s.title).slice(0, 58);
    if (!last) s.action = "appear";
    if (
      last?.targets.length &&
      last.targets.length > 1 &&
      s.action === "transfer"
    )
      s.action = "merge";
    scenes.push(s);
  };
  const clauses = text
    .replace(
      /,\s+(?=(?:records|issues|requests|creates|sends|reserves|validates)\s)/gi,
      "; ",
    )
    .split(
      /\s*(?:->|→|[.;]|,?\s+then\s+|,?\s+and\s+(?=(?:records|issues|requests|creates|sends|reserves|validates)\s))/i,
    )
    .filter(Boolean);
  for (let clause of clauses) {
    clause = clause.trim();
    const suffix = clause.match(/^(.+?) if (.+)$/i);
    if (suffix) clause = "If " + suffix[2] + ", " + suffix[1];
    const branch = clause.match(/^(?:if |when |on )([^,]+),\s*(.+)$/i);
    const other = clause.match(/^(?:otherwise|else),?\s+(.+)$/i);
    if (branch || other) {
      const label = branch?.[1] ?? "Otherwise";
      if (!gate) {
        gate = scenes.at(-1);
        if (!gate || other)
          throw Error("Describe the decision before its outcomes.");
        gate.choice = { yes: clean(label), no: "Otherwise" };
        gate.action = "branch";
        if (gate.targets.length === 1 && gate.targets[0].type === "Custom")
          gate.targets[0].type = "Decision";
        if (!/decision/i.test(gate.title))
          gate.title = (gate.title + " decision").slice(0, 58);
      } else {
        if (path?.path === "no")
          throw Error("Describe one decision at a time in local text.");
        gate.choice!.no = clean(label);
      }
      const lane: "yes" | "no" = path ? "no" : "yes";
      path = { gate: gate.id, path: lane };
      clause = branch?.[2] ?? other![1];
    }
    const after = clause.match(/^after (.+?),\s*(.+)$/i);
    if (after) {
      push({ labels: [after[1]], verb: "" });
      clause = after[2];
    }
    if (!verbs.test(clause))
      clause = clause.replace(
        /^(?:records|issues|requests|creates|sends|reserves|validates)\s+/i,
        "",
      );
    for (const part of extract(clause)) push(part);
  }
  if (scenes.length < 2 || scenes.some((s) => s.targets.some((n) => !n.label)))
    throw Error(
      "Describe two or more steps. Try Customer → Review → Notification.",
    );
  if (gate && path?.path === "yes") {
    path = { gate: gate.id, path: "no" };
    push({ labels: ["Exception review"], action: "reject", verb: "" });
  }
  const first = scenes[0].title,
    final = scenes.filter((s) => s.condition?.path !== "no").at(-1)!.title;
  const domain = /order|payment|finance|loan|invoice|customer/i.test(text)
    ? "Business"
    : /\bai\b|model|agent/i.test(text)
      ? "AI"
      : /data|stream|warehouse/i.test(text)
        ? "Data"
        : "Technology";
  const example = /order|inventory|shipment/i.test(text)
    ? "ORD-1042 · 2 units of SKU-205"
    : "CASE-1042";
  return validate({
    version: 2,
    direction: "horizontal",
    mode,
    theme,
    depth,
    prompt,
    title: (first + " → " + final).slice(0, 90),
    domain,
    source: "Local",
    example,
    scenes,
    objective:
      "Trace how " +
      expand(first) +
      " leads to " +
      expand(final) +
      (gate ? " and compare the outcomes of " + expand(gate.title) : "") +
      ".",
    assumption:
      "This illustrative flow follows one fictional case. Durations are presentation timing, not measured latency.",
    summary:
      "Follow " +
      example +
      " from " +
      first +
      ". " +
      (gate
        ? gate.title + " determines which actions run."
        : final + " depends on the preceding work."),
  });
}
export function narration(p: Flow, s: Scene, prev?: Scene) {
  if (s.narration)
    return s.narration.replace(
      /\[([\w-]+)\]/g,
      (_, id) => s.targets.find((n) => n.id === id)?.label ?? id,
    );
  const target = s.targets.map((t) => expand(t.label)).join(" and ");
  const origin = prev?.targets.map((t) => expand(t.label)).join(" and ");
  const link = origin
    ? origin + " → " + target + ". "
    : "Start with " + target + ". ";
  const reason = s.choice
    ? "Choose " +
      s.choice.yes +
      " or " +
      s.choice.no +
      " to determine what happens next."
    : s.targets.length > 1
      ? "These operations use the same input and can proceed independently."
      : purpose(s.targets[0], p);
  return (
    link +
    {
      Beginner: reason,
      Intermediate: "Pass “" + s.data + "” with " + p.example + ". " + reason,
      Advanced:
        "Event " +
        s.id +
        " · " +
        s.action +
        " · " +
        s.seconds +
        " s. Correlate “" +
        s.data +
        "” using " +
        p.example +
        ". " +
        reason,
      Business:
        "The handoff for " +
        p.example +
        " makes responsibility for " +
        target +
        " visible. " +
        reason,
    }[p.depth]
  );
}

function purpose(node: Node, p: Flow) {
  const label = node.label;
  const item = p.example;
  if (/inventory|stock/i.test(label) && item.startsWith("ORD"))
    return "Reserve two units of SKU-205 so another order cannot claim them.";
  if (/refund/i.test(label))
    return (
      "Credit the original transaction for " +
      item +
      " once, so a retry cannot create a duplicate credit."
    );
  if (/inspection/i.test(label))
    return (
      "Compare the items received against " +
      item +
      " and record any difference before releasing funds."
    );
  if (/pickup/i.test(label))
    return (
      "Record a collection slot for " +
      item +
      " so the warehouse knows which items to expect."
    );
  if (/shipment/i.test(label))
    return (
      "Create a dispatch record for " + item + " so the parcel can be tracked."
    );
  if (/notification/i.test(label))
    return (
      "Include the reference " +
      item +
      " and the reason for this outcome so the recipient can act."
    );
  if (/gateway/i.test(label))
    return (
      "Choose a destination and forward the request with its reference " +
      item +
      " so the response can be matched."
    );
  if (/approval/i.test(label))
    return (
      "Record who authorized " + item + " before allowing work to continue."
    );
  if (/review/i.test(label))
    return (
      "Compare the evidence for " +
      item +
      " against the acceptance criteria before committing to the next step."
    );
  if (/retriev/i.test(label))
    return (
      "Select evidence related to " +
      item +
      " so the answer can cite its source."
    );
  if (/verification|validat/i.test(label))
    return (
      "Check the required fields for " +
      item +
      " before other steps depend on them."
    );
  if (/return request/i.test(label))
    return (
      "Identify the original order and the units being returned. This keeps the claim tied to " +
      item +
      "."
    );
  if (/payment/i.test(label))
    return (
      "Ask the provider to authorize " + item + " before committing resources."
    );
  if (node.type === "Custom")
    return (
      "Attach the result of " +
      label +
      " to " +
      item +
      " so the next participant can trace its origin."
    );
  return registry[node.type].description;
}
