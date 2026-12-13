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
