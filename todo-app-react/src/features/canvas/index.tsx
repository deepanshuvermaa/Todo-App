/**
 * LIFE Canvas: Excalidraw whiteboards inside LIFE.
 * Everything the host app needs is exported from here. See MERGE.md.
 */
import { PenTool } from "lucide-react";
import { lazy } from "react";

// Each page is its own chunk; Excalidraw (~2 MB) only loads when a canvas opens.
export const CanvasListPage = lazy(() => import("./pages/CanvasListPage"));
export const CanvasEditorPage = lazy(() => import("./pages/CanvasEditorPage"));
export const QuickSketchPage = lazy(() => import("./pages/QuickSketchPage"));
export const SharedCanvasPage = lazy(() => import("./pages/SharedCanvasPage"));

/** Routes for inside the signed-in app (guests included). */
export const canvasAppRoutes = [
  { path: "/canvas", element: <CanvasListPage /> },
  { path: "/canvas/quick", element: <QuickSketchPage /> },
  { path: "/canvas/:id", element: <CanvasEditorPage /> },
];

/** Public route for share links: register it OUTSIDE the sign-in gate. */
export const canvasPublicRoutes = [{ path: "/canvas/s/:shareId", element: <SharedCanvasPage /> }];

/** Same shape as the entries in LIFE's side-nav sections. */
export const canvasNavItem = { id: "canvas", label: "LIFEDraw", icon: PenTool, path: "/canvas", count: null };

/** Same shape as the entries in LIFE's voice-command navigation list. */
export const canvasVoiceCommand = {
  keywords: ["lifedraw", "canvas", "whiteboard", "drawing", "draw", "sketch", "diagram"],
  path: "/canvas",
  label: "LIFEDraw",
};

export { configureCanvas, canvasConfig, type CanvasConfig, type CanvasSession } from "./config";
export { clearCanvasLocalData } from "./db";
export { isCanvasEditorActive } from "./keyboard";
export { searchCanvases, type CanvasSearchResult } from "./search";
export { startCanvasSync, syncAll as syncCanvases } from "./sync";
export { InstallAppButton } from "./components/InstallAppButton";
