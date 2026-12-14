// Generador de la web de PROB.  Uso: npm run build   ->  dist/
//
// contenido/<grupo>/*.md   Una ficha por página: campos YAML (cabecera) + cuerpo.
//   formato: markdown  -> cuerpo en Markdown («## Título» abre un apartado; «> texto» es un aviso destacado)
//   formato: html      -> cuerpo en HTML (páginas con diseño a medida)
// datos/*.yml              Precios, tarjetas, vídeos y áreas, compartidos por toda la web.
// plantilla/layout.html    Cabecera, menú y pie comunes.
// static/                  Se copia tal cual (CSS, JS, imágenes, panel /admin, _redirects, _headers…).
//
// Marcadores disponibles en textos y campos:
//   {{P:clave}} «desde 90 €» · {{PD:clave}} «Desde 90 €» · {{N:clave}} «90»  (claves de datos/precios.yml)
//   {{FAQ}} {{REVIEWED}} {{PRECIO}} {{INSTAGRAM}} {{BYLINE}} {{AREAS}} {{MAPA}} {{YT:id}} {{EMAIL}} {{LEGAL_TITULAR}} {{LEGAL_DPD}}
//   {{RELATED:slug,slug}} {{CARDS:slug,slug}} {{CTA:Título|Texto}} {{WA}} {{WA_ICON}} {{ARROW}}
import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import { marked } from "marked";

const ROOT = import.meta.dirname;
const OUT = path.join(ROOT, "dist");
const BASE = "https://probrehabilitacion.com";
const now = new Date();
const pad = n => String(n).padStart(2, "0");
const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
const version = today.replace(/-/g, "");

const leer = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const datos = n => yaml.load(leer(`datos/${n}.yml`));
const precios = datos("precios");
const tarjetas = Object.fromEntries(datos("tarjetas").tarjetas.map(t => [t.slug, t]));
const videos = Object.fromEntries(datos("videos").videos.map(v => [v.id, v]));
const areas = datos("areas").areas;
const layout = leer("plantilla/layout.html");

const escAttr = s => String(s ?? "").replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const jsonStr = s => '"' + String(s ?? "").replace(/<[^>]+>/g, "").replaceAll("&nbsp;", " ").replaceAll("&quot;", "\"").replaceAll("&#39;", "'").replaceAll("&amp;", "&")
  .replaceAll("\\", "\\\\").replaceAll('"', '\\"').replaceAll("\r", "").replaceAll("\n", " ") + '"';
const waUrl = t => "https://wa.me/34602628755?text=" + encodeURIComponent(t).replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
const fechaLarga = iso => new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso + "T12:00:00"));

const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const WA_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.2c0-.1-.2-.2-.4-.3z"/></svg>';

// Datos del titular (datos/legal.yml): solo se muestra lo que esté rellenado
const legal = datos("legal");
const liLegal = (etiqueta, v) => v ? `            <li>${etiqueta}: ${escAttr(v)}</li>\n` : "";
const legalTitular = (liLegal("Titular", legal.titular) + liLegal("Nombre comercial", "PROB Medicina Física y Rehabilitación")
  + liLegal("NIF", legal.nif) + liLegal("Datos registrales", legal.registro)).trimEnd();
const legalDpd = liLegal("Delegado de protección de datos", legal.dpd).trimEnd();
const conLegal = s => s.replaceAll("{{LEGAL_TITULAR}}", () => legalTitular).replaceAll(/\{\{LEGAL_DPD\}\}\n?/g, () => legalDpd && legalDpd + "\n").replaceAll("{{EMAIL}}", () => legal.email);

// Precios: {{P:clave}} / {{PD:clave}} / {{N:clave}}
function precio(s, ficha) {
  return String(s).replace(/\{\{(P|PD|N):([a-z_]+)\}\}/g, (m, t, k) => {
    if (!(k in precios)) throw new Error(`${ficha}: precio desconocido «${k}»`);
    return t === "N" ? String(precios[k]) : `${t === "PD" ? "Desde" : "desde"} ${precios[k]} €`;
  });
}

