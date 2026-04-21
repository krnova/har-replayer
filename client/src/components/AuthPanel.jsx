import { useState } from "react";
import { useStore } from "../store";
import "./AuthPanel.css";

const TABS = ["bearer", "basic", "apikey", "none"];

export default function AuthPanel() {
  const auth = useStore((s) => s.auth);
  const setAuth = useStore((s) => s.setAuth);
  const resetAuth = useStore((s) => s.resetAuth);

  const setCustomHeader = (i, field, val) => {
    const arr = [...auth.customHeaders];
    arr[i] = { ...arr[i], [field]: val };
    setAuth({ customHeaders: arr });
  };

  return (
    <div className="auth-panel">
      <div className="panel-title">
        <span className="dot active" />
        Auth Override
        <button className="reset-btn" onClick={resetAuth}>reset</button>
      </div>

      <div className="auth-tabs">
        {TABS.map((t) => (
          <button
            key={t}
            className={`auth-tab ${auth.type === t ? "active" : ""}`}
            onClick={() => setAuth({ type: t })}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="auth-body">
        {auth.type === "bearer" && (
          <Field label="Token">
            <input
              placeholder="eyJhbGci..."
              value={auth.bearer}
              onChange={(e) => setAuth({ bearer: e.target.value })}
            />
          </Field>
        )}

        {auth.type === "basic" && (
          <>
            <Field label="Username">
              <input value={auth.basicUser} onChange={(e) => setAuth({ basicUser: e.target.value })} />
            </Field>
            <Field label="Password">
              <input type="password" value={auth.basicPass} onChange={(e) => setAuth({ basicPass: e.target.value })} />
            </Field>
          </>
        )}

        {auth.type === "apikey" && (
          <>
            <Field label="Header name">
              <input value={auth.apiKeyHeader} onChange={(e) => setAuth({ apiKeyHeader: e.target.value })} />
            </Field>
            <Field label="Value">
              <input value={auth.apiKeyValue} onChange={(e) => setAuth({ apiKeyValue: e.target.value })} />
            </Field>
          </>
        )}

        {auth.type === "none" && (
          <p className="none-note">Using auth from HAR as-is</p>
        )}

        <div className="divider" />

        <div className="toggle-row">
          <Toggle
            on={auth.overrideCookies}
            onClick={() => setAuth({ overrideCookies: !auth.overrideCookies })}
          />
          <span>Override cookies</span>
        </div>

        {auth.overrideCookies && (
          <Field label="Cookie string">
            <textarea
              rows={2}
              placeholder="session=abc; csrf=xyz"
              value={auth.cookies}
              onChange={(e) => setAuth({ cookies: e.target.value })}
            />
          </Field>
        )}

        <div className="divider" />

        <div className="section-label">Custom Headers</div>
        {auth.customHeaders.map((ch, i) => (
          <div key={i} className="header-row">
            <input
              placeholder="Name"
              value={ch.name}
              onChange={(e) => setCustomHeader(i, "name", e.target.value)}
            />
            <input
              placeholder="Value"
              value={ch.value}
              onChange={(e) => setCustomHeader(i, "value", e.target.value)}
            />
            <button
              className="remove-btn"
              onClick={() =>
                setAuth({ customHeaders: auth.customHeaders.filter((_, j) => j !== i) })
              }
            >
              ×
            </button>
          </div>
        ))}
        <button
          className="add-header-btn"
          onClick={() => setAuth({ customHeaders: [...auth.customHeaders, { name: "", value: "" }] })}
        >
          + add header
        </button>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
    </div>
  );
}

function Toggle({ on, onClick }) {
  return (
    <div className={`toggle ${on ? "on" : ""}`} onClick={onClick} />
  );
}
