export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

export function json(data: unknown, status = 200, headers?: HeadersInit): Response {
  const merged = new Headers(JSON_HEADERS);
  if (headers) new Headers(headers).forEach((value, key) => merged.set(key, value));
  return new Response(JSON.stringify(data), { status, headers: merged });
}

/** Runs a handler and turns thrown HttpErrors (and anything else) into JSON. */
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpError) return json({ error: err.message }, err.status);
    console.error("[canvas] unhandled error", err);
    return json({ error: "Internal error" }, 500);
  }
}

export async function readJson<T>(request: Request, maxBytes: number): Promise<T> {
  const declared = Number(request.headers.get("Content-Length") ?? "0");
  if (declared > maxBytes) throw new HttpError(413, "Payload too large");
  const text = await request.text();
  if (text.length > maxBytes) throw new HttpError(413, "Payload too large");
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new HttpError(400, "Body must be JSON");
  }
}

export async function readBytes(request: Request, maxBytes: number): Promise<ArrayBuffer> {
  const declared = Number(request.headers.get("Content-Length") ?? "0");
  if (declared > maxBytes) throw new HttpError(413, "File too large");
  const body = await request.arrayBuffer();
  if (body.byteLength > maxBytes) throw new HttpError(413, "File too large");
  if (body.byteLength === 0) throw new HttpError(400, "Empty body");
  return body;
}

export function param(value: string | string[] | undefined, pattern: RegExp, name: string): string {
  const v = Array.isArray(value) ? value[0] : value;
  if (!v || !pattern.test(v)) throw new HttpError(400, `Invalid ${name}`);
  return v;
}

export function nowIso(): string {
  return new Date().toISOString();
}

/** 128-bit random id, base64url (22 chars). */
export function randomId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Headers for serving user-uploaded files. Images can be SVG, which could run
 * script if someone opened the URL directly; the sandbox CSP prevents that.
 */
export function fileResponseHeaders(contentType: string, length?: number): Headers {
  const h = new Headers({
    "Content-Type": contentType,
    "Cache-Control": "private, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    "Cross-Origin-Resource-Policy": "same-origin",
  });
  if (length !== undefined) h.set("Content-Length", String(length));
  return h;
}
