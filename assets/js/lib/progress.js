/**
 * Regras educacionais puras (sem DOM): leitura, conclusão de módulo, aprovação e elegibilidade.
 *
 * Distinções adotadas (ver docs/ESTRUTURA_CURRICULAR.md):
 *  - Leitura concluída do módulo: todas as aulas marcadas como concluídas.
 *  - Aprovação na avaliação do módulo: ao menos uma tentativa com aproveitamento >= nota mínima.
 *  - Módulo concluído: leitura concluída E avaliação aprovada.
 *  - Elegibilidade educacional local (base para a V3): todos os módulos concluídos E avaliação final aprovada.
 */

export function scoreToPercent(score) {
  return Math.round((score || 0) * 100);
}

export function isPassing(correct, total, passingScore) {
  if (!total) return false;
  return correct / total >= passingScore - 1e-9;
}

export function bestAttempt(entry) {
  if (!entry || !entry.attempts || !entry.attempts.length) return null;
  return entry.attempts.reduce((best, a) => (a.score > best.score ? a : best), entry.attempts[0]);
}

export function moduleStatus(state, mod) {
  const total = mod.lessons.length;
  const done = mod.lessons.filter(l => state.lessons[l.id]).length;
  const assessment = state.assessments[mod.id];
  const passed = Boolean(assessment && assessment.passedAt);
  const readComplete = total > 0 && done === total;
  const started = done > 0 || Boolean(assessment && assessment.attempts.length) ||
    mod.lessons.some(l => state.exercises[l.id] && state.exercises[l.id].attempts.length);
  return {
    id: mod.id,
    total,
    done,
    percent: total ? Math.round((done / total) * 100) : 0,
    readComplete,
    assessmentPassed: passed,
    assessmentBest: bestAttempt(assessment),
    assessmentAttempts: assessment ? assessment.attempts.length : 0,
    started,
    completed: readComplete && passed
  };
}

export function overallStatus(state, curriculum) {
  const modules = curriculum.modules.map(m => moduleStatus(state, m));
  const totalLessons = modules.reduce((a, m) => a + m.total, 0);
  const doneLessons = modules.reduce((a, m) => a + m.done, 0);
  const assessed = curriculum.modules.map(m => bestAttempt(state.assessments[m.id])).filter(Boolean);
  const avgAssessment = assessed.length ? assessed.reduce((a, b) => a + b.score, 0) / assessed.length : null;
  const final = state.assessments[curriculum.finalExamId];
  const finalPassed = Boolean(final && final.passedAt);
  const modulesCompleted = modules.filter(m => m.completed).length;
  return {
    modules,
    totalLessons,
    doneLessons,
    percent: totalLessons ? Math.round((doneLessons / totalLessons) * 100) : 0,
    modulesStarted: modules.filter(m => m.started).length,
    modulesCompleted,
    modulesReadComplete: modules.filter(m => m.readComplete).length,
    assessmentsPassed: modules.filter(m => m.assessmentPassed).length,
    avgAssessment,
    finalPassed,
    finalBest: bestAttempt(final),
    eligible: modulesCompleted === modules.length && modules.length > 0 && finalPassed
  };
}

/** Próxima aula sugerida: a última acessada (se não concluída) ou a primeira não concluída. */
export function nextLesson(state, curriculum) {
  const all = curriculum.modules.flatMap(m => m.lessons);
  if (state.lastLesson) {
    const last = all.find(l => l.id === state.lastLesson.id);
    if (last && !state.lessons[last.id]) return last;
    if (last) {
      const idx = all.indexOf(last);
      const after = all.slice(idx + 1).find(l => !state.lessons[l.id]);
      if (after) return after;
    }
  }
  return all.find(l => !state.lessons[l.id]) || null;
}

/**
 * Sincroniza o registro de módulos concluídos (com data) a partir das regras.
 * Retorna ids de módulos recém-concluídos.
 */
export function syncModuleCompletion(store, curriculum) {
  const newly = [];
  for (const mod of curriculum.modules) {
    const st = moduleStatus(store.state, mod);
    if (st.completed && !store.state.modules[mod.id]) { store.markModuleCompleted(mod.id); newly.push(mod.id); }
    if (!st.completed && store.state.modules[mod.id]) store.unmarkModule(mod.id);
  }
  return newly;
}

/** Registro de conclusão preparado para a V3 (certificação). Não é um certificado. */
export function completionRecord(state, curriculum, config) {
  const st = overallStatus(state, curriculum);
  const dates = Object.values(state.modules).map(m => m.completedAt);
  if (st.finalBest && state.assessments[curriculum.finalExamId]?.passedAt) dates.push(state.assessments[curriculum.finalExamId].passedAt);
  return {
    courseId: config.courseId,
    curriculumVersion: config.curriculumVersion,
    eligible: st.eligible,
    completedAt: st.eligible ? dates.sort().at(-1) : null,
    workloadHours: config.workloadHours ?? null,
    passingScore: config.passingScore,
    modules: curriculum.modules.map(m => ({
      id: m.id,
      completedAt: state.modules[m.id]?.completedAt || null,
      bestScore: bestAttempt(state.assessments[m.id])?.score ?? null
    })),
    finalExam: { bestScore: st.finalBest ? st.finalBest.score : null, passedAt: state.assessments[curriculum.finalExamId]?.passedAt || null },
    disclaimer: 'Registro local gerado no navegador; não possui validade de certificado nem verificação pública.'
  };
}
