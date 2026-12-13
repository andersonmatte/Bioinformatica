/** Compatibilidade com URLs antigas do blog (blog/post.html?id=...). */
import { $, readPageData } from '../lib/dom.js';

export function init() {
  const data = readPageData() || { ids: [] };
  const id = new URLSearchParams(location.search).get('id') || '';
  const root = document.body.dataset.root || './';
  if (/^[a-z0-9-]+$/.test(id) && data.ids.includes(id)) {
    location.replace(`${root}blog/artigos/${id}.html`);
    return;
  }
  const msg = $('[data-redirect-msg]');
  if (msg) msg.firstChild.textContent = 'Artigo não encontrado. ';
}
