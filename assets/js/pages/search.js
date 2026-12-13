/** Busca global sobre data/search-index.json (gerado no build). */
import { $, h } from '../lib/dom.js';

const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function score(item, terms) {
  const t = norm(item.t);
  const d = norm(item.d);
  const x = norm(item.x);
  let s = 0;
  for (const term of terms) {
    if (t.includes(term)) s += t.startsWith(term) ? 12 : 8;
    else if (d.includes(term)) s += 3;
    else if (x.includes(term)) s += 1;
    else return 0;
  }
  return s;
}

export async function init() {
  const form = $('[data-search-form]');
  const results = $('[data-search-results]');
  const count = $('[data-result-count]');
  const input = form && form.elements.q;
  if (!form || !results || !input) return;
  const root = document.body.dataset.root || './';
  count.textContent = 'Carregando índice de busca…';
  let index;
  try {
    const res = await fetch(`${root}data/search-index.json`, { credentials: 'same-origin' });
    if (!res.ok) throw new Error(String(res.status));
    index = await res.json();
  } catch {
    count.textContent = '';
    results.replaceChildren(h('li', { class: 'alert alert--warning', text: 'Não foi possível carregar o índice de busca (verifique a conexão). Use o menu para navegar pelo curso e pelo glossário.' }));
    return;
  }

  const run = () => {
    const raw = input.value.trim().slice(0, 80);
    const terms = norm(raw).split(/\s+/).filter(w => w.length > 1);
    const url = new URL(location.href);
    if (raw) url.searchParams.set('q', raw); else url.searchParams.delete('q');
    history.replaceState(null, '', url);
    results.replaceChildren();
    if (!terms.length) { count.textContent = 'Digite ao menos 2 caracteres para buscar.'; return; }
    const found = (Array.isArray(index) ? index : index.items).map(it => ({ it, s: score(it, terms) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 50);
    count.textContent = found.length ? `${found.length} resultado(s) para “${raw}”` : `Nenhum resultado para “${raw}”.`;
    for (const { it } of found) {
      results.append(h('li', {}, h('a', { class: 'lesson-row', href: root + it.u },
        h('span', {}, h('span', { class: 'badge', text: it.k }), ' ', h('span', { class: 'lesson-row-title', text: it.t }), h('br'), h('span', { class: 'lesson-row-meta', text: it.d })))));
    }
  };
  form.addEventListener('submit', e => { e.preventDefault(); run(); });
  let t;
  input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 150); });
  input.value = (new URLSearchParams(location.search).get('q') || '').slice(0, 80);
  run();
}
