import { useState } from "react";
import { useStore } from "./store";
import DropZone from "./components/DropZone";
import AuthPanel from "./components/AuthPanel";
import RequestList from "./components/RequestList";
import RequestDetail from "./components/RequestDetail";
import BatchRunner from "./components/BatchRunner";
import "./App.css";

export default function App() {
  const entries = useStore((s) => s.entries);
  const selectedIndex = useStore((s) => s.selectedIndex);
  const [showBatch, setShowBatch] = useState(false);

  return (
    <div className="app-shell">
      {/* Topbar */}
      <header className="topbar">
        <div className="logo">
          <span className="logo-hex">⬡</span>
          <span className="logo-text">HAR Replayer</span>
        </div>
        <div className="topbar-right">
          {entries.length > 0 && (
            <button className="batch-open-btn" onClick={() => setShowBatch(true)}>
              ⚡ Batch Replay
            </button>
          )}
          <span className="topbar-hint">
            {entries.length > 0
              ? `${entries.length} requests loaded`
              : "Load a .har file to begin"}
          </span>
        </div>
      </header>

      <div className="layout">
        {/* Left sidebar */}
        <aside className="sidebar">
          <DropZone />
          <AuthPanel />
        </aside>

        {/* Middle: request list */}
        <div className="request-pane">
          <RequestList />
        </div>

        {/* Right: detail/response */}
        <div className="detail-pane">
          <RequestDetail />
        </div>
      </div>

      {showBatch && <BatchRunner onClose={() => setShowBatch(false)} />}
    </div>
  );
}