function relatedHtml(slugs, ficha) {
  let items = "";
  slugs.map(s => s.trim()).forEach((s, i) => {
    const c = tarjetas[s];
    if (!c) throw new Error(`${ficha}: ficha relacionada desconocida «${s}»`);
    const delay = ["", " reveal-delay-1", " reveal-delay-2"][i % 3];
    items += `          <a class="service-card reveal${delay}" href="/${s}/">
            <div class="service-card__img"><img src="/assets/img/${c.imagen}.jpg" alt="" width="1600" height="1067" loading="lazy"></div>
            <div class="service-card__body">
              <h3>${c.titulo}</h3>
              <p>${c.texto}</p>
              <div class="service-card__foot"><span></span><span class="arrow-link">Ver servicio ${ARROW}</span></div>
            </div>
          </a>

`;
  });
  return `    <section class="section section--mist">
      <div class="wrap">
        <div class="section-head">
          <p class="eyebrow">También te puede interesar</p>
          <h2>Servicios relacionados</h2>
        </div>
        <div class="services">
${items}        </div>
      </div>
    </section>`;
}

const ctaHtml = (t, x, wa) => `    <section class="section">
      <div class="wrap">
        <div class="cta-band reveal">
          <span class="dot dot--coral" aria-hidden="true"></span>
          <span class="dot dot--teal" aria-hidden="true"></span>
          <p class="eyebrow">Pide tu cita</p>
          <h2>${t}</h2>
          <p>${x}</p>
          <div class="btn-row">
            <a class="btn btn--wa" href="${wa}" target="_blank" rel="noopener">Pedir cita por WhatsApp</a>
            <a class="btn btn--light" href="tel:+34602628755">Llamar al 602 62 87 55</a>
          </div>
        </div>
      </div>
    </section>`;

// La revisión médica solo se declara cuando la ficha lleva «revisado: AAAA-MM-DD»
function reviewedHtml(fecha) {
  if (!fecha) return "";
  const txt = `Contenido revisado por <b>Dra. Mariana Pacheco</b>, especialista en Medicina Física y Rehabilitación · Nº col. 070853159<br>Última revisión: ${fechaLarga(fecha)}`;
  return `          <div class="reviewed"><img src="/assets/img/dra-mariana-pacheco.jpg" alt="" width="56" height="56" loading="lazy"><p style="margin:0">${txt}</p></div>`;
}

// Mapa de Google: solo se carga (y conecta con Google) al pulsar el botón
const MAPA_URL = "https://www.google.com/maps?cid=3383211823804370816";
const mapaHtml = () => `<div class="map-card map-card--mapa reveal reveal-delay-1">
            <img src="/assets/img/fachada-prob.jpg" alt="Fachada de PROB en Carrer del Pare Cerdà, 16, Palma" width="1600" height="1067" loading="lazy">
            <div class="map-card__overlay">
              <p><b style="color:var(--navy)">PROB Medicina Física y Rehabilitación</b><br>Carrer del Pare Cerdà, 16 · 07014 Palma</p>
              <div class="map-card__btns">
                <button class="btn btn--small" type="button" data-mapa="${MAPA_URL}&amp;hl=es&amp;output=embed">Ver el mapa</button>
                <a class="btn btn--ghost btn--small" href="${MAPA_URL}" target="_blank" rel="noopener">Cómo llegar</a>
              </div>
              <small>Al pulsar «Ver el mapa» se carga Google Maps, que puede usar <a href="/cookies/">cookies</a>.</small>
            </div>
          </div>`;

function precioHtml(m) {
  let h = "";
  if (m.medico !== "no") h += `              <div class="info-box info-box--violet"><h3>${m.consulta || "Consulta médica de rehabilitación"}</h3><p><b class="precio">desde ${precios.consulta} €</b><br>Valoración por la <a href="/medico-rehabilitador-palma/">médica rehabilitadora</a>.</p></div>\n`;
  if (m.eco === "yes") h += `              <div class="info-box"><h3>Con ecografía en la misma consulta</h3><p><b class="precio">desde ${precios.ecografia} €</b><br><a href="/ecografia-musculoesqueletica-palma/">Ecografía musculoesquelética</a>, si aporta información.</p></div>\n`;
  if (m.fisio !== "no") h += `              <div class="info-box info-box--teal"><h3>${m.sesion || "Sesión individual de fisioterapia"}</h3><p><b class="precio">desde ${precios.fisioterapia} €</b><br>Tratamiento individual con el <a href="/fisioterapia-palma/">fisioterapeuta</a>.</p></div>\n`;
  return `          <section id="cita">\n            <h2>Cómo te atendemos y precio</h2>\n            <div class="info-grid">\n${h}            </div>\n          </section>`;
}

