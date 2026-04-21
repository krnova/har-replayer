import { useState } from "react";
import { useStore } from "../store";
import { replayRequest, toCurl, toPython, statusColor } from "../utils/api";
import "./RequestDetail.css";

export default function RequestDetail() {
  const entries = useStore((s) => s.entries);
  const selectedIndex = useStore((s) => s.selectedIndex);
  const responses = useStore((s) => s.responses);
  const loading = useStore((s) => s.loading);
  const setLoading = useStore((s) => s.setLoading);
  const setResponse = useStore((s) => s.setResponse);
  const buildHeaders = useStore((s) => s.buildHeaders);

  const [tab, setTab] = useState("response");
  const [copied, setCopied] = useState(null);

  if (selectedIndex === null || !entries[selectedIndex]) {
    return (
      <div className="detail-empty">
        <span>← Select a request</span>
      </div>
    );
  }

  const entry = entries[selectedIndex];
  const resp = responses[selectedIndex];
  const isLoading = loading.has(selectedIndex);
  const headers = buildHeaders(entry);

  const replay = async () => {
    setLoading(selectedIndex, true);
    try {
      const result = await replayRequest(entry, headers);
      setResponse(selectedIndex, result);
      setTab("response");
    } finally {
      setLoading(selectedIndex, false);
    }
  };

  const copy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  };

  const reqBody = entry.request.postData?.text;

  return (
    <div className="detail-wrap">
      {/* Header bar */}
      <div className="detail-header">
        <span className={`method-badge-lg m-${entry.request.method.toLowerCase()}`}>
          {entry.request.method}
        </span>
        <span className="detail-url">{entry.request.url}</span>
        <button
          className={`replay-btn ${isLoading ? "loading" : ""}`}
          onClick={replay}
          disabled={isLoading}
        >
          {isLoading ? "Replaying…" : "▶ Replay"}
        </button>
      </div>

      {/* Tabs */}
      <div className="detail-tabs">
        {["response", "curl", "python", "req-headers", "req-body"].map((t) => (
          <button
            key={t}
            className={`dtab ${tab === t ? "active" : ""}`}
            onClick={() => setTab(t)}
          >
            {t === "req-headers" ? "headers" : t === "req-body" ? "body" : t}
            {t === "response" && resp && (
              <span className="tab-badge" style={{ color: statusColor(resp.status) }}>
                {resp.status}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="detail-content">
        {tab === "response" && (
          <ResponseView resp={resp} isLoading={isLoading} copy={copy} copied={copied} />
        )}
        {tab === "curl" && (
          <CodeView code={toCurl(entry, headers)} copy={copy} copied={copied} id="curl" />
        )}
        {tab === "python" && (
          <CodeView code={toPython(entry, headers)} copy={copy} copied={copied} id="python" />
        )}
        {tab === "req-headers" && (
          <CodeView
            code={headers.map((h) => `${h.name}: ${h.value}`).join("\n")}
            copy={copy}
            copied={copied}
            id="req-headers"
          />
        )}
        {tab === "req-body" && (
          reqBody
            ? <CodeView code={tryFormat(reqBody)} copy={copy} copied={copied} id="req-body" />
            : <div className="no-body">No request body</div>
        )}
      </div>
    </div>
  );
}

function ResponseView({ resp, isLoading, copy, copied }) {
  if (isLoading) return <div className="resp-loading"><div className="big-spinner" /></div>;
  if (!resp) return <div className="resp-empty">Hit ▶ Replay to send the request</div>;

  if (resp.error) {
    return (
      <div className="resp-error">
        <span className="err-label">Network Error</span>
        <p>{resp.error}</p>
        <p className="err-note">Check that the server is reachable and the URL is correct.</p>
      </div>
    );
  }

  return (
    <div className="resp-wrap">
      <div className="resp-meta">
        <span className="resp-status" style={{ color: statusColor(resp.status) }}>
          {resp.status} {resp.statusText}
        </span>
        <span className="resp-time">{resp.time}ms</span>
        {resp.redirected && <span className="resp-tag">Redirected → {resp.finalUrl}</span>}
      </div>

      <div className="resp-panels">
        <div className="resp-body-wrap">
          <div className="resp-label">Response Body</div>
          <CodeView
            code={resp.body || "(empty)"}
            copy={copy}
            copied={copied}
            id="resp-body"
          />
        </div>
        <div className="resp-headers-wrap">
          <div className="resp-label">Response Headers</div>
          <CodeView
            code={Object.entries(resp.headers || {}).map(([k, v]) => `${k}: ${v}`).join("\n")}
            copy={copy}
            copied={copied}
            id="resp-hdrs"
          />
        </div>
      </div>
    </div>
  );
}

function CodeView({ code, copy, copied, id }) {
  return (
    <div className="code-view">
      <button
        className={`copy-btn ${copied === id ? "done" : ""}`}
        onClick={() => copy(code, id)}
      >
        {copied === id ? "✓" : "copy"}
      </button>
      <pre>{code}</pre>
    </div>
  );
}

function tryFormat(text) {
  try { return JSON.stringify(JSON.parse(text), null, 2); } catch { return text; }
}
