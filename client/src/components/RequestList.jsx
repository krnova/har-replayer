import { useStore } from "../store";
import { getUrlParts, statusColor } from "../utils/api";
import "./RequestList.css";

const METHOD_CLASS = { GET: "get", POST: "post", PUT: "put", DELETE: "del", PATCH: "patch" };

export default function RequestList() {
  const entries = useStore((s) => s.entries);
  const selectedIndex = useStore((s) => s.selectedIndex);
  const setSelected = useStore((s) => s.setSelected);
  const responses = useStore((s) => s.responses);
  const loading = useStore((s) => s.loading);
  const filter = useStore((s) => s.filter);
  const setFilter = useStore((s) => s.setFilter);

  const filtered = entries
    .map((e, i) => ({ e, i }))
    .filter(({ e }) => {
      if (filter.method !== "ALL" && e.request.method.toUpperCase() !== filter.method) return false;
      if (filter.search && !e.request.url.toLowerCase().includes(filter.search.toLowerCase())) return false;
      return true;
    });

  const methods = ["ALL", ...new Set(entries.map((e) => e.request.method.toUpperCase()))];

  if (entries.length === 0) {
    return (
      <div className="req-empty">
        <div className="empty-icon">⬡</div>
        <p>No HAR loaded</p>
        <span>Drop a .har file in the left panel</span>
      </div>
    );
  }

  return (
    <div className="req-list-wrap">
      <div className="req-toolbar">
        <div className="method-filters">
          {methods.map((m) => (
            <button
              key={m}
              className={`mf-btn ${filter.method === m ? "active" : ""}`}
              onClick={() => setFilter({ method: m })}
            >
              {m}
            </button>
          ))}
        </div>
        <input
          className="search-input"
          placeholder="Filter URLs..."
          value={filter.search}
          onChange={(e) => setFilter({ search: e.target.value })}
        />
        <span className="req-count">{filtered.length}/{entries.length}</span>
      </div>

      <div className="req-list">
        {filtered.map(({ e, i }) => {
          const m = e.request.method.toUpperCase();
          const mClass = METHOD_CLASS[m] || "other";
          const { host, path } = getUrlParts(e.request.url);
          const resp = responses[i];
          const isLoading = loading.has(i);
          const isSelected = selectedIndex === i;

          return (
            <div
              key={i}
              className={`req-row ${isSelected ? "selected" : ""}`}
              onClick={() => setSelected(isSelected ? null : i)}
            >
              <span className={`method-badge ${mClass}`}>{m}</span>
              <span className="req-url">
                <span className="host">{host}</span>
                <span className="path">{path}</span>
              </span>
              <span className="req-meta">
                {isLoading && <span className="spinner" />}
                {!isLoading && resp && (
                  <span className="status-chip" style={{ color: statusColor(resp.status) }}>
                    {resp.status || "ERR"}
                  </span>
                )}
                {!isLoading && resp?.time && (
                  <span className="time-chip">{resp.time}ms</span>
                )}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
