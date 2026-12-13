import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeHtml, safeUrl, decodeEntities, CONTENT_ID_PREFIX } from '../../tools/lib/sanitize.mjs';
import { PAYLOADS, LEGIT } from '../security/payloads.mjs';

const DANGEROUS_TAG = /<\/?(script|iframe|frame|object|embed|svg|math|style|form|input|button|base|meta|link|template|textarea|title|noscript|isindex|select|option)\b/i;
const ALLOWED_SCHEME = /^(https?|mailto):/i;

/** Verifica a saída canônica do sanitizador (atributos sempre entre aspas duplas). */
function assertSafe(name, out) {
  assert.doesNotMatch(out, DANGEROUS_TAG, `${name}: elemento perigoso na saída: ${out}`);
  for (const m of out.matchAll(/<[a-z0-9]+((?:\s[a-z-]+(?:="[^"]*")?)*)\s*>/gi)) {
    for (const a of m[1].matchAll(/\s([a-z-]+)(?:="([^"]*)")?/gi)) {
      const [, attr, raw = ''] = a;
      assert.doesNotMatch(attr, /^(on[a-z]+|style|srcdoc|formaction|name|xlink:href|action|data)$/i, `${name}: atributo perigoso ${attr}: ${out}`);
      const value = decodeEntities(raw);
      if (attr === 'href' || attr === 'src' || attr === 'cite') {
        const v = value.replace(/[\t\n\r]/g, '').trim();
        if (/^[a-z][a-z0-9+.-]*:/i.test(v)) assert.match(v, attr === 'src' ? /^(https?:|data:image\/(png|jpeg|gif|webp);base64,)/i : ALLOWED_SCHEME, `${name}: esquema não permitido em ${attr}: ${v}`);
        assert.doesNotMatch(v, /[\u0000-\u001f]/, `${name}: caractere de controle em ${attr}`);
      }
      if (attr === 'srcset') for (const c of value.split(',')) assert.doesNotMatch(c.trim(), /^[a-z][a-z0-9+.-]*:(?!\/\/)/i, `${name}: srcset inseguro`);
      if (attr === 'id') assert.ok(value.startsWith(CONTENT_ID_PREFIX), `${name}: id sem prefixo: ${value}`);
    }
  }
  // Nenhuma sequência que o navegador possa decodificar em "javascript:" (com entidades, controles ou maiúsculas)
  const decoded = decodeEntities(out).replace(/[\u0000- ]/g, '').toLowerCase();
  assert.doesNotMatch(decoded, /(href|src|srcset|cite)="[^"]*(javascript|vbscript|data:text):/, `${name}: esquema perigoso após decodificação`);
}

for (const [name, html] of PAYLOADS) {
  test(`sanitizeHtml bloqueia: ${name}`, () => assertSafe(name, sanitizeHtml(html)));
}

for (const [name, html, expected] of LEGIT) {
  test(`sanitizeHtml preserva conteúdo legítimo: ${name}`, () => assert.match(sanitizeHtml(html), expected));
}

test('safeUrl: esquemas permitidos, relativos e normalização do navegador', () => {
  assert.equal(safeUrl('https://x.org/a'), 'https://x.org/a');
  assert.equal(safeUrl('mailto:a@b.c'), 'mailto:a@b.c');
  assert.equal(safeUrl('../a.html#b'), '../a.html#b');
  assert.equal(safeUrl('  https://x.org  '), 'https://x.org');
  for (const bad of ['javascript:x', ' JAVASCRIPT:x', 'java\tscript:x', 'java\nscript:x', '\u0001javascript:x', 'vbscript:x', 'data:text/html,x', 'file:///etc/passwd', 'java\u0000script:x']) {
    assert.equal(safeUrl(bad), null, bad);
  }
  assert.equal(safeUrl('data:image/png;base64,AAAA', { allowDataImage: true }), 'data:image/png;base64,AAAA');
  assert.equal(safeUrl('data:image/svg+xml,<svg>', { allowDataImage: true }), null);
});

test('decodeEntities cobre formas numéricas, sem ponto e vírgula e nomeadas', () => {
  assert.equal(decodeEntities('&#106;&#x61;&#118;ascript&colon;'), 'javascript:');
  assert.equal(decodeEntities('&amp;&lt;&gt;&quot;'), '&<>"');
  assert.equal(decodeEntities('&#106avascript'), 'javascript');
  assert.equal(decodeEntities('&naoexiste;'), '&naoexiste;');
});

test('a saída é estável (sanitizar duas vezes não altera o resultado)', () => {
  for (const [, html] of [...PAYLOADS, ...LEGIT]) {
    const once = sanitizeHtml(html);
    assert.equal(sanitizeHtml(once), once);
  }
});
