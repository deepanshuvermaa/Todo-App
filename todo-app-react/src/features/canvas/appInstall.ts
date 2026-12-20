/**
 * App installation helpers for LIFE.
 *
 * Keeps the main LIFE web app manifest active on all routes (including Canvas / LIFEDraw)
 * so installing from any browser tab always installs "LIFE" rather than a separate Canvas name.
 */
import { useEffect, useState, useSyncExternalStore } from "react";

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

/** Ensures the document uses LIFE's root PWA manifest rather than overriding it. */
export function useCanvasAppManifest(): void {
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (link && link.getAttribute("href") === "/canvas.webmanifest") {
      link.setAttribute("href", "/manifest.webmanifest");
    }
  }, []);
}

/** True when running as an installed standalone app (no browser chrome). */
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
  return { kind: "instructions", text: "Use the install icon in the address bar, or the browser menu → “Install LIFE”." };
}

export function useInstallMethod(): InstallMethod {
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
