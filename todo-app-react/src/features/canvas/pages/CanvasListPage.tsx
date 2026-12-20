import { Copy, Download, Ellipsis, Pencil, Plus, RotateCcw, Search, Shapes, Trash2, Upload } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import "../canvas.css";
import { useCanvasAppManifest } from "../appInstall";
import { canvasConfig, cloudSession, currentOwnerId } from "../config";
import { canvasDb, type LocalDrawing } from "../db";
import { relativeTime, useLiveQuery, useObjectUrl } from "../hooks";
import {
  adoptGuestDrawings,
  countGuestDrawings,
  createDrawing,
  duplicateDrawing,
  loadDrawing,
  purgeDrawing,
  renameDrawing,
  restoreDrawing,
  startCanvasSync,
  trashDrawing,
} from "../sync";
import { ConfirmDialog, PromptDialog } from "../components/Dialog";
import { InstallAppButton } from "../components/InstallAppButton";
import { SyncBadge } from "../components/SyncBadge";

type Tab = "all" | "trash";
type PendingDialog = { kind: "rename" | "purge"; drawing: LocalDrawing } | null;

export default function CanvasListPage() {
  const navigate = useNavigate();
  const ownerId = currentOwnerId();
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");
  const [dialog, setDialog] = useState<PendingDialog>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => startCanvasSync(), []);
  useCanvasAppManifest();

  const drawings = useLiveQuery(
    () => canvasDb.drawings.where("ownerId").equals(ownerId).filter((d) => !d.pendingPurge).toArray(),
    [ownerId],
    [] as LocalDrawing[],
  );
  const guestCount = useLiveQuery(() => (cloudSession() ? countGuestDrawings() : Promise.resolve(0)), [ownerId], 0);

  const trashCount = drawings.filter((d) => d.deletedAt).length;
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return drawings
      .filter((d) => (tab === "trash" ? !!d.deletedAt : !d.deletedAt))
      .filter((d) => !q || d.title.toLowerCase().includes(q) || d.searchText.toLowerCase().includes(q))
      .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  }, [drawings, query, tab]);

  const create = async () => navigate(canvasConfig.routes.editor(await createDrawing()));

  const importFile = async (file: File) => {
    try {
      const { loadFromBlob } = await import("@excalidraw/excalidraw");
      const scene = await loadFromBlob(file, null, null);
      const id = await createDrawing({
        title: file.name.replace(/\.(lifedraw|excalidraw|json|png|svg)$/i, "") || "Imported canvas",
        elements: scene.elements as unknown as Parameters<typeof createDrawing>[0] extends infer P
          ? P extends { elements?: infer E }
            ? E
            : never
          : never,
        appState: scene.appState as unknown as Record<string, unknown>,
        files: Object.values(scene.files ?? {}),
      });
      navigate(canvasConfig.routes.editor(id));
    } catch {
      setNotice("That file isn't a LIFEDraw drawing (.lifedraw, .json, or a PNG/SVG exported with the scene).");
    }
  };

  const exportFile = async (drawing: LocalDrawing) => {
    const loaded = await loadDrawing(drawing.id);
    if (!loaded) return;
    const { serializeAsJSON } = await import("@excalidraw/excalidraw");
    const files = Object.fromEntries(loaded.files.map((f) => [f.id, { id: f.id, mimeType: f.mimeType, dataURL: f.dataURL, created: f.created }]));
    const json = serializeAsJSON(
      loaded.scene.elements as unknown as Parameters<typeof serializeAsJSON>[0],
      loaded.scene.appState as Parameters<typeof serializeAsJSON>[1],
      files as unknown as Parameters<typeof serializeAsJSON>[2],
      "local",
    );
    const url = URL.createObjectURL(new Blob([json], { type: "application/vnd.excalidraw+json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${drawing.title.replace(/[\\/:*?"<>|]+/g, "-")}.lifedraw`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="lc-page">
      <header className="lc-page-header">
        <div>
          <h1 className="lc-page-title">LIFEDraw</h1>
          <p className="lc-muted">
            {drawings.length - trashCount === 0
              ? "Sketch, diagram and think on an infinite LIFEDraw whiteboard."
              : `${drawings.length - trashCount} board${drawings.length - trashCount === 1 ? "" : "s"}`}
          </p>
        </div>
        <div className="lc-page-actions">
          <SyncBadge pending={drawings.some((d) => d.dirty || d.metaDirty)} />
          <InstallAppButton />
          <button type="button" className="lc-button" onClick={() => fileInput.current?.click()}>
            <Upload size={16} /> Import
          </button>
          <button type="button" className="lc-button lc-button-primary" onClick={() => void create()}>
            <Plus size={16} /> New canvas
          </button>
          <input
            ref={fileInput}
            type="file"
            hidden
            accept=".lifedraw,.excalidraw,.json,.png,.svg,application/json,image/png,image/svg+xml"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void importFile(file);
            }}
          />
        </div>
      </header>

      {guestCount > 0 && (
        <div className="lc-banner">
          <span>
            {guestCount} canvas{guestCount === 1 ? "" : "es"} from guest mode {guestCount === 1 ? "is" : "are"} on this device.
          </span>
          <button type="button" className="lc-button" onClick={() => void adoptGuestDrawings().then((n) => setNotice(`Moved ${n} to your account.`))}>
            Move to my account
          </button>
        </div>
      )}
      {notice && (
        <div className="lc-banner" role="status">
          <span>{notice}</span>
          <button type="button" className="lc-text-button" onClick={() => setNotice(null)}>
            Dismiss
          </button>
        </div>
      )}

      <div className="lc-toolbar">
        <div className="lc-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "all"} className="lc-tab" onClick={() => setTab("all")}>
            All
          </button>
          <button type="button" role="tab" aria-selected={tab === "trash"} className="lc-tab" onClick={() => setTab("trash")}>
            Trash{trashCount ? ` · ${trashCount}` : ""}
          </button>
        </div>
        <label className="lc-search">
          <Search size={16} aria-hidden />
          <input type="search" placeholder="Search titles and text in canvases" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>

      {visible.length === 0 ? (
        <div className="lc-empty">
          <Shapes size={36} strokeWidth={1.5} aria-hidden />
          {query ? (
            <p className="lc-muted">No canvases match "{query}".</p>
          ) : tab === "trash" ? (
            <p className="lc-muted">Trash is empty.</p>
          ) : (
            <>
              <h2>No canvases yet</h2>
              <p className="lc-muted">Diagrams, mind maps, wireframes, quick sketches. Everything saves as you draw.</p>
              <button type="button" className="lc-button lc-button-primary" onClick={() => void create()}>
                <Plus size={16} /> New canvas
              </button>
            </>
          )}
        </div>
      ) : (
        <ul className="lc-grid">
          {visible.map((d) => (
            <DrawingCard
              key={d.id}
              drawing={d}
              onOpen={() => navigate(canvasConfig.routes.editor(d.id))}
              onRename={() => setDialog({ kind: "rename", drawing: d })}
              onDuplicate={() => void duplicateDrawing(d.id)}
              onExport={() => void exportFile(d)}
              onTrash={() => void trashDrawing(d.id)}
              onRestore={() => void restoreDrawing(d.id)}
              onPurge={() => setDialog({ kind: "purge", drawing: d })}
            />
          ))}
        </ul>
      )}

      {dialog?.kind === "rename" && (
        <PromptDialog
          title="Rename canvas"
          label="Name"
          initialValue={dialog.drawing.title}
          onConfirm={(value) => void renameDrawing(dialog.drawing.id, value)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === "purge" && (
        <ConfirmDialog
          title="Delete forever?"
          message={`"${dialog.drawing.title}" and its share links will be deleted on every device. This can't be undone.`}
          confirmLabel="Delete forever"
          danger
          onConfirm={() => void purgeDrawing(dialog.drawing.id)}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}

