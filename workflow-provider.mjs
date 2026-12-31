import { z } from "zod";
import { flowShape, validate } from "./flow.ts";
const narration = z.strictObject({ narration: z.string().min(1).max(650) });
export function workflowRequest(mode, depth) {
  const single = mode === "scene";
  const schema = z.toJSONSchema(single ? narration : flowShape, {
    target: "draft-7",
  });
  delete schema.$schema;
  return {
    max_tokens: single ? 320 : 5200,
    response_format: {
      type: "json_schema",
      json_schema: {
        name: single ? "scene_text" : "workflow",
        strict: true,
        schema,
      },
    },
    system: single
      ? "Write one concise factual narration for the provided scene. Explain why it matters. Use only its targets and synthetic data."
      : `Generate an illustrative ${mode} lesson in English. Audience: ${depth}. Return the full v2 workflow. Set prompt to empty, source to AI assisted, direction horizontal, positions null. Use unique alphanumeric scene and component identifiers beginning with letters. Every target is a distinct component instance. Use two to twelve ordered scenes. Each scene consumes its predecessor's outputs. Concurrent targets share a scene. Use meaningful short labels, synthetic data and contextual explanations. Set choice and condition to null unless branching. For a decision, specify choice yes and no labels and at least one subsequent scene per outcome with condition gate equal to that decision id and path yes or no. No nested decisions. No executable code or invented quantitative results.`,
  };
}
export async function requestWorkflow({ mode, depth, prompt, attempt }) {
  if (!["Explain", "Animate", "scene"].includes(mode))
    throw Error("Unknown mode");
  const { system, ...params } = workflowRequest(mode, depth);
  const messages = [
    { role: "system", content: system },
    { role: "user", content: prompt },
  ];
  for (let i = 0; i < 2; i++) {
    const content = await attempt({ ...params, messages });
    try {
      const raw = JSON.parse(content);
      if (mode === "scene") return narration.parse(raw);
      return validate({ ...raw, prompt, source: "AI assisted", mode, depth });
    } catch (error) {
      if (i === 1) throw error;
      messages.push(
        { role: "assistant", content: content.slice(0, 18000) },
        {
          role: "user",
          content:
            "Correct the invalid JSON or references. " +
            String(error.message).slice(0, 300),
        },
      );
    }
  }
}
