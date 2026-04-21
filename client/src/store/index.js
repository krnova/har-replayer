import { create } from "zustand";

const DEFAULT_AUTH = {
  type: "bearer", // bearer | basic | apikey | none
  bearer: "",
  basicUser: "",
  basicPass: "",
  apiKeyHeader: "X-API-Key",
  apiKeyValue: "",
  overrideCookies: false,
  cookies: "",
  customHeaders: [{ name: "", value: "" }],
};

export const useStore = create((set, get) => ({
  // HAR data
  entries: [],
  filename: "",
  setHAR: (entries, filename) => set({ entries, filename, selectedIndex: null, responses: {} }),

  // Selection
  selectedIndex: null,
  setSelected: (i) => set({ selectedIndex: i }),

  // Auth config
  auth: DEFAULT_AUTH,
  setAuth: (patch) => set((s) => ({ auth: { ...s.auth, ...patch } })),
  resetAuth: () => set({ auth: DEFAULT_AUTH }),

  // Responses cache: { [index]: responseData }
  responses: {},
  setResponse: (index, data) =>
    set((s) => ({ responses: { ...s.responses, [index]: data } })),

  // Loading state: Set of indexes currently in-flight
  loading: new Set(),
  setLoading: (index, val) =>
    set((s) => {
      const next = new Set(s.loading);
      val ? next.add(index) : next.delete(index);
      return { loading: next };
    }),

  // Batch results
  batchResults: [],
  batchRunning: false,
  setBatchResults: (r) => set({ batchResults: r }),
  setBatchRunning: (v) => set({ batchRunning: v }),
  appendBatchResult: (r) => set((s) => ({ batchResults: [...s.batchResults, r] })),

  // Filter
  filter: { method: "ALL", search: "" },
  setFilter: (patch) => set((s) => ({ filter: { ...s.filter, ...patch } })),

  // Build final headers for a request entry
  buildHeaders: (entry) => {
    const { auth } = get();
    let headers = (entry.request.headers || []).filter(
      (h) => !h.name.startsWith(":") &&
        !["host", "content-length", "connection"].includes(h.name.toLowerCase())
    );

    // Apply auth override
    if (auth.type === "bearer" && auth.bearer) {
      headers = headers.filter((h) => h.name.toLowerCase() !== "authorization");
      headers = [{ name: "Authorization", value: `Bearer ${auth.bearer}` }, ...headers];
    } else if (auth.type === "basic" && auth.basicUser) {
      headers = headers.filter((h) => h.name.toLowerCase() !== "authorization");
      const creds = btoa(`${auth.basicUser}:${auth.basicPass}`);
      headers = [{ name: "Authorization", value: `Basic ${creds}` }, ...headers];
    } else if (auth.type === "apikey" && auth.apiKeyValue) {
      const keyName = auth.apiKeyHeader || "X-API-Key";
      headers = headers.filter((h) => h.name.toLowerCase() !== keyName.toLowerCase());
      headers = [{ name: keyName, value: auth.apiKeyValue }, ...headers];
    }

    if (auth.overrideCookies && auth.cookies) {
      headers = headers.filter((h) => h.name.toLowerCase() !== "cookie");
      headers.push({ name: "Cookie", value: auth.cookies });
    }

    for (const ch of auth.customHeaders) {
      if (ch.name && ch.value) {
        headers = headers.filter((h) => h.name.toLowerCase() !== ch.name.toLowerCase());
        headers.push({ name: ch.name, value: ch.value });
      }
    }

    return headers;
  },
}));
