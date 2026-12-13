// Sanitização de HTML de artigos do blog em tempo de build (defesa em profundidade).
// O conteúdo vem de blog/json/*.json, versionado no Git e revisado pelo autor.
// Mesmo assim, removemos elementos e atributos ativos antes de publicar.

const BLOCKED_ELEMENTS = ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'textarea', 'select', 'link', 'meta', 'base', 'frame', 'frameset', 'applet', 'svg', 'math', 'template'];

export function sanitizeHtml(html) {
  let out = String(html ?? '');
  // Remove comentários
  out = out.replace(/<!--[\s\S]*?-->/g, '');
  for (const tag of BLOCKED_ELEMENTS) {
    out = out.replace(new RegExp(`<${tag}\\b[\\s\\S]*?<\\/${tag}\\s*>`, 'gi'), '');
    out = out.replace(new RegExp(`<\\/?${tag}\\b[^>]*>`, 'gi'), '');
  }
  // Remove manipuladores de evento (onclick=..., onerror=...) e atributos style
  out = out.replace(/\s(on[a-z]+|style|srcdoc|formaction)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  // Neutraliza URLs perigosas em href/src
  out = out.replace(/\s(href|src|xlink:href)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi, (m, attr, _q, d, s, u) => {
    const value = (d ?? s ?? u ?? '').trim();
    const normalized = value.replace(/[\s\u0000-\u001f]/g, '').toLowerCase();
    if (/^(javascript|vbscript|data):/.test(normalized) && !/^data:image\/(png|jpeg|webp|gif);/.test(normalized)) {
      return ` ${attr}="#"`;
    }
    return ` ${attr}="${value.replace(/"/g, '&quot;')}"`;
  });
  // Links externos abertos em nova aba recebem rel seguro
  out = out.replace(/<a\b([^>]*)>/gi, (m, attrs) => {
    let a = attrs.replace(/\srel\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    if (/\shref\s*=\s*"https?:\/\//i.test(a)) a += ' rel="noopener noreferrer"';
    return `<a${a}>`;
  });
  // Imagens: carregamento preguiçoso
  out = out.replace(/<img\b(?![^>]*\sloading=)([^>]*)>/gi, '<img loading="lazy" decoding="async"$1>');
  return out;
}
