// Compara dist/ con la web generada por el generador anterior (normalizando espacios, entidades y versión)
import fs from "node:fs"; import path from "node:path";
const OLD = process.argv[2], NEW = path.resolve("dist");
const norm = s => s.replace(/\?v=\d+/g, "").replace(/"dateModified": "[^"]*"/g, "").replace(/<lastmod>[^<]*/g, "")
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/>\s+</g, "><").replace(/\s+/g, " ").trim();
let ok = 0, dif = [];
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
for (const f of walk(OLD).filter(f => f.endsWith("index.html"))) {
  const r = path.relative(OLD, f), n = path.join(NEW, r);
  if (!fs.existsSync(n)) { dif.push(`${r}: FALTA`); continue; }
  const a = norm(fs.readFileSync(f, "utf8")), b = norm(fs.readFileSync(n, "utf8"));
  if (a === b) { ok++; continue; }
  let i = 0; while (a[i] === b[i]) i++;
  dif.push(`${r}\n   antes: …${a.slice(Math.max(0, i - 60), i + 90)}\n   ahora: …${b.slice(Math.max(0, i - 60), i + 90)}`);
}
console.log(`Idénticas: ${ok} · Distintas: ${dif.length}\n` + dif.join("\n"));
