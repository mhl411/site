// Static pages written by seo.mjs: localized legal pages, the blog index and the articles.
// Plain HTML + one small shared stylesheet; analytics/consent come from /z1-consent.js.
import { LANGS, ORIGIN } from "./seo-copy.mjs";
import { LEGAL_LABELS, legalPath, blogPath, homePath } from "../src/legalLinks.js";

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const LOCALE = { en: "en-US", ru: "ru-RU", de: "de-DE", es: "es-ES", fr: "fr-FR", ar: "ar" };
const OG_LOCALE = { en: "en_US", ru: "ru_RU", de: "de_DE", es: "es_ES", fr: "fr_FR", ar: "ar_AR" };
const SITE = "Z1 Football";

export const loadContent = async () => {
  const legal = {}, blog = {};
  for (const l of LANGS) {
    legal[l] = (await import(`./content/legal.${l}.mjs`)).default;
    blog[l] = (await import(`./content/blog.${l}.mjs`)).default;
  }
  return { legal, blog };
};

// <script> block that hands the build-time env config to /z1-consent.js.
export function analyticsHead(env) {
  const labels = {};
  for (const [k, ev] of [["VITE_GADS_LABEL_START", "start_simulation"], ["VITE_GADS_LABEL_PLAY", "play_match"], ["VITE_GADS_LABEL_SQUAD", "update_squad"]]) if (env[k]) labels[ev] = env[k];
  const cfg = JSON.stringify({ ga: env.VITE_GA_ID || "", ads: env.VITE_GADS_ID || "", labels }).replace(/</g, "\\u003c");
  return `<script>window.__Z1=${cfg};</script>\n  <script src="/z1-consent.js"></script>`;
}

