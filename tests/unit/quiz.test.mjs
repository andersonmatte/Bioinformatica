import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { normalizeQuestion, scoreQuiz, TF_OPTIONS } from '../../assets/js/lib/quiz-core.js';

const qs = [
  { id: 'q1', type: 'mc', prompt: 'Pergunta 1?', options: ['a', 'b', 'c'], answer: 2, explanation: 'Porque sim.' },
  { id: 'q2', type: 'tf', prompt: 'Pergunta 2?', answer: false, explanation: 'Porque não.' },
  { id: 'q3', type: 'tf', prompt: 'Pergunta 3?', answer: true, explanation: 'Porque sim.' }
];

test('normalizeQuestion converte V/F em índices', () => {
  assert.deepEqual(normalizeQuestion(qs[1]).options, TF_OPTIONS);
  assert.equal(normalizeQuestion(qs[1]).answer, 1);
  assert.equal(normalizeQuestion(qs[2]).answer, 0);
  assert.throws(() => normalizeQuestion({ id: 'x', type: 'mc', options: ['a'], answer: 0 }));
  assert.throws(() => normalizeQuestion({ id: 'x', type: 'mc', options: ['a', 'b'], answer: 5 }));
  assert.throws(() => normalizeQuestion({ id: 'x', type: 'tf', answer: 'sim' }));
  assert.throws(() => normalizeQuestion({ id: 'x', type: 'essay' }));
});

test('scoreQuiz calcula acertos, nota e aprovação', () => {
  const all = scoreQuiz(qs, { q1: 2, q2: 1, q3: 0 }, 0.7);
  assert.equal(all.correct, 3); assert.equal(all.score, 1); assert.equal(all.passed, true);
  const two = scoreQuiz(qs, { q1: 2, q2: 1, q3: 1 }, 0.7);
  assert.equal(two.correct, 2); assert.equal(two.passed, false, '66,7% < 70%');
  assert.equal(scoreQuiz(qs, { q1: 2, q2: 1, q3: 1 }, 0.6).passed, true, 'nota mínima configurável');
  const none = scoreQuiz(qs, {}, 0.7);
  assert.equal(none.correct, 0);
  assert.equal(none.details[0].given, null);
});

test('limite exato de aprovação é inclusivo', () => {
  const ten = Array.from({ length: 10 }, (_, i) => ({ id: `t${i}`, type: 'tf', prompt: 'Afirmação de teste', answer: true }));
  const answers = Object.fromEntries(ten.map((q, i) => [q.id, i < 7 ? 0 : 1]));
  assert.equal(scoreQuiz(ten, answers, 0.7).passed, true);
});

test('banco de questões do curso é válido e suficiente', () => {
  const dir = new URL('../../data/curso/', import.meta.url);
  const modules = readdirSync(dir).filter(f => /^m\d+\.json$/.test(f)).map(f => JSON.parse(readFileSync(new URL(f, dir), 'utf8')));
  assert.equal(modules.length, 12);
  for (const m of modules) {
    assert.ok(m.assessment.length >= 5, `${m.id}: ao menos 5 questões`);
    for (const q of [...m.assessment, ...m.lessons.flatMap(l => l.exercises)]) normalizeQuestion(q);
  }
  const final = JSON.parse(readFileSync(new URL('avaliacao-final.json', dir), 'utf8'));
  assert.ok(final.questions.length >= 30);
  assert.equal(new Set(final.questions.map(q => q.module)).size, 12, 'a avaliação final cobre os 12 módulos');
  final.questions.forEach(normalizeQuestion);
});