interface CardProps {
  drawing: LocalDrawing;
  onOpen: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onExport: () => void;
  onTrash: () => void;
  onRestore: () => void;
  onPurge: () => void;
}

function DrawingCard({ drawing, onOpen, onRename, onDuplicate, onExport, onTrash, onRestore, onPurge }: CardProps) {
  const thumb = useObjectUrl(drawing.thumbnail);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const trashed = !!drawing.deletedAt;
  const unsynced = !!cloudSession() && !!(drawing.dirty || drawing.metaDirty);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  const item = (label: string, icon: React.ReactNode, action: () => void, danger = false) => (
    <button
      type="button"
      role="menuitem"
      className={`lc-menu-item${danger ? " lc-menu-item-danger" : ""}`}
      onClick={() => {
        setMenuOpen(false);
        action();
      }}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <li className="lc-card">
      <button type="button" className="lc-card-preview" onClick={trashed ? undefined : onOpen} disabled={trashed} aria-label={`Open ${drawing.title}`}>
        {thumb ? (
          <img src={thumb} alt="" loading="lazy" />
        ) : (
          <span className="lc-card-placeholder">
            <Shapes size={28} strokeWidth={1.25} aria-hidden />
            {drawing.elementCount === 0 && <span>Empty</span>}
          </span>
        )}
      </button>
      <div className="lc-card-meta">
        <div className="lc-card-text">
          <span className="lc-card-title" title={drawing.title}>
            {drawing.title}
          </span>
          <span className="lc-card-sub">
            {trashed ? `Trashed ${relativeTime(drawing.deletedAt!)}` : `Edited ${relativeTime(drawing.updatedAt)}`}
            {unsynced && " · not synced yet"}
          </span>
        </div>
        <div className="lc-menu" ref={menuRef}>
          <button
            type="button"
            className="lc-icon-button"
            aria-label="More actions"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <Ellipsis size={18} />
          </button>
          {menuOpen && (
            <div className="lc-menu-popover" role="menu">
              {trashed ? (
                <>
                  {item("Restore", <RotateCcw size={16} />, onRestore)}
                  {item("Delete forever", <Trash2 size={16} />, onPurge, true)}
                </>
              ) : (
                <>
                  {item("Rename", <Pencil size={16} />, onRename)}
                  {item("Duplicate", <Copy size={16} />, onDuplicate)}
                  {item("Export .lifedraw", <Download size={16} />, onExport)}
                  {item("Move to trash", <Trash2 size={16} />, onTrash, true)}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
