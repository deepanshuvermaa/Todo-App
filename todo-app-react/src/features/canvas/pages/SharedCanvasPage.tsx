/**
 * /canvas/s/:shareId — opens a shared canvas without a LIFE account.
 * Register this route OUTSIDE the app's sign-in gate (MERGE.md, step 3).
 */
import type { BinaryFiles } from "@excalidraw/excalidraw/types";
import { Eye, Users } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";

import { ApiError, canvasApi, collabEndpoint, type SharedScene } from "../api";
import { displayName } from "../config";
import { CanvasBoard, type BoardSource } from "../components/CanvasBoard";
import { PromptDialog } from "../components/Dialog";
import { mergeElements, type SyncElement } from "../shared/merge";
import { SHARED_APP_STATE_KEYS, extractFileIds, pickKeys } from "../shared/sceneInfo";
import { blobToDataURL, dataURLToBlob, type FileLike } from "../sync";

const NAME_KEY = "life_canvas_display_name";
const POLL_MS = 15_000;
const SAVE_DELAY_MS = 2000;

type LoadState = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; shared: SharedScene };

export default function SharedCanvasPage() {
  const { shareId = "" } = useParams();
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [name, setName] = useState<string | null>(() => localStorage.getItem(NAME_KEY));

  useEffect(() => {
    let cancelled = false;
    canvasApi.shared
      .get(shareId)
      .then((shared) => !cancelled && setState({ status: "ready", shared }))
      .catch((err) => {
        if (cancelled) return;
        const message = err instanceof ApiError && err.status === 404 ? "This link is no longer active." : "Could not open this canvas.";
        setState({ status: "error", message });
      });
    return () => {
      cancelled = true;
    };
  }, [shareId]);

  useEffect(() => {
    if (state.status === "ready") document.title = `${state.shared.drawing.title} · LIFE Canvas`;
  }, [state]);

  if (state.status === "loading") {
    return (
      <div className="life-canvas-board lc-center">
        <span className="lc-muted">Opening canvas…</span>
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <div className="life-canvas-board lc-center">
        <div className="lc-empty">
          <h2>Can't open canvas</h2>
          <p className="lc-muted">{state.message}</p>
        </div>
      </div>
    );
  }
  if (state.shared.role === "edit" && !name) {
    return (
      <div className="life-canvas-board lc-center">
        <PromptDialog
          title={`Join "${state.shared.drawing.title}"`}
          label="Your name (shown next to your cursor)"
          initialValue={displayName() === "Guest" ? "" : displayName()}
          confirmLabel="Join"
          maxLength={40}
          onConfirm={(value) => {
            localStorage.setItem(NAME_KEY, value);
            setName(value);
          }}
          onClose={() => setName((n) => n ?? "Guest")}
        />
      </div>
    );
  }
  return <SharedBoard shareId={shareId} shared={state.shared} name={name ?? "Guest"} />;
}

function SharedBoard({ shareId, shared, name }: { shareId: string; shared: SharedScene; name: string }) {
  const editable = shared.role === "edit";
  const applyRef = useRef<((els: SyncElement[], appState?: Record<string, unknown>) => void) | null>(null);
  const uploaded = useRef(new Set<string>());
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const source = useMemo<BoardSource>(() => {
    const uploadFiles = async (elements: readonly SyncElement[], files: BinaryFiles): Promise<string[]> => {
      const done: string[] = [];
      for (const fileId of extractFileIds(elements)) {
        const file = files[fileId];
        if (!file || uploaded.current.has(fileId)) continue;
        await canvasApi.shared.putFile(shareId, fileId, dataURLToBlob(file.dataURL));
        uploaded.current.add(fileId);
        done.push(fileId);
      }
      return done;
    };

    return {
      readOnly: !editable,
      initial: { elements: shared.scene.elements, appState: shared.scene.appState, files: [] },
      save: editable
        ? (elements, appState, files) => {
            clearTimeout(saveTimer.current);
            saveTimer.current = setTimeout(async () => {
              try {
                await uploadFiles(elements, files);
                const res = await canvasApi.shared.save(shareId, {
                  elements,
                  appState: pickKeys(appState as unknown as Record<string, unknown>, SHARED_APP_STATE_KEYS),
                });
                if (res.elements) applyRef.current?.(res.elements, res.appState);
              } catch (err) {
                console.warn("[canvas] shared save failed", err);
              }
            }, SAVE_DELAY_MS);
          }
        : undefined,
      fetchFiles: async (ids) => {
        const got: FileLike[] = [];
        await Promise.all(
          ids.map(async (fileId) => {
            try {
              const blob = await canvasApi.shared.getFile(shareId, fileId);
              got.push({ id: fileId, mimeType: blob.type || "image/png", dataURL: await blobToDataURL(blob), created: Date.now() });
              uploaded.current.add(fileId);
            } catch {
              /* not uploaded yet */
            }
          }),
        );
        return got;
      },
      uploadFiles: editable ? uploadFiles : undefined,
      collabEndpoint: editable ? () => collabEndpoint({ shareId, name }) : undefined,
      autoStartCollab: editable,
      // Poll so view links stay current and edits still arrive without a live session.
      subscribeRemote: (apply) => {
        applyRef.current = apply;
        let known = shared.scene.elements;
        const timer = setInterval(async () => {
          if (document.visibilityState !== "visible") return;
          try {
            const next = await canvasApi.shared.get(shareId);
            const { changed } = mergeElements(known, next.scene.elements);
            known = next.scene.elements;
            if (changed) apply(next.scene.elements, next.scene.appState);
          } catch {
            /* link revoked or offline: keep showing the last copy */
          }
        }, POLL_MS);
        return () => {
          clearInterval(timer);
          applyRef.current = null;
        };
      },
      aiEnabled: false,
    };
  }, [editable, name, shareId, shared]);

  useEffect(() => () => clearTimeout(saveTimer.current), []);

  return (
    <CanvasBoard
      source={source}
      name={shared.drawing.title}
      topRight={(controls, isMobile) => (
        <div className="lc-topbar">
          {!isMobile && <span className="lc-title-button lc-title-static">{shared.drawing.title}</span>}
          {editable ? (
            <span className="lc-sync lc-sync-muted" title="People here">
              <Users size={14} />
              {controls.collabStatus === "connected" ? `${controls.peers.length + 1} here` : "Connecting…"}
            </span>
          ) : (
            <span className="lc-sync lc-sync-muted">
              <Eye size={14} />
              View only
            </span>
          )}
        </div>
      )}
    />
  );
}
