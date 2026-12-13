/** Página informativa de certificação: mostra a situação local frente aos critérios (sem emitir certificado). */
import { $, h, percent } from '../lib/dom.js';
import { overallStatus, syncModuleCompletion } from '../lib/progress.js';
import { getStore, curriculum } from '../context.js';

export function init() {
  const box = $('[data-eligibility]');
  if (!box) return;
  const store = getStore();
  syncModuleCompletion(store, curriculum);
  const st = overallStatus(store.state, curriculum);
  const item = (ok, text) => h('li', {}, h('strong', { text: ok ? 'Cumprido: ' : 'Pendente: ' }), text);
  box.replaceChildren(
    h('h2', { text: 'Sua situação neste dispositivo' }),
    h('ul', {},
      item(st.doneLessons === st.totalLessons, `leitura das aulas (${st.doneLessons}/${st.totalLessons})`),
      item(st.assessmentsPassed === st.modules.length, `aprovação nas avaliações de módulo (${st.assessmentsPassed}/${st.modules.length})`),
      item(st.finalPassed, `aprovação na avaliação final${st.finalBest ? ` (melhor nota ${percent(st.finalBest.score)})` : ''}`)),
    h('p', { class: 'small muted mb-0', text: st.eligible
      ? 'Você cumpriu todos os critérios da trilha. A emissão de certificados ainda não está disponível; quando estiver, as regras serão publicadas nesta página.'
      : 'Esta verificação usa apenas os dados salvos neste navegador e não tem validade de certificado.' }));
}
