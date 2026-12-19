#!/usr/bin/env node
/**
 * End-to-end smoke test for the canvas API against a running server.
 *
 *   BASE=http://localhost:8790 CANVAS_AUTH_SECRET=test-secret node tests/canvas/api.smoke.mjs
 *
 * With your real auth wired in, pass real tokens instead of a secret:
 *   BASE=... TOKEN=<user A token> TOKEN_B=<user B token> node tests/canvas/api.smoke.mjs
 *
 * Creates and then permanently deletes one test drawing.
 */
const BASE = process.env.BASE ?? "http://localhost:8790";
const SECRET = process.env.CANVAS_AUTH_SECRET;

let failures = 0;
const ok = (cond, label) => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${label}`);
  if (!cond) failures++;
};

const b64url = (bytes) =>
  Buffer.from(bytes).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function makeToken(id) {
  if (!SECRET) throw new Error("Set CANVAS_AUTH_SECRET or TOKEN/TOKEN_B");
  const body = b64url(new TextEncoder().encode(JSON.stringify({ id, email: `${id}@example.test`, name: id })));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(SECRET), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body)));
  return `${body}.${b64url(sig)}`;
}

async function call(method, path, { token, json, body, headers = {} } = {}) {
  const h = { ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  if (json !== undefined) h["Content-Type"] = "application/json";
  const res = await fetch(BASE + path, { method, headers: h, body: json !== undefined ? JSON.stringify(json) : body });
  const type = res.headers.get("Content-Type") ?? "";
  const data = type.includes("json") ? await res.json() : await res.arrayBuffer();
  return { status: res.status, data, headers: res.headers };
}

const el = (id, version, versionNonce, extra = {}) => ({
  id,
  type: "rectangle",
  version,
  versionNonce,
  index: `a${id}`,
  isDeleted: false,
  ...extra,
});

function openSocket(url, protocols) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url, protocols);
    const inbox = [];
    const waiters = [];
    ws.addEventListener("message", (e) => {
      const msg = JSON.parse(e.data);
      const i = waiters.findIndex((w) => w.match(msg));
      if (i >= 0) waiters.splice(i, 1)[0].resolve(msg);
      else inbox.push(msg);
    });
    ws.addEventListener("open", () =>
      resolve({
        ws,
        next(match, ms = 5000) {
          const i = inbox.findIndex(match);
          if (i >= 0) return Promise.resolve(inbox.splice(i, 1)[0]);
          return new Promise((res, rej) => {
            const w = { match, resolve: res };
            waiters.push(w);
            setTimeout(() => rej(new Error("timeout waiting for message")), ms);
          });
        },
      }),
    );
    ws.addEventListener("error", () => reject(new Error(`WebSocket failed: ${url}`)));
  });
}

async function main() {
  const A = process.env.TOKEN ?? (await makeToken("smoke-user-a"));
  const B = process.env.TOKEN_B ?? (await makeToken("smoke-user-b"));
  const id = crypto.randomUUID();

  // Auth
  ok((await call("GET", "/api/canvas")).status === 401, "list without token is 401");
  ok((await call("GET", "/api/canvas", { token: "not.valid" })).status === 401, "bad token is 401");

  // Create + read
  let r = await call("PUT", `/api/canvas/${id}`, {
    token: A,
    json: { title: "Smoke test", elements: [el("1", 1, 10), el("2", 1, 20, { type: "text", text: "hello canvas" })], appState: { viewBackgroundColor: "#fff" } },
  });
  ok(r.status === 200 && r.data.drawing.version === 1, "create drawing (version 1)");
  ok(r.data.drawing.elementCount === 2 && r.data.drawing.searchText === "hello canvas", "metadata extracted");

  r = await call("GET", `/api/canvas/${id}`, { token: A });
  ok(r.status === 200 && r.data.scene.elements.length === 2, "read scene back");
  ok((await call("GET", `/api/canvas/${id}`, { token: B })).status === 404, "other user cannot read it");
  ok((await call("PUT", `/api/canvas/${id}`, { token: B, json: { elements: [] } })).status === 404, "other user cannot write it");

  // Two devices editing: device 2 is behind and gets the merged scene back
  r = await call("PUT", `/api/canvas/${id}`, { token: A, json: { elements: [el("1", 3, 11), el("2", 1, 20)] } });
  ok(r.status === 200 && r.data.drawing.version === 2 && !r.data.elements, "device 1 edit saved");
  r = await call("PUT", `/api/canvas/${id}`, { token: A, json: { elements: [el("1", 2, 12), el("3", 1, 30)] } });
  ok(r.status === 200 && Array.isArray(r.data.elements), "stale device gets merged scene back");
  const merged = Object.fromEntries((r.data.elements ?? []).map((e) => [e.id, e.version]));
  ok(merged["1"] === 3 && merged["2"] === 1 && merged["3"] === 1, "merge kept newest of each element");

  // Concurrent saves never lose elements
  await Promise.all(
    Array.from({ length: 6 }, (_, i) => call("PUT", `/api/canvas/${id}`, { token: A, json: { elements: [el(`c${i}`, 1, i)] } })),
  );
  r = await call("GET", `/api/canvas/${id}`, { token: A });
  const ids = new Set(r.data.scene.elements.map((e) => e.id));
  ok([0, 1, 2, 3, 4, 5].every((i) => ids.has(`c${i}`)), "6 concurrent saves all kept");

  // List + since
  r = await call("GET", "/api/canvas", { token: A });
  ok(r.status === 200 && r.data.drawings.some((d) => d.id === id) && typeof r.data.serverTime === "string", "list includes drawing");
  r = await call("GET", `/api/canvas?since=${encodeURIComponent(new Date(Date.now() + 60_000).toISOString())}`, { token: A });
  ok(r.status === 200 && r.data.drawings.length === 0, "since filter excludes unchanged drawings");

  // Rename / trash / restore
  r = await call("PATCH", `/api/canvas/${id}`, { token: A, json: { title: "Renamed" } });
  ok(r.status === 200 && r.data.drawing.title === "Renamed", "rename");
  r = await call("PATCH", `/api/canvas/${id}`, { token: A, json: { deleted: true } });
  ok(r.status === 200 && r.data.drawing.deletedAt, "move to trash");
  r = await call("PATCH", `/api/canvas/${id}`, { token: A, json: { deleted: false } });
  ok(r.status === 200 && r.data.drawing.deletedAt === null, "restore from trash");

  // Files
  const png = Uint8Array.from(
    Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==", "base64"),
  );
  const fileId = Array.from(crypto.getRandomValues(new Uint8Array(20)), (b) => b.toString(16).padStart(2, "0")).join("");
  r = await call("PUT", `/api/canvas/files/${fileId}`, { token: A, body: png, headers: { "Content-Type": "image/png" } });
  ok(r.status === 201, "upload image");
  r = await call("PUT", `/api/canvas/files/${fileId}`, { token: A, body: png, headers: { "Content-Type": "image/png" } });
  ok(r.status === 200 && r.data.created === false, "re-upload is a no-op");
  ok(
    (await call("PUT", `/api/canvas/files/${"g".repeat(40)}`, { token: A, body: png, headers: { "Content-Type": "text/html" } })).status === 415,
    "non-image upload rejected",
  );
  r = await call("GET", `/api/canvas/files/${fileId}`, { token: A });
  ok(r.status === 200 && r.data.byteLength === png.length, "download image");
  ok((r.headers.get("Content-Security-Policy") ?? "").includes("sandbox"), "files served with sandbox CSP");
  ok((await call("GET", `/api/canvas/files/${fileId}`, { token: B })).status === 404, "other user cannot read image");
  await call("PUT", `/api/canvas/${id}`, { token: A, json: { elements: [el("img", 1, 1, { type: "image", fileId })] } });

  // Thumbnail
  r = await call("PUT", `/api/canvas/${id}/thumbnail`, { token: A, body: png, headers: { "Content-Type": "image/png" } });
  ok(r.status === 200 && r.data.drawing.hasThumbnail, "upload thumbnail");
  ok((await call("GET", `/api/canvas/${id}/thumbnail`, { token: A })).status === 200, "download thumbnail");

  // Library
  ok((await call("PUT", "/api/canvas/library", { token: A, json: { libraryItems: [{ id: "lib1", elements: [] }] } })).status === 200, "save library");
  r = await call("GET", "/api/canvas/library", { token: A });
  ok(r.status === 200 && r.data.libraryItems.length === 1, "load library");

  // Shares
  r = await call("POST", `/api/canvas/${id}/share`, { token: A, json: { role: "view" } });
  ok(r.status === 201, "create view link");
  const view = r.data.share.id;
  r = await call("POST", `/api/canvas/${id}/share`, { token: A, json: { role: "edit" } });
  ok(r.status === 201, "create edit link");
  const edit = r.data.share.id;
  ok((await call("POST", `/api/canvas/${id}/share`, { token: B, json: { role: "edit" } })).status === 404, "other user cannot share it");

  r = await call("GET", `/api/canvas/shared/${view}`);
  ok(r.status === 200 && r.data.role === "view" && r.data.scene.elements.length > 0, "view link opens without login");
  ok((await call("PUT", `/api/canvas/shared/${view}`, { json: { elements: [el("v", 1, 1)] } })).status === 403, "view link cannot edit");
  ok((await call("GET", `/api/canvas/shared/${view}/files/${fileId}`)).status === 200, "view link can load images in the drawing");
  ok((await call("GET", `/api/canvas/shared/${view}/files/${"h".repeat(40)}`)).status === 404, "view link cannot load other images");
  r = await call("PUT", `/api/canvas/shared/${edit}`, { json: { elements: [el("guest", 1, 1)] } });
  ok(r.status === 200, "edit link can save");
  r = await call("GET", `/api/canvas/${id}`, { token: A });
  ok(r.data.scene.elements.some((e) => e.id === "guest"), "owner sees collaborator's element");

  // Live collaboration (needs the collab worker running)
  const wsBase = BASE.replace(/^http/, "ws");
  try {
    const owner = await openSocket(`${wsBase}/api/canvas/${id}/collab`, ["life-canvas", A]);
    const ownerWelcome = await owner.next((m) => m.t === "welcome");
    ok(ownerWelcome.peers.length === 0, "owner joins empty room");
    const guest = await openSocket(`${wsBase}/api/canvas/shared/${edit}/collab?name=Sam`, ["life-canvas"]);
    const guestWelcome = await guest.next((m) => m.t === "welcome");
    ok(guestWelcome.peers.length === 1 && guestWelcome.you.name === "Sam", "guest joins and sees owner");
    const joined = await owner.next((m) => m.t === "join");
    ok(joined.peer.sid === guestWelcome.you.sid, "owner is told about guest");
    owner.ws.send(JSON.stringify({ t: "els", els: [el("live", 1, 1)] }));
    const got = await guest.next((m) => m.t === "els");
    ok(got.els[0].id === "live" && got.from === ownerWelcome.you.sid, "edit relayed to guest");
    guest.ws.send(JSON.stringify({ t: "ptr", x: 10, y: 20, b: "down" }));
    const ptr = await owner.next((m) => m.t === "ptr");
    ok(ptr.x === 10 && ptr.from === guestWelcome.you.sid, "pointer relayed to owner");
    owner.ws.send(JSON.stringify({ t: "els", els: [el("full", 1, 1)], to: guestWelcome.you.sid }));
    ok((await guest.next((m) => m.t === "els")).els[0].id === "full", "targeted scene sent to newcomer");
    guest.ws.close();
    ok((await owner.next((m) => m.t === "leave")).sid === guestWelcome.you.sid, "owner is told guest left");
    owner.ws.close();
  } catch (err) {
    ok(false, `live collaboration: ${err.message}`);
  }
  let viewWs = null;
  try {
    viewWs = await openSocket(`${wsBase}/api/canvas/shared/${view}/collab`, ["life-canvas"]);
  } catch {
    /* expected */
  }
  ok(viewWs === null, "view link cannot join live session");
  viewWs?.ws.close();

  // Revoke + purge
  r = await call("DELETE", `/api/canvas/${id}/share?shareId=${view}`, { token: A });
  ok(r.status === 200 && (await call("GET", `/api/canvas/shared/${view}`)).status === 404, "revoked link stops working");
  ok((await call("DELETE", `/api/canvas/${id}`, { token: A })).status === 200, "delete for good");
  ok((await call("GET", `/api/canvas/${id}`, { token: A })).status === 404, "deleted drawing is gone");
  ok((await call("GET", `/api/canvas/shared/${edit}`)).status === 404, "links die with the drawing");
  r = await call("GET", `/api/canvas?since=${encodeURIComponent(new Date(Date.now() - 60_000).toISOString())}`, { token: A });
  ok(r.data.drawings.some((d) => d.id === id && d.purged), "other devices learn about the deletion");

  console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
  process.exit(failures ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
