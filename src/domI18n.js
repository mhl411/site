// Page translator for every text that isn't wired to t() keys: after React renders the English
// interface, text nodes and a few attributes (placeholder, aria-label, title, alt) are swapped
// for the selected language using the dictionaries in src/locales/<lang>.json (English text →
// translation). Templates with {0}, {1}… match dynamic strings ("Sell {0} for {1} coins").
// The English original is remembered per node, so switching language (or back to English)
// re-translates everything in place, and React keeps updating the same nodes as usual.
// Elements with data-no-i18n (and inputs/textareas) are left alone.
const LOADERS = {
  ru: () => import("./locales/ru.json"),
  de: () => import("./locales/de.json"),
  es: () => import("./locales/es.json"),
  fr: () => import("./locales/fr.json"),
  ar: () => import("./locales/ar.json"),
};
const ATTRS = ["placeholder", "aria-label", "title", "alt"];
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE", "NOSCRIPT"]);
const HAS_WORD = /[A-Za-z]{2}/;

let lang = "en", exact = null, lower = null, templates = [], cache = new Map(), observer = null, token = 0;
const textState = new WeakMap(); // Text node -> { en, out }
const attrState = new WeakMap(); // Element -> { [attr]: { en, out } }

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function compile(dict) {
  exact = new Map(Object.entries(dict));
  lower = new Map(); for (const [k, v] of exact) if (!lower.has(k.toLowerCase())) lower.set(k.toLowerCase(), v);
  templates = [];
  for (const [en, out] of exact) {
    if (!/\{\d+\}/.test(en)) continue;
    const order = [];
    const src = en.split(/(\{\d+\})/).map(part => { const m = part.match(/^\{(\d+)\}$/); if (m) { order.push(+m[1]); return "(.+?)"; } return esc(part); }).join("");
    const lit = en.replace(/\{\d+\}/g, "").length;
    if (lit < 2) continue; // "{0}" alone would match anything
    templates.push({ re: new RegExp(`^${src}$`, "s"), order, out, lit });
  }
  templates.sort((a, b) => b.lit - a.lit); // most specific first
  cache = new Map();
}

// English → current language, or null when there is no translation.
export function translateText(s) {
  if (!exact || !HAS_WORD.test(s)) return null;
  const lead = s.match(/^\s*/)[0], trail = s.slice(lead.length).match(/\s*$/)[0];
  const core = s.slice(lead.length, s.length - trail.length).replace(/\s+/g, " ");
  if (!core) return null;
  let r = cache.get(core);
  if (r === undefined) {
    r = lookup(core, 0);
    if (cache.size > 5000) cache.clear();
    cache.set(core, r);
  }
  return r === null ? null : lead + r + trail;
}

// Exact entry, then templates (their captured values are translated too), then a line made of
// " · "-separated parts translated one by one.
function lookup(core, depth) {
  const hit = exact.get(core);
  if (hit !== undefined) return hit;
  // ALL-CAPS text (labels drawn in capitals) uses the same entry, in capitals
  if (/[A-Z]{2}/.test(core) && core === core.toUpperCase()) { const v = lower.get(core.toLowerCase()); if (v !== undefined) return v.toUpperCase(); }
  if (depth > 2) return null;
  if (core.includes(" · ")) {
    let any = false;
    const parts = core.split(" · ").map(x => { const y = HAS_WORD.test(x) ? lookup(x, depth + 1) : null; if (y !== null) any = true; return y ?? x; });
    if (any) return parts.join(" · ");
  }
  for (const t of templates) {
    const m = core.match(t.re);
    if (!m) continue;
    const vals = {};
    t.order.forEach((k, i) => { const v = m[i + 1]; vals[k] = (HAS_WORD.test(v) && lookup(v.trim(), depth + 1)) || v; });
    return t.out.replace(/\{(\d+)\}/g, (_, k) => vals[k] ?? "");
  }
  return null;
}

const skipped = el => !el || SKIP_TAGS.has(el.tagName) || el.isContentEditable || !!el.closest("[data-no-i18n]");

function doText(node) {
  const cur = node.nodeValue, st = textState.get(node);
  const en = st && cur === st.out ? st.en : cur;
  if (!st && lang === "en") return;
  if (skipped(node.parentElement)) return;
  const out = lang === "en" ? en : (translateText(en) ?? en);
  textState.set(node, { en, out });
  if (out !== cur) node.nodeValue = out;
}

function doAttr(el, name) {
  if (!el.hasAttribute(name)) return;
  const cur = el.getAttribute(name);
  let map = attrState.get(el); const st = map?.[name];
  const en = st && cur === st.out ? st.en : cur;
  if (!st && lang === "en") return;
  if (skipped(el)) return;
  const out = lang === "en" ? en : (translateText(en) ?? en);
  if (!map) attrState.set(el, map = {});
  map[name] = { en, out };
  if (out !== cur) el.setAttribute(name, out);
}

function walk(root) {
  if (root.nodeType === 3) { doText(root); return; }
  if (root.nodeType !== 1) return;
  if (SKIP_TAGS.has(root.tagName)) return;
  for (const a of ATTRS) doAttr(root, a);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: n => (n.nodeType === 1 && SKIP_TAGS.has(n.tagName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  let n = w.nextNode();
  while (n) {
    if (n.nodeType === 3) doText(n); else for (const a of ATTRS) doAttr(n, a);
    n = w.nextNode();
  }
}

function observe() {
  if (observer) return;
  observer = new MutationObserver(list => {
    for (const m of list) {
      if (m.type === "characterData") doText(m.target);
      else if (m.type === "attributes") doAttr(m.target, m.attributeName);
      else for (const n of m.addedNodes) walk(n);
    }
  });
  observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

// Switch the page to `next` ("en" restores the English originals).
export async function setPageLang(next) {
  const my = ++token;
  if (next === "en" || !LOADERS[next]) {
    lang = "en"; exact = null; cache = new Map();
    walk(document.body);
    observer?.disconnect(); observer = null;
    return;
  }
  const dict = (await LOADERS[next]()).default;
  if (my !== token) return; // a newer switch won
  lang = next; compile(dict);
  walk(document.body);
  observe();
}
