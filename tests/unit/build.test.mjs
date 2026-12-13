import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeHtml } from '../../tools/lib/sanitize.mjs';
import { esc, jsonForScript, slugify } from '../../tools/lib/html.mjs';
import { rootFor, canonicalFor } from '../../tools/lib/layout.mjs';

test('sanitizeHtml remove scripts, handlers e URLs perigosas', () => {
  const out = sanitizeHtml('<p onclick="x()">oi</p><script>alert(1)</script><a href="javascript:alert(1)">l</a><iframe src="x"></iframe><img src="a.png" onerror="x">');
  assert.doesNotMatch(out, /<script|onclick|onerror|javascript:|<iframe/i);
  assert.match(out, /<p>oi<\/p>/);
});

test('esc e jsonForScript impedem quebra de contexto HTML', () => {
  assert.equal(esc('<a href="x">\'&'), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
  const s = jsonForScript({ t: '</script><script>alert(1)</script>' });
  assert.doesNotMatch(s, /<\/script>/i);
  assert.deepEqual(JSON.parse(s), { t: '</script><script>alert(1)</script>' });
});

test('caminhos relativos funcionam em raiz ou subdiretório', () => {
  assert.equal(rootFor('index.html'), './');
  assert.equal(rootFor('curso/index.html'), '../');
  assert.equal(rootFor('curso/modulo/aula.html'), '../../');
  assert.equal(canonicalFor('https://exemplo.org/Bioinformatica/', 'curso/index.html'), 'https://exemplo.org/Bioinformatica/curso/');
  assert.equal(canonicalFor('https://exemplo.org/Bioinformatica/', 'index.html'), 'https://exemplo.org/Bioinformatica/');
  assert.equal(slugify('Genômica Comparativa'), 'genomica-comparativa');
});

test('SEO: busca interna com noindex, follow e fora do sitemap; páginas educacionais e artigos indexáveis', async () => {
  const { readFileSync } = await import('node:fs');
  const read = p => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
  assert.match(read('busca/index.html'), /<meta name="robots" content="noindex, follow">/);
  const sitemap = read('sitemap.xml');
  assert.doesNotMatch(sitemap, /busca\//);
  for (const p of ['index.html', 'curso/index.html', 'curso/variant-calling/identificacao-de-variantes.html', 'glossario/index.html', 'blog/artigos/instalando-biopython.html']) {
    assert.doesNotMatch(read(p), /name="robots"[^>]*noindex/, `${p} não deve ter noindex`);
  }
  assert.match(sitemap, /curso\/variant-calling\/identificacao-de-variantes\.html/);
  assert.match(sitemap, /blog\/artigos\/instalando-biopython\.html/);
});

test('Institucional: CNPJ válido e exibido; sem créditos ou perfis pessoais; JSON-LD com a organização', async () => {
  const { readFileSync, readdirSync, statSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { isValidCnpj } = await import('../../tools/lib/validate.mjs');
  const ROOT = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
  const cfg = JSON.parse(readFileSync(join(ROOT, 'data/config.json'), 'utf8'));
  assert.equal(cfg.institution.cnpj, '17.503.896/0001-24');
  assert.ok(isValidCnpj(cfg.institution.cnpj));
  for (const bad of ['17.503.896/0001-25', '17503896000124', '11.111.111/1111-11', null]) assert.equal(isValidCnpj(bad), false, String(bad));
  assert.equal(cfg.author, undefined, 'config sem bloco de autor pessoal');

  const skip = new Set(['node_modules', '.git', 'tests', 'tools', 'docs', 'data', 'content', '.idea']);
  const html = [];
  const walk = d => { for (const n of readdirSync(d)) { const p = join(d, n); if (skip.has(n)) continue; if (statSync(p).isDirectory()) walk(p); else if (n.endsWith('.html')) html.push(p); } };
  walk(ROOT);
  assert.ok(html.length > 100);
  const personal = /Anderson|Tamborim|linkedin\.com\/in\/|lattes\.cnpq|medium\.com\/@|github\.com\/andersonmatte\/?["'<\s]/;
  for (const p of html) {
    const s = readFileSync(p, 'utf8');
    assert.doesNotMatch(s, personal, p);
    for (const m of s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      const items = [].concat(JSON.parse(m[1]));
      for (const it of items) if (it.author) assert.equal(it.author['@type'], 'Organization', `${p}: author`);
    }
  }
  const read = p => readFileSync(join(ROOT, p), 'utf8');
  for (const p of ['index.html', 'sobre/index.html', 'privacidade/index.html', 'termos/index.html']) assert.ok(read(p).includes('17.503.896/0001-24'), `CNPJ em ${p}`);
  assert.match(read('index.html'), /"taxID":"17\.503\.896\/0001-24"/);
  const cert = read('certificacao/index.html');
  assert.match(cert, /emitida pela <strong>Webmatte Soluções Web<\/strong>/);
  assert.match(cert, /gratuito/);
  assert.match(cert, /Nenhum certificado é emitido nesta versão/);
  assert.doesNotMatch(cert, /ABED/);
});
