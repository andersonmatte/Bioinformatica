import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { ProgressStore, pickAdapter, nativeBridgeAdapter, localStorageAdapter, createEmptyState, BACKUP_PREFIX } from '../../assets/js/lib/storage.js';

const KEY = 'pbio:v2';
const COURSE = { courseId: 'curso-teste', curriculumVersion: '2026.2' };
const original = globalThis.window;
afterEach(() => { globalThis.window = original; });

/** Ponte nativa simulada (contrato de window.PortalBioNative). */
function mockBridge(initial = {}, faults = {}) {
  const data = new Map(Object.entries(initial));
  const calls = [];
  return {
    data, calls,
    getItem(k) { calls.push(['get', k]); if (faults.get) throw new Error('falha nativa'); return faults.getValue !== undefined ? faults.getValue : (data.has(k) ? data.get(k) : null); },
    setItem(k, v) { calls.push(['set', k]); if (faults.set && (faults.set === true || k.startsWith(faults.set))) throw new Error('disco cheio'); data.set(k, v); },
    removeItem(k) { calls.push(['remove', k]); data.delete(k); }
  };
}

/** LocalStorage simulado. */
function mockLocalStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return { data, getItem: k => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k) };
}

const validState = () => JSON.stringify({ ...createEmptyState(COURSE), lessons: { 'm01-a01': { completedAt: '2026-12-01T10:00:00.000Z' } } });

test('com a ponte presente, o progresso é lido e gravado por ela', () => {
  const bridge = mockBridge({ [KEY]: validState() });
  globalThis.window = { PortalBioNative: bridge };
  const adapter = pickAdapter(KEY);
  assert.equal(adapter.kind, 'native');
  const store = new ProgressStore(adapter, COURSE);
  assert.ok(store.isLessonDone('m01-a01'));
  store.setLessonDone('m01-a02', true);
  assert.ok(JSON.parse(bridge.data.get(KEY)).lessons['m01-a02']);
  assert.equal(store.status.persistent, true);
});

test('dados corrompidos na ponte: cópia de segurança gravada pela ponte antes de reiniciar', () => {
  const bridge = mockBridge({ [KEY]: '{corrompido' });
  globalThis.window = { PortalBioNative: bridge };
  const store = new ProgressStore(pickAdapter(KEY), COURSE);
  const backups = [...bridge.data.keys()].filter(k => k.startsWith(BACKUP_PREFIX));
  assert.equal(backups.length, 1);
  assert.equal(bridge.data.get(backups[0]), '{corrompido');
  assert.equal(store.status.recovered, true);
  assert.match(store.status.error, /cópia foi preservada/);
  assert.deepEqual(store.state.lessons, {});
});

test('dados incompatíveis na ponte também são copiados antes de reiniciar', () => {
  const bridge = mockBridge({ [KEY]: JSON.stringify({ schema: 'outro', schemaVersion: 1 }) });
  globalThis.window = { PortalBioNative: bridge };
  const store = new ProgressStore(pickAdapter(KEY), COURSE);
  assert.equal([...bridge.data.keys()].filter(k => k.startsWith(BACKUP_PREFIX)).length, 1);
  assert.match(store.status.error, /incompatíveis.*cópia foi preservada/);
});

test('falha ao gravar a cópia: reinicia com aviso honesto, sem exceção', () => {
  const bridge = mockBridge({ [KEY]: '{corrompido' }, { set: BACKUP_PREFIX });
  globalThis.window = { PortalBioNative: bridge };
  const store = new ProgressStore(pickAdapter(KEY), COURSE);
  assert.equal(store.status.recovered, true);
  assert.match(store.status.error, /Não foi possível preservar uma cópia/);
});

test('falha de leitura da ponte: não sobrescreve os dados nativos e usa memória', () => {
  const bridge = mockBridge({ [KEY]: validState() }, { get: true });
  globalThis.window = { PortalBioNative: bridge };
  const store = new ProgressStore(pickAdapter(KEY), COURSE);
  assert.equal(store.status.persistent, false);
  assert.match(store.status.error, /Não foi possível ler/);
  store.setLessonDone('m02-a01', true);
  assert.ok(store.isLessonDone('m02-a01'));
  assert.equal(bridge.calls.filter(([op, k]) => op === 'set' && k === KEY).length, 0, 'não pode gravar sobre dados não lidos');
  assert.ok(JSON.parse(bridge.data.get(KEY)).lessons['m01-a01'], 'dados nativos preservados');
});

test('ponte que devolve valor não textual (objeto ou Promise) é tratada como falha de leitura', () => {
  for (const getValue of [{ lessons: {} }, Promise.resolve('x'), 42]) {
    const bridge = mockBridge({ [KEY]: validState() }, { getValue });
    globalThis.window = { PortalBioNative: bridge };
    const store = new ProgressStore(pickAdapter(KEY), COURSE);
    assert.equal(store.status.persistent, false);
    store.setLessonDone('m03-a01', true);
    assert.equal(bridge.calls.filter(([op, k]) => op === 'set' && k === KEY).length, 0);
  }
});

test('falha de escrita na ponte é sinalizada sem quebrar a interface', () => {
  const bridge = mockBridge({}, { set: true });
  globalThis.window = { PortalBioNative: bridge };
  const store = new ProgressStore(pickAdapter(KEY), COURSE);
  let notified = 0;
  store.subscribe(() => notified++);
  store.setLessonDone('m01-a01', true);
  assert.equal(store.status.persistent, false);
  assert.match(store.status.error, /Não foi possível salvar/);
  assert.equal(notified, 1);
  assert.ok(store.isLessonDone('m01-a01'));
});

test('objeto sem funções reais (DOM clobbering) não ativa a ponte; o LocalStorage é usado', () => {
  const ls = mockLocalStorage();
  globalThis.window = { PortalBioNative: { getItem: 'x', setItem: {} }, localStorage: ls };
  assert.equal(nativeBridgeAdapter(KEY), null);
  assert.equal(pickAdapter(KEY).kind, 'localStorage');
});

test('compatibilidade: LocalStorage continua recebendo a cópia de segurança com o mesmo prefixo', () => {
  const ls = mockLocalStorage({ [KEY]: '{corrompido' });
  globalThis.window = { localStorage: ls };
  const store = new ProgressStore(localStorageAdapter(KEY), COURSE);
  assert.equal([...ls.data.keys()].filter(k => k.startsWith(BACKUP_PREFIX)).length, 1);
  assert.match(store.status.error, /cópia foi preservada/);
});

test('compatibilidade: progresso salvo com a versão de currículo anterior continua válido', () => {
  const ls = mockLocalStorage({ [KEY]: JSON.stringify({ ...createEmptyState({ courseId: 'curso-teste', curriculumVersion: '2026.1' }), lessons: { 'm01-a01': { completedAt: '2026-12-01T10:00:00.000Z' } } }) });
  globalThis.window = { localStorage: ls };
  const store = new ProgressStore(localStorageAdapter(KEY), COURSE);
  assert.equal(store.status.error, null);
  assert.ok(store.isLessonDone('m01-a01'));
});
