// Post-build SEO step: node scripts/seo.mjs <outDir>
// The site is a client-rendered SPA on static hosting (GitHub Pages), so this script
// writes the crawlable layer next to the Vite build:
//   /index.html (en) and /{ru,de,es,fr,ar}/index.html — localized head (title, description,
//   canonical, hreflang, Open Graph, Twitter, JSON-LD) plus a short visible shell inside #root
//   that React replaces on mount; /sitemap.xml; /robots.txt; /404.html (served with HTTP 404).
import fs from "node:fs";
import path from "node:path";
import { LANGS, ORIGIN, COPY, NOT_FOUND, TAB_COPY } from "./seo-copy.mjs";
import { SEO_TABS, buildPath } from "../src/seoRoutes.js";
import { FAQ } from "../src/faq.js";

const out = path.resolve(process.argv[2] || "dist");
const src = fs.readFileSync(path.join(out, "index.html"), "utf8");
const today = new Date().toISOString().slice(0, 10);
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const urlOf = (l, tab) => ORIGIN + buildPath(l, tab);
const OG_IMAGE = `${ORIGIN}/og.png`;

// Take only the build's own tags (module script, preloads, stylesheet) out of Vite's html.
const assetTags = src.match(/<(script|link)[^>]*(assets\/)[^>]*>(<\/script>)?/g) || [];
if (!assetTags.length) throw new Error("no built asset tags found in " + out + "/index.html");

function shell(c, tab) {
  if (tab) return `<main class="seo-shell"><h1>${esc(c.h1)}</h1><p>${esc(c.desc)}</p></main>`;
  return `<main class="seo-shell"><h1>${esc(c.h1)}</h1><p>${esc(c.lead)}</p>` +
    `<h2>${esc(c.modesTitle)}</h2><ul>${c.modes.map(([n, d]) => `<li><h3>${esc(n)}</h3><p>${esc(d)}</p></li>`).join("")}</ul>` +
    `<p class="seo-note">${esc(c.note)}</p></main>`;
}

function jsonLd(l, c, tab) {
  const url = urlOf(l, tab);
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": `${ORIGIN}/#org`, name: "Z1 Football", url: `${ORIGIN}/`, logo: `${ORIGIN}/favicon.svg` },
      { "@type": "WebSite", "@id": `${ORIGIN}/#site`, name: "Z1 Football", url: `${ORIGIN}/`, inLanguage: LANGS, publisher: { "@id": `${ORIGIN}/#org` } },
      ...(tab ? [] : [{ "@type": "FAQPage", "@id": `${url}#faq`, inLanguage: l, mainEntity: FAQ[l].map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }]),
      {
        "@type": "WebApplication", "@id": `${url}#app`, name: "Z1 Football", url, description: c.desc,
        applicationCategory: "GameApplication", genre: ["Sports", "Simulation", "Football"],
        operatingSystem: "Any (web browser)", browserRequirements: "Requires JavaScript",
        inLanguage: l, image: OG_IMAGE, isPartOf: { "@id": `${ORIGIN}/#site` },
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
    ],
  }).replace(/</g, "\\u003c");
}

