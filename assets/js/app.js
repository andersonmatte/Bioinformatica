/**
 * Ponto de entrada do Portal Bioinformática V2.
 * - Comportamentos globais: tema, menu móvel, links externos, aviso offline, compartilhamento.
 * - Carrega sob demanda o módulo da página (body[data-page]).
 */
import { $, $$, h, toast, copyText } from './lib/dom.js';

const THEME_KEY = 'pbio:theme';

function currentTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function initTheme() {
  const btn = $('[data-theme-toggle]');
  if (!btn) return;
  const sync = () => {
    const dark = currentTheme() === 'dark';
    btn.setAttribute('aria-pressed', String(dark));
    btn.setAttribute('aria-label', dark ? 'Usar tema claro' : 'Usar tema escuro');
  };
  sync();
  btn.addEventListener('click', async () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem(THEME_KEY, next); } catch { /* armazenamento indisponível: vale só nesta página */ }
    sync();
    try {
      const { getStore } = await import('./context.js');
      getStore().setTheme(next);
    } catch { /* preferência também registrada no progresso quando possível */ }
  });
}

function initMenu() {
  const btn = $('[data-menu-toggle]');
  const nav = $('#mobile-nav');
  if (!btn || !nav) return;
  const close = (focusBtn = false) => {
    nav.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Abrir menu');
    document.body.classList.remove('nav-open');
    if (focusBtn) btn.focus();
  };
  btn.addEventListener('click', () => {
    const open = nav.hidden;
    if (!open) return close();
    nav.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-label', 'Fechar menu');
    document.body.classList.add('nav-open');
    const first = nav.querySelector('a, button, input');
    if (first) first.focus();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !nav.hidden) close(true); });
  nav.addEventListener('click', e => { if (e.target.closest('a')) close(); });
  window.matchMedia('(min-width: 1024px)').addEventListener('change', e => { if (e.matches) close(); });
}

/** Links externos: nova aba com rel seguro e aviso para leitores de tela. */
function initExternalLinks() {
  for (const a of $$('a[href^="http"]')) {
    let url;
    try { url = new URL(a.href); } catch { continue; }
    if (url.origin === location.origin) continue;
    a.setAttribute('rel', 'noopener noreferrer');
    if (!a.hasAttribute('target')) a.setAttribute('target', '_blank');
    if (!a.querySelector('.visually-hidden')) a.append(h('span', { class: 'visually-hidden', text: ' (abre em nova aba)' }));
  }
}

function initNetworkBanner() {
  let banner = null;
  const update = () => {
    if (navigator.onLine) { if (banner) banner.hidden = true; return; }
    if (!banner) {
      banner = h('div', { class: 'net-banner', role: 'status', 'aria-live': 'polite', text: 'Você está sem conexão. Páginas já abertas continuam funcionando; o progresso segue salvo neste dispositivo.' });
      document.body.append(banner);
    }
    banner.hidden = false;
  };
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  update();
}

function initShare() {
  for (const btn of $$('[data-share]')) {
    btn.addEventListener('click', async () => {
      const data = { title: document.title, url: (document.querySelector('link[rel="canonical"]') || {}).href || location.href };
      if (navigator.share) {
        try { await navigator.share(data); return; } catch (e) { if (e && e.name === 'AbortError') return; }
      }
      toast(await copyText(data.url) ? 'Link copiado para a área de transferência.' : 'Não foi possível copiar o link.');
    });
  }
  for (const btn of $$('[data-copy-link]')) {
    btn.addEventListener('click', async () => {
      toast(await copyText(btn.dataset.copyLink || location.href) ? 'Link copiado para a área de transferência.' : 'Não foi possível copiar o link.');
    });
  }
}

const PAGE_MODULES = {
  home: ['./ui/progress-ui.js'],
  course: ['./ui/progress-ui.js'],
  module: ['./ui/progress-ui.js'],
  lesson: ['./ui/progress-ui.js', './pages/lesson.js'],
  assessment: ['./ui/progress-ui.js', './pages/assessment.js'],
  dashboard: ['./pages/dashboard.js'],
  lab: ['./pages/lab.js'],
  tools: ['./pages/filters.js'],
  glossary: ['./pages/filters.js'],
  blog: ['./pages/filters.js'],
  search: ['./pages/search.js'],
  'post-redirect': ['./pages/post-redirect.js'],
  certification: ['./pages/certification.js']
};

async function loadPage() {
  const page = document.body.dataset.page || 'static';
  for (const path of PAGE_MODULES[page] || []) {
    try {
      const mod = await import(path);
      if (typeof mod.init === 'function') await mod.init();
    } catch (err) {
      console.error(`Falha ao inicializar ${path}:`, err);
      const main = $('#conteudo');
      if (main && !$('[data-init-error]')) {
        main.prepend(h('div', { class: 'container' }, h('div', { class: 'alert alert--danger mt-4', role: 'alert', 'data-init-error': '' },
          h('p', { text: 'Parte desta página não pôde ser carregada. Recarregue a página; se o problema continuar, o conteúdo de leitura permanece disponível.' }))));
      }
    }
  }
}

initTheme();
initMenu();
initExternalLinks();
initNetworkBanner();
initShare();
loadPage().finally(() => document.documentElement.setAttribute('data-app-ready', ''));
