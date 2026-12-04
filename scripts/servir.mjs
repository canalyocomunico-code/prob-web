// Servidor local de dist/ para previsualizar:  node scripts/servir.mjs  ->  http://localhost:8080
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const DIST = path.resolve(import.meta.dirname, "..", "dist");
const T = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".yml": "text/yaml; charset=utf-8", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".pdf": "application/pdf" };
http.createServer((req, res) => {
  let f = path.join(DIST, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { res.writeHead(404, { "Content-Type": T[".html"] }); return res.end(fs.readFileSync(path.join(DIST, "404.html"))); }
  res.writeHead(200, { "Content-Type": T[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-cache" }); fs.createReadStream(f).pipe(res);
}).listen(8080, () => console.log("Web en http://localhost:8080"));
