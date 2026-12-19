import { Check, Copy, Eye, LoaderCircle, Pencil, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { canvasApi } from "../api";
import { canvasConfig } from "../config";
import type { ShareDTO, ShareRole } from "../shared/sceneInfo";
import type { BoardControls } from "./CanvasBoard";
import { Dialog } from "./Dialog";

interface Props {
  drawingId: string;
  controls: BoardControls;
  onClose: () => void;
}

const linkFor = (share: ShareDTO) => `${location.origin}${canvasConfig.routes.shared(share.id)}`;

export function ShareDialog({ drawingId, controls, onClose }: Props) {
  const [shares, setShares] = useState<ShareDTO[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<ShareRole | "live" | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setShares((await canvasApi.listShares(drawingId)).shares);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load links");
    }
  }, [drawingId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const create = async (role: ShareRole): Promise<ShareDTO | null> => {
    setBusy(role);
    try {
      const { share } = await canvasApi.createShare(drawingId, role);
      setShares((prev) => [share, ...(prev ?? [])]);
      return share;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create link");
      return null;
    } finally {
      setBusy(null);
    }
  };

  const copy = async (share: ShareDTO) => {
    try {
      await navigator.clipboard.writeText(linkFor(share));
      setCopied(share.id);
      setTimeout(() => setCopied((c) => (c === share.id ? null : c)), 1800);
    } catch {
      window.prompt("Copy this link", linkFor(share));
    }
  };

  const revoke = async (share: ShareDTO) => {
    try {
      await canvasApi.revokeShare(drawingId, share.id);
      setShares((prev) => (prev ?? []).filter((s) => s.id !== share.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not revoke link");
    }
  };

  const startLive = async () => {
    setBusy("live");
    const existing = shares?.find((s) => s.role === "edit") ?? (await create("edit"));
    setBusy(null);
    if (!existing) return;
    controls.startCollab();
    void copy(existing);
  };

  const live = controls.collabStatus === "connected" || controls.collabStatus === "reconnecting" || controls.collabStatus === "connecting";

  return (
    <Dialog title="Share canvas" onClose={onClose} width={480}>
      <section className="lc-share-section">
        <div className="lc-share-heading">
          <Users size={16} />
          <span>Live collaboration</span>
        </div>
        {controls.collabStatus === "unavailable" ? (
          <p className="lc-muted">Live sessions are not enabled on this server yet. Edit links still work: changes sync every few seconds.</p>
        ) : live ? (
          <div className="lc-share-live">
            <span className="lc-live-dot" aria-hidden />
            <span>
              {controls.collabStatus === "connected"
                ? `Live · ${controls.peers.length === 0 ? "waiting for others" : `${controls.peers.length} other${controls.peers.length === 1 ? "" : "s"} here`}`
                : "Connecting…"}
            </span>
            <button type="button" className="lc-button" onClick={controls.stopCollab}>
              Stop
            </button>
          </div>
        ) : (
          <>
            <p className="lc-muted">Draw together in real time. Anyone with the edit link can join, no LIFE account needed.</p>
            <button type="button" className="lc-button lc-button-primary" onClick={startLive} disabled={busy !== null}>
              {busy === "live" ? <LoaderCircle size={16} className="lc-spin" /> : <Users size={16} />}
              Start live session
            </button>
          </>
        )}
      </section>

      <section className="lc-share-section">
        <div className="lc-share-heading">
          <span>Links</span>
        </div>
        <div className="lc-share-actions">
          <button type="button" className="lc-button" onClick={() => void create("view")} disabled={busy !== null}>
            <Eye size={16} /> New view-only link
          </button>
          <button type="button" className="lc-button" onClick={() => void create("edit")} disabled={busy !== null}>
            <Pencil size={16} /> New edit link
          </button>
        </div>
        {error && <p className="lc-error">{error}</p>}
        {shares === null ? (
          <p className="lc-muted">Loading…</p>
        ) : shares.length === 0 ? (
          <p className="lc-muted">No links yet. View-only links show the canvas and update as you draw.</p>
        ) : (
          <ul className="lc-share-list">
            {shares.map((share) => (
              <li key={share.id}>
                <span className={`lc-badge lc-badge-${share.role}`}>{share.role === "edit" ? "Can edit" : "View only"}</span>
                <code className="lc-share-url">{linkFor(share).replace(/^https?:\/\//, "")}</code>
                <button type="button" className="lc-icon-button" onClick={() => void copy(share)} aria-label="Copy link">
                  {copied === share.id ? <Check size={16} /> : <Copy size={16} />}
                </button>
                <button type="button" className="lc-text-button" onClick={() => void revoke(share)}>
                  Revoke
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Dialog>
  );
}
