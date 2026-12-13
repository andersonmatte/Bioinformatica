/**
 * Núcleo de quizzes (puro, sem DOM): normalização de questões e pontuação.
 * Esquema de questão (data/curso/*.json):
 *  { "id": "m01-q1", "type": "mc", "prompt": "...", "options": ["...", "..."], "answer": 1, "explanation": "..." }
 *  { "id": "m01-q2", "type": "tf", "prompt": "...", "answer": true, "explanation": "..." }
 */

export const TF_OPTIONS = ['Verdadeiro', 'Falso'];

export function normalizeQuestion(q) {
  if (!q || typeof q !== 'object') throw new Error('Questão inválida.');
  if (q.type === 'tf') {
    if (typeof q.answer !== 'boolean') throw new Error(`Questão ${q.id}: resposta V/F deve ser booleana.`);
    return { id: q.id, type: 'tf', prompt: q.prompt, options: TF_OPTIONS, answer: q.answer ? 0 : 1, explanation: q.explanation || '' };
  }
  if (q.type === 'mc') {
    if (!Array.isArray(q.options) || q.options.length < 2) throw new Error(`Questão ${q.id}: múltipla escolha requer ao menos 2 alternativas.`);
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) throw new Error(`Questão ${q.id}: índice de resposta inválido.`);
    return { id: q.id, type: 'mc', prompt: q.prompt, options: q.options, answer: q.answer, explanation: q.explanation || '' };
  }
  throw new Error(`Questão ${q && q.id}: tipo desconhecido "${q && q.type}".`);
}

/** Gerador aleatório padrão: crypto.getRandomValues quando disponível. */
function defaultRandom() {
  const c = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (c && typeof c.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    c.getRandomValues(buf);
    return buf[0] / 4294967296;
  }
  return Math.random();
}

/**
 * Ordem de exibição das alternativas em uma tentativa (Fisher–Yates).
 * Retorna os índices ORIGINAIS das alternativas na ordem em que serão mostradas.
 * O índice original é o identificador estável da alternativa ("<id da questão>:<índice>");
 * a correção usa sempre esse índice, nunca a posição visual.
 * Questões V/F mantêm a ordem fixa (Verdadeiro, Falso).
 * @param {{type: string, options: string[]}} q questão normalizada
 * @param {() => number} [random] função que retorna um número em [0, 1)
 */
export function optionOrder(q, random = defaultRandom) {
  const order = q.options.map((_, i) => i);
  if (q.type !== 'mc') return order;
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * Pontua respostas. `answers` é um objeto { [questionId]: índice ORIGINAL da alternativa }.
 * Questões sem resposta contam como erradas.
 */
export function scoreQuiz(questions, answers, passingScore = 0.7) {
  const normalized = questions.map(normalizeQuestion);
  const details = normalized.map(q => {
    const given = answers && Object.prototype.hasOwnProperty.call(answers, q.id) ? answers[q.id] : null;
    return { id: q.id, given, correctIndex: q.answer, correct: given === q.answer };
  });
  const correct = details.filter(d => d.correct).length;
  const total = normalized.length;
  const score = total ? correct / total : 0;
  return { correct, total, score, passed: total > 0 && score >= passingScore - 1e-9, details };
}
