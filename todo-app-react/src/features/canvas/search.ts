import { canvasConfig, currentOwnerId } from "./config";
import { canvasDb } from "./db";

export interface CanvasSearchResult {
  id: string;
  title: string;
  /** Matching text from inside the drawing, if the match was not in the title. */
  snippet: string | null;
  path: string;
  updatedAt: string;
}

/**
 * Searches canvas titles and the text written inside drawings, for the
 * Ctrl+K palette (MERGE.md, step 4). Works offline.
 */
export async function searchCanvases(query: string, limit = 8): Promise<CanvasSearchResult[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const ownerId = currentOwnerId();
  const rows = await canvasDb.drawings
    .where("ownerId")
    .equals(ownerId)
    .filter((d) => !d.deletedAt && !d.pendingPurge && (d.title.toLowerCase().includes(q) || d.searchText.toLowerCase().includes(q)))
    .toArray();

  return rows
    .sort((a, b) => {
      const at = a.title.toLowerCase().includes(q) ? 0 : 1;
      const bt = b.title.toLowerCase().includes(q) ? 0 : 1;
      return at - bt || (a.updatedAt < b.updatedAt ? 1 : -1);
    })
    .slice(0, limit)
    .map((d) => {
      let snippet: string | null = null;
      if (!d.title.toLowerCase().includes(q)) {
        const i = d.searchText.toLowerCase().indexOf(q);
        snippet = (i > 30 ? "…" : "") + d.searchText.slice(Math.max(0, i - 30), i + q.length + 50).trim();
      }
      return { id: d.id, title: d.title, snippet, path: canvasConfig.routes.editor(d.id), updatedAt: d.updatedAt };
    });
}
