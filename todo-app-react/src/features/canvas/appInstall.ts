/**
 * "LIFE Canvas" as its own installable app (Dock / Start menu / desktop icon).
 *
 * It is a second PWA on the same origin, scoped to /canvas, with its own
 * manifest (public/canvas.webmanifest). Same origin means same login and the
 * same Cloudflare sync: nothing else to deploy.
 *
 * While a canvas page is open, it points <link rel="manifest"> at the canvas
 * manifest, so the browser offers "Install LIFE Canvas" instead of the main
 * LIFE app. The original link is restored when the page closes.
 */
import { useEffect, useState, useSyncExternalStore } from "react";

export const CANVAS_MANIFEST_URL = "/canvas.webmanifest";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    notify();
  });
}

let manifestUsers = 0;
let originalHref: string | null = null;

/** Use on every canvas page (list, editor, quick sketch). */
export function useCanvasAppManifest(): void {
  useEffect(() => {
    let link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "manifest";
      document.head.appendChild(link);
    }
    manifestUsers++;
    if (manifestUsers === 1) {
      originalHref = link.getAttribute("href");
      link.setAttribute("href", CANVAS_MANIFEST_URL);
    }
    return () => {
      manifestUsers--;
      if (manifestUsers === 0 && originalHref !== null) {
        document.querySelector<HTMLLinkElement>('link[rel="manifest"]')?.setAttribute("href", originalHref);
      }
    };
  }, []);
}

/** True when running as the installed Canvas app (no browser chrome). */
export function isStandaloneApp(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: window-controls-overlay)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export type InstallMethod =
  | { kind: "prompt"; install: () => Promise<boolean> }
  | { kind: "instructions"; text: string }
  | { kind: "installed" }
  | { kind: "unsupported" };

function describe(): InstallMethod {
  if (isStandaloneApp()) return { kind: "installed" };
  if (deferredPrompt) {
    const evt = deferredPrompt;
    return {
      kind: "prompt",
      install: async () => {
        await evt.prompt();
        const { outcome } = await evt.userChoice;
        deferredPrompt = null;
        notify();
        return outcome === "accepted";
      },
    };
  }
  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (ua.includes("Mac") && "ontouchend" in document);
  const isSafari = /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(ua);
  if (isIOS) return { kind: "instructions", text: "Tap Share, then “Add to Home Screen”." };
  if (isSafari) return { kind: "instructions", text: "In Safari, choose File → Add to Dock." };
  if (/firefox/i.test(ua)) return { kind: "unsupported" };
  // Chromium that has not fired the prompt yet (or already installed in another profile).
  return { kind: "instructions", text: "Use the install icon in the address bar, or the browser menu → “Install LIFE Canvas”." };
}

export function useInstallMethod(): InstallMethod {
  // Re-render when the prompt becomes available or is used.
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => deferredPrompt,
    () => null,
  );
  const [standalone, setStandalone] = useState(isStandaloneApp);
  useEffect(() => {
    const mq = window.matchMedia("(display-mode: standalone)");
    const onChange = () => setStandalone(isStandaloneApp());
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return standalone ? { kind: "installed" } : describe();
}
