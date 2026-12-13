import { createHash } from 'node:crypto';
import { esc, icon, brandMark, jsonForScript } from './html.mjs';

// Script mínimo executado antes da pintura para evitar "flash" de tema.
// O hash SHA-256 é incluído na Content-Security-Policy.
export const THEME_BOOT = "(function(){try{var t=localStorage.getItem('pbio:theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.setAttribute('data-theme',t)}catch(e){document.documentElement.setAttribute('data-theme','light')}document.documentElement.classList.add('js')})();";
const THEME_BOOT_HASH = createHash('sha256').update(THEME_BOOT).digest('base64');

export const CSP = [
  "default-src 'self'",
  `script-src 'self' 'sha256-${THEME_BOOT_HASH}'`,
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'"
].join('; ');

export const NAV = [
  { key: 'inicio', label: 'Início', href: 'index.html' },
  { key: 'curso', label: 'Curso', href: 'curso/index.html' },
  { key: 'aprendizado', label: 'Meu aprendizado', href: 'aprendizado/index.html' },
  { key: 'ferramentas', label: 'Ferramentas', href: 'ferramentas/index.html' },
  { key: 'biblioteca', label: 'Biblioteca', href: 'biblioteca/index.html' },
  { key: 'blog', label: 'Blog', href: 'blog/index.html' },
  { key: 'sobre', label: 'Sobre', href: 'sobre/index.html' }
];

const EXTRA_NAV = [
  { label: 'Laboratório', href: 'laboratorio/index.html' },
  { label: 'Glossário', href: 'glossario/index.html' },
  { label: 'Certificação', href: 'certificacao/index.html' },
  { label: 'Contato', href: 'contato/index.html' }
];

export function rootFor(path) {
  const depth = path.split('/').length - 1;
  return depth ? '../'.repeat(depth) : './';
}

export function canonicalFor(siteUrl, path) {
  const clean = path.replace(/(^|\/)index\.html$/, '$1');
  return new URL(clean, siteUrl).href;
}

export function breadcrumb(items, root) {
  if (!items || !items.length) return '';
  const li = items.map((it, i) => {
    const last = i === items.length - 1;
    return last
      ? `<li><span aria-current="page">${esc(it.label)}</span></li>`
      : `<li><a href="${root}${it.href}">${esc(it.label)}</a></li>`;
  }).join('');
  return `<nav class="breadcrumb" aria-label="Trilha de navegação"><ol>${li}</ol></nav>`;
}

export function breadcrumbJsonLd(items, siteUrl) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.label,
      ...(it.href ? { item: canonicalFor(siteUrl, it.href) } : {})
    }))
  };
}

function header(root, active) {
  const links = NAV.map(n => `<li><a class="nav-link" href="${root}${n.href}"${n.key === active ? ' aria-current="page"' : ''}>${esc(n.label)}</a></li>`).join('');
  const extra = EXTRA_NAV.map(n => `<a class="chip" href="${root}${n.href}">${esc(n.label)}</a>`).join('');
  return `<header class="site-header">
  <div class="container header-inner">
    <a class="brand" href="${root}index.html">${brandMark()}<span class="brand-text">Portal Bioinformática<small>Webmatte Soluções Web</small></span></a>
    <nav class="nav" aria-label="Principal"><ul class="nav-list">${links}</ul></nav>
    <div class="header-actions">
      <form class="header-search" role="search" action="${root}busca/index.html" method="get">
        <label class="visually-hidden" for="header-q">Buscar no portal</label>
        ${icon('search')}<input id="header-q" name="q" type="search" placeholder="Buscar aulas, termos…" autocomplete="off" maxlength="80">
      </form>
      <a class="icon-btn search-link" href="${root}busca/index.html" aria-label="Buscar">${icon('search')}</a>
      <button class="icon-btn theme-toggle" type="button" aria-label="Alternar tema claro/escuro" data-theme-toggle>${icon('sun', { cls: 'icon-sun' })}${icon('moon', { cls: 'icon-moon' })}</button>
      <button class="icon-btn menu-toggle" type="button" aria-label="Abrir menu" aria-expanded="false" aria-controls="mobile-nav" data-menu-toggle>${icon('menu')}</button>
    </div>
  </div>
  <div class="mobile-nav" id="mobile-nav" hidden>
    <form role="search" action="${root}busca/index.html" method="get" class="search-box">
      <label class="visually-hidden" for="mobile-q">Buscar no portal</label>
      ${icon('search')}<input class="input" id="mobile-q" name="q" type="search" placeholder="Buscar aulas, termos, ferramentas…" maxlength="80">
    </form>
    <nav aria-label="Principal (móvel)"><ul class="nav-list">${links}</ul></nav>
    <div class="mobile-nav-extra">${extra}</div>
  </div>
</header>`;
}

