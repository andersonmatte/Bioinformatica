#!/usr/bin/env node
/**
 * Servidor estático local que simula o GitHub Pages em subdiretório.
 *   node tools/serve.mjs [--port 8080] [--base /Bioinformatica/]
 * O site fica em http://localhost:8080/Bioinformatica/ (base configurável; use --base / para a raiz).
 * Somente para desenvolvimento: sem dependências externas.
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? args[i + 1] : def; };
const PORT = Number(opt('--port', process.env.PORT || 8080));
let BASE = opt('--base', '/Bioinformatica/');
if (!BASE.startsWith('/')) BASE = `/${BASE}`;
if (!BASE.endsWith('/')) BASE += '/';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.md': 'text/markdown; charset=utf-8', '.pdf': 'application/pdf'
};

async function send(res, file, status = 200) {
  const body = await readFile(file);
  res.writeHead(status, { 'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
  res.end(body);
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    let path = decodeURIComponent(url.pathname);
    if (path === '/' && BASE !== '/') { res.writeHead(302, { Location: BASE }); res.end(); return; }
    if (!path.startsWith(BASE)) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Fora do diretório base.'); return; }
    path = path.slice(BASE.length);
    const target = normalize(join(ROOT, path));
    if (target !== ROOT && !target.startsWith(ROOT + sep)) { res.writeHead(403); res.end(); return; }
    if (/[\\/](\.git|node_modules|\.idea)([\\/]|$)/.test(target)) { res.writeHead(404); res.end(); return; }
    let file = target;
    const s = await stat(file).catch(() => null);
    if (s && s.isDirectory()) {
      if (!url.pathname.endsWith('/')) { res.writeHead(301, { Location: `${url.pathname}/` }); res.end(); return; }
      file = join(file, 'index.html');
    }
    if (await stat(file).then(x => x.isFile()).catch(() => false)) return await send(res, file);
    return await send(res, join(ROOT, '404.html'), 404);
  } catch (e) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Erro interno do servidor de desenvolvimento.');
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Portal Bioinformática em http://localhost:${PORT}${BASE}`);
});
