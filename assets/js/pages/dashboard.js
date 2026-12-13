/** Meu aprendizado: painel de progresso, histórico, favoritos, exportação, importação e reinício. */
import { $, h, svgIcon, fmtDateTime, percent, setBar, toast } from '../lib/dom.js';
import { overallStatus, nextLesson, syncModuleCompletion } from '../lib/progress.js';
import { getStore, curriculum, findLesson, findModule, config } from '../context.js';

const pad = n => String(n).padStart(2, '0');

const HISTORY_LABELS = {
  'lesson-complete': 'Aula concluída',
  'lesson-uncomplete': 'Conclusão de aula removida',
  'module-complete': 'Módulo concluído',
  exercise: 'Exercícios respondidos',
  assessment: 'Avaliação realizada',
  import: 'Progresso importado',
  reset: 'Progresso reiniciado'
};

function refName(ref) {
  if (!ref) return '';
  if (ref === curriculum.finalExamId) return 'Avaliação final';
  const l = findLesson(ref);
  if (l) return `${pad(l.module.number)}.${l.index + 1} ${l.title}`;
  const m = findModule(ref);
  return m ? `Módulo ${pad(m.number)} — ${m.title}` : ref;
}

function progressEl(pct, label) {
  const el = h('span', { class: 'progress', role: 'progressbar', 'aria-label': label, 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' }, h('span', { class: 'progress-bar' }));
  setBar(el, pct);
  return el;
}

function render(store) {
  const root = document.body.dataset.root || './';
  const state = store.state;
  const st = overallStatus(state, curriculum);
  const container = $('[data-dashboard]');

  const statusBox = $('[data-dash-status]');
  statusBox.replaceChildren();
  if (store.status.error) {
    statusBox.append(h('div', { class: 'alert alert--warning', role: 'alert' }, svgIcon('alert'), h('div', {}, h('p', { text: store.status.error }))));
  }
  if (!store.status.persistent) {
    statusBox.append(h('div', { class: 'alert alert--warning' }, svgIcon('alert'), h('div', {}, h('p', { text: 'O armazenamento local está indisponível (por exemplo, em navegação privada ou com cookies bloqueados). O progresso vale apenas enquanto esta página estiver aberta. Exporte seus dados antes de sair.' }))));
  }

  const next = nextLesson(state, curriculum);
  const started = st.doneLessons > 0 || Boolean(state.lastLesson);
  const nextInfo = next ? findLesson(next.id) : null;
  const continueCard = h('section', { class: 'continue-card', 'aria-labelledby': 'cont-t' },
    h('div', {},
      h('h2', { id: 'cont-t', text: !next ? 'Você leu todas as aulas!' : started ? 'Continue de onde parou' : 'Comece sua trilha' }),
      h('p', { text: next ? `Módulo ${pad(nextInfo.module.number)} · ${next.title}` : (st.eligible ? 'Trilha concluída: módulos e avaliação final aprovados.' : 'Conclua as avaliações pendentes para finalizar a trilha.') })),
    h('a', { class: 'btn btn--primary', href: next ? root + next.url : root + (st.finalPassed ? 'certificacao/index.html' : curriculum.finalExamUrl) },
      next ? (started ? 'Continuar estudando' : 'Começar a estudar') : (st.finalPassed ? 'Ver critérios de certificação' : 'Fazer a avaliação final'), svgIcon('arrow')));

  const card = (value, label, extra) => h('div', { class: 'dash-card' }, h('span', { class: 'stat-value', text: value }), h('span', { class: 'stat-label', text: label }), extra ? h('p', { class: 'small muted mb-0 mt-2', text: extra }) : null);
  const grid = h('div', { class: 'dash-grid mt-5' },
    card(`${st.percent}%`, 'do curso lido', `${st.doneLessons} de ${st.totalLessons} aulas concluídas`),
    card(`${st.modulesCompleted}/${st.modules.length}`, 'módulos concluídos', `${st.modulesStarted} iniciado(s) · ${st.modulesReadComplete} com leitura completa`),
    card(`${st.assessmentsPassed}/${st.modules.length}`, 'avaliações de módulo aprovadas', st.finalPassed ? 'Avaliação final: aprovada' : st.finalBest ? `Avaliação final: melhor nota ${percent(st.finalBest.score)}` : 'Avaliação final: não realizada'),
    card(st.avgAssessment === null ? '—' : percent(st.avgAssessment), 'desempenho médio', 'Média das melhores notas nas avaliações de módulo realizadas'));

  const modList = h('ul', { class: 'mod-progress' }, st.modules.map(ms => {
    const m = findModule(ms.id);
    const assess = ms.assessmentAttempts ? (ms.assessmentPassed ? `avaliação aprovada (${percent(ms.assessmentBest.score)})` : `avaliação: melhor nota ${percent(ms.assessmentBest.score)}`) : 'avaliação pendente';
    return h('li', {},
      h('div', { class: 'progress-label' }, h('a', { href: root + m.url, text: `${pad(m.number)} · ${m.title}` }), h('span', { text: ms.completed ? 'Concluído' : `${ms.done}/${ms.total}` })),
      progressEl(ms.percent, `Leitura do módulo ${pad(m.number)}`),
      h('span', { class: 'small muted', text: `${ms.done}/${ms.total} aulas · ${assess}` }));
  }));

  const favs = state.favorites.map(findLesson).filter(Boolean);
  const favPanel = h('section', { class: 'panel', 'aria-labelledby': 'fav-t' }, h('h2', { id: 'fav-t', text: 'Aulas favoritas' }),
    favs.length
      ? h('ul', { class: 'history' }, favs.map(l => h('li', {}, h('a', { href: root + l.url, text: `${pad(l.module.number)}.${l.index + 1} ${l.title}` }),
        h('button', { class: 'btn btn--sm btn--ghost', type: 'button', 'aria-label': `Remover ${l.title} dos favoritos`, text: 'Remover', onclick: () => { store.toggleFavorite(l.id); toast('Removida dos favoritos.'); } }))))
      : h('p', { class: 'muted mb-0', text: 'Use o botão “Favoritar” em uma aula para encontrá-la aqui.' }));

  const done = Object.entries(state.lessons).sort((a, b) => b[1].completedAt.localeCompare(a[1].completedAt)).map(([id]) => findLesson(id)).filter(Boolean);
  const donePanel = h('section', { class: 'panel', 'aria-labelledby': 'done-t' }, h('h2', { id: 'done-t', text: 'Aulas concluídas' }),
    done.length
      ? h('ul', { class: 'history' }, done.slice(0, 40).map(l => h('li', {}, h('a', { href: root + l.url, text: `${pad(l.module.number)}.${l.index + 1} ${l.title}` }),
        h('button', { class: 'btn btn--sm btn--ghost', type: 'button', 'aria-label': `Desmarcar conclusão de ${l.title}`, text: 'Desmarcar', onclick: () => { store.setLessonDone(l.id, false); syncModuleCompletion(store, curriculum); toast('Conclusão removida.'); } }))))
      : h('p', { class: 'muted mb-0', text: 'Nenhuma aula concluída ainda.' }));

  const hist = [...state.history].reverse().slice(0, 20);
  const histPanel = h('section', { class: 'panel', 'aria-labelledby': 'hist-t' }, h('h2', { id: 'hist-t', text: 'Histórico recente' }),
    hist.length
      ? h('ul', { class: 'history' }, hist.map(e => h('li', {}, h('span', {}, `${HISTORY_LABELS[e.type] || e.type}${e.ref ? `: ${refName(e.ref)}` : ''}${e.detail ? ` (${e.detail})` : ''}`), h('time', { datetime: e.at, text: fmtDateTime(e.at) }))))
      : h('p', { class: 'muted mb-0', text: 'Seu histórico de estudo aparecerá aqui.' }));

  const certPanel = h('section', { class: 'panel', 'aria-labelledby': 'cert-t' }, h('h2', { id: 'cert-t', text: 'Conclusão da trilha' }),
    h('p', { class: 'small', text: st.eligible
      ? 'Você cumpriu todos os critérios da trilha neste dispositivo. A emissão de certificados ainda não está disponível.'
      : `Para concluir a trilha: ler as ${st.totalLessons} aulas, ser aprovado(a) nas ${st.modules.length} avaliações de módulo e na avaliação final (nota mínima ${Math.round(config.passingScore * 100)}%).` }),
    h('a', { href: `${root}certificacao/index.html`, text: 'Sobre a certificação' }));

  container.replaceChildren(continueCard, grid,
    h('div', { class: 'dash-main' },
      h('section', { class: 'panel', 'aria-labelledby': 'mods-t' }, h('h2', { id: 'mods-t', text: 'Progresso por módulo' }), modList),
      h('div', { class: 'stack' }, certPanel, favPanel, donePanel, histPanel)));
}

function initDataControls(store) {
  const msg = $('[data-data-msg]');
  const say = (text, kind = 'info') => {
    msg.replaceChildren(h('div', { class: `alert alert--${kind}` }, svgIcon(kind === 'danger' ? 'alert' : 'info'), h('div', {}, h('p', { text }))));
  };

  $('[data-export]').addEventListener('click', () => {
    try {
      const blob = new Blob([store.exportJson()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = h('a', { href: url, download: `progresso-portal-bioinformatica-${new Date().toISOString().slice(0, 10)}.json` });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      say('Arquivo de progresso exportado. Guarde-o para restaurar seus dados em outro navegador.', 'success');
    } catch {
      say('Não foi possível gerar o arquivo neste navegador.', 'danger');
    }
  });

  const input = $('[data-import]');
  input.addEventListener('change', async () => {
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    if (file.size > 2_000_000) { say('Arquivo grande demais (limite de 2 MB).', 'danger'); return; }
    const res = store.importJson(await file.text());
    if (res.ok) {
      syncModuleCompletion(store, curriculum);
      say('Progresso importado com sucesso.', 'success');
    } else {
      say(`Importação recusada: ${(res.errors || ['arquivo inválido']).slice(0, 3).join(' ')} Seu progresso atual não foi alterado.`, 'danger');
    }
  });

  const resetBtn = $('[data-reset]');
  resetBtn.addEventListener('click', () => {
    msg.replaceChildren();
    const confirmBtn = h('button', { class: 'btn btn--danger', type: 'button', text: 'Sim, apagar meu progresso' });
    const cancelBtn = h('button', { class: 'btn', type: 'button', text: 'Cancelar' });
    const box = h('div', { class: 'alert alert--warning', role: 'alertdialog', 'aria-labelledby': 'reset-q' }, svgIcon('alert'),
      h('div', {}, h('p', { id: 'reset-q', text: 'Tem certeza? Aulas concluídas, notas, favoritos e histórico deste dispositivo serão apagados. Considere exportar uma cópia antes.' }),
        h('div', { class: 'btn-row' }, confirmBtn, cancelBtn)));
    msg.append(box);
    cancelBtn.addEventListener('click', () => { msg.replaceChildren(); resetBtn.focus(); });
    confirmBtn.addEventListener('click', () => { store.reset(); say('Progresso reiniciado.', 'info'); resetBtn.focus(); });
    cancelBtn.focus();
  });
}

export function init() {
  const store = getStore();
  syncModuleCompletion(store, curriculum);
  render(store);
  store.subscribe(() => render(store));
  initDataControls(store);
}
