// Simulação de estratégias de "chute" previsíveis sobre os gabaritos (apoio aos testes).
// Cada estratégia devolve a probabilidade de acerto de uma questão; a nota esperada de uma
// avaliação é a média dessas probabilidades. Empates contam como escolha aleatória entre os empatados.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export function loadQuestionSets(dir) {
  const read = f => JSON.parse(readFileSync(join(dir, f), 'utf8'));
  const sets = {};
  const exercises = [];
  for (let i = 1; i <= 12; i++) {
    const m = read(`m${String(i).padStart(2, '0')}.json`);
    sets[m.id] = m.assessment;
    m.lessons.forEach(l => exercises.push(...l.exercises));
  }
  sets.final = read('avaliacao-final.json').questions;
  return { sets, exercises };
}

const CUE = /\b(sempre|nunca|apenas|somente|exclusivamente|basta|dispensa|qualquer|todos?|todas?|exatamente)\b/i;

const pickBy = (q, score) => {
  const s = q.options.map(o => score(o));
  const best = Math.max(...s);
  const tied = s.map((v, i) => (v === best ? i : -1)).filter(i => i >= 0);
  return tied.includes(q.answer) ? 1 / tied.length : 0;
};

/** Estratégias: recebem a questão e se as alternativas são embaralhadas em tempo de execução. */
export const STRATEGIES = {
  'V/F sempre V + MC mais longa': q => (q.type === 'tf' ? Number(q.answer === true) : pickBy(q, o => o.length)),
  'V/F sempre F + MC mais longa': q => (q.type === 'tf' ? Number(q.answer === false) : pickBy(q, o => o.length)),
  'V/F sempre V + MC mais curta': q => (q.type === 'tf' ? Number(q.answer === true) : pickBy(q, o => -o.length)),
  'V/F sempre F + MC mais curta': q => (q.type === 'tf' ? Number(q.answer === false) : pickBy(q, o => -o.length)),
  'V/F por palavra absoluta + MC mais longa': q => (q.type === 'tf' ? Number(q.answer === !CUE.test(q.prompt)) : pickBy(q, o => o.length)),
  'V/F sempre V + MC 2ª mais longa': q => (q.type === 'tf' ? Number(q.answer === true) : pickBy(q, o => { const L = q.options.map(x => x.length).sort((a, b) => b - a); return -Math.abs(o.length - L[1]); })),
  'V/F sempre F + MC excluindo a mais longa': q => {
    if (q.type === 'tf') return Number(q.answer === false);
    const L = q.options.map(o => o.length);
    const max = Math.max(...L);
    const rest = L.map((x, i) => (x === max ? -1 : i)).filter(i => i >= 0);
    return rest.includes(q.answer) ? 1 / rest.length : 0;
  },
  'V/F sempre V + MC 1ª alternativa': (q, shuffled) => (q.type === 'tf' ? Number(q.answer === true) : shuffled ? 1 / q.options.length : Number(q.answer === 0))
};

export function expectedScore(questions, strategy, shuffled) {
  return questions.reduce((s, q) => s + strategy(q, shuffled), 0) / questions.length;
}

export function audit({ sets, exercises }, { shuffled, passingScore = 0.7 }) {
  const all = [...Object.values(sets).flat(), ...exercises];
  const mc = all.filter(q => q.type === 'mc');
  const tf = all.filter(q => q.type === 'tf');
  const strictLongest = mc.filter(q => { const L = q.options.map(o => o.length); return L.filter(x => x === L[q.answer]).length === 1 && L[q.answer] === Math.max(...L); }).length;
  const strictShortest = mc.filter(q => { const L = q.options.map(o => o.length); return L.filter(x => x === L[q.answer]).length === 1 && L[q.answer] === Math.min(...L); }).length;
  const ratio = mc.map(q => { const L = q.options.map(o => o.length); const others = L.filter((_, i) => i !== q.answer); return L[q.answer] / (others.reduce((a, b) => a + b, 0) / others.length); });
  const perStrategy = {};
  for (const [name, fn] of Object.entries(STRATEGIES)) {
    const scores = Object.fromEntries(Object.entries(sets).map(([k, qs]) => [k, expectedScore(qs, fn, shuffled)]));
    perStrategy[name] = { passed: Object.values(scores).filter(s => s >= passingScore - 1e-9).length, max: Math.max(...Object.values(scores)), final: scores.final, scores };
  }
  return {
    totals: { questions: all.length, mc: mc.length, tf: tf.length },
    tfTrueShare: tf.filter(q => q.answer === true).length / tf.length,
    mcCorrectStrictlyLongest: strictLongest / mc.length,
    mcCorrectStrictlyShortest: strictShortest / mc.length,
    mcLengthRatioMean: ratio.reduce((a, b) => a + b, 0) / ratio.length,
    positionCounts: mc.reduce((acc, q) => ((acc[q.answer] = (acc[q.answer] || 0) + 1), acc), {}),
    perStrategy
  };
}
