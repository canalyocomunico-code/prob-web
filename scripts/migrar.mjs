// Migración única: src-ps/pages/*.html (formato del generador PowerShell) -> contenido/<grupo>/*.md
// Ejecutar una sola vez:  node scripts/migrar.mjs
import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC = path.join(ROOT, "src-ps");
const OUT = path.join(ROOT, "contenido");
const precios = yaml.load(fs.readFileSync(path.join(ROOT, "datos/precios.yml"), "utf8"));
const tarjetas = yaml.load(fs.readFileSync(path.join(ROOT, "datos/tarjetas.yml"), "utf8")).tarjetas.map(t => t.slug);

// Áreas de atención -> datos/areas.yml
const areas = fs.readFileSync(path.join(SRC, "_areas.txt"), "utf8").split("\n").filter(l => l.trim()).map(l => {
  const [id, titulo, enlaces] = l.trim().split("|");
  return { id, titulo, enlaces: enlaces.split(";").map(e => { const [texto, url] = e.split("="); return { texto, url }; }) };
});
fs.writeFileSync(path.join(ROOT, "datos/areas.yml"), "# Áreas de atención del catálogo (home, Servicios y «¿Qué te pasa?»)\n" + yaml.dump({ areas }, { lineWidth: -1 }));

// Precio por valor -> clave de datos/precios.yml (150 depende del contexto)
function clave(valor, contexto) {
  const v = Number(valor);
  if (v === 150) return /nform/i.test(contexto) ? "informe" : "infiltracion";
  const k = Object.keys(precios).find(k => precios[k] === v && k !== "informe");
  if (!k) throw new Error(`Precio sin clave: ${valor} € en «${contexto.slice(0, 80)}»`);
  return k;
}
// «desde 90 €» -> {{P:consulta}} ; «Desde 90 €» -> {{PD:consulta}}
function tokenizar(texto, ctxGlobal = "") {
  return texto.split("\n").map(linea =>
    linea.replace(/\b([Dd])esde (\d{2,3}) €/g, (m, d, n) => `{{${d === "D" ? "PD" : "P"}:${clave(n, ctxGlobal + " " + linea)}}}`)
  ).join("\n");
}
// HTML en línea -> Markdown (enlaces, negritas, cursivas)
const md = s => s.replace(/<a href="([^"]+)">(.*?)<\/a>/g, "[$2]($1)").replace(/<strong>(.*?)<\/strong>/g, "**$1**").replace(/<em>(.*?)<\/em>/g, "*$1*").trim();

// Cuerpo de la plantilla corta (layout: condicion) -> Markdown
function cuerpoMarkdown(html) {
  const out = [];
  for (const sec of html.matchAll(/<section id="[^"]+">\s*<h2>(.*?)<\/h2>([\s\S]*?)<\/section>/g)) {
    out.push(`## ${sec[1]}`, "");
    for (const b of sec[2].matchAll(/<div class="callout"><p>([\s\S]*?)<\/p><\/div>|<p>([\s\S]*?)<\/p>|<ul>([\s\S]*?)<\/ul>|(\{\{YT:[^}]+\}\})/g)) {
      if (b[1] !== undefined) out.push(`> ${md(b[1])}`, "");
      else if (b[2] !== undefined) out.push(md(b[2]), "");
      else if (b[3] !== undefined) { for (const li of b[3].matchAll(/<li>([\s\S]*?)<\/li>/g)) out.push(`- ${md(li[1])}`); out.push(""); }
      else out.push(b[4], "");
    }
  }
  return out.join("\n").trim() + "\n";
}

const grupoDe = p => p.startsWith("/patologias/") && p !== "/patologias/" ? "dolencias"
  : p.startsWith("/consejos/") && p !== "/consejos/" ? "consejos"
  : tarjetas.includes(p.replace(/\//g, "")) ? "servicios" : "paginas";

let n = 0;
for (const file of fs.readdirSync(path.join(SRC, "pages")).filter(f => f.endsWith(".html"))) {
  let raw = fs.readFileSync(path.join(SRC, "pages", file), "utf8").replace(/\r\n/g, "\n");
  const fm = {};
  const meta = raw.match(/<!--META([\s\S]*?)-->/);
  for (const l of meta[1].split("\n")) { const m = l.trim().match(/^([a-z]+):\s*(.*)$/); if (m) fm[m[1]] = m[2].trim(); }
  raw = raw.replace(meta[0], "");
  const schema = raw.match(/<!--SCHEMA([\s\S]*?)-->/);
  if (schema) { raw = raw.replace(schema[0], ""); }
  const faq = raw.match(/<!--FAQ([\s\S]*?)-->/);
  const faqs = [];
  if (faq) {
    let q = null;
    for (const l of faq[1].split("\n").map(x => x.trim())) {
      if (l.startsWith("Q:")) q = l.slice(2).trim();
      else if (l.startsWith("A:") && q) { faqs.push({ pregunta: q, respuesta: tokenizar(l.slice(2).trim(), fm.path) }); q = null; }
    }
    raw = raw.replace(faq[0], "");
  }
  // Precios -> marcadores en todos los textos
  for (const k of Object.keys(fm)) fm[k] = tokenizar(fm[k], fm.path + " " + fm.title);
  if (fm.price) fm.price = clave(fm.price, fm.path);
  let body = tokenizar(raw.trim(), fm.path) + "\n";
  if (fm.layout === "condicion") { fm.formato = "markdown"; body = cuerpoMarkdown(body); }
  else fm.formato = "html";
  if (faqs.length) fm.faq = faqs;
  if (schema) fm.schema_extra = schema[1].trim().replace(/"minPrice": "(\d+)"/g, (m, v, i, s) => {
    const linea = s.slice(s.lastIndexOf("\n", i), s.indexOf("\n", i));
    return `"minPrice": "{{N:${clave(v, linea)}}}"`;
  });
  const grupo = grupoDe(fm.path);
  fs.mkdirSync(path.join(OUT, grupo), { recursive: true });
  const nombre = file.replace(/^(pat|consejo|legal)-/, "").replace(/\.html$/, ".md");
  fs.writeFileSync(path.join(OUT, grupo, nombre), "---\n" + yaml.dump(fm, { lineWidth: -1, quotingType: '"' }) + "---\n" + body);
  n++;
}
console.log(`Migradas ${n} páginas a contenido/ y áreas a datos/areas.yml`);
