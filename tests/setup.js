// Minimal browser storage stub so modules that read localStorage run under node.
const mem = new Map();
globalThis.localStorage = {
  getItem: k => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => void mem.set(k, String(v)),
  removeItem: k => void mem.delete(k),
  clear: () => mem.clear(),
};
globalThis.window ??= { addEventListener() {}, removeEventListener() {}, location: { search: "", hostname: "localhost" } };
