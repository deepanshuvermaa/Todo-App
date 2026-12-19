/**
 * Element-level merge shared by the browser, the Pages Functions and the
 * collaboration Durable Object. It has no dependencies so it bundles anywhere.
 *
 * Excalidraw bumps `version` on every edit and re-rolls `versionNonce`.
 * The rule matches Excalidraw's own reconcile: the higher `version` wins, and
 * on a tie the lower `versionNonce` wins. Deletes are tombstones
 * (`isDeleted: true`), so they merge like any other edit.
 */

export interface SyncElement {
  id: string;
  version: number;
  versionNonce: number;
  isDeleted?: boolean;
  index?: string | null;
  type?: string;
  fileId?: string | null;
  text?: string;
}

export function isSyncElement(value: unknown): value is SyncElement {
  if (!value || typeof value !== "object") return false;
  const el = value as Record<string, unknown>;
  return (
    typeof el.id === "string" &&
    el.id.length > 0 &&
    el.id.length <= 128 &&
    typeof el.version === "number" &&
    Number.isFinite(el.version) &&
    typeof el.versionNonce === "number" &&
    Number.isFinite(el.versionNonce)
  );
}

/** Returns the element that should survive when both sides changed it. */
export function pickWinner<T extends SyncElement>(a: T, b: T): T {
  if (a.version !== b.version) return a.version > b.version ? a : b;
  return a.versionNonce <= b.versionNonce ? a : b;
}

function sameRevision(a: SyncElement, b: SyncElement): boolean {
  return a.version === b.version && a.versionNonce === b.versionNonce;
}

/** Orders by fractional index (Excalidraw 0.18 z-order), id as tie-break. */
export function orderElements<T extends SyncElement>(elements: T[]): T[] {
  return elements
    .map((el, i) => ({ el, i }))
    .sort((x, y) => {
      const ax = x.el.index ?? null;
      const ay = y.el.index ?? null;
      if (ax !== null && ay !== null) {
        if (ax < ay) return -1;
        if (ax > ay) return 1;
        return x.el.id < y.el.id ? -1 : x.el.id > y.el.id ? 1 : 0;
      }
      if (ax === null && ay === null) return x.i - y.i;
      return ax === null ? -1 : 1;
    })
    .map(({ el }) => el);
}

export interface MergeResult<T> {
  /** The merged scene. */
  elements: T[];
  /** True when `incoming` changed something relative to `current`. */
  changed: boolean;
  /**
   * True when `current` held edits that `incoming` did not have. The sender
   * is behind and should take `elements` back.
   */
  incomingStale: boolean;
}

export function mergeElements<T extends SyncElement>(
  current: readonly T[],
  incoming: readonly T[],
): MergeResult<T> {
  const merged = new Map<string, T>();
  for (const el of current) if (isSyncElement(el)) merged.set(el.id, el);

  let changed = false;
  const incomingById = new Map<string, T>();
  for (const el of incoming) {
    if (!isSyncElement(el)) continue;
    incomingById.set(el.id, el);
    const existing = merged.get(el.id);
    if (!existing) {
      merged.set(el.id, el);
      changed = true;
    } else if (!sameRevision(existing, el) && pickWinner(existing, el) === el) {
      merged.set(el.id, el);
      changed = true;
    }
  }

  let incomingStale = false;
  for (const [id, el] of merged) {
    const sent = incomingById.get(id);
    if (!sent || !sameRevision(sent, el)) {
      incomingStale = true;
      break;
    }
  }

  return { elements: orderElements([...merged.values()]), changed, incomingStale };
}

/** Elements that changed between two snapshots (for collaboration deltas). */
export function diffElements<T extends SyncElement>(
  previous: ReadonlyMap<string, number>,
  next: readonly T[],
): T[] {
  const out: T[] = [];
  for (const el of next) {
    if (previous.get(el.id) !== el.version) out.push(el);
  }
  return out;
}
