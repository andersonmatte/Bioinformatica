// Sanitização do HTML dos artigos do blog em tempo de build (defesa em profundidade; a CSP continua ativa).
//
// Abordagem: tokenização + lista de permissões (allowlist) + reserialização.
//  - O HTML de entrada é dividido em tokens (texto, tag de abertura, tag de fechamento, comentário).
//  - Somente elementos e atributos da allowlist são emitidos; o restante é descartado.
//  - Valores de atributo são DECODIFICADOS (entidades), validados e REESCAPADOS na saída. Assim, o navegador
//    recebe exatamente o valor que foi validado: entidades, caracteres de controle e sintaxe malformada
//    não conseguem reconstruir "javascript:" nem criar atributos novos.
//  - O texto é reescapado; nenhuma marcação de entrada é copiada literalmente para a saída.
//  - Atributos id do conteúdo recebem o prefixo "post-" (e links "#id" são ajustados), evitando colisão com
//    identificadores reservados da aplicação (page-data, conteudo, mobile-nav, PortalBioNative etc.).
// Sem dependências: roda no Node durante o build; nada é executado no navegador.

const VOID = new Set(['br', 'hr', 'img', 'wbr', 'col']);

const ALLOWED = new Set([
  'p', 'br', 'hr', 'strong', 'b', 'em', 'i', 'u', 's', 'small', 'sub', 'sup', 'mark', 'code', 'pre', 'kbd', 'samp',
  'blockquote', 'q', 'cite', 'abbr', 'span', 'div', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'dl', 'dt', 'dd',
  'a', 'img', 'figure', 'figcaption', 'table', 'caption', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'colgroup', 'col',
  'details', 'summary', 'wbr'
]);
// O h1 da página já é o título do artigo: h1 no conteúdo vira h2.
const RENAME = { h1: 'h2' };

// Elementos descartados junto com todo o conteúdo.
const DROP_WITH_CONTENT = new Set([
  'script', 'style', 'template', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'noscript', 'noembed',
  'noframes', 'textarea', 'title', 'xmp', 'plaintext', 'svg', 'math', 'select', 'option', 'form', 'button', 'head',
  'base', 'link', 'meta', 'audio', 'video', 'canvas', 'dialog', 'portal'
]);
// Elementos cujo conteúdo é texto bruto para o navegador (não pode ser tokenizado como HTML).
const RAW_TEXT = new Set(['script', 'style', 'iframe', 'noembed', 'noframes', 'noscript', 'textarea', 'title', 'xmp']);

