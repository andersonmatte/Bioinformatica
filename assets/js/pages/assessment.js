/** Avaliações de módulo e avaliação final. */
import { $, h, readPageData, toast } from '../lib/dom.js';
import { syncModuleCompletion, overallStatus } from '../lib/progress.js';
import { getStore, curriculum } from '../context.js';
import { renderQuiz, renderAttempts } from '../ui/quiz.js';

export function init() {
  const data = readPageData();
  const root = $('[data-quiz-root="assessment"]');
  if (!data || !root) return;
  const store = getStore();
  const attemptsEl = $('[data-attempts]');
  const refreshAttempts = () => { if (attemptsEl) renderAttempts(attemptsEl, store.state.assessments[data.assessmentId], data.passingScore); };

  const prev = store.state.assessments[data.assessmentId];
  if (prev && prev.passedAt) {
    root.before(h('div', { class: 'alert alert--success' }, h('p', { class: 'mb-0', text: 'Você já foi aprovado(a) nesta avaliação neste dispositivo. Pode refazê-la para revisar; a aprovação anterior é mantida.' })));
  }

  renderQuiz(root, data.questions, {
    kind: 'assessment',
    passingScore: data.passingScore,
    onResult: r => {
      store.recordAttempt('assessment', data.assessmentId, { correct: r.correct, total: r.total, passed: r.passed });
      const newly = syncModuleCompletion(store, curriculum);
      refreshAttempts();
      if (data.kind === 'module' && newly.includes(data.moduleId)) toast('Módulo concluído! Leitura completa e avaliação aprovada.', 5000);
      else if (data.kind === 'module' && r.passed) {
        const m = overallStatus(store.state, curriculum).modules.find(x => x.id === data.moduleId);
        if (m && !m.readComplete) toast(`Avaliação aprovada. Conclua a leitura das ${m.total - m.done} aula(s) restante(s) para concluir o módulo.`, 5000);
      } else if (data.kind === 'final' && r.passed) toast('Avaliação final aprovada!', 4000);
    }
  });
  refreshAttempts();
}