// Cuerpo Markdown -> apartados <section> (para la plantilla «condicion»)
function cuerpoMarkdown(md) {
  return md.split(/^## /m).slice(1).map((trozo, i) => {
    const salto = trozo.indexOf("\n");
    const titulo = marked.parseInline(trozo.slice(0, salto).trim());
    let html = marked.parse(trozo.slice(salto + 1).trim());
    html = html.replace(/<blockquote>\s*<p>([\s\S]*?)<\/p>\s*<\/blockquote>/g, '<div class="callout"><p>$1</p></div>')
      .replace(/<p>(\{\{YT:[^}]+\}\})<\/p>/g, "$1");
    return `          <section id="s${i + 1}">\n            <h2>${titulo}</h2>\n${html.trim()}\n          </section>`;
  }).join("\n");
}

function condicionHtml(m, body, hasFaq) {
  let toc = "";
  for (const x of body.matchAll(/<section id="([^"]+)">\s*<h2>([\s\S]*?)<\/h2>/g)) toc += `            <li><a href="#${x[1]}">${x[2]}</a></li>\n`;
  if (m.precio !== "no") toc += `            <li><a href="#cita">Cómo te atendemos y precio</a></li>\n`;
  if (hasFaq) toc += `            <li><a href="#preguntas">Preguntas frecuentes</a></li>\n`;
  const faq = hasFaq ? `          <section id="preguntas">\n            <h2>Preguntas frecuentes</h2>\n{{FAQ}}\n          </section>\n` : "";
  const pre = m.precio !== "no" ? "{{PRECIO}}\n" : "";
  return `    <section class="page-hero">
      <div class="wrap">
        <div>
          <p class="eyebrow">${m.eyebrow}</p>
          <h1>${m.heading}</h1>
          <p class="lead">${m.lead}</p>
          <div class="btn-row">
            <a class="btn btn--wa" href="{{WA}}" target="_blank" rel="noopener">{{WA_ICON}} Pedir cita</a>
            <a class="btn btn--ghost" href="tel:+34602628755">602 62 87 55</a>
          </div>
        </div>
        <div class="page-hero__media">
          <span class="dot dot--teal" aria-hidden="true"></span>
          <span class="dot dot--coral" aria-hidden="true"></span>
          <div class="page-hero__photo"><img src="${m.image}" alt="${m.alt}" width="1600" height="1067" fetchpriority="high"></div>
        </div>
      </div>
    </section>
    <section class="section" style="padding-top:0">
      <div class="wrap article">
        <aside class="toc" data-toc>
          <h2>En esta página</h2>
          <ol>
${toc}          </ol>
        </aside>
        <div class="prose">
          <div class="summary reveal" style="margin-bottom:48px"><span class="summary__label">En resumen</span><p>${m.resumen}</p></div>
${body}
${pre}${faq}{{REVIEWED}}
        </div>
      </div>
    </section>
{{RELATED:${m.related}}}
{{CTA:${m.cta}}}
`;
}

const AUTORES = {
  mariana: ["Dra. Mariana Pacheco", "/equipo/dra-mariana-pacheco/", "dra-mariana-pacheco", "médica rehabilitadora"],
  luis: ["Luis Alberto León", "/equipo/luis-alberto-leon/", "luis-alberto-leon", "fisioterapeuta"],
};

// ---------------------------------------------------------------- páginas
function* fichas(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* fichas(p); else if (e.name.endsWith(".md")) yield p;
  }
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, "static"), OUT, { recursive: true });
const sitemap = [];
const errores = [];
let count = 0;

