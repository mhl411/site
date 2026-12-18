// Shared by the app and scripts/seo.mjs: which tabs have their own crawlable URL and how
// addresses map to (language, tab). Landing = Coin Shop at "/" (or "/ru/" ...), the other
// public tabs live at "/draft/", "/ru/draft/" and so on (static pages written by seo.mjs).
export const SEO_LANGS = ["en", "ru", "de", "es", "fr", "ar"];
export const SEO_TABS = ["store", "arcade", "sbc", "draft", "race"];

// "/ru/draft/" -> { lang: "ru", tab: "draft" }; unknown shapes -> null (e.g. /admin.html).
export function parsePath(pathname) {
  const parts = pathname.replace(/\/index\.html$/, "").split("/").filter(Boolean);
  let lang = "en";
  if (parts.length && parts[0] !== "en" && SEO_LANGS.includes(parts[0])) lang = parts.shift();
  if (parts.length === 0) return { lang, tab: null };
  if (parts.length === 1 && SEO_TABS.includes(parts[0])) return { lang, tab: parts[0] };
  return null;
}
export const buildPath = (lang, tab) => `${lang === "en" ? "" : "/" + lang}${tab ? "/" + tab : ""}/`.replace(/^\/\//, "/");
