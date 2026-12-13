// Tiny static server for local play: node serve.ts [port]
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "game");
const port = Number(process.argv[2] || 8077);
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

createServer((req, res) => {
  const url = new URL(req.url || "/", "http://localhost");
  let path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, "");
  if (path === "/" || path === ".") path = "/index.html";
  const file = join(root, path);
  if (!file.startsWith(root) || !existsSync(file)) {
    res.writeHead(404); res.end("not found"); return;
  }
  const ext = path.slice(path.lastIndexOf("."));
  res.writeHead(200, { "content-type": types[ext] || "application/octet-stream" });
  res.end(readFileSync(file));
}).listen(port, () => console.log("serving game/ on http://localhost:" + port));
