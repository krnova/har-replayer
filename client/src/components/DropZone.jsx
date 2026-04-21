import { useCallback, useState } from "react";
import { useStore } from "../store";
import "./DropZone.css";

export default function DropZone() {
  const setHAR = useStore((s) => s.setHAR);
  const entries = useStore((s) => s.entries);
  const filename = useStore((s) => s.filename);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState("");

  const parse = (text, name) => {
    try {
      const har = JSON.parse(text);
      const e = har?.log?.entries;
      if (!Array.isArray(e)) throw new Error("No entries found");
      setHAR(e, name);
      setError("");
    } catch (err) {
      setError(`Parse error: ${err.message}`);
    }
  };

  const onFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = (ev) => parse(ev.target.result, f.name);
    r.readAsText(f);
  };

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDrag(false);
    const f = e.dataTransfer.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = (ev) => parse(ev.target.result, f.name);
    r.readAsText(f);
  }, []);

  return (
    <div className="dropzone-panel">
      <div className="panel-title">
        <span className={`dot ${entries.length ? "active" : ""}`} />
        HAR File
        {entries.length > 0 && (
          <span className="entry-count">{entries.length} requests</span>
        )}
      </div>

      <label
        className={`drop-target ${drag ? "dragging" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
      >
        <div className="drop-icon">⬡</div>
        {filename ? (
          <>
            <p className="drop-filename">{filename}</p>
            <p className="drop-hint">Drop new file to replace</p>
          </>
        ) : (
          <>
            <p className="drop-main">Drop .har file here</p>
            <p className="drop-hint">or click to browse</p>
          </>
        )}
        <input type="file" accept=".har,application/json" style={{ display: "none" }} onChange={onFile} />
      </label>

      {error && <p className="drop-error">{error}</p>}
    </div>
  );
}
