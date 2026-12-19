// POST /api/canvas/ai/text-to-diagram  { prompt }  → { mermaid, rateLimit, rateLimitRemaining }
import {
  type CanvasEnv,
  assertAiConfigured,
  consumeAiQuota,
  handle,
  json,
  readJson,
  requireUser,
  textToDiagram,
} from "../../../../server/canvas";

export const onRequestPost: PagesFunction<CanvasEnv> = ({ request, env }) =>
  handle(async () => {
    const user = await requireUser(request, env);
    assertAiConfigured(env);
    const body = await readJson<{ prompt?: unknown }>(request, 64 * 1024);
    const prompt = typeof body.prompt === "string" ? body.prompt : "";
    const quota = await consumeAiQuota(env, user.id);
    const mermaid = await textToDiagram(env, prompt);
    return json({ mermaid, rateLimit: quota.limit, rateLimitRemaining: quota.remaining });
  });