for (const file of [...fichas(path.join(ROOT, "contenido"))].sort()) {
  const rel = path.relative(ROOT, file);
  try {
    const raw = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
    const mm = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
    if (!mm) throw new Error("falta la cabecera ---");
    const fm = yaml.load(mm[1]) || {};
    if (fm.borrador === true) continue;
    // Todos los campos de texto, con los precios resueltos
    const m = {};
    for (const [k, v] of Object.entries(fm)) m[k] = typeof v === "string" ? precio(v, rel) : v;
    for (const k of ["path", "title", "description"]) if (!m[k]) throw new Error(`falta el campo «${k}»`);
    const faqs = (fm.faq || []).map(f => [precio(f.pregunta, rel), marked.parseInline(precio(f.respuesta, rel))]);
    const extra = fm.schema_extra ? precio(fm.schema_extra, rel) : "";
    const p = m.path;
    const wa = waUrl(m.wa || "Hola, quiero pedir cita en PROB");

    let main = precio(mm[2], rel).trim();
    if (m.formato === "markdown") main = cuerpoMarkdown(main);
    if (m.layout === "condicion") {
      for (const k of ["lead", "resumen"]) if (m[k]) m[k] = marked.parseInline(m[k]);
      main = condicionHtml(m, main, faqs.length > 0);
    }

    if (faqs.length) {
      let fh = `            <div class="faq">\n`;
      for (const [q, a] of faqs) fh += `              <details>\n                <summary>${q}</summary>\n                <div class="faq__a"><p>${a}</p></div>\n              </details>\n`;
      main = main.replaceAll("{{FAQ}}", fh + "            </div>");
    }
    main = main.replaceAll("{{REVIEWED}}", reviewedHtml(m.revisado ? (m.revisado instanceof Date ? m.revisado.toISOString().slice(0, 10) : String(m.revisado)) : ""));
    main = main.replaceAll("{{PRECIO}}", precioHtml(m));
    const ig = m.instagram;
    const igHtml = `          <a class="ig-card reveal" href="${ig || "https://www.instagram.com/probmfyr/"}" target="_blank" rel="noopener">
            <span class="ig-card__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6" fill="currentColor"/></svg></span>
            <span><small>@probmfyr</small><b>${ig ? "Ver el vídeo en Instagram" : "Ver nuestros vídeos en Instagram"}</b>${ig ? "Este consejo también está en vídeo, explicado por nuestro equipo." : "Mitos, ejercicios y consejos en vídeo, explicados por nuestro equipo."}</span>
          </a>`;
    main = main.replaceAll("{{INSTAGRAM}}", igHtml);
    const fechaPub = m.date instanceof Date ? m.date.toISOString().slice(0, 10) : m.date;
    if (m.author) {
      const as = m.author.split(",").map(a => AUTORES[a.trim()]);
      const byline = `          <div class="byline"><span class="byline__imgs">${as.map(x => `<img src="/assets/img/${x[2]}.jpg" alt="" width="44" height="44">`).join("")}</span><span>Por ${as.map(x => `<a href="${x[1]}">${x[0]}</a>, ${x[3]}`).join(" y ")}<br><small>Publicado el ${fechaLarga(fechaPub)}</small></span></div>`;
      main = main.replaceAll("{{BYLINE}}", byline);
    }
    main = main.replace(/\{\{RELATED:([^}]+)\}\}/g, (x, v) => relatedHtml(v.split(","), rel));
    main = main.replace(/\{\{CARDS:([^}]+)\}\}/g, (x, v) => {
      const h = relatedHtml(v === "all" ? Object.keys(tarjetas) : v.split(","), rel);
      return h.match(/<div class="services">[\s\S]*?<\/a>\s*<\/div>/)[0];
    });
    main = main.replace(/\{\{CTA:([^|}]+)\|([^}]+)\}\}/g, (x, t, s) => ctaHtml(t, s, wa));
    const ytNodes = [];
    main = main.replace(/\{\{YT:([A-Za-z0-9_-]+)\}\}/g, (x, id) => {
      const v = videos[id];
      if (!v) throw new Error(`vídeo desconocido «${id}»`);
      ytNodes.push(`{ "@type": "VideoObject", "@id": "https://www.youtube.com/watch?v=${id}", "name": ${jsonStr(v.titulo)}, "description": ${jsonStr(v.descripcion)}, "thumbnailUrl": "${BASE}/assets/img/yt-${id}.jpg", "uploadDate": "${v.fecha}", "duration": "${v.duracion}", "embedUrl": "https://www.youtube-nocookie.com/embed/${id}", "contentUrl": "https://www.youtube.com/watch?v=${id}", "publisher": { "@id": "${BASE}/#clinica" } }`);
      return `<figure class="${v.vertical ? "yt yt--v" : "yt"} reveal"><a class="yt__link" href="https://www.youtube.com/watch?v=${id}" data-yt="${id}" target="_blank" rel="noopener" aria-label="Reproducir vídeo: ${v.titulo}"><img src="/assets/img/yt-${id}.jpg" alt="" loading="lazy"><span class="yt__play" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span></a><figcaption>${v.titulo} · <span>Al reproducir, el vídeo se carga desde YouTube.</span></figcaption></figure>`;
    });
    main = conLegal(main.replaceAll("{{MAPA}}", mapaHtml));
    if (main.includes("{{AREAS}}")) {
      let ar = `        <div class="areas">\n`;
      for (const a of areas) ar += `          <div class="area reveal" id="area-${a.id}"><h3>${a.titulo}</h3><ul>${a.enlaces.map(e => `<li><a href="${e.url}">${e.texto}</a></li>`).join("")}</ul></div>\n`;
      main = main.replaceAll("{{AREAS}}", ar + "        </div>");
    }
    main = main.replaceAll("{{WA_ICON}}", WA_ICON).replaceAll("{{ARROW}}", ARROW).replaceAll("{{WA}}", wa);
    const sobra = main.match(/\{\{[^}]*\}\}/);
    if (sobra) throw new Error(`marcador sin resolver ${sobra[0]}`);

    // Migas
    let crumbHtml = "";
    const graph = [];
    if (m.crumbs) {
      const parts = ["Inicio=/", ...m.crumbs.split(";").map(s => s.trim())];
      let lis = ""; const items = [];
      parts.forEach((pp, i) => {
        const [n, u] = pp.split(/=(.*)/s);
        if (u !== undefined) { lis += `<li><a href="${u}">${n}</a></li>`; items.push(`{ "@type": "ListItem", "position": ${i + 1}, "name": ${jsonStr(n)}, "item": "${BASE}${u}" }`); }
        else { lis += `<li aria-current="page">${n}</li>`; items.push(`{ "@type": "ListItem", "position": ${i + 1}, "name": ${jsonStr(n)} }`); }
      });
      crumbHtml = `    <nav class="breadcrumb wrap" aria-label="Ruta de navegación"><ol>${lis}</ol></nav>`;
      graph.push(`{ "@type": "BreadcrumbList", "itemListElement": [ ${items.join(", ")} ] }`);
    }
    // Datos estructurados
    const pageId = `${BASE}${p}#pagina`;
    let wp = `{ "@type": "${m.reviewed === "yes" || m.entity ? "MedicalWebPage" : "WebPage"}", "@id": "${pageId}", "url": "${BASE}${p}", "name": ${jsonStr(m.title)}, "description": ${jsonStr(m.description)}, "inLanguage": "es-ES", "isPartOf": { "@id": "${BASE}/#web" }`;
    if (m.revisado) wp += `, "lastReviewed": "${m.revisado instanceof Date ? m.revisado.toISOString().slice(0, 10) : m.revisado}", "reviewedBy": { "@id": "${BASE}/equipo/dra-mariana-pacheco/#persona" }`;
    if (m.entity) wp += `, "about": { "@id": "${BASE}${p}#entidad" }`;
    wp += " }";
    if (p !== "/" && m.rawschema !== "yes") graph.push(wp);
    if (m.entity) {
      let e = `{ "@type": "${m.entity}", "@id": "${BASE}${p}#entidad", "name": ${jsonStr(m.entityname || m.title)}`;
      if (m.entity !== "MedicalCondition") e += `, "provider": { "@id": "${BASE}/#clinica" }`;
      if (m.price) e += `, "offers": { "@type": "Offer", "priceSpecification": { "@type": "PriceSpecification", "minPrice": "${precios[m.price] ?? m.price}", "priceCurrency": "EUR" } }`;
      graph.push(e + " }");
    }
    if (m.author) {
      const au = m.author.split(",").map(a => `{ "@id": "${BASE}/equipo/${a.trim() === "mariana" ? "dra-mariana-pacheco" : "luis-alberto-leon"}/#persona" }`);
      let art = `{ "@type": "BlogPosting", "@id": "${BASE}${p}#articulo", "headline": ${jsonStr(m.title)}, "description": ${jsonStr(m.description)}, "image": "${BASE}${m.image}", "datePublished": "${fechaPub}", "dateModified": "${today}", "inLanguage": "es-ES", "author": [ ${au.join(", ")} ], "publisher": { "@id": "${BASE}/#clinica" }, "mainEntityOfPage": { "@id": "${pageId}" }`;
      if (m.instagram) art += `, "video": { "@type": "VideoObject", "name": ${jsonStr(m.title)}, "url": "${m.instagram}" }`;
      graph.push(art + " }");
    }
    if (faqs.length) graph.push(`{ "@type": "FAQPage", "mainEntity": [ ${faqs.map(([q, a]) => `{ "@type": "Question", "name": ${jsonStr(q)}, "acceptedAnswer": { "@type": "Answer", "text": ${jsonStr(a)} } }`).join(", ")} ] }`);
    graph.push(...ytNodes);
    if (extra) graph.push(extra);
    const schema = `  <script type="application/ld+json">\n  { "@context": "https://schema.org", "@graph": [ ${graph.join(",\n  ")} ] }\n  </script>`;
    JSON.parse(schema.replace(/^[\s\S]*?<script[^>]*>|<\/script>[\s\S]*$/g, "")); // valida el JSON-LD

    let html = layout;
    for (const n of ["servicios", "patologias", "consejos", "equipo", "centro", "precios", "contacto"]) html = html.replaceAll(`{{NAV_${n}}}`, m.nav === n ? ' aria-current="page"' : "");
    html = html.replaceAll("{{TITLE}}", escAttr(m.title)).replaceAll("{{OGTITLE}}", escAttr(m.ogtitle || m.title))
      .replaceAll("{{DESCRIPTION}}", escAttr(m.description)).replaceAll("{{PATH}}", p)
      .replaceAll("{{IMAGE}}", m.image || "/assets/img/equipo-pacheco-leon.jpg")
      .replaceAll("{{OGTYPE}}", p === "/" ? "website" : "article")
      .replaceAll("{{ROBOTS}}", m.noindex === "yes" ? '  <meta name="robots" content="noindex, follow">' : "")
      .replaceAll("{{VERSION}}", version).replaceAll("{{SCHEMA}}", () => schema).replaceAll("{{BREADCRUMB}}", crumbHtml)
      .replaceAll("{{WA}}", wa).replaceAll("{{MAIN}}", () => main);
    html = conLegal(html);

    const dir = path.join(OUT, ...p.split("/").filter(Boolean));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.html"), html);
    if (p === "/404/") fs.writeFileSync(path.join(OUT, "404.html"), html);
    if (m.noindex !== "yes") sitemap.push(`  <url><loc>${BASE}${p}</loc><lastmod>${today}</lastmod></url>`);
    count++;
  } catch (e) {
    errores.push(`${rel}: ${e.message}`);
  }
}

