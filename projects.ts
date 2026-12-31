import { validateStory, type Story } from "./story.ts";
import { schema, type Project } from "./engine.ts";
import { validate, type Flow } from "./flow.ts";
export type AnyProject = Story | Flow | Project;
export function parseProject(raw: unknown): AnyProject {
  if (typeof raw === "object" && raw && "version" in raw && raw.version === 2)
    return validate(raw as Flow);
  if (typeof raw === "object" && raw && "version" in raw && raw.version === 3)
    return validateStory(raw);
  return schema.parse(raw);
}