function page(l, tab) {
  const base = COPY[l], tc = tab && TAB_COPY[tab][l];
  const c = tab ? { ...base, title: tc[0], desc: tc[1], h1: tc[2] } : base;
  const url = urlOf(l, tab), depth = buildPath(l, tab).split("/").filter(Boolean).length, up = depth ? "../".repeat(depth) : "./";
  const rtl = l === "ar";
  const tags = assetTags.map(t => t.replace(/(["'])\.\/assets\//g, `$1${up}assets/`));
  const alternates = LANGS.map(x => `<link rel="alternate" hreflang="${x}" href="${urlOf(x, tab)}" />`).join("\n  ") +
    `\n  <link rel="alternate" hreflang="x-default" href="${urlOf("en", tab)}" />`;
  const og = c.ogLocale, ogAlt = LANGS.filter(x => x !== l).map(x => `<meta property="og:locale:alternate" content="${COPY[x].ogLocale}" />`).join("\n  ");
  return `<!DOCTYPE html>
<html lang="${l}" dir="${rtl ? "rtl" : "ltr"}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>${esc(c.title)}</title>
  <meta name="description" content="${esc(c.desc)}" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <meta name="theme-color" content="#0D0F12" />
  <meta name="color-scheme" content="dark" />
  <link rel="canonical" href="${url}" />
  ${alternates}
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Z1 Football" />
  <meta property="og:title" content="${esc(c.title)}" />
  <meta property="og:description" content="${esc(c.desc)}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:locale" content="${og}" />
  ${ogAlt}
  <meta property="og:image" content="${OG_IMAGE}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${esc(c.ogAlt)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(c.title)}" />
  <meta name="twitter:description" content="${esc(c.desc)}" />
  <meta name="twitter:image" content="${OG_IMAGE}" />
  <link rel="icon" type="image/svg+xml" href="${up}favicon.svg" />
  <style>
    body { margin: 0; background: #0D0F12; color: #F1F5F9; }
    .seo-shell { max-width: 720px; margin: 0 auto; padding: 32px 20px; font: 16px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif; }
    .seo-shell h1 { font-size: 28px; line-height: 1.2; margin: 0 0 12px; }
    .seo-shell h2 { font-size: 20px; margin: 24px 0 8px; }
    .seo-shell h3 { font-size: 16px; margin: 0; }
    .seo-shell p { margin: 4px 0; color: #A8AFBA; }
    .seo-shell ul { list-style: none; padding: 0; margin: 0; }
    .seo-shell li { padding: 8px 0; border-top: 1px solid #262B33; }
  </style>
  ${tags.join("\n  ")}
  <script type="application/ld+json">${jsonLd(l, c, tab)}</script>
</head>
<body class="bg-bg-0">
  <div id="root">${shell(c, tab)}</div>
</body>
</html>
`;
}

for (const l of LANGS) for (const tab of [null, ...SEO_TABS]) {
  const dir = path.join(out, buildPath(l, tab));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), page(l, tab));
}

// sitemap.xml: each language home with its full hreflang set, plus the legal pages.
const homes = [null, ...SEO_TABS].map(tab => {
  const alt = LANGS.map(x => `    <xhtml:link rel="alternate" hreflang="${x}" href="${urlOf(x, tab)}"/>`).join("\n") +
    `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${urlOf("en", tab)}"/>`;
  return LANGS.map(l => `  <url>\n    <loc>${urlOf(l, tab)}</loc>\n    <lastmod>${today}</lastmod>\n${alt}\n  </url>`);
}).flat();
const legal = ["terms", "privacy", "refund"].map(p => `  <url>\n    <loc>${ORIGIN}/${p}.html</loc>\n    <lastmod>${today}</lastmod>\n  </url>`);
fs.writeFileSync(path.join(out, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${[...homes, ...legal].join("\n")}\n</urlset>\n`);

fs.writeFileSync(path.join(out, "robots.txt"),
  `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /admin.html\nDisallow: /api/\nDisallow: /downloads/\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);

// 404.html: GitHub Pages serves it with HTTP 404 for any unknown path. Picks the language
// from the URL prefix, then the browser language.
fs.writeFileSync(path.join(out, "404.html"), `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex" />
  <meta name="theme-color" content="#0D0F12" />
  <title>404 — Z1 Football</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0D0F12; color: #F1F5F9; font: 16px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
    main { max-width: 480px; padding: 24px; text-align: center; }
    h1 { font-size: 28px; margin: 0 0 8px; font-variant-numeric: tabular-nums; }
    p { color: #A8AFBA; margin: 0 0 20px; }
    a { display: inline-block; padding: 12px 20px; background: #4FB477; color: #0D0F12; text-decoration: none; border-radius: 6px; font-weight: 600; }
  </style>
</head>
<body>
  <main>
    <h1 id="t">404</h1>
    <p id="d"></p>
    <a id="a" href="/"></a>
  </main>
  <script>
    var T = ${JSON.stringify(NOT_FOUND)};
    var seg = location.pathname.split("/")[1];
    var l = T[seg] ? seg : (T[(navigator.language || "en").slice(0, 2)] ? (navigator.language || "en").slice(0, 2) : "en");
    document.documentElement.lang = l; if (l === "ar") document.documentElement.dir = "rtl";
    document.getElementById("t").textContent = "404 — " + T[l][0];
    document.getElementById("d").textContent = T[l][1];
    var a = document.getElementById("a"); a.textContent = T[l][2]; a.href = l === "en" ? "/" : "/" + l + "/";
  </script>
</body>
</html>
`);
console.log("seo: wrote", LANGS.length, "language pages, sitemap.xml, robots.txt, 404.html in", out);
