import { useState } from "react";
import { useStore } from "../store";
import { replayBatch, statusColor } from "../utils/api";
import "./BatchRunner.css";

export default function BatchRunner({ onClose }) {
  const entries = useStore((s) => s.entries);
  const buildHeaders = useStore((s) => s.buildHeaders);
  const batchResults = useStore((s) => s.batchResults);
  const batchRunning = useStore((s) => s.batchRunning);
  const setBatchResults = useStore((s) => s.setBatchResults);
  const setBatchRunning = useStore((s) => s.setBatchRunning);
  const appendBatchResult = useStore((s) => s.appendBatchResult);

  const [delay, setDelay] = useState(150);
  const [limit, setLimit] = useState(20);

  const run = async () => {
    setBatchResults([]);
    setBatchRunning(true);
    const requests = entries.slice(0, limit).map((e) => ({
      method: e.request.method,
      url: e.request.url,
      headers: buildHeaders(e),
      body: e.request.postData?.text ?? null,
    }));

    try {
      for await (const result of replayBatch(requests, delay)) {
        appendBatchResult(result);
      }
    } finally {
      setBatchRunning(false);
    }
  };

  const passed = batchResults.filter((r) => r.status && r.status < 400).length;
  const failed = batchResults.filter((r) => !r.status || r.status >= 400).length;

  return (
    <div className="batch-overlay" onClick={onClose}>
      <div className="batch-modal" onClick={(e) => e.stopPropagation()}>
        <div className="batch-header">
          <span>Batch Replay</span>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <div className="batch-config">
          <div className="cfg-field">
            <label>Max requests</label>
            <input
              type="number"
              value={limit}
              min={1}
              max={entries.length}
              onChange={(e) => setLimit(Number(e.target.value))}
            />
            <span className="cfg-hint">of {entries.length} total</span>
          </div>
          <div className="cfg-field">
            <label>Delay (ms)</label>
            <input
              type="number"
              value={delay}
              min={0}
              max={5000}
              step={50}
              onChange={(e) => setDelay(Number(e.target.value))}
            />
          </div>
          <button className="run-btn" onClick={run} disabled={batchRunning}>
            {batchRunning ? "Running…" : "▶ Run Batch"}
          </button>
        </div>

        {batchResults.length > 0 && (
          <div className="batch-summary">
            <span className="sum-ok">{passed} ok</span>
            <span className="sum-fail">{failed} fail</span>
            <span className="sum-total">{batchResults.length}/{Math.min(limit, entries.length)} done</span>
            {batchRunning && <div className="inline-spinner" />}
          </div>
        )}

        <div className="batch-results">
          {batchResults.map((r, i) => (
            <div key={i} className="batch-row">
              <span className="br-index">#{r.index + 1}</span>
              <span className={`br-method m-${r.method?.toLowerCase()}`}>{r.method}</span>
              <span className="br-url">{r.url}</span>
              <span className="br-status" style={{ color: statusColor(r.status) }}>
                {r.error ? "ERR" : r.status}
              </span>
              <span className="br-time">{r.time}ms</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
