import { LiveCollaborationTrigger, MainMenu, exportToBlob } from "@excalidraw/excalidraw";
import type { BinaryFiles, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { ArrowLeft, Copy, NotebookPen, Pencil, Share2, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { collabEndpoint } from "../api";
import { useCanvasAppManifest } from "../appInstall";
import { canvasConfig, cloudSession } from "../config";
import { canvasDb } from "../db";
import { useLiveQuery } from "../hooks";
import {
  canvasEvents,
  duplicateDrawing,
  fetchMissingFiles,
  loadDrawing,
  refreshFromServer,
  renameDrawing,
  saveSceneLocal,
  saveThumbnailLocal,
  startCanvasSync,
  storeAndUploadFiles,
  trashDrawing,
  type FileLike,
  type LoadedDrawing,
  type RemoteSceneDetail,
} from "../sync";
import { CanvasBoard, type BoardSource } from "../components/CanvasBoard";
import { ConfirmDialog, PromptDialog } from "../components/Dialog";
import { ShareDialog } from "../components/ShareDialog";
import { SyncBadge } from "../components/SyncBadge";

type LoadState = { status: "loading" } | { status: "missing" } | { status: "ready"; loaded: LoadedDrawing };

export default function CanvasEditorPage() {
  const { id = "" } = useParams();
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => startCanvasSync(), []);
  useCanvasAppManifest();

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });
    void loadDrawing(id).then((loaded) => {
      if (!cancelled) setState(loaded ? { status: "ready", loaded } : { status: "missing" });
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (state.status === "loading") {
    return (
      <div className="life-canvas-board lc-center">
        <span className="lc-muted">Opening canvas…</span>
      </div>
    );
  }
  if (state.status === "missing") {
    return (
      <div className="life-canvas-board lc-center">
        <div className="lc-empty">
          <h2>Canvas not found</h2>
          <p className="lc-muted">It may have been deleted, or it belongs to another account.</p>
          <Link className="lc-button lc-button-primary" to={canvasConfig.routes.list}>
            Back to canvases
          </Link>
        </div>
      </div>
    );
  }
  return <OwnerBoard key={id} loaded={state.loaded} />;
}

function OwnerBoard({ loaded }: { loaded: LoadedDrawing }) {
  const id = loaded.drawing.id;
  const navigate = useNavigate();
  const drawing = useLiveQuery(() => canvasDb.drawings.get(id), [id], loaded.drawing);
  const [dialog, setDialog] = useState<"rename" | "share" | "trash" | null>(null);
  const cloud = !!cloudSession();
  const title = drawing?.title ?? loaded.drawing.title;

  useEffect(() => {
    const onPurged = (e: Event) => {
      if ((e as CustomEvent<{ id: string }>).detail.id === id) navigate(canvasConfig.routes.list, { replace: true });
    };
    canvasEvents.addEventListener("purged", onPurged);
    return () => canvasEvents.removeEventListener("purged", onPurged);
  }, [id, navigate]);

  const source = useMemo<BoardSource>(
    () => ({
      readOnly: false,
      initial: { elements: loaded.scene.elements, appState: loaded.scene.appState, files: loaded.files },
      save: (elements, appState, files) =>
        void saveSceneLocal(id, elements, appState as unknown as Record<string, unknown>, files as unknown as Record<string, FileLike>),
      fetchFiles: (ids) => fetchMissingFiles(ids),
      uploadFiles: (elements, files: BinaryFiles) => storeAndUploadFiles(elements, files as unknown as Record<string, FileLike>),
      collabEndpoint: cloud ? () => collabEndpoint({ drawingId: id }) : undefined,
      subscribeRemote: (apply) => {
        const onScene = (e: Event) => {
          const detail = (e as CustomEvent<RemoteSceneDetail>).detail;
          if (detail.id === id) apply(detail.elements, detail.appState);
        };
        const onChanged = (e: Event) => {
          if ((e as CustomEvent<{ id: string }>).detail.id !== id) return;
          void refreshFromServer(id)
            .then((scene) => scene && apply(scene.elements, scene.appState))
            .catch(() => {});
        };
        canvasEvents.addEventListener("remote-scene", onScene);
        canvasEvents.addEventListener("remote-changed", onChanged);
        return () => {
          canvasEvents.removeEventListener("remote-scene", onScene);
          canvasEvents.removeEventListener("remote-changed", onChanged);
        };
      },
      saveThumbnail: (blob) => void saveThumbnailLocal(id, blob),
      aiEnabled: canvasConfig.aiEnabled && cloud,
      libraryReturnUrl: `${location.origin}${canvasConfig.routes.editor(id)}`,
    }),
    // The source is fixed for this drawing; the board reads initial data once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id],
  );

  const addToNotes = async (api: ExcalidrawImperativeAPI | null) => {
    const handler = canvasConfig.onAddToNotes;
    if (!handler || !api) return;
    const elements = api.getSceneElements();
    const thumbnail = elements.length
      ? await exportToBlob({
          elements,
          appState: { ...api.getAppState(), exportBackground: true, exportWithDarkMode: false },
          files: api.getFiles(),
          mimeType: "image/webp",
          quality: 0.8,
          maxWidthOrHeight: 480,
        }).catch(() => null)
      : null;
    try {
      await handler({ id, title, url: `${location.origin}${canvasConfig.routes.editor(id)}`, thumbnail });
      api.setToast({ message: "Added to Notes", duration: 2500 });
    } catch {
      api.setToast({ message: "Couldn't add to Notes", duration: 3000 });
    }
  };

  const duplicate = async () => {
    const copyId = await duplicateDrawing(id);
    if (copyId) navigate(canvasConfig.routes.editor(copyId));
  };

  return (
    <CanvasBoard
      source={source}
      name={title}
      menuItems={(controls) => (
        <>
          <MainMenu.Item icon={<ArrowLeft size={16} />} onSelect={() => navigate(canvasConfig.routes.list)}>
            All canvases
          </MainMenu.Item>
          <MainMenu.Item icon={<Pencil size={16} />} onSelect={() => setDialog("rename")}>
            Rename
          </MainMenu.Item>
          {cloud && (
            <MainMenu.Item icon={<Share2 size={16} />} onSelect={() => setDialog("share")}>
              Share
            </MainMenu.Item>
          )}
          {canvasConfig.onAddToNotes && (
            <MainMenu.Item icon={<NotebookPen size={16} />} onSelect={() => void addToNotes(controls.api)}>
              Add to Notes
            </MainMenu.Item>
          )}
          <MainMenu.Item icon={<Copy size={16} />} onSelect={() => void duplicate()}>
            Duplicate
          </MainMenu.Item>
          <MainMenu.Item icon={<Trash2 size={16} />} onSelect={() => setDialog("trash")}>
            Move to trash
          </MainMenu.Item>
          <MainMenu.Separator />
        </>
      )}
      topRight={(controls, isMobile) => (
        <div className="lc-topbar">
          {!isMobile && (
            <button type="button" className="lc-title-button" onClick={() => setDialog("rename")} title="Rename">
              {title}
            </button>
          )}
          <SyncBadge pending={!!(drawing?.dirty || drawing?.metaDirty)} compact={isMobile} />
          {cloud && (
            <LiveCollaborationTrigger
              isCollaborating={controls.collabStatus === "connected"}
              onSelect={() => setDialog("share")}
            />
          )}
        </div>
      )}
      overlay={(controls) => (
        <>
          {dialog === "rename" && (
            <PromptDialog
              title="Rename canvas"
              label="Name"
              initialValue={title}
              onConfirm={(value) => void renameDrawing(id, value)}
              onClose={() => setDialog(null)}
            />
          )}
          {dialog === "share" && <ShareDialog drawingId={id} controls={controls} onClose={() => setDialog(null)} />}
          {dialog === "trash" && (
            <ConfirmDialog
              title="Move to trash?"
              message={`"${title}" moves to the trash. You can restore it from the canvas list.`}
              confirmLabel="Move to trash"
              danger
              onConfirm={() => {
                controls.stopCollab();
                void trashDrawing(id).then(() => navigate(canvasConfig.routes.list));
              }}
              onClose={() => setDialog(null)}
            />
          )}
        </>
      )}
    />
  );
}
