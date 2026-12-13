/** Reflete o progresso salvo nos elementos marcados com data-* das páginas do curso. */
import { $$, setBar, percent } from '../lib/dom.js';
import { overallStatus, nextLesson, syncModuleCompletion } from '../lib/progress.js';
import { getStore, curriculum, findLesson } from '../context.js';

export function renderProgress(state) {
  const st = overallStatus(state, curriculum);
  const byId = Object.fromEntries(st.modules.map(m => [m.id, m]));

  for (const el of $$('[data-progress]')) {
    const id = el.dataset.progress;
    const pct = id === 'overall' ? st.percent : (byId[id] ? byId[id].percent : 0);
    setBar(el, pct);
  }
  for (const el of $$('[data-progress-text]')) {
    const id = el.dataset.progressText;
    if (id === 'overall') el.textContent = `${st.doneLessons}/${st.totalLessons} aulas · ${st.percent}%`;
    else if (byId[id]) el.textContent = `${byId[id].done}/${byId[id].total} aulas · ${byId[id].percent}%`;
  }
  for (const el of $$('[data-module-status]')) {
    const m = byId[el.dataset.moduleStatus];
    if (!m) continue;
    let label = '';
    let cls = 'badge';
    if (m.completed) { label = 'Concluído'; cls += ' badge--success'; }
    else if (m.readComplete) label = 'Leitura concluída';
    else if (m.started) label = 'Em andamento';
    el.textContent = label;
    el.className = cls;
    el.hidden = !label;
  }
  for (const el of $$('[data-lesson-status]')) {
    el.classList.toggle('is-done', Boolean(state.lessons[el.dataset.lessonStatus]));
  }
  for (const el of $$('[data-lesson-sr]')) {
    el.textContent = state.lessons[el.dataset.lessonSr] ? ' · concluída' : '';
  }
  for (const el of $$('[data-assessment-dot]')) {
    const m = byId[el.dataset.assessmentDot];
    el.classList.toggle('is-done', Boolean(m && m.assessmentPassed));
  }
  for (const el of $$('[data-assessment-status]')) {
    const m = byId[el.dataset.assessmentStatus];
    if (!m || !m.assessmentAttempts) { el.textContent = ''; continue; }
    el.textContent = m.assessmentPassed
      ? ` · aprovado (melhor nota ${percent(m.assessmentBest.score)})`
      : ` · melhor nota ${percent(m.assessmentBest.score)}`;
  }
  for (const el of $$('[data-module-summary]')) {
    const m = byId[el.dataset.moduleSummary];
    if (!m) continue;
    if (m.completed) el.textContent = 'Módulo concluído: todas as aulas lidas e avaliação aprovada.';
    else if (m.readComplete) el.textContent = 'Leitura concluída. Falta a aprovação na avaliação do módulo para concluí-lo.';
    else if (m.assessmentPassed) el.textContent = `Avaliação aprovada. Faltam ${m.total - m.done} aula(s) para concluir o módulo.`;
    else el.textContent = m.done ? `Você concluiu ${m.done} de ${m.total} aulas.` : 'Seu progresso é salvo neste dispositivo.';
  }
  const hasProgress = st.doneLessons > 0 || st.modulesStarted > 0 || Boolean(state.lastLesson);
  for (const el of $$('[data-course-progress]')) el.hidden = !hasProgress;

  const root = document.body.dataset.root || './';
  for (const link of $$('[data-continue-link]')) {
    const label = link.querySelector('[data-continue-label]');
    if (!hasProgress) continue;
    const next = nextLesson(state, curriculum);
    if (next) {
      const info = findLesson(next.id);
      link.href = root + next.url;
      if (label) label.textContent = `Continuar: ${info ? `Módulo ${String(info.module.number).padStart(2, '0')} · ` : ''}${next.title}`;
    } else {
      link.href = `${root}aprendizado/index.html`;
      if (label) label.textContent = 'Ver meu aprendizado';
    }
  }
  return st;
}

export function init() {
  const store = getStore();
  syncModuleCompletion(store, curriculum);
  renderProgress(store.state);
  store.subscribe(renderProgress);
}