fs.writeFileSync(path.join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.join("\n")}\n</urlset>\n`);
// llms.txt: precios siempre al día
const llms = path.join(OUT, "llms.txt");
if (fs.existsSync(llms)) fs.writeFileSync(llms, conLegal(precio(fs.readFileSync(llms, "utf8"), "llms.txt")));

// Panel: config.yml final (se aplanan los grupos de campos compartidos x-*)
{
  const cfg = yaml.load(leer("panel/config.src.yml"));
  for (const k of Object.keys(cfg)) if (k.startsWith("x-")) delete cfg[k];
  for (const c of cfg.collections) if (c.fields) c.fields = c.fields.flat(2);
  if (process.env.NETLIFY) delete cfg.local_backend;
  fs.mkdirSync(path.join(OUT, "admin"), { recursive: true });
  fs.writeFileSync(path.join(OUT, "admin", "config.yml"), "# Generado por build.mjs desde panel/config.src.yml\n" + yaml.dump(cfg, { lineWidth: -1, noRefs: true }));
}

if (errores.length) { console.error("ERRORES:\n" + errores.join("\n")); process.exit(1); }
console.log(`Generadas ${count} páginas · sitemap con ${sitemap.length} URLs · versión ${version}`);

// Mientras la web esté en la dirección provisional de Netlify, que los buscadores no la indexen.
// Al poner probrehabilitacion.com como dominio principal en Netlify y volver a publicar, desaparece solo.
if (process.env.NETLIFY && !(process.env.URL || "").includes("probrehabilitacion.com")) {
  fs.appendFileSync(path.join(OUT, "_headers"), "\n/*\n  X-Robots-Tag: noindex\n");
  console.log("Dirección provisional: añadido noindex");
}
