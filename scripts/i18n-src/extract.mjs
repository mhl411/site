import fs from "fs"; import path from "path";
import { parse } from "/home/user/site/node_modules/@babel/parser/lib/index.js";
import traverseMod from "/home/user/site/node_modules/@babel/traverse/lib/index.js";
const traverse = traverseMod.default || traverseMod;
const root = "/home/user/site/src";
const files = [];
(function walk(d){ for (const f of fs.readdirSync(d)) { const p = path.join(d,f); if (fs.statSync(p).isDirectory()) { if (f!=="admin" && f!=="db") walk(p);} else if (/\.(jsx?|mjs)$/.test(f) && !/translations|i18n|UiKit|motion\.js|metrics|bank\.js/.test(f)) files.push(p);} })(root);
const SKIP_ATTR = new Set(["className","id","key","type","href","src","d","fill","stroke","viewBox","style","role","layoutId","to","tone","variant","size","icon","rel","target","inputMode","autoComplete","name","value","method","preserveAspectRatio","transform","points","gradientUnits","fillRule","clipRule","strokeLinecap","strokeLinejoin","mode","dir","lang","accent","tint","pose","for","htmlFor","mask","filter","clipPath","fontFamily","textAnchor","dominantBaseline","data-autofocus","enterKeyHint","pattern","sizes","media","as"]);
const out = new Map();
const add = (s, f) => { s = s.replace(/\s+/g," ").trim(); if (!s || !/[A-Za-z]{2}/.test(s)) return; if (!out.has(s)) out.set(s, new Set()); out.get(s).add(path.basename(f)); };
const looksText = s => {
  if (!/[A-Za-z]{2}/.test(s)) return false;
  if (/^(https?:|\.\/|\/|#[0-9a-f]|rgb|var\(|M\d|url\()/.test(s)) return false;
  if (/[\[\]{};]|=>|\b(px|rem)\b|^[a-z0-9_.:\/-]+$/.test(s)) return false; // ids, classes
  if (/(^|\s)(flex|grid|absolute|relative|text-|bg-|h-\d|w-\d|rounded|border|px-|py-|mt-|mb-|gap-|items-|justify-)/.test(s)) return false;
  if (/^[a-z]+([A-Z][a-z]+)+$/.test(s)) return false; // camelCase
  if (/^[a-z][a-z0-9]*$/.test(s)) return false; // single lowercase token
  return true;
};
for (const f of files) {
  const code = fs.readFileSync(f, "utf8"); let ast;
  try { ast = parse(code, { sourceType: "module", plugins: ["jsx"] }); } catch (e) { console.error("parse", f, e.message); continue; }
  traverse(ast, {
    JSXText(p) { const v = p.node.value; if (/[A-Za-z]/.test(v)) add(v, f); },
    StringLiteral(p) {
      const par = p.parent;
      if (par.type === "ImportDeclaration" || par.type === "ExportNamedDeclaration" || par.type==="ExportAllDeclaration") return;
      if (par.type === "JSXAttribute" && SKIP_ATTR.has(par.name.name)) return;
      if (par.type === "ObjectProperty" && par.key === p.node) return;
      if (par.type === "BinaryExpression" && /[=!]==?/.test(par.operator)) return;
      if (par.type==="CallExpression" && par.callee.type==="MemberExpression" && /^(getItem|setItem|removeItem|addEventListener|removeEventListener|querySelector|querySelectorAll|getElementById|includes|startsWith|endsWith|split|join|replace|replaceAll|dispatchEvent|matchMedia|setProperty|getPropertyValue|toLocaleString|toLocaleTimeString|toLocaleDateString|toFixed|padStart|has|get|delete|add|indexOf)$/.test(par.callee.property.name||"")) return;
      if (par.type==="CallExpression" && par.callee.name && /^(t|tx|ledger|emit|log|require|import|fetch)$/.test(par.callee.name)) return;
      if (par.type==="ObjectProperty" && par.key && /^(id|tab|key|tier|kind|type|game|look|theme|pos|status|icon|tone|ease|mode|view|lang|dir|color|bg|fg|cls|className|path|src|href|anchor|easing|fill|stroke|club|nation|league|pid|code)$/.test(par.key.name||par.key.value)) return;
      if (looksText(p.node.value)) add(p.node.value, f);
    },
    TemplateLiteral(p) {
      if (p.parent.type === "JSXExpressionContainer" && p.parentPath.parent.type==="JSXAttribute" && SKIP_ATTR.has(p.parentPath.parent.name.name)) return;
      if (p.parent.type === "TaggedTemplateExpression") return;
      const q = p.node.quasis.map(x => x.value.cooked);
      const s = q.map((x,i) => x + (i < p.node.expressions.length ? `{${i}}` : "")).join("");
      const lit = q.join(" ");
      if (looksText(lit) && /[A-Za-z]{3}/.test(lit) && !/(^|\s)(flex|grid|absolute|text-|bg-|rounded|border|translate|rotate|scale|px\b|ms\b|deg\b|%\)|rgb|M\s?\{|L\s?\{)/.test(lit)) add(s, f);
    },
  });
}
const arr = [...out.entries()].map(([s, fs]) => ({ s, f: [...fs].join(",") }));
fs.writeFileSync("/tmp/i18n2/strings.json", JSON.stringify(arr, null, 1));
console.log(arr.length, arr.reduce((a,b)=>a+b.s.length,0));
