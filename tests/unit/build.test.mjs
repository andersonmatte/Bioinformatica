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