function footer(root, cfg) {
  const inst = cfg.institution;
  const author = cfg.author;
  const ext = (href, label) => `<a href="${esc(href)}" rel="noopener" target="_blank" data-external>${esc(label)}<span class="visually-hidden"> (abre em nova aba)</span></a>`;
  const cnpj = inst.cnpj ? `<li>CNPJ: ${esc(inst.cnpj)}</li>` : '';
  return `<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div>
        <div class="footer-brand">${brandMark('brand-mark')}<span>Portal Bioinformática</span></div>
        <p class="footer-note">Plataforma educacional aberta de Bioinformática. Conteúdo com finalidade exclusivamente educacional — não substitui orientação profissional, diagnóstico ou laudo clínico.</p>
        <p class="footer-note">Versão ${esc(cfg.site.version)} · currículo ${esc(cfg.course.curriculumVersion)}</p>
      </div>
      <div>
        <h2 class="footer-title">Aprender</h2>
        <ul class="footer-list">
          <li><a href="${root}curso/index.html">Curso completo</a></li>
          <li><a href="${root}aprendizado/index.html">Meu aprendizado</a></li>
          <li><a href="${root}laboratorio/index.html">Laboratório</a></li>
          <li><a href="${root}ferramentas/index.html">Ferramentas científicas</a></li>
          <li><a href="${root}glossario/index.html">Glossário</a></li>
          <li><a href="${root}biblioteca/index.html">Biblioteca</a></li>
          <li><a href="${root}blog/index.html">Blog</a></li>
        </ul>
      </div>
      <div>
        <h2 class="footer-title">Portal</h2>
        <ul class="footer-list">
          <li><a href="${root}sobre/index.html">Sobre e créditos</a></li>
          <li><a href="${root}contato/index.html">Contato</a></li>
          <li><a href="${root}certificacao/index.html">Certificação (futura)</a></li>
          <li><a href="${root}privacidade/index.html">Política de Privacidade</a></li>
          <li><a href="${root}termos/index.html">Termos de Uso</a></li>
        </ul>
      </div>
      <div>
        <h2 class="footer-title">${esc(inst.name)}</h2>
        <address>
          <ul class="footer-list">
            <li>${esc(inst.description)}</li>
            ${cnpj}
            <li>${esc(inst.address)}</li>
            <li><a href="mailto:${esc(inst.email)}">${esc(inst.email)}</a></li>
            <li><a href="tel:${esc(inst.phoneE164)}">${esc(inst.phoneDisplay)}</a> · ${ext(inst.whatsappUrl, 'WhatsApp')}</li>
            <li>${ext(inst.website, 'webmatte.com.br')}</li>
          </ul>
        </address>
      </div>
    </div>
    <div class="footer-bottom">
      <span>© ${new Date().getFullYear()} ${esc(inst.name)}. Conteúdo e curadoria: ${esc(author.name)}.</span>
      <span>${author.links.map(l => ext(l.url, l.label)).join(' · ')}</span>
    </div>
  </div>
</footer>`;
}

/**
 * Renderiza uma página completa.
 * @param {object} o
 *  path, title, description, body, active, cfg, page (data-page), ogType, image, jsonLd[], noindex, pageData, fullTitle, rootOverride
 */
export function renderPage(o) {
  const cfg = o.cfg;
  const root = o.rootOverride ?? rootFor(o.path);
  const canonical = canonicalFor(cfg.site.siteUrl, o.path);
  const title = o.fullTitle || (o.title ? `${o.title} · ${cfg.site.name}` : cfg.site.name);
  const description = o.description || cfg.site.description;
  const image = new URL(o.image || cfg.site.ogImage, cfg.site.siteUrl).href;
  const jsonLd = (o.jsonLd || []).map(d => `<script type="application/ld+json">${jsonForScript(d)}</script>`).join('\n');
  const pageData = o.pageData ? `<script type="application/json" id="page-data">${jsonForScript(o.pageData)}</script>` : '';
  return `<!DOCTYPE html>
<html lang="pt-BR" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${esc(CSP)}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${o.noindex ? '<meta name="robots" content="noindex, follow">' : ''}
<link rel="canonical" href="${esc(o.canonical || canonical)}">
<meta property="og:type" content="${esc(o.ogType || 'website')}">
<meta property="og:site_name" content="${esc(cfg.site.name)}">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${esc(o.title || cfg.site.name)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(o.canonical || canonical)}">
<meta property="og:image" content="${esc(image)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#F8FAFC" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0B1120" media="(prefers-color-scheme: dark)">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="${root}assets/icons/favicon.svg" type="image/svg+xml">
<link rel="icon" href="${root}assets/icons/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${root}assets/icons/apple-touch-icon.png">
<link rel="manifest" href="${root}site.webmanifest">
<script>${THEME_BOOT}</script>
<link rel="stylesheet" href="${root}assets/css/main.css?v=${cfg.site.version}">
<link rel="modulepreload" href="${root}assets/js/app.js?v=${cfg.site.version}">
${jsonLd}
</head>
<body data-page="${esc(o.page || 'static')}" data-root="${root}">
<a class="skip-link" href="#conteudo">Pular para o conteúdo</a>
${header(root, o.active)}
<main id="conteudo" tabindex="-1">
${o.body}
</main>
${footer(root, cfg)}
${pageData}
<script type="module" src="${root}assets/js/app.js?v=${cfg.site.version}"></script>
</body>
</html>
`;
}