const GLOBAL_ATTRS = new Set(['title', 'lang', 'dir', 'id', 'class']);
const TAG_ATTRS = {
  a: new Set(['href', 'target']),
  img: new Set(['src', 'alt', 'width', 'height', 'srcset', 'sizes']),
  td: new Set(['colspan', 'rowspan']),
  th: new Set(['colspan', 'rowspan', 'scope']),
  col: new Set(['span']),
  colgroup: new Set(['span']),
  ol: new Set(['start', 'reversed']),
  blockquote: new Set(['cite']),
  q: new Set(['cite']),
  pre: new Set(['spellcheck']),
  details: new Set(['open'])
};
const URL_ATTRS = new Set(['href', 'src', 'cite']);
const CLASS_RE = /^(ql-syntax|language-[a-z0-9+#-]{1,30})$/i;
const ID_RE = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
export const CONTENT_ID_PREFIX = 'post-';

const NAMED = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', colon: ':', tab: '\t', newline: '\n',
  lpar: '(', rpar: ')', sol: '/', bsol: '\\', period: '.', comma: ',', excl: '!', num: '#', percnt: '%',
  equals: '=', semi: ';', hellip: '…', mdash: '—', ndash: '–', laquo: '«', raquo: '»',
  copy: '©', reg: '®', deg: '°', middot: '·', times: '×', rarr: '→', larr: '←',
  ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', bull: '•'
};

/** Decodifica referências de caractere (numéricas, com ou sem ';', e nomeadas conhecidas). */
export function decodeEntities(s) {
  return String(s).replace(/&(#[xX][0-9a-fA-F]+|#[0-9]+|[A-Za-z][A-Za-z0-9]*);?/g, (m, ref) => {
    if (ref[0] === '#') {
      const cp = ref[1] === 'x' || ref[1] === 'X' ? parseInt(ref.slice(2), 16) : parseInt(ref.slice(1), 10);
      if (!Number.isFinite(cp) || cp <= 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) return '�';
      return String.fromCodePoint(cp);
    }
    const v = NAMED[ref] ?? NAMED[ref.toLowerCase()];
    return v !== undefined && m.endsWith(';') ? v : (v !== undefined && /^(amp|lt|gt|quot|nbsp)$/i.test(ref) ? v : m);
  });
}

const escText = s => s.replace(/&(?!(#[xX][0-9a-fA-F]+|#[0-9]+|[A-Za-z][A-Za-z0-9]*);)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Valida uma URL já decodificada. Retorna a URL normalizada ou null.
 * Segue o parser de URL dos navegadores: remove TAB/LF/CR em qualquer posição e espaços/controles nas pontas.
 */
export function safeUrl(raw, { allowDataImage = false } = {}) {
  const v = String(raw).replace(/[\t\n\r]/g, '').replace(/^[\u0000- ]+|[\u0000- ]+$/g, '');
  if (/[\u0000-\u001f\u007f]/.test(v)) return null;
  const scheme = v.match(/^([A-Za-z][A-Za-z0-9+.-]*):/);
  if (!scheme) return v.startsWith('\\') ? null : v; // relativa (inclui "#ancora", "../x" e "//host")
  const s = scheme[1].toLowerCase();
  if (s === 'http' || s === 'https' || s === 'mailto') return v;
  if (allowDataImage && s === 'data' && /^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=\s]+$/i.test(v)) return v;
  return null;
}

function cleanSrcset(value) {
  const parts = value.split(',').map(p => p.trim()).filter(Boolean);
  const out = [];
  for (const part of parts) {
    const [url, ...desc] = part.split(/\s+/);
    const ok = safeUrl(url);
    if (!ok || ok.includes(',')) return null;
    if (desc.length > 1 || (desc[0] && !/^\d+(\.\d+)?[wx]$/.test(desc[0]))) return null;
    out.push([ok, ...desc].join(' '));
  }
  return out.length ? out.join(', ') : null;
}

/** Tokenizador tolerante (inspirado no algoritmo de tokenização do HTML). */
function* tokenize(html) {
  let i = 0;
  const n = html.length;
  while (i < n) {
    const lt = html.indexOf('<', i);
    if (lt === -1) { yield { type: 'text', value: html.slice(i) }; return; }
    if (lt > i) yield { type: 'text', value: html.slice(i, lt) };
    i = lt;
    const next = html[i + 1];
    if (html.startsWith('<!--', i)) {
      // Como no navegador: "<!-->" e "<!--->" fecham imediatamente; "-->" ou "--!>" encerram o comentário.
      if (html.startsWith('<!-->', i)) { i += 5; continue; }
      if (html.startsWith('<!--->', i)) { i += 6; continue; }
      const m = /--!?>/g;
      m.lastIndex = i + 4;
      const end = m.exec(html);
      i = end ? end.index + end[0].length : n;
      continue;
    }
    if (next === '!' || next === '?') { // doctype, CDATA, instruções de processamento: descartados
      const end = html.indexOf('>', i + 2);
      i = end === -1 ? n : end + 1;
      continue;
    }
    const isEnd = next === '/';
    const nameStart = isEnd ? i + 2 : i + 1;
    if (!/[A-Za-z]/.test(html[nameStart] || '')) { // "<" solto é texto
      if (isEnd && html[nameStart] === '>') { i = nameStart + 1; continue; } // "</>" é ignorado pelo navegador
      yield { type: 'text', value: '<' };
      i += 1;
      continue;
    }
    let j = nameStart;
    while (j < n && !/[\s/>]/.test(html[j])) j++;
    const name = html.slice(nameStart, j).toLowerCase();
    const attrs = [];
    let selfClosing = false;
    // Atributos (regras do estado "before attribute name" do HTML: "/" e espaços separam atributos)
    while (j < n && html[j] !== '>') {
      const c = html[j];
      if (/\s/.test(c) || c === '/') { if (c === '/' && html[j + 1] === '>') selfClosing = true; j++; continue; }
      let k = j + 1; // o primeiro caractere pode ser "=" (vira parte do nome, como no navegador)
      while (k < n && !/[\s/>=]/.test(html[k])) k++;
      const aname = html.slice(j, k).toLowerCase();
      j = k;
      while (j < n && /\s/.test(html[j])) j++;
      let value = '';
      if (html[j] === '=') {
        j++;
        while (j < n && /\s/.test(html[j])) j++;
        const q = html[j];
        if (q === '"' || q === "'") {
          const end = html.indexOf(q, j + 1);
          if (end === -1) { j = n; break; }
          value = html.slice(j + 1, end);
          j = end + 1;
        } else {
          let k2 = j;
          while (k2 < n && !/[\s>]/.test(html[k2])) k2++;
          value = html.slice(j, k2);
          j = k2;
        }
      }
      attrs.push([aname, value]);
    }
    if (j >= n) return; // tag sem ">" até o fim: o navegador também a descarta
    i = j + 1;
    if (isEnd) { yield { type: 'end', name }; continue; }
    yield { type: 'start', name, attrs, selfClosing };
    if (RAW_TEXT.has(name)) { // pula o texto bruto até o fechamento correspondente
      const close = new RegExp(`</${name}(?=[\\s/>])`, 'ig');
      close.lastIndex = i;
      const m = close.exec(html);
      if (!m) return;
      const gt = html.indexOf('>', m.index);
      i = gt === -1 ? n : gt + 1;
      yield { type: 'end', name };
    }
  }
}

function cleanAttrs(tag, attrs) {
  const out = [];
  const seen = new Set();
  for (const [name, rawValue] of attrs) {
    if (seen.has(name)) continue; // como o navegador: vale a primeira ocorrência
    seen.add(name);
    if (!(GLOBAL_ATTRS.has(name) || (TAG_ATTRS[tag] && TAG_ATTRS[tag].has(name)))) continue;
    let value = decodeEntities(rawValue);
    if (URL_ATTRS.has(name)) {
      value = safeUrl(value, { allowDataImage: tag === 'img' && name === 'src' });
      if (value === null) continue;
      if (name === 'href' && value.startsWith('#') && ID_RE.test(value.slice(1)) && !value.startsWith(`#${CONTENT_ID_PREFIX}`)) value = `#${CONTENT_ID_PREFIX}${value.slice(1)}`;
    } else if (name === 'srcset') {
      value = cleanSrcset(value);
      if (value === null) continue;
    } else if (name === 'id') {
      if (!ID_RE.test(value)) continue;
      if (!value.startsWith(CONTENT_ID_PREFIX)) value = CONTENT_ID_PREFIX + value;
    } else if (name === 'class') {
      value = value.split(/\s+/).filter(c => CLASS_RE.test(c)).join(' ');
      if (!value) continue;
    } else if (name === 'target') {
      if (value.toLowerCase() !== '_blank') continue;
      value = '_blank';
    } else if (['width', 'height', 'colspan', 'rowspan', 'span', 'start'].includes(name)) {
      if (!/^\d{1,4}$/.test(value)) continue;
    } else if (name === 'scope') {
      if (!/^(row|col|rowgroup|colgroup)$/.test(value)) continue;
    } else if (name === 'spellcheck') {
      if (!/^(true|false)$/.test(value)) continue;
    } else if (name === 'dir') {
      if (!/^(ltr|rtl|auto)$/.test(value)) continue;
    } else if (name === 'reversed' || name === 'open') {
      value = '';
    } else if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) {
      continue;
    }
    out.push([name, value]);
  }
  if (tag === 'a') {
    const href = out.find(([k]) => k === 'href');
    if (href && /^https?:/i.test(href[1])) out.push(['rel', 'noopener noreferrer']);
  }
  if (tag === 'img') {
    if (!out.some(([k]) => k === 'src')) return null; // imagem sem fonte segura é descartada
    if (!out.some(([k]) => k === 'alt')) out.push(['alt', '']);
    out.push(['loading', 'lazy'], ['decoding', 'async']);
  }
  return out.map(([k, v]) => (v === '' && (k === 'reversed' || k === 'open') ? ` ${k}` : ` ${k}="${escAttr(v)}"`)).join('');
}

export function sanitizeHtml(html) {
  const input = String(html ?? '');
  let out = '';
  const stack = [];
  let dropping = null; // { name, depth }
  for (const tok of tokenize(input)) {
    if (dropping) {
      if (tok.type === 'start' && tok.name === dropping.name && !tok.selfClosing) dropping.depth++;
      else if (tok.type === 'end' && tok.name === dropping.name && --dropping.depth === 0) dropping = null;
      continue;
    }
    if (tok.type === 'text') { out += escText(tok.value); continue; }
    const name = RENAME[tok.name] || tok.name;
    if (tok.type === 'start') {
      if (DROP_WITH_CONTENT.has(tok.name)) {
        if (!tok.selfClosing && !['base', 'link', 'meta', 'embed'].includes(tok.name)) dropping = { name: tok.name, depth: 1 };
        continue;
      }
      if (!ALLOWED.has(name)) continue; // desembrulha: mantém apenas o conteúdo
      const attrs = cleanAttrs(name, tok.attrs);
      if (attrs === null) continue;
      out += `<${name}${attrs}>`;
      if (!VOID.has(name)) stack.push(name);
      continue;
    }
    // fechamento
    if (!ALLOWED.has(name) || VOID.has(name)) continue;
    const idx = stack.lastIndexOf(name);
    if (idx === -1) continue;
    while (stack.length > idx) out += `</${stack.pop()}>`;
  }
  while (stack.length) out += `</${stack.pop()}>`;
  return out;
}
