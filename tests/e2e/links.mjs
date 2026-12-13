#!/usr/bin/env node
/**
 * Verificação de links do site gerado.
 *   npm run links              (internos + âncoras + externos)
 *   npm run links -- --internal (somente internos e âncoras, sem rede)
 * Saída: tests/output/links.json
 */
import { readFileSync, readdirSync, statSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const OUT = join(ROOT, 'tests/output');
mkdirSync(OUT, { recursive: true });
const INTERNAL_ONLY = process.argv.includes('--internal');
const SKIP_DIRS = new Set(['.git', 'node_modules', '.idea', 'tests', 'docs', 'content', 'tools']);

const htmlFiles = [];
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    if (SKIP_DIRS.has(f)) continue;
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (f.endsWith('.html')) htmlFiles.push(p);
  }
})(ROOT);

const idCache = new Map();
const idsOf = file => {
  if (!idCache.has(file)) idCache.set(file, new Set([...readFileSync(file, 'utf8').matchAll(/\sid="([^"]+)"/g)].map(m => m[1])));
  return idCache.get(file);
};

const broken = [];
const external = new Map();
let internalCount = 0;
for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  const from = relative(ROOT, file).replace(/\\/g, '/');
  const isNotFound = from === '404.html';
  for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const url = m[1].replace(/&amp;/g, '&');
    if (/^(mailto:|tel:|data:)/.test(url)) continue;
    if (/^https?:\/\//.test(url)) {
      if (!external.has(url)) external.set(url, new Set());
      external.get(url).add(from);
      continue;
    }
    if (isNotFound) continue; // 404.html usa caminhos absolutos do subdiretório publicado
    internalCount++;
    const [pathPart, hash] = url.split('#');
    const clean = pathPart.split('?')[0];
    const target = clean ? resolve(dirname(file), clean) : file;
    let real = target;
    if (existsSync(real) && statSync(real).isDirectory()) real = join(real, 'index.html');
    if (!existsSync(real)) { broken.push({ from, url, reason: 'arquivo inexistente' }); continue; }
    if (hash && real.endsWith('.html') && !idsOf(real).has(decodeURIComponent(hash))) broken.push({ from, url, reason: `âncora #${hash} inexistente` });
  }
}

console.log(`${htmlFiles.length} páginas · ${internalCount} links internos verificados · ${broken.length} quebrado(s)`);
for (const b of broken.slice(0, 50)) console.log(`  ✖ ${b.from} → ${b.url} (${b.reason})`);

const externalResults = [];
if (!INTERNAL_ONLY) {
  // Links de compartilhamento são montados por artigo; validamos só os destinos de conteúdo.
  // Canonical/OG do próprio site ainda não publicado são validados como links internos.
  const SITE = JSON.parse(readFileSync(join(ROOT, 'data/config.json'), 'utf8')).site.siteUrl;
  const urls = [...external.keys()].filter(u => !u.startsWith(SITE) && !/wa\.me\/\?text=|linkedin\.com\/sharing/.test(u));
  console.log(`Verificando ${urls.length} links externos…`);
  const check = async url => {
    for (const method of ['HEAD', 'GET']) {
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 20000);
        const res = await fetch(url, { method, redirect: 'follow', signal: ctrl.signal, headers: { 'User-Agent': 'Mozilla/5.0 (link-check; portal educacional)', Accept: 'text/html,application/xhtml+xml,*/*' } });
        clearTimeout(t);
        if (res.ok || method === 'GET') return { url, status: res.status, finalUrl: res.url };
      } catch (e) {
        if (method === 'GET') return { url, status: 0, error: String(e.cause?.code || e.name || e) };
      }
    }
  };
  const queue = [...urls];
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (queue.length) {
      const u = queue.shift();
      const r = await check(u);
      r.pages = [...external.get(u)].slice(0, 3);
      externalResults.push(r);
    }
  }));
  const bad = externalResults.filter(r => !(r.status >= 200 && r.status < 400));
  // 401/403/429 costumam indicar bloqueio de robôs, não link quebrado: listados à parte para conferência manual.
  const blocked = bad.filter(r => [401, 403, 405, 429].includes(r.status));
  const failed = bad.filter(r => ![401, 403, 405, 429].includes(r.status));
  console.log(`Externos: ${externalResults.length - bad.length} OK · ${blocked.length} bloqueado(s) para robôs (conferir manualmente) · ${failed.length} com falha`);
  for (const r of blocked) console.log(`  ? ${r.status} ${r.url}`);
  for (const r of failed) console.log(`  ✖ ${r.status || r.error} ${r.url} (em ${r.pages.join(', ')})`);
}

writeFileSync(join(OUT, 'links.json'), JSON.stringify({ at: new Date().toISOString(), pages: htmlFiles.length, internalCount, broken, external: externalResults.sort((a, b) => a.url.localeCompare(b.url)) }, null, 2));
process.exit(broken.length ? 1 : 0);
