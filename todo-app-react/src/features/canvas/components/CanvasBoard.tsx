import "../setupAssets";
import "@excalidraw/excalidraw/index.css";
import "../canvas.css";

import {
  CaptureUpdateAction,
  DiagramToCodePlugin,
  Excalidraw,
  MainMenu,
  THEME,
  TTDDialog,
  TTDDialogTrigger,
  WelcomeScreen,
  exportToBlob,
  getSceneVersion,
  reconcileElements,
  useHandleLibrary,
} from "@excalidraw/excalidraw";
import type { RemoteExcalidrawElement } from "@excalidraw/excalidraw/data/reconcile";
import type { ExcalidrawElement, OrderedExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type {
  AppState,
  BinaryFileData,
  BinaryFiles,
  Collaborator,
  ExcalidrawImperativeAPI,
  ExcalidrawInitialDataState,
  GenerateDiagramToCode,
  SocketId,
} from "@excalidraw/excalidraw/types";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { canvasApi } from "../api";
import { CollabClient, type CollabStatus, type RoomPeer } from "../collab";
import { useDarkMode } from "../hooks";
import { useCanvasKeyboardFlag } from "../keyboard";
import { canvasLibraryAdapter } from "../library";
import { diffElements, type SyncElement } from "../shared/merge";
import { SHARED_APP_STATE_KEYS, extractFileIds, pickKeys } from "../shared/sceneInfo";
import { blobToDataURL, type FileLike } from "../sync";

/** Where a board's content comes from and goes to (owner editor or share link). */
export interface BoardSource {
  readOnly: boolean;
  initial: { elements: readonly SyncElement[]; appState: Record<string, unknown>; files: readonly FileLike[] };
  /** Persist the scene (called ~0.5 s after the last change). */
  save?(elements: readonly SyncElement[], appState: AppState, files: BinaryFiles): void;
  fetchFiles(ids: string[]): Promise<FileLike[]>;
  /** Upload images right away during live sessions; returns ids uploaded now. */
  uploadFiles?(elements: readonly SyncElement[], files: BinaryFiles): Promise<string[]>;
  collabEndpoint?: () => { url: string; protocols: string[] } | null;
  autoStartCollab?: boolean;
  /** Remote changes arriving outside a live session (other devices, polling). */
  subscribeRemote?(apply: (elements: SyncElement[], appState?: Record<string, unknown>) => void): () => void;
  saveThumbnail?(blob: Blob): void;
  aiEnabled: boolean;
  libraryReturnUrl?: string;
}

export interface BoardControls {
  api: ExcalidrawImperativeAPI | null;
  collabStatus: CollabStatus;
  peers: RoomPeer[];
  startCollab(): void;
  stopCollab(): void;
}

interface Props {
  source: BoardSource;
  /** Used as the export file name. */
  name: string;
  menuItems?: (controls: BoardControls) => ReactNode;
  topRight?: (controls: BoardControls, isMobile: boolean) => ReactNode;
  overlay?: (controls: BoardControls) => ReactNode;
  welcomeHeading?: string;
}

const SAVE_DELAY_MS = 500;
const THUMBNAIL_DELAY_MS = 4000;
const BROADCAST_DELAY_MS = 60;

const toBinary = (f: FileLike): BinaryFileData =>
  ({ id: f.id, mimeType: f.mimeType, dataURL: f.dataURL, created: f.created }) as BinaryFileData;

export function CanvasBoard({ source, name, menuItems, topRight, overlay, welcomeHeading }: Props) {
  const dark = useDarkMode();
  useCanvasKeyboardFlag();

  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null);
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  apiRef.current = api;
  const sourceRef = useRef(source);
  sourceRef.current = source;

  const [collabStatus, setCollabStatus] = useState<CollabStatus>("off");
  const [peers, setPeers] = useState<RoomPeer[]>([]);
  const collabRef = useRef<CollabClient | null>(null);
  const collaborators = useRef(new Map<SocketId, Collaborator>());
  /** id → last version sent to or received from the room (prevents echo). */
  const broadcasted = useRef(new Map<string, number>());
  const lastSaved = useRef({ version: getSceneVersion(source.initial.elements as unknown as ExcalidrawElement[]), shared: "" });
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const thumbTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const broadcastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const loadingFiles = useRef(new Set<string>());

  useHandleLibrary({ excalidrawAPI: api, adapter: canvasLibraryAdapter });

  const initialData = useMemo<ExcalidrawInitialDataState>(
    () => ({
      elements: source.initial.elements as unknown as ExcalidrawElement[],
      appState: source.initial.appState as Partial<AppState>,
      files: Object.fromEntries(source.initial.files.map((f) => [f.id, toBinary(f)])) as BinaryFiles,
      scrollToContent: source.initial.appState.scrollX === undefined,
    }),
    // Initial data is read once; later changes arrive through updateScene.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    for (const el of source.initial.elements) broadcasted.current.set(el.id, el.version);
    lastSaved.current.shared = JSON.stringify(pickKeys(source.initial.appState, SHARED_APP_STATE_KEYS));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Images ───────────────────────────────────────────────────────────────
  const loadFiles = useCallback(async (elements: readonly SyncElement[], force = false) => {
    const a = apiRef.current;
    if (!a) return;
    const have = a.getFiles();
    const ids = extractFileIds(elements).filter((id) => (force || !have[id]) && !loadingFiles.current.has(id));
    if (!ids.length) return;
    ids.forEach((id) => loadingFiles.current.add(id));
    try {
      const got = await sourceRef.current.fetchFiles(ids);
      if (got.length) a.addFiles(got.map(toBinary));
    } finally {
      ids.forEach((id) => loadingFiles.current.delete(id));
    }
  }, []);

  useEffect(() => {
    if (api) void loadFiles(source.initial.elements);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api]);

  // ── Remote changes ───────────────────────────────────────────────────────
  const applyRemote = useCallback(
    (remote: SyncElement[], appState?: Record<string, unknown>) => {
      const a = apiRef.current;
      if (!a || !remote.length) return;
      const reconciled = reconcileElements(
        a.getSceneElementsIncludingDeleted(),
        remote as unknown as RemoteExcalidrawElement[],
        a.getAppState(),
      );
      const byId = new Map(reconciled.map((el) => [el.id, el]));
      for (const r of remote) {
        const el = byId.get(r.id);
        if (el) broadcasted.current.set(el.id, el.version);
      }
      const shared = appState ? (pickKeys(appState, SHARED_APP_STATE_KEYS) as Partial<AppState>) : undefined;
      a.updateScene({
        elements: reconciled,
        ...(shared && Object.keys(shared).length ? { appState: shared as AppState } : {}),
        captureUpdate: CaptureUpdateAction.NEVER,
      });
      void loadFiles(reconciled as unknown as SyncElement[]);
    },
    [loadFiles],
  );

  useEffect(() => {
    if (!api || !source.subscribeRemote) return;
    return source.subscribeRemote(applyRemote);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, applyRemote]);

  // ── Live collaboration ───────────────────────────────────────────────────
  const pushCollaborators = useCallback(() => {
    apiRef.current?.updateScene({ collaborators: new Map(collaborators.current) });
  }, []);

  const upsertCollaborator = useCallback(
    (sid: string, patch: Partial<Collaborator>) => {
      const key = sid as SocketId;
      const prev = collaborators.current.get(key) ?? { socketId: key, id: sid };
      collaborators.current.set(key, { ...prev, ...patch });
      pushCollaborators();
    },
    [pushCollaborators],
  );

  const sendWholeScene = useCallback((to?: string) => {
    const a = apiRef.current;
    const client = collabRef.current;
    if (!a || !client) return;
    const all = a.getSceneElementsIncludingDeleted() as unknown as SyncElement[];
    for (const el of all) broadcasted.current.set(el.id, el.version);
    client.sendElements(all, to);
  }, []);

  const startCollab = useCallback(() => {
    const endpoint = sourceRef.current.collabEndpoint;
    if (!endpoint) {
      setCollabStatus("unavailable");
      return;
    }
    if (collabRef.current) return;
    const client = new CollabClient(endpoint, {
      onStatus: (s) => {
        setCollabStatus(s);
        if (s !== "connected" && collaborators.current.size) {
          collaborators.current.clear();
          setPeers([]);
          pushCollaborators();
        }
        if (s === "off" || s === "unavailable") collabRef.current = null;
      },
      onWelcome: (_you, list) => {
        collaborators.current.clear();
        for (const p of list) collaborators.current.set(p.sid as SocketId, { socketId: p.sid as SocketId, id: p.sid, username: p.name, color: p.color });
        setPeers(list);
        pushCollaborators();
        // Share anything this side has that the others may not (e.g. edits made offline).
        sendWholeScene();
      },
      onJoin: (peer) => {
        setPeers((prev) => [...prev.filter((p) => p.sid !== peer.sid), peer]);
        upsertCollaborator(peer.sid, { username: peer.name, color: peer.color });
        sendWholeScene(peer.sid);
      },
      onLeave: (sid) => {
        setPeers((prev) => prev.filter((p) => p.sid !== sid));
        collaborators.current.delete(sid as SocketId);
        pushCollaborators();
      },
      onElements: (els) => applyRemote(els),
      onPointer: (from, pointer, button, selected) =>
        upsertCollaborator(from, { pointer, button, selectedElementIds: selected ?? {} }),
      onIdle: (from, state) => upsertCollaborator(from, { userState: state as Collaborator["userState"] }),
      onFiles: (ids) => {
        const a = apiRef.current;
        if (!a) return;
        const missing = ids.filter((id) => !a.getFiles()[id]);
        if (missing.length) void sourceRef.current.fetchFiles(missing).then((got) => got.length && a.addFiles(got.map(toBinary)));
      },
    });
    collabRef.current = client;
    client.connect();
  }, [applyRemote, pushCollaborators, sendWholeScene, upsertCollaborator]);

  const stopCollab = useCallback(() => {
    collabRef.current?.disconnect();
    collabRef.current = null;
  }, []);

  useEffect(() => {
    if (api && source.autoStartCollab) startCollab();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api]);
  useEffect(() => () => collabRef.current?.disconnect(), []);

  // ── Saving ───────────────────────────────────────────────────────────────
  const saveNow = useCallback(() => {
    clearTimeout(saveTimer.current);
    saveTimer.current = undefined;
    const a = apiRef.current;
    if (!a || sourceRef.current.readOnly) return;
    sourceRef.current.save?.(a.getSceneElementsIncludingDeleted() as unknown as SyncElement[], a.getAppState(), a.getFiles());
  }, []);

  const makeThumbnail = useCallback(async () => {
    const a = apiRef.current;
    const save = sourceRef.current.saveThumbnail;
    if (!a || !save) return;
    const elements = a.getSceneElements();
    if (!elements.length) return;
    try {
      const blob = await exportToBlob({
        elements,
        appState: { ...a.getAppState(), exportBackground: true, exportWithDarkMode: false },
        files: a.getFiles(),
        mimeType: "image/webp",
        quality: 0.8,
        maxWidthOrHeight: 480,
      });
      save(blob);
    } catch (err) {
      console.warn("[canvas] thumbnail failed", err);
    }
  }, []);

  const broadcastChanges = useCallback(() => {
    broadcastTimer.current = undefined;
    const a = apiRef.current;
    const client = collabRef.current;
    if (!a || !client?.connected) return;
    const all = a.getSceneElementsIncludingDeleted() as unknown as SyncElement[];
    const changed = diffElements(broadcasted.current, all);
    if (changed.length) {
      for (const el of changed) broadcasted.current.set(el.id, el.version);
      client.sendElements(changed);
    }
    const upload = sourceRef.current.uploadFiles;
    if (upload && extractFileIds(changed).length) {
      void upload(all, a.getFiles())
        .then((ids) => client.sendFiles(ids))
        .catch(() => {});
    }
  }, []);

  const onChange = useCallback(
    (elements: readonly OrderedExcalidrawElement[], appState: AppState) => {
      if (sourceRef.current.readOnly) return;
      if (collabRef.current?.connected && !broadcastTimer.current) {
        broadcastTimer.current = setTimeout(broadcastChanges, BROADCAST_DELAY_MS);
      }
      const version = getSceneVersion(elements);
      const shared = JSON.stringify(pickKeys(appState as unknown as Record<string, unknown>, SHARED_APP_STATE_KEYS));
      if (version === lastSaved.current.version && shared === lastSaved.current.shared) return;
      lastSaved.current = { version, shared };
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(saveNow, SAVE_DELAY_MS);
      if (sourceRef.current.saveThumbnail) {
        clearTimeout(thumbTimer.current);
        thumbTimer.current = setTimeout(() => void makeThumbnail(), THUMBNAIL_DELAY_MS);
      }
    },
    [broadcastChanges, makeThumbnail, saveNow],
  );

  // Save anything pending when leaving the page or hiding the tab.
  useEffect(() => {
    const flush = () => {
      if (saveTimer.current) saveNow();
      if (thumbTimer.current) {
        clearTimeout(thumbTimer.current);
        thumbTimer.current = undefined;
        void makeThumbnail();
      }
    };
    const onVisibility = () => document.visibilityState === "hidden" && flush();
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibility);
      flush();
      clearTimeout(broadcastTimer.current);
    };
  }, [makeThumbnail, saveNow]);

  const onPointerUpdate = useCallback(
    (payload: { pointer: { x: number; y: number; tool: "pointer" | "laser" }; button: "up" | "down" }) => {
      const client = collabRef.current;
      if (!client?.connected) return;
      const selected = apiRef.current?.getAppState().selectedElementIds as Record<string, true> | undefined;
      client.sendPointer(payload.pointer, payload.button, selected);
    },
    [],
  );

  // ── AI tools ─────────────────────────────────────────────────────────────
  const onTextSubmit = useCallback(async (input: string) => {
    try {
      const r = await canvasApi.ai.textToDiagram(input);
      return { generatedResponse: r.mermaid, rateLimit: r.rateLimit, rateLimitRemaining: r.rateLimitRemaining };
    } catch (err) {
      return { error: err instanceof Error ? err : new Error(String(err)) };
    }
  }, []);

  const generateCode = useCallback<GenerateDiagramToCode>(async ({ frame, children }) => {
    const a = apiRef.current;
    if (!a) throw new Error("Editor is not ready");
    const appState = a.getAppState();
    const blob = await exportToBlob({
      elements: children,
      appState: { ...appState, exportBackground: true, exportWithDarkMode: false },
      exportingFrame: frame,
      files: a.getFiles(),
      mimeType: "image/jpeg",
    });
    const texts = children
      .filter((el) => el.type === "text")
      .map((el) => (el as unknown as { text: string }).text)
      .join("\n");
    const { html } = await canvasApi.ai.diagramToCode({
      image: await blobToDataURL(blob),
      texts,
      theme: appState.theme === "dark" ? "dark" : "light",
    });
    return { html };
  }, []);

  const controls: BoardControls = { api, collabStatus, peers, startCollab, stopCollab };
  const readOnly = source.readOnly;

  return (
    <div className="life-canvas-board">
      <Excalidraw
        excalidrawAPI={setApi}
        initialData={initialData}
        onChange={onChange}
        onPointerUpdate={onPointerUpdate}
        isCollaborating={collabStatus === "connected"}
        theme={dark ? THEME.DARK : THEME.LIGHT}
        name={name}
        viewModeEnabled={readOnly}
        handleKeyboardGlobally
        autoFocus
        aiEnabled={source.aiEnabled && !readOnly}
        validateEmbeddable
        libraryReturnUrl={source.libraryReturnUrl}
        UIOptions={{
          canvasActions: {
            toggleTheme: false,
            saveToActiveFile: false,
            loadScene: !readOnly,
            clearCanvas: !readOnly,
          },
        }}
        renderTopRightUI={(isMobile) => <>{topRight?.(controls, isMobile)}</>}
      >
        <MainMenu>
          {menuItems?.(controls)}
          {!readOnly && <MainMenu.DefaultItems.LoadScene />}
          <MainMenu.DefaultItems.Export />
          <MainMenu.DefaultItems.SaveAsImage />
          <MainMenu.DefaultItems.SearchMenu />
          <MainMenu.DefaultItems.CommandPalette />
          <MainMenu.DefaultItems.Help />
          {!readOnly && <MainMenu.DefaultItems.ClearCanvas />}
          <MainMenu.Separator />
          <MainMenu.DefaultItems.ChangeCanvasBackground />
        </MainMenu>

        {!readOnly && (
          <WelcomeScreen>
            <WelcomeScreen.Hints.MenuHint />
            <WelcomeScreen.Hints.ToolbarHint />
            <WelcomeScreen.Hints.HelpHint />
            <WelcomeScreen.Center>
              <WelcomeScreen.Center.Logo>
                <span className="lc-welcome-logo">LIFE Canvas</span>
              </WelcomeScreen.Center.Logo>
              <WelcomeScreen.Center.Heading>{welcomeHeading ?? "Draw anything. It saves as you go."}</WelcomeScreen.Center.Heading>
              <WelcomeScreen.Center.Menu>
                <WelcomeScreen.Center.MenuItemLoadScene />
                <WelcomeScreen.Center.MenuItemHelp />
              </WelcomeScreen.Center.Menu>
            </WelcomeScreen.Center>
          </WelcomeScreen>
        )}

        {source.aiEnabled && !readOnly && (
          <>
            <TTDDialogTrigger />
            <TTDDialog onTextSubmit={onTextSubmit} />
            <DiagramToCodePlugin generate={generateCode} />
          </>
        )}
      </Excalidraw>
      {overlay?.(controls)}
    </div>
  );
}
