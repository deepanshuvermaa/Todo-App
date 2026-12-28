import { useState } from "react";
import { useInstallMethod } from "../appInstall";
import { Dialog } from "./Dialog";

/** "Install app": one-click on Chrome/Edge, instructions elsewhere. */
export function InstallAppButton() {
  const method = useInstallMethod();
  const [help, setHelp] = useState<string | null>(null);

  if (method.kind === "installed" || method.kind === "unsupported") return null;

  return (
    <>
      <button
        type="button"
        className="life-text-btn"
        title="Install LIFE on your Dock, Start menu or desktop"
        onClick={() => {
          if (method.kind === "prompt") void method.install();
          else setHelp(method.text);
        }}
      >
        Install app
      </button>
      {help && (
        <Dialog title="Install LIFE" onClose={() => setHelp(null)}>
          <p className="lc-dialog-text">{help}</p>
          <p className="lc-dialog-text" style={{ marginTop: 10 }}>
            Opens LIFE as a dedicated desktop or home-screen app, works offline, and syncs across your workspace.
          </p>
        </Dialog>
      )}
    </>
  );
}
