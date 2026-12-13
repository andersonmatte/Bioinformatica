/** Filtros e busca local para catálogo de ferramentas, glossário e blog. */
import { $, $$ } from '../lib/dom.js';

const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function init() {
  const root = $('[data-filter-root]');
  const list = $('[data-filter-list]');
  if (!root || !list) return;
  const items = $$('[data-tool], [data-term], [data-post]', list);
  const groups = $$('[data-group]', list);
  const count = $('[data-result-count]');
  const empty = $('[data-empty]');
  const q = $('[data-filter-q]', root);
  const catSelect = $('[data-filter-cat-select]', root);
  const levelSelect = $('[data-filter-level]', root);
  const chips = $$('[data-filter-cat]', root);
  const noun = list.querySelector('[data-tool]') ? ['ferramenta', 'ferramentas'] : list.querySelector('[data-term]') ? ['termo', 'termos'] : ['artigo', 'artigos'];
  let cat = '';
  const searchText = new Map(items.map(el => [el, norm(el.dataset.search)]));

  const apply = () => {
    const terms = norm(q ? q.value : '').split(/\s+/).filter(Boolean);
    const level = levelSelect ? levelSelect.value : '';
    let shown = 0;
    for (const el of items) {
      const ok = (!cat || el.dataset.category === cat) && (!level || el.dataset.level === level) && terms.every(t => searchText.get(el).includes(t));
      el.hidden = !ok;
      if (ok) shown++;
    }
    for (const g of groups) g.hidden = !$$('[data-term]', g).some(el => !el.hidden);
    if (count) count.textContent = `${shown} ${shown === 1 ? noun[0] : noun[1]}${shown !== items.length ? ` de ${items.length}` : ''}`;
    if (empty) empty.hidden = shown > 0;
  };

  chips.forEach(chip => chip.addEventListener('click', () => {
    cat = chip.dataset.filterCat;
    chips.forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
    apply();
  }));
  if (catSelect) catSelect.addEventListener('change', () => { cat = catSelect.value; apply(); });
  if (levelSelect) levelSelect.addEventListener('change', apply);
  if (q) {
    let t;
    q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(apply, 120); });
    const initial = new URLSearchParams(location.search).get('q');
    if (initial) q.value = initial.slice(0, 80);
  }
  apply();
}
