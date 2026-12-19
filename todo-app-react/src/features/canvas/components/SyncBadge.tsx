import { Cloud, CloudOff, LoaderCircle } from "lucide-react";
import { cloudSession } from "../config";
import { useOnline, useSyncStatus } from "../hooks";

/** Small status pill: where this canvas's changes are right now. */
export function SyncBadge({ pending, compact = false }: { pending: boolean; compact?: boolean }) {
  const status = useSyncStatus();
  const online = useOnline();

  let icon = <Cloud size={14} />;
  let label = "Saved";
  let tone = "ok";
  if (!cloudSession()) {
    icon = <CloudOff size={14} />;
    label = "On this device";
    tone = "muted";
  } else if (!online || status === "offline") {
    icon = <CloudOff size={14} />;
    label = pending ? "Offline · saved here" : "Offline";
    tone = "warn";
  } else if (status === "error") {
    icon = <CloudOff size={14} />;
    label = "Sync failed · retrying";
    tone = "warn";
  } else if (pending || status === "syncing") {
    icon = <LoaderCircle size={14} className="lc-spin" />;
    label = "Saving…";
    tone = "muted";
  }

  return (
    <span className={`lc-sync lc-sync-${tone}`} title={label} aria-live="polite">
      {icon}
      {!compact && <span>{label}</span>}
    </span>
  );
}
