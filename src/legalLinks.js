// Footer / legal / blog link labels and paths, shared by the app footer and scripts/seo.mjs
// (static legal pages and the blog), so every page links to the same set of addresses.
export const LEGAL_LABELS = {
  en: { play: "Play", blog: "Blog", privacy: "Privacy Policy", terms: "Terms of Service", refund: "Refund Policy", cookies: "Cookie settings" },
  ru: { play: "Играть", blog: "Блог", privacy: "Политика конфиденциальности", terms: "Условия использования", refund: "Политика возврата", cookies: "Настройки cookie" },
  de: { play: "Spielen", blog: "Blog", privacy: "Datenschutzerklärung", terms: "Nutzungsbedingungen", refund: "Rückerstattung", cookies: "Cookie-Einstellungen" },
  es: { play: "Jugar", blog: "Blog", privacy: "Política de privacidad", terms: "Términos de uso", refund: "Política de reembolsos", cookies: "Configuración de cookies" },
  fr: { play: "Jouer", blog: "Blog", privacy: "Politique de confidentialité", terms: "Conditions d'utilisation", refund: "Politique de remboursement", cookies: "Paramètres des cookies" },
  ar: { play: "العب", blog: "المدونة", privacy: "سياسة الخصوصية", terms: "شروط الاستخدام", refund: "سياسة الاسترداد", cookies: "إعدادات ملفات تعريف الارتباط" },
};
const pre = l => (l === "en" ? "" : "/" + l);
export const legalPath = (l, page) => (page === "refund" ? "/refund.html" : `${pre(l)}/${page}.html`);
export const blogPath = (l, slug) => `${pre(l)}/blog/${slug ? slug + "/" : ""}`;
export const homePath = (l, tab) => `${pre(l)}/${tab ? tab + "/" : ""}`;
