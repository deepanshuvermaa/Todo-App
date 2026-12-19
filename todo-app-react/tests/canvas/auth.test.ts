import { describe, expect, it } from "vitest";
import { signSessionToken } from "../../functions/api/auth/_crypto.js";
import { verifySessionToken } from "../../server/canvas/auth";
import type { CanvasEnv } from "../../server/canvas/env";

// SESSION_SECRET set means the verifier never touches D1.
const env = { SESSION_SECRET: "test-secret" } as unknown as CanvasEnv;

function b64url(text: string): string {
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

describe("verifySessionToken (LIFE session tokens)", () => {
  it("accepts a token from /api/auth/session and maps uid to id", async () => {
    const token = await signSessionToken({ uid: "a@b.c", role: "member" }, env);
    expect(await verifySessionToken(token, env)).toEqual({ id: "a@b.c", email: "a@b.c" });
  });

  it("rejects a token signed with another secret", async () => {
    const token = await signSessionToken({ uid: "a@b.c" }, { SESSION_SECRET: "other" });
    expect(await verifySessionToken(token, env)).toBeNull();
  });

  it("rejects a tampered payload", async () => {
    const token = await signSessionToken({ uid: "a@b.c" }, env);
    const forged = `${b64url(JSON.stringify({ uid: "admin@x.y", exp: Date.now() + 60_000 }))}.${token.split(".")[1]}`;
    expect(await verifySessionToken(forged, env)).toBeNull();
  });

  it("fails closed when no secret or database is available", async () => {
    const token = await signSessionToken({ uid: "a@b.c" }, env);
    expect(await verifySessionToken(token, {} as CanvasEnv)).toBeNull();
  });

  it("rejects malformed tokens", async () => {
    for (const t of ["", "abc", "a.b.c", ".", "!!!.???"]) {
      expect(await verifySessionToken(t, env)).toBeNull();
    }
  });
});
