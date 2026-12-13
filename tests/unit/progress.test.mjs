import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ProgressStore, memoryAdapter, validateState, createEmptyState, SCHEMA_ID, SCHEMA_VERSION } from '../../assets/js/lib/storage.js';
import { moduleStatus, overallStatus, nextLesson, syncModuleCompletion, completionRecord, isPassing, scoreToPercent } from '../../assets/js/lib/progress.js';

const COURSE = { courseId: 'curso-teste', curriculumVersion: '2026.1' };
const curriculum = {
  courseId: 'curso-teste',
  finalExamId: 'final',
  modules: [
    { id: 'm01', lessons: [{ id: 'm01-a01', url: 'a' }, { id: 'm01-a02', url: 'b' }] },
    { id: 'm02', lessons: [{ id: 'm02-a01', url: 'c' }] }
  ]
};
const newStore = (raw = null) => new ProgressStore(memoryAdapter(raw), COURSE);

test('estado inicial é vazio e versionado', () => {
  const s = newStore();
  assert.equal(s.state.schema, SCHEMA_ID);
  assert.equal(s.state.schemaVersion, SCHEMA_VERSION);
  assert.deepEqual(s.state.lessons, {});
  assert.equal(s.status.error, null);
});

test('marcar e desmarcar aula atualiza progresso e histórico', () => {
  const s = newStore();
  s.setLessonDone('m01-a01', true);
  assert.ok(s.isLessonDone('m01-a01'));
  assert.equal(overallStatus(s.state, curriculum).percent, 33);
  s.setLessonDone('m01-a01', false);
  assert.ok(!s.isLessonDone('m01-a01'));
  assert.deepEqual(s.state.history.map(h => h.type), ['lesson-complete', 'lesson-uncomplete']);
  s.setLessonDone('<script>', true);
  assert.equal(Object.keys(s.state.lessons).length, 0, 'ids inválidos são ignorados');
});

test('leitura, conclusão de módulo e aprovação são distintas', () => {
  const s = newStore();
  s.setLessonDone('m01-a01', true);
  s.setLessonDone('m01-a02', true);
  let st = moduleStatus(s.state, curriculum.modules[0]);
  assert.equal(st.readComplete, true);
  assert.equal(st.completed, false, 'sem aprovação, o módulo não está concluído');

  s.recordAttempt('assessment', 'm01', { correct: 3, total: 6, passed: false });
  assert.equal(moduleStatus(s.state, curriculum.modules[0]).completed, false);
  s.recordAttempt('assessment', 'm01', { correct: 5, total: 6, passed: true });
  st = moduleStatus(s.state, curriculum.modules[0]);
  assert.equal(st.completed, true);
  assert.equal(st.assessmentAttempts, 2);
  assert.ok(Math.abs(st.assessmentBest.score - 5 / 6) < 1e-9);

  assert.deepEqual(syncModuleCompletion(s, curriculum), ['m01']);
  assert.ok(s.state.modules.m01.completedAt);
  s.setLessonDone('m01-a02', false);
  syncModuleCompletion(s, curriculum);
  assert.equal(s.state.modules.m01, undefined, 'desmarcar uma aula reabre o módulo');
});

test('aprovação registrada não é perdida em tentativa pior', () => {
  const s = newStore();
  s.recordAttempt('assessment', 'm02', { correct: 6, total: 6, passed: true });
  const passedAt = s.state.assessments.m02.passedAt;
  s.recordAttempt('assessment', 'm02', { correct: 1, total: 6, passed: false });
  assert.equal(s.state.assessments.m02.passedAt, passedAt);
  assert.equal(s.recordAttempt('assessment', 'm02', { correct: 7, total: 6, passed: true }), null, 'tentativa inconsistente é rejeitada');
});

test('elegibilidade exige todos os módulos concluídos e avaliação final', () => {
  const s = newStore();
  for (const m of curriculum.modules) {
    for (const l of m.lessons) s.setLessonDone(l.id, true);
    s.recordAttempt('assessment', m.id, { correct: 5, total: 5, passed: true });
  }
  assert.equal(overallStatus(s.state, curriculum).eligible, false);
  s.recordAttempt('assessment', 'final', { correct: 30, total: 36, passed: true });
  const st = overallStatus(s.state, curriculum);
  assert.equal(st.eligible, true);
  assert.equal(st.finalPassed, true);
  syncModuleCompletion(s, curriculum);
  const rec = completionRecord(s.state, curriculum, { courseId: 'curso-teste', curriculumVersion: '2026.1', passingScore: 0.7, workloadHours: null });
  assert.equal(rec.eligible, true);
  assert.ok(rec.completedAt);
  assert.match(rec.disclaimer, /não possui validade/);
});