const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;background:#0D0F12;color:#E6EAF0;font:16px/1.65 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-variant-numeric:tabular-nums;overflow-x:hidden}
a{color:#7FD3A0}
.top{border-bottom:1px solid #262B33}
.top div{max-width:760px;margin:0 auto;padding:12px 20px;display:flex;justify-content:space-between;align-items:center;gap:12px}
.logo{font:700 20px/1 system-ui,sans-serif;letter-spacing:.1em;color:#F1F5F9;text-decoration:none}.logo b{color:#4FB477}
.top nav{display:flex;gap:16px;flex-wrap:wrap}.top nav a{color:#A8AFBA;text-decoration:none;font-size:15px}.top nav a:hover{color:#F1F5F9}
.wrap{max-width:760px;margin:0 auto;padding:32px 20px 56px}
h1{font-size:clamp(26px,5vw,36px);line-height:1.2;margin:0 0 8px;color:#F1F5F9}
h2{font-size:21px;line-height:1.3;margin:32px 0 8px;color:#F1F5F9}
h3{font-size:17px;margin:20px 0 4px;color:#F1F5F9}
p,li{color:#CBD2DB}ul{padding-inline-start:22px}li{margin:4px 0}
.meta{color:#8A929E;font-size:14px;margin:0 0 24px}
.cta{margin-top:40px;padding:20px;border:1px solid #2F353F;border-radius:8px;background:#161A20}
.cta h2{margin:0 0 6px;font-size:19px}
.btn{display:inline-block;margin-top:8px;padding:12px 20px;min-height:44px;background:#4FB477;color:#0D0F12;font-weight:600;text-decoration:none;border-radius:6px}
.btn.o{background:transparent;color:#F1F5F9;border:1px solid #3A414D;margin-inline-start:8px}
.list{list-style:none;padding:0;margin:24px 0 0}.list li{border-top:1px solid #262B33;padding:16px 0}
.list h2{margin:0 0 4px;font-size:20px}.list a{text-decoration:none;color:#F1F5F9}.list a:hover{color:#7FD3A0}
footer{border-top:1px solid #262B33;margin-top:24px}
footer div{max-width:760px;margin:0 auto;padding:20px;display:flex;flex-wrap:wrap;gap:8px 18px;font-size:14px}
footer a,footer button{color:#A8AFBA;text-decoration:none;background:none;border:0;padding:0;font:inherit;cursor:pointer}footer a:hover,footer button:hover{color:#F1F5F9}
`;

function chrome(l, body, head) {
  const L = LEGAL_LABELS[l], rtl = l === "ar";
  return `<!DOCTYPE html>
<html lang="${l}" dir="${rtl ? "rtl" : "ltr"}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="theme-color" content="#0D0F12" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  ${head}
  <style>${CSS}</style>
</head>
<body>
<header class="top"><div><a class="logo" href="${homePath(l)}">Z<b>1</b></a>
  <nav aria-label="Main"><a href="${homePath(l)}">${esc(L.play)}</a><a href="${blogPath(l)}">${esc(L.blog)}</a></nav></div></header>
${body}
<footer><div>
  <a href="${legalPath(l, "privacy")}">${esc(L.privacy)}</a>
  <a href="${legalPath(l, "terms")}">${esc(L.terms)}</a>
  <a href="${legalPath(l, "refund")}">${esc(L.refund)}</a>
  <a href="${blogPath(l)}">${esc(L.blog)}</a>
  <button type="button" onclick="window.z1OpenCookieSettings&&window.z1OpenCookieSettings()">${esc(L.cookies)}</button>
</div></footer>
</body>
</html>
`;
}

function metaHead({ l, title, desc, url, alternates, type = "website", extra = "", noindex = false }) {
  const alt = alternates ? LANGS.map(x => `<link rel="alternate" hreflang="${x}" href="${ORIGIN}${alternates(x)}" />`).join("\n  ") + `\n  <link rel="alternate" hreflang="x-default" href="${ORIGIN}${alternates("en")}" />` : "";
  return `<title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}" />
  <meta name="robots" content="${noindex ? "noindex" : "index, follow, max-image-preview:large"}" />
  <link rel="canonical" href="${ORIGIN}${url}" />
  ${alt}
  <meta property="og:type" content="${type}" />
  <meta property="og:site_name" content="${SITE}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(desc)}" />
  <meta property="og:url" content="${ORIGIN}${url}" />
  <meta property="og:locale" content="${OG_LOCALE[l]}" />
  <meta property="og:image" content="${ORIGIN}/og.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(desc)}" />
  <meta name="twitter:image" content="${ORIGIN}/og.png" />
  ${extra}`;
}

const blocks = s => [
  ...(s.p || []).map(t => `<p>${esc(t)}</p>`),
  ...(s.ul ? [`<ul>${s.ul.map(t => `<li>${esc(t)}</li>`).join("")}</ul>`] : []),
  ...(s.h3 || []).map(x => `<h3>${esc(x.h)}</h3>\n${x.p.map(t => `<p>${esc(t)}</p>`).join("")}`),
].join("\n");

export function legalPage(l, key, content, analytics) {
  const c = content[l][key];
  const body = `<main class="wrap"><h1>${esc(c.h1)}</h1><p class="meta">${esc(c.updated)}</p>
${c.sections.map(s => `<section><h2>${esc(s.h)}</h2>\n${blocks(s)}</section>`).join("\n")}
</main>`;
  const head = metaHead({ l, title: c.title, desc: c.desc, url: legalPath(l, key), alternates: x => legalPath(x, key) });
  return chrome(l, body, `${head}\n  ${analytics}`);
}

const fmtDate = (d, l) => new Intl.DateTimeFormat(LOCALE[l], { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(d));
const mins = (l, n, blog) => `${n} ${blog[l].index.min}`;

export function blogIndexPage(l, blog, analytics) {
  const b = blog[l], ix = b.index;
  const items = b.articles.map(a => `<li><article><h2><a href="${blogPath(l, a.slug)}">${esc(a.title)}</a></h2>
<p class="meta"><time datetime="${a.date}">${esc(fmtDate(a.date, l))}</time> · ${esc(mins(l, a.readMin, blog))}</p><p>${esc(a.desc)}</p>
<a href="${blogPath(l, a.slug)}">${esc(ix.readMore)} →</a></article></li>`).join("\n");
  const ld = { "@context": "https://schema.org", "@type": "Blog", name: ix.h1, url: ORIGIN + blogPath(l), inLanguage: l, publisher: { "@type": "Organization", name: SITE, url: ORIGIN + "/" },
    blogPost: b.articles.map(a => ({ "@type": "BlogPosting", headline: a.title, url: ORIGIN + blogPath(l, a.slug), datePublished: a.date })) };
  const body = `<main class="wrap"><h1>${esc(ix.h1)}</h1><p>${esc(ix.intro)}</p>
<ul class="list">${items}</ul>
<p><a class="btn" href="${homePath(l)}">${esc(ix.play)}</a></p></main>`;
  const head = metaHead({ l, title: ix.title, desc: ix.desc, url: blogPath(l), alternates: x => blogPath(x),
    extra: `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>` });
  return chrome(l, body, `${head}\n  ${analytics}`);
}

export function articlePage(l, a, blog, analytics) {
  const b = blog[l], url = blogPath(l, a.slug);
  const ld = [{
    "@context": "https://schema.org", "@type": "Article", headline: a.title, description: a.desc, inLanguage: l,
    datePublished: a.date, dateModified: a.date, image: [`${ORIGIN}/og.png`],
    author: { "@type": "Organization", name: SITE, url: ORIGIN + "/" },
    publisher: { "@type": "Organization", name: SITE, url: ORIGIN + "/", logo: { "@type": "ImageObject", url: `${ORIGIN}/favicon.svg` } },
    mainEntityOfPage: { "@type": "WebPage", "@id": ORIGIN + url },
  }, {
    "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE, item: ORIGIN + homePath(l) },
      { "@type": "ListItem", position: 2, name: LEGAL_LABELS[l].blog, item: ORIGIN + blogPath(l) },
      { "@type": "ListItem", position: 3, name: a.title, item: ORIGIN + url },
    ] }];
  const cta = b.cta;
  const body = `<main class="wrap"><article>
<header><h1>${esc(a.title)}</h1>
<p class="meta"><time datetime="${a.date}">${esc(fmtDate(a.date, l))}</time> · ${esc(mins(l, a.readMin, blog))}</p></header>
${a.sections.map(s => `<section><h2>${esc(s.h)}</h2>\n${blocks(s)}</section>`).join("\n")}
<aside class="cta" aria-label="${esc(cta.title)}"><h2>${esc(cta.title)}</h2><p>${esc(cta.text)}</p>
<a class="btn" href="${homePath(l, a.ctaPath)}" data-cta>${esc(cta.button)}</a><a class="btn o" href="${blogPath(l)}">${esc(cta.more)}</a></aside>
</article></main>
<script>window.z1Track&&window.z1Track("view_blog_article",{article_slug:${JSON.stringify(a.slug)},language:${JSON.stringify(l)}});</script>`;
  const head = metaHead({ l, title: a.title + " — " + SITE, desc: a.desc, url, type: "article", alternates: x => blogPath(x, a.slug),
    extra: `<meta property="article:published_time" content="${a.date}" />\n  ` + ld.map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`).join("\n  ") });
  return chrome(l, body, `${head}\n  ${analytics}`);
}
