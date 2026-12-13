import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { optionOrder, normalizeQuestion, scoreQuiz } from '../../assets/js/lib/quiz-core.js';
import { loadQuestionSets, audit } from './helpers/quiz-strategies.mjs';

const DATA = fileURLToPath(new URL('../../data/curso/', import.meta.url));
const config = JSON.parse(readFileSync(new URL('../../data/config.json', import.meta.url), 'utf8'));
const report = audit(loadQuestionSets(DATA), { shuffled: true, passingScore: config.course.passingScore });

// Gerador determinístico (LCG) para testes reprodutíveis.
const seeded = seed => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

test('optionOrder devolve uma permutação dos índices originais e não altera V/F', () => {
  const mc = normalizeQuestion({ id: 'x', type: 'mc', prompt: 'p', options: ['a', 'b', 'c', 'd'], answer: 2 });
  for (let s = 1; s < 50; s++) assert.deepEqual([...optionOrder(mc, seeded(s))].sort(), [0, 1, 2, 3]);
  const tf = normalizeQuestion({ id: 'y', type: 'tf', prompt: 'p', answer: false });
  assert.deepEqual(optionOrder(tf, seeded(7)), [0, 1]);
});

test('o embaralhamento distribui a resposta correta de forma aproximadamente uniforme', () => {
  const mc = normalizeQuestion({ id: 'x', type: 'mc', prompt: 'p', options: ['a', 'b', 'c', 'd'], answer: 0 });
  const rnd = seeded(42);
  const pos = [0, 0, 0, 0];
  const N = 8000;
  for (let i = 0; i < N; i++) pos[optionOrder(mc, rnd).indexOf(0)]++;
  for (const c of pos) assert.ok(Math.abs(c / N - 0.25) < 0.03, `posição com frequência ${c / N}`);
});

test('a correção usa o índice original, independentemente da posição exibida', () => {
  const qs = [{ id: 'q1', type: 'mc', prompt: 'p', options: ['a', 'b', 'c', 'd'], answer: 3, explanation: 'e' }];
  const shown = optionOrder(normalizeQuestion(qs[0]), seeded(3));
  const visualPositionOfCorrect = shown.indexOf(3);
  assert.equal(scoreQuiz(qs, { q1: shown[visualPositionOfCorrect] }).correct, 1);
  const wrong = shown.find(j => j !== 3);
  assert.equal(scoreQuiz(qs, { q1: wrong }).correct, 0);
});

test('gabarito V/F equilibrado (entre 40% e 60% verdadeiras)', () => {
  assert.ok(report.tfTrueShare >= 0.4 && report.tfTrueShare <= 0.6, `V = ${report.tfTrueShare}`);
});

test('a alternativa correta não é sistematicamente a mais longa', () => {
  assert.ok(report.mcCorrectStrictlyLongest <= 0.35, `mais longa = ${report.mcCorrectStrictlyLongest}`);
  assert.ok(report.mcCorrectStrictlyShortest <= 0.35, `mais curta = ${report.mcCorrectStrictlyShortest}`);
  assert.ok(report.mcLengthRatioMean < 1.25, `razão média de tamanho = ${report.mcLengthRatioMean}`);
});

test('nenhuma estratégia de chute previsível atinge a nota mínima em qualquer avaliação', () => {
  for (const [name, r] of Object.entries(report.perStrategy)) {
    assert.equal(r.passed, 0, `${name} aprova em ${r.passed} avaliações (máx. ${r.max})`);
  }
});

test('quantidade de questões preservada (72 de módulo, 36 na final, 72 exercícios)', () => {
  const { sets, exercises } = loadQuestionSets(DATA);
  assert.equal(Object.entries(sets).filter(([k]) => k !== 'final').reduce((n, [, qs]) => n + qs.length, 0), 72);
  assert.equal(sets.final.length, 36);
  assert.equal(exercises.length, 72);
});