test('nextLesson continua da última aula visitada', () => {
  const s = newStore();
  assert.equal(nextLesson(s.state, curriculum).id, 'm01-a01');
  s.visitLesson('m01-a02');
  assert.equal(nextLesson(s.state, curriculum).id, 'm01-a02');
  s.setLessonDone('m01-a02', true);
  assert.equal(nextLesson(s.state, curriculum).id, 'm02-a01');
  s.setLessonDone('m02-a01', true);
  assert.equal(nextLesson(s.state, curriculum).id, 'm01-a01');
  s.setLessonDone('m01-a01', true);
  assert.equal(nextLesson(s.state, curriculum), null);
});

test('exportar e importar preserva o progresso', () => {
  const a = newStore();
  a.setLessonDone('m01-a01', true);
  a.toggleFavorite('m02-a01');
  a.recordAttempt('exercise', 'm01-a01', { correct: 1, total: 2, passed: false });
  const json = a.exportJson();
  const b = newStore();
  const res = b.importJson(json);
  assert.equal(res.ok, true);
  assert.ok(b.isLessonDone('m01-a01'));
  assert.deepEqual(b.state.favorites, ['m02-a01']);
  assert.equal(b.state.exercises['m01-a01'].attempts.length, 1);
});

test('importação rejeita arquivos inválidos sem alterar o estado', () => {
  const s = newStore();
  s.setLessonDone('m01-a01', true);
  assert.equal(s.importJson('não é json').ok, false);
  assert.equal(s.importJson(JSON.stringify({ foo: 1 })).ok, false);
  assert.equal(s.importJson(JSON.stringify({ schema: SCHEMA_ID, schemaVersion: SCHEMA_VERSION + 1, courseId: 'curso-teste' })).ok, false);
  assert.equal(s.importJson(JSON.stringify({ ...createEmptyState({ courseId: 'outro', curriculumVersion: 'x' }) })).ok, false);
  assert.equal(s.importJson('x'.repeat(2_000_001)).ok, false);
  assert.ok(s.isLessonDone('m01-a01'));
});

test('validateState descarta campos desconhecidos e valores maliciosos', () => {
  const dirty = {
    ...createEmptyState(COURSE),
    lessons: { 'm01-a01': { completedAt: '2026-01-01T00:00:00.000Z' }, '<img onerror=x>': { completedAt: '2026-01-01T00:00:00.000Z' }, 'm01-a02': { completedAt: 'ontem' } },
    favorites: ['m01-a01', 'javascript:alert(1)', 'm01-a01'],
    evil: '<script>',
    preferences: { theme: 'neon' }
  };
  const res = validateState(dirty, { courseId: COURSE.courseId });
  assert.equal(res.ok, true);
  assert.deepEqual(Object.keys(res.state.lessons), ['m01-a01']);
  assert.deepEqual(res.state.favorites, ['m01-a01']);
  assert.equal(res.state.evil, undefined);
  assert.equal(res.state.preferences.theme, 'system');
  assert.ok(res.errors.length >= 2);
});

test('armazenamento corrompido é recuperado com aviso', () => {
  const s = newStore('{corrompido');
  assert.equal(s.status.recovered, true);
  assert.match(s.status.error, /corrompidos/);
  assert.deepEqual(s.state.lessons, {});
});

test('falha de escrita é sinalizada sem quebrar a interface', () => {
  const adapter = { kind: 'localStorage', read: () => null, write: () => { throw new Error('QuotaExceeded'); } };
  const s = new ProgressStore(adapter, COURSE);
  s.setLessonDone('m01-a01', true);
  assert.equal(s.status.persistent, false);
  assert.match(s.status.error, /Não foi possível salvar/);
  assert.ok(s.isLessonDone('m01-a01'), 'o estado em memória continua utilizável');
});

test('utilitários de pontuação', () => {
  assert.equal(scoreToPercent(0.666), 67);
  assert.equal(isPassing(7, 10, 0.7), true);
  assert.equal(isPassing(6, 10, 0.7), false);
});
