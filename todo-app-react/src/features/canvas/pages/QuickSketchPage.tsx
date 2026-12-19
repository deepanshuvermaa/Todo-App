/**
 * /canvas/quick — where the installed LIFE Canvas app opens.
 * Reuses a blank sketch made in the last 12 hours (so clicking the Dock icon
 * repeatedly doesn't pile up empty canvases), otherwise starts a new one.
 * /canvas/quick?new=1 always starts a new sketch (the app's "New sketch" shortcut).
 */
import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useCanvasAppManifest } from "../appInstall";
import { canvasConfig, currentOwnerId } from "../config";
import { canvasDb } from "../db";
import { createDrawing } from "../sync";

const REUSE_BLANK_MS = 12 * 60 * 60 * 1000;

function sketchTitle(): string {
  const now = new Date();
  return `Sketch · ${now.toLocaleDateString(undefined, { month: "short", day: "numeric" })}, ${now.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  })}`;
}

export default function QuickSketchPage() {
  useCanvasAppManifest();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      let id: string | undefined;
      if (params.get("new") !== "1") {
        const cutoff = new Date(Date.now() - REUSE_BLANK_MS).toISOString();
        const blank = await canvasDb.drawings
          .where("ownerId")
          .equals(currentOwnerId())
          .filter((d) => d.elementCount === 0 && !d.deletedAt && !d.pendingPurge && d.createdAt > cutoff && d.title.startsWith("Sketch"))
          .first();
        id = blank?.id;
      }
      id ??= await createDrawing({ title: sketchTitle() });
      navigate(canvasConfig.routes.editor(id), { replace: true });
    })();
  }, [navigate, params]);

  return (
    <div className="life-canvas-board lc-center">
      <span className="lc-muted">Starting a sketch…</span>
    </div>
  );
}
