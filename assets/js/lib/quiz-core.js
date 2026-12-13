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

/**
 * Pontua respostas. `answers` é um objeto { [questionId]: optionIndex }.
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
