import { describe, expect, it } from "vitest";
import { diffElements, mergeElements, pickWinner, type SyncElement } from "../../src/features/canvas/shared/merge";
import { extractFileIds, extractSearchText } from "../../src/features/canvas/shared/sceneInfo";

const el = (id: string, version: number, versionNonce = 1, extra: Partial<SyncElement> = {}): SyncElement => ({
  id,
  version,
  versionNonce,
  index: `a${id}`,
  ...extra,
});

describe("pickWinner", () => {
  it("prefers the higher version", () => {
    expect(pickWinner(el("x", 2), el("x", 3)).version).toBe(3);
    expect(pickWinner(el("x", 5), el("x", 3)).version).toBe(5);
  });

  it("breaks version ties with the lower versionNonce, from either side", () => {
    const a = el("x", 4, 10);
    const b = el("x", 4, 99);
    expect(pickWinner(a, b)).toBe(a);
    expect(pickWinner(b, a)).toBe(a);
  });
});

describe("mergeElements", () => {
  it("adds new elements and reports a change", () => {
    const r = mergeElements([el("a", 1)], [el("a", 1), el("b", 1)]);
    expect(r.elements.map((e) => e.id)).toEqual(["a", "b"]);
    expect(r.changed).toBe(true);
    expect(r.incomingStale).toBe(false);
  });

  it("keeps newer server edits and tells the sender it is behind", () => {
    const server = [el("a", 5), el("b", 1)];
    const client = [el("a", 3), el("b", 2)];
    const r = mergeElements(server, client);
    expect(r.elements.find((e) => e.id === "a")?.version).toBe(5);
    expect(r.elements.find((e) => e.id === "b")?.version).toBe(2);
    expect(r.changed).toBe(true);
    expect(r.incomingStale).toBe(true);
  });

  it("flags elements the sender never had as stale", () => {
    const r = mergeElements([el("a", 1), el("z", 1)], [el("a", 1)]);
    expect(r.changed).toBe(false);
    expect(r.incomingStale).toBe(true);
  });

  it("is a no-op for identical input", () => {
    const scene = [el("a", 1), el("b", 2)];
    const r = mergeElements(scene, scene.map((e) => ({ ...e })));
    expect(r.changed).toBe(false);
    expect(r.incomingStale).toBe(false);
  });

  it("propagates deletes as tombstones", () => {
    const r = mergeElements([el("a", 1)], [el("a", 2, 1, { isDeleted: true })]);
    expect(r.elements[0].isDeleted).toBe(true);
  });

  it("converges whichever side merges first", () => {
    const left = [el("a", 3, 5), el("b", 1), el("c", 7)];
    const right = [el("a", 3, 2), el("b", 4), el("d", 1)];
    const lr = mergeElements(left, right).elements;
    const rl = mergeElements(right, left).elements;
    expect(lr).toEqual(rl);
  });

  it("orders by fractional index", () => {
    const r = mergeElements(
      [{ ...el("b", 1), index: "a2" }],
      [{ ...el("a", 1), index: "a1" }, { ...el("c", 1), index: "a3" }],
    );
    expect(r.elements.map((e) => e.id)).toEqual(["a", "b", "c"]);
  });

  it("ignores malformed elements", () => {
    const r = mergeElements([], [el("a", 1), { id: "", version: 1, versionNonce: 1 }, null as unknown as SyncElement]);
    expect(r.elements.map((e) => e.id)).toEqual(["a"]);
  });
});

describe("diffElements", () => {
  it("returns only elements whose version moved", () => {
    const sent = new Map([
      ["a", 1],
      ["b", 2],
    ]);
    expect(diffElements(sent, [el("a", 1), el("b", 3), el("c", 1)]).map((e) => e.id)).toEqual(["b", "c"]);
  });
});

describe("scene info", () => {
  it("collects text for search, skipping deleted elements", () => {
    const text = extractSearchText([
      { ...el("t1", 1), type: "text", text: "Quarterly  plan" },
      { ...el("t2", 1), type: "text", text: "gone", isDeleted: true },
      { ...el("r", 1), type: "rectangle" },
    ]);
    expect(text).toBe("Quarterly plan");
  });

  it("collects image file ids in use", () => {
    const ids = extractFileIds([
      { ...el("i1", 1), type: "image", fileId: "f1" },
      { ...el("i2", 1), type: "image", fileId: "f1" },
      { ...el("i3", 1), type: "image", fileId: "f2", isDeleted: true },
    ]);
    expect(ids).toEqual(["f1"]);
  });
});
