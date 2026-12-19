/**
 * Server half of Excalidraw's AI tools:
 *   - Text to diagram: a prompt becomes Mermaid, which Excalidraw converts to shapes.
 *   - Wireframe to code ("magic frame"): a frame's image becomes an HTML page.
 *
 * Both are optional. Without ANTHROPIC_API_KEY the endpoints return 501 and the
 * Mermaid tab of the text-to-diagram dialog still works fully offline.
 *
 * Server-side refusal fallbacks are on (`fallbacks: "default"`): if the model
 * declines on a safety classifier, the API retries on a fallback model inside
 * the same call. Remove `betas`/`fallbacks` below to turn that off.
 */
import Anthropic from "@anthropic-ai/sdk";
import type { CanvasEnv } from "./env";
import { HttpError } from "./http";

const DEFAULT_MODEL = "claude-opus-5-5";

export function assertAiConfigured(env: CanvasEnv): void {
  if (!env.ANTHROPIC_API_KEY) throw new HttpError(501, "AI tools are not configured on this server");
}

function client(env: CanvasEnv): Anthropic {
  assertAiConfigured(env);
  return new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
}

function textOf(message: Anthropic.Beta.BetaMessage): string {
  if (message.stop_reason === "refusal") {
    throw new HttpError(422, "The model declined this request. Try rephrasing it.");
  }
  return message.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
}

function stripFence(text: string, lang: string): string {
  const fenced = text.match(new RegExp("```(?:" + lang + ")?\\s*\\n([\\s\\S]*?)```", "i"));
  return (fenced ? fenced[1] : text).trim();
}

function mapError(err: unknown): never {
  if (err instanceof HttpError) throw err;
  if (err instanceof Anthropic.RateLimitError) throw new HttpError(429, "AI is busy right now. Try again in a minute.");
  if (err instanceof Anthropic.AuthenticationError) throw new HttpError(502, "AI is misconfigured (invalid API key)");
  if (err instanceof Anthropic.BadRequestError) throw new HttpError(400, "AI could not process this request");
  if (err instanceof Anthropic.APIError) throw new HttpError(502, `AI request failed (${err.status ?? "network"})`);
  throw err;
}

const MERMAID_SYSTEM = `You turn a description into a diagram for a whiteboard app.
Reply with Mermaid source only: no code fences, no explanation.
Prefer "flowchart TD" (or LR when the flow is a pipeline). The whiteboard turns
flowcharts, sequence diagrams and class diagrams into editable shapes; other
diagram types become a flat image, so avoid them unless the user asks.
Keep node labels short, quote labels that contain punctuation, and use subgraphs
to group related nodes.`;

export async function textToDiagram(env: CanvasEnv, prompt: string): Promise<string> {
  const text = prompt.trim();
  if (!text) throw new HttpError(400, "Describe the diagram you want");
  if (text.length > 8000) throw new HttpError(413, "Prompt is too long (max 8000 characters)");
  try {
    const message = await client(env).beta.messages.create({
      model: env.CANVAS_AI_MODEL || DEFAULT_MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium" },
      system: MERMAID_SYSTEM,
      messages: [{ role: "user", content: text }],
    });
    const mermaid = stripFence(textOf(message), "mermaid");
    if (!mermaid) throw new HttpError(502, "AI returned an empty diagram");
    return mermaid;
  } catch (err) {
    mapError(err);
  }
}

const HTML_SYSTEM = `You turn a hand-drawn wireframe into a working web page.
Reply with one complete HTML document only: no code fences, no explanation.
Put all CSS in a <style> tag and any JavaScript in a <script> tag; load nothing
from the network except images the wireframe clearly needs (use placeholder
images from https://placehold.co). Follow the wireframe's layout and text
closely, make it responsive, and make obvious controls (tabs, toggles, buttons)
work.`;

export interface DiagramToCodeInput {
  image: string; // data URL (image/jpeg or image/png)
  texts: string;
  theme?: "light" | "dark";
}

export async function diagramToCode(env: CanvasEnv, input: DiagramToCodeInput): Promise<string> {
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(input.image ?? "");
  if (!match) throw new HttpError(400, "image must be a base64 PNG, JPEG or WebP data URL");
  const mediaType = match[1] as "image/png" | "image/jpeg" | "image/webp";
  if (match[2].length > 7_000_000) throw new HttpError(413, "Frame image is too large");
  const texts = (input.texts ?? "").slice(0, 8000);

  try {
    const stream = client(env).beta.messages.stream({
      model: env.CANVAS_AI_MODEL || DEFAULT_MODEL,
      max_tokens: 64000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium" },
      system: HTML_SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: match[2] } },
            {
              type: "text",
              text:
                `Build this wireframe as a ${input.theme === "dark" ? "dark" : "light"}-themed page.` +
                (texts ? `\n\nText written in the wireframe:\n${texts}` : ""),
            },
          ],
        },
      ],
    });
    const html = stripFence(textOf(await stream.finalMessage()), "html");
    if (!/<html[\s>]/i.test(html)) throw new HttpError(502, "AI did not return an HTML page");
    return html;
  } catch (err) {
    mapError(err);
  }
}
