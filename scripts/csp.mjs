// Post-build step: adds a Content-Security-Policy <meta> to every built HTML page. GitHub Pages can't set
// response headers, so the meta tag is the available layer. Inline scripts (the tiny window.__Z1 config
// block) are allowed by SHA-256 hash instead of 'unsafe-inline', so injected inline script won't run.
// Usage: node scripts/csp.mjs <outDir>
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const dir = process.argv[2] || "dist";
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith(".html") ? [p] : []; });
const hashOf = body => `'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`;

let n = 0;
for (const file of walk(dir)) {
  let html = readFileSync(file, "utf8");
  if (html.includes('http-equiv="Content-Security-Policy"')) continue;
  const hashes = [];
  html.replace(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>([\s\S]*?)<\/script>/g, (_, body) => { if (body.trim()) hashes.push(hashOf(body)); return _; });
  const csp = [
    "default-src 'self'",
    `script-src 'self' https://www.googletagmanager.com ${[...new Set(hashes)].join(" ")}`.trim(),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "connect-src 'self' https://*.supabase.co https://www.thesportsdb.com https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://*.doubleclick.net https://www.google.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
  html = html.replace(/<head>/i, `<head>\n  <meta http-equiv="Content-Security-Policy" content="${csp}" />\n  <meta name="referrer" content="strict-origin-when-cross-origin" />`);
  writeFileSync(file, html); n++;
}
console.log(`csp: ${n} pages`);
