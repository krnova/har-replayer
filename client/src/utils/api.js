export async function replayRequest(entry, headers) {
  const body = entry.request.postData?.text ?? null;
  const res = await fetch("/api/replay", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      method: entry.request.method,
      url: entry.request.url,
      headers,
      body,
    }),
  });
  return res.json();
}

export async function* replayBatch(requests, delay = 150) {
  const res = await fetch("/api/replay/batch", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requests, delay }),
  });

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop();
    for (const line of lines) {
      if (line.trim()) yield JSON.parse(line);
    }
  }
}

export function toCurl(entry, headers) {
  const method = entry.request.method.toUpperCase();
  const body = entry.request.postData?.text;
  let cmd = `curl '${entry.request.url}'`;
  if (method !== "GET") cmd += ` \\\n  -X ${method}`;
  for (const h of headers) {
    cmd += ` \\\n  -H '${h.name}: ${h.value.replace(/'/g, "'\\''")}'`;
  }
  if (body) cmd += ` \\\n  --data-raw '${body.replace(/'/g, "'\\''")}'`;
  return cmd;
}

export function toPython(entry, headers) {
  const method = entry.request.method.toLowerCase();
  const body = entry.request.postData?.text;
  const hDict = headers.map((h) => `    "${h.name}": "${h.value.replace(/"/g, '\\"')}"`).join(",\n");
  let code = `import requests\n\nheaders = {\n${hDict}\n}\n`;
  if (body) {
    try {
      JSON.parse(body);
      code += `\ndata = ${body}\n\nresponse = requests.${method}(\n    "${entry.request.url}",\n    headers=headers,\n    json=data\n)`;
    } catch {
      code += `\ndata = """${body}"""\n\nresponse = requests.${method}(\n    "${entry.request.url}",\n    headers=headers,\n    data=data\n)`;
    }
  } else {
    code += `\nresponse = requests.${method}(\n    "${entry.request.url}",\n    headers=headers\n)`;
  }
  code += `\n\nprint(response.status_code)\nprint(response.text)`;
  return code;
}

export function getUrlParts(url) {
  try {
    const u = new URL(url);
    return { host: u.host, path: u.pathname + u.search };
  } catch {
    return { host: "", path: url };
  }
}

export function statusColor(status) {
  if (!status) return "#555";
  if (status < 300) return "#4ade80";
  if (status < 400) return "#fbbf24";
  if (status < 500) return "#f87171";
  return "#f87171";
}
