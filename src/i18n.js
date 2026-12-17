// Interface languages: EN, RU, DE, ES, FR, AR (Arabic is right-to-left).
// The language is kept in localStorage "pp_lang"; switching it re-renders the site at once
// (useLang subscribers) and sets <html lang dir>. Pack names are translated in place on the
// pack objects after the LiveOps config is applied (live.js calls localizePacks).
// Prices stay in demo coins and demo points in every language: there are no real currencies.
import { useEffect, useState } from "react";
import { TR, PACK_NAMES } from "./translations.js";
import { PACKS } from "./data.js";
import { setPageLang } from "./domI18n.js";

export const LANGS = [
  { id: "en", label: "English", short: "EN", flag: "🇬🇧" },
  { id: "ru", label: "Русский", short: "RU", flag: "🇷🇺" },
  { id: "de", label: "Deutsch", short: "DE", flag: "🇩🇪" },
  { id: "es", label: "Español", short: "ES", flag: "🇪🇸" },
  { id: "fr", label: "Français", short: "FR", flag: "🇫🇷" },
  { id: "ar", label: "العربية", short: "AR", flag: "🇸🇦", rtl: true },
];
const KEY = "pp_lang";
const valid = id => LANGS.some(l => l.id === id);
// A language prefix in the address (/ru/, /de/ ...) wins over the saved choice: those are the
// per-language landing URLs listed in sitemap.xml / hreflang.
const pathLang = () => { try { const m = location.pathname.match(/^\/([a-z]{2})(?:\/|$)/); return m && m[1] !== "en" && valid(m[1]) ? m[1] : null; } catch { return null; } };
let lang = (() => { try { const v = pathLang() || localStorage.getItem(KEY); return valid(v) ? v : "en"; } catch { return "en"; } })();
const subs = new Set();

export const getLang = () => lang;
export const isRtl = (l = lang) => !!LANGS.find(x => x.id === l)?.rtl;

function applyDocument() {
  const el = document.documentElement;
  el.lang = lang;
  el.dir = isRtl() ? "rtl" : "ltr";
}

// Translated names for the store packs (only where the admin hasn't renamed the pack).
export function localizePacks() {
  const en = PACK_NAMES.en, tr = PACK_NAMES[lang] || {};
  for (const p of PACKS) {
    if (p._en === undefined || (p.name !== p._shown)) p._en = p.name; // the name before translation
    const base = p._en;
    p.name = lang !== "en" && en[p.id] === base && tr[p.id] ? tr[p.id] : base;
    p._shown = p.name;
  }
}

// Keep the address on the matching language URL (best effort: embeds may forbid replaceState).
function syncUrl() {
  try {
    const m = location.pathname.match(/^\/([a-z]{2})(\/|$)/);
    const hasPrefix = !!(m && valid(m[1]) && m[1] !== "en");
    // Only the landing page lives under language prefixes; leave other paths (e.g. /admin.html) alone.
    const rest = hasPrefix ? location.pathname.slice(m[1].length + 1) : location.pathname;
    if (rest !== "/" && rest !== "/index.html" && rest !== "") return;
    history.replaceState(history.state, "", `${lang === "en" ? "/" : `/${lang}/`}${location.search}${location.hash}`);
  } catch { /* URL stays as is */ }
}

export function setLang(id) {
  if (!valid(id) || id === lang) return;
  lang = id;
  try { localStorage.setItem(KEY, id); } catch {}
  syncUrl();
  applyDocument();
  localizePacks();
  subs.forEach(f => f(id));
  setPageLang(id);
}

export function initLang() {
  applyDocument(); localizePacks();
  // The page translator needs <body>; it runs after the first render has been scheduled.
  if (lang !== "en") setTimeout(() => setPageLang(lang), 0);
}

// t("key", { n: 5 }) → string in the current language, falling back to English, then the key.
export function t(key, vars) {
  let s = TR[lang]?.[key] ?? TR.en[key] ?? key;
  if (vars) for (const k in vars) s = s.replaceAll(`{${k}}`, vars[k]);
  return s;
}

// Re-render on language change; returns t bound to the current language.
export function useLang() {
  const [l, setL] = useState(lang);
  useEffect(() => {
    subs.add(setL);
    const st = e => { if (e.key === KEY && valid(e.newValue) && e.newValue !== lang) setLang(e.newValue); };
    window.addEventListener("storage", st);
    return () => { subs.delete(setL); window.removeEventListener("storage", st); };
  }, []);
  return { lang: l, t, rtl: isRtl(l), setLang };
}
