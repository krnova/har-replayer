const express = require("express");
const cors = require("cors");
const fetch = require("node-fetch");
const path = require("path")

const app = express();
const PORT = process.env.PORT || 3001;

const isProd = process.env.NODE_ENV === "production";
app.use(cors({ origin: isProd ? false : "http://localhost:5173" }));
app.use(express.json({ limit: "50mb" }));

if (isProd) {
  const distPath = path.join(__dirname, "../../client/dist");
  app.use(express.static(distPath));
}

// Health check
app.get("/api/health", (_, res) => res.json({ ok: true }));

/**
 * POST /api/replay
 * Body: { method, url, headers: [{name,value}], body?: string }
 * Returns: { status, statusText, headers, body, time }
 */
app.post("/api/replay", async (req, res) => {
  const { method, url, headers: rawHeaders, body } = req.body;

  if (!url || !method) {
    return res.status(400).json({ error: "method and url are required" });
  }

  const headers = {};
  for (const { name, value } of rawHeaders || []) {
    if (!name) continue;
    const lower = name.toLowerCase();
    // Skip headers that node-fetch/http will set automatically or that cause issues
    if (["host", "content-length", "connection", "transfer-encoding"].includes(lower)) continue;
    headers[name] = value;
  }

  const start = Date.now();

  try {
    const fetchOptions = {
      method: method.toUpperCase(),
      headers,
      // Don't follow redirects automatically so user sees them
      redirect: "manual",
    };

    if (body && !["GET", "HEAD"].includes(method.toUpperCase())) {
      fetchOptions.body = body;
    }

    const response = await fetch(url, fetchOptions);
    const elapsed = Date.now() - start;

    const responseHeaders = {};
    response.headers.forEach((value, name) => {
      responseHeaders[name] = value;
    });

    let responseBody;
    const contentType = response.headers.get("content-type") || "";

    try {
      if (contentType.includes("application/json")) {
        const json = await response.json();
        responseBody = JSON.stringify(json, null, 2);
      } else if (contentType.includes("text") || contentType.includes("xml") || contentType.includes("javascript")) {
        responseBody = await response.text();
      } else {
        // Binary - return base64
        const buf = await response.buffer();
        responseBody = `[Binary data: ${buf.length} bytes — base64]\n${buf.toString("base64").slice(0, 500)}...`;
      }
    } catch {
      responseBody = "[Could not decode response body]";
    }

    res.json({
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
      body: responseBody,
      time: elapsed,
      redirected: response.redirected,
      finalUrl: response.url,
    });
  } catch (err) {
    res.status(502).json({
      error: err.message,
      time: Date.now() - start,
    });
  }
});

/**
 * POST /api/replay/batch
 * Body: { requests: [{method,url,headers,body}], delay?: number }
 * Streams results back as NDJSON
 */
app.post("/api/replay/batch", async (req, res) => {
  const { requests, delay = 200 } = req.body;

  if (!Array.isArray(requests)) {
    return res.status(400).json({ error: "requests must be an array" });
  }

  res.setHeader("Content-Type", "application/x-ndjson");
  res.setHeader("Transfer-Encoding", "chunked");

  for (let i = 0; i < requests.length; i++) {
    const { method, url, headers: rawHeaders, body } = requests[i];
    const headers = {};
    for (const { name, value } of rawHeaders || []) {
      if (!name) continue;
      const lower = name.toLowerCase();
      if (["host", "content-length", "connection", "transfer-encoding"].includes(lower)) continue;
      headers[name] = value;
    }

    const start = Date.now();
    try {
      const fetchOptions = {
        method: method.toUpperCase(),
        headers,
        redirect: "manual",
      };
      if (body && !["GET", "HEAD"].includes(method.toUpperCase())) {
        fetchOptions.body = body;
      }

      const response = await fetch(url, fetchOptions);
      const elapsed = Date.now() - start;
      let responseBody;
      try { responseBody = await response.text(); } catch { responseBody = ""; }

      res.write(JSON.stringify({
        index: i,
        url,
        method,
        status: response.status,
        statusText: response.statusText,
        time: elapsed,
        bodyPreview: responseBody.slice(0, 200),
      }) + "\n");
    } catch (err) {
      res.write(JSON.stringify({
        index: i,
        url,
        method,
        error: err.message,
        time: Date.now() - start,
      }) + "\n");
    }

    if (delay > 0 && i < requests.length - 1) {
      await new Promise(r => setTimeout(r, delay));
    }
  }

  res.end();
});

if (isProd) {
  app.get("*", (_, res) => {
    res.sendFile(path.join(__dirname, "../../client/dist", "index.html"));
  });
}

app.listen(PORT, () => {
  console.log(`\n  HAR Replayer API — http://localhost:${PORT}\n`);
});
