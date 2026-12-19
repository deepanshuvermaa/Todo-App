// POST /api/canvas/ai/diagram-to-code  { image: dataURL, texts, theme }  → { html }
import {
  type CanvasEnv,
  assertAiConfigured,
  type DiagramToCodeInput,
  consumeAiQuota,
  diagramToCode,
  handle,
  json,
  readJson,
  requireUser,
} from "../../../../server/canvas";

export const onRequestPost: PagesFunction<CanvasEnv> = ({ request, env }) =>
  handle(async () => {
    const user = await requireUser(request, env);
    assertAiConfigured(env);
    const body = await readJson<DiagramToCodeInput>(request, 8 * 1024 * 1024);
    await consumeAiQuota(env, user.id);
    const html = await diagramToCode(env, body);
    return json({ html });
  });
