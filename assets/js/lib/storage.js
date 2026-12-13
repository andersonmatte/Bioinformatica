/**
 * Camada de persistência do progresso — versionada e substituível.
 *
 * Um "adapter" expõe { kind, read(): string|null, write(text), remove() }.
 *  - localStorageAdapter: padrão no navegador (V2).
 *  - memoryAdapter: fallback quando o LocalStorage está indisponível (modo privado, bloqueio, WebView sem DOM storage).
 *  - nativeBridgeAdapter: ponto de integração da V3 (Android WebView) via window.PortalBioNative.
 *
 * Ver docs/ARQUITETURA_V2.md e docs/ROADMAP_V3_ANDROID.md.
 */

export const SCHEMA_ID = 'portal-bioinformatica/progress';
export const SCHEMA_VERSION = 1;
const MAX_HISTORY = 200;
/** Prefixo das cópias de segurança de dados corrompidos (LocalStorage ou ponte nativa). */
export const BACKUP_PREFIX = 'pbio:backup:';
const MAX_BACKUP_CHARS = 200000;
const ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;

export function nowIso() {
  return new Date().toISOString();
}

export function createEmptyState({ courseId, curriculumVersion }) {
  const now = nowIso();
  return {
    schema: SCHEMA_ID,
    schemaVersion: SCHEMA_VERSION,
    courseId,
    curriculumVersion,
    createdAt: now,
    updatedAt: now,
    lessons: {},
    lastLesson: null,
    exercises: {},
    assessments: {},
    modules: {},
    favorites: [],
    history: [],
    preferences: { theme: 'system' }
  };
}

/* ---------------- Validação ---------------- */

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const isIso = v => typeof v === 'string' && v.length <= 40 && !Number.isNaN(Date.parse(v));
const isId = v => typeof v === 'string' && ID_RE.test(v);
const isNum = v => typeof v === 'number' && Number.isFinite(v);

function cleanAttempt(a) {
  if (!isObj(a) || !isIso(a.at) || !isNum(a.correct) || !isNum(a.total)) return null;
  if (a.total <= 0 || a.total > 500 || a.correct < 0 || a.correct > a.total) return null;
  return {
    at: a.at,
    correct: Math.round(a.correct),
    total: Math.round(a.total),
    score: a.correct / a.total,
    passed: Boolean(a.passed)
  };
}

function cleanAttemptMap(map, errors, label) {
  const out = {};
  if (map === undefined) return out;
  if (!isObj(map)) { errors.push(`${label} deve ser um objeto.`); return out; }
  for (const [id, entry] of Object.entries(map)) {
    if (!isId(id) || !isObj(entry) || !Array.isArray(entry.attempts)) { errors.push(`${label}: entrada inválida "${String(id).slice(0, 40)}".`); continue; }
    const attempts = entry.attempts.map(cleanAttempt).filter(Boolean).slice(-50);
    const passedAt = isIso(entry.passedAt) ? entry.passedAt : null;
    out[id] = { attempts, passedAt };
  }
  return out;
}

/**
 * Valida e sanitiza um objeto de progresso (vindo do LocalStorage ou de importação).
 * Nunca confia na estrutura recebida: copia apenas campos conhecidos e tipados.
 * @returns {{ ok: boolean, state: object|null, errors: string[], migratedFrom?: number }}
 */
export function validateState(input, { courseId } = {}) {
  const errors = [];
  if (!isObj(input)) return { ok: false, state: null, errors: ['O arquivo não contém um objeto JSON.'] };
  if (input.schema !== SCHEMA_ID) return { ok: false, state: null, errors: ['Formato não reconhecido: este arquivo não foi exportado pelo Portal Bioinformática.'] };
  if (!Number.isInteger(input.schemaVersion)) return { ok: false, state: null, errors: ['Versão do esquema ausente.'] };
  if (input.schemaVersion > SCHEMA_VERSION) {
    return { ok: false, state: null, errors: [`O arquivo usa a versão ${input.schemaVersion} do esquema, mais nova que a suportada (${SCHEMA_VERSION}). Atualize o portal.`] };
  }
  let data = input;
  let migratedFrom;
  if (input.schemaVersion < SCHEMA_VERSION) {
    migratedFrom = input.schemaVersion;
    data = migrate(input);
  }
  if (courseId && data.courseId !== courseId) {
    return { ok: false, state: null, errors: [`O arquivo pertence a outro curso ("${String(data.courseId).slice(0, 60)}").`] };
  }

  const state = createEmptyState({ courseId: data.courseId, curriculumVersion: String(data.curriculumVersion || '').slice(0, 20) });
  state.createdAt = isIso(data.createdAt) ? data.createdAt : state.createdAt;
  state.updatedAt = isIso(data.updatedAt) ? data.updatedAt : state.updatedAt;

  if (isObj(data.lessons)) {
    for (const [id, v] of Object.entries(data.lessons)) {
      if (isId(id) && isObj(v) && isIso(v.completedAt)) state.lessons[id] = { completedAt: v.completedAt };
      else errors.push(`Aula inválida ignorada: "${String(id).slice(0, 40)}".`);
    }
  }
  if (isObj(data.lastLesson) && isId(data.lastLesson.id) && isIso(data.lastLesson.at)) {
    state.lastLesson = { id: data.lastLesson.id, at: data.lastLesson.at };
  }
  state.exercises = cleanAttemptMap(data.exercises, errors, 'Exercícios');
  state.assessments = cleanAttemptMap(data.assessments, errors, 'Avaliações');
  if (isObj(data.modules)) {
    for (const [id, v] of Object.entries(data.modules)) {
      if (isId(id) && isObj(v) && isIso(v.completedAt)) state.modules[id] = { completedAt: v.completedAt };
    }
  }
  if (Array.isArray(data.favorites)) state.favorites = [...new Set(data.favorites.filter(isId))].slice(0, 500);
  if (Array.isArray(data.history)) {
    state.history = data.history
      .filter(h => isObj(h) && typeof h.type === 'string' && h.type.length <= 40 && isIso(h.at))
      .map(h => ({ type: h.type, ref: isId(h.ref) ? h.ref : null, at: h.at, detail: typeof h.detail === 'string' ? h.detail.slice(0, 120) : undefined }))
      .slice(-MAX_HISTORY);
  }
  if (isObj(data.preferences) && ['light', 'dark', 'system'].includes(data.preferences.theme)) {
    state.preferences.theme = data.preferences.theme;
  }
  return { ok: true, state, errors, migratedFrom };
}

/** Migrações entre versões do esquema. Adicione um passo por versão. */
export function migrate(data) {
  const copy = JSON.parse(JSON.stringify(data));
  // Exemplo para futuras versões:
  // if (copy.schemaVersion === 1) { ...; copy.schemaVersion = 2; }
  copy.schemaVersion = SCHEMA_VERSION;
  return copy;
}

/* ---------------- Adapters ---------------- */

export function memoryAdapter(initial = null) {
  let value = initial;
  return {
    kind: 'memory',
    read: () => value,
    write: text => { value = text; },
    remove: () => { value = null; },
    backup: () => false // sem armazenamento persistente: não há onde guardar a cópia
  };
}

export function isLocalStorageAvailable() {
  try {
    const k = '__pbio_test__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

export function localStorageAdapter(key) {
  return {
    kind: 'localStorage',
    read: () => window.localStorage.getItem(key),
    write: text => window.localStorage.setItem(key, text),
    remove: () => window.localStorage.removeItem(key),
    backup: raw => { window.localStorage.setItem(`${BACKUP_PREFIX}${Date.now()}`, String(raw).slice(0, MAX_BACKUP_CHARS)); return true; }
  };
}

/**
 * V3 — integração com Android WebView.
 * O app nativo pode expor window.PortalBioNative com getItem(key)/setItem(key, value)/removeItem(key)
 * (via addJavascriptInterface). Se não existir, retorna null e o portal usa o LocalStorage.
 * Contrato: métodos síncronos; getItem devolve string ou null. Qualquer outro retorno (objeto, Promise)
 * ou exceção é tratado como falha da ponte pelo ProgressStore, sem sobrescrever os dados nativos.
 * Só funções reais são aceitas: elementos com id/name "PortalBioNative" (DOM clobbering) são ignorados.
 */
export function nativeBridgeAdapter(key) {
  const bridge = typeof window !== 'undefined' ? window.PortalBioNative : undefined;
  if (!bridge || typeof bridge.getItem !== 'function' || typeof bridge.setItem !== 'function') return null;
  const asText = v => {
    if (v === null || v === undefined) return null;
    if (typeof v !== 'string') throw new TypeError('A ponte nativa devolveu um valor que não é texto.');
    return v;
  };
  return {
    kind: 'native',
    read: () => asText(bridge.getItem(key)),
    write: text => { bridge.setItem(key, text); },
    remove: () => (typeof bridge.removeItem === 'function' ? bridge.removeItem(key) : bridge.setItem(key, '')),
    backup: raw => { bridge.setItem(`${BACKUP_PREFIX}${Date.now()}`, String(raw).slice(0, MAX_BACKUP_CHARS)); return true; }
  };
}

export function pickAdapter(key) {
  return nativeBridgeAdapter(key) || (isLocalStorageAvailable() ? localStorageAdapter(key) : memoryAdapter());
}

/* ---------------- Store ---------------- */

export class ProgressStore {
  constructor(adapter, { courseId, curriculumVersion }) {
    this.adapter = adapter;
    this.courseId = courseId;
    this.curriculumVersion = curriculumVersion;
    this.listeners = new Set();
    this.status = { persistent: adapter.kind !== 'memory', recovered: false, error: null };
    this.state = this.load();
  }

  load() {
    let raw = null;
    try {
      raw = this.adapter.read();
    } catch (e) {
      // Leitura falhou: os dados persistidos podem existir e estar íntegros. Para não sobrescrevê-los
      // com um estado vazio, a sessão passa a usar memória (sem persistência) e o painel exibe o aviso.
      this.adapter = memoryAdapter();
      this.status.persistent = false;
      this.status.error = 'Não foi possível ler o progresso salvo. Nesta sessão, o progresso não será gravado para não sobrescrever os dados existentes.';
      return createEmptyState(this);
    }
    if (!raw) return createEmptyState(this);
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      const saved = this.backupCorrupted(raw);
      this.status.recovered = true;
      this.status.error = `Os dados de progresso estavam corrompidos e foram reiniciados. ${saved ? 'Uma cópia foi preservada.' : 'Não foi possível preservar uma cópia.'}`;
      return createEmptyState(this);
    }
    const res = validateState(parsed, { courseId: this.courseId });
    if (!res.ok) {
      const saved = this.backupCorrupted(raw);
      this.status.recovered = true;
      this.status.error = `Os dados de progresso eram incompatíveis e foram reiniciados. ${res.errors[0] || ''} ${saved ? 'Uma cópia foi preservada.' : 'Não foi possível preservar uma cópia.'}`.replace(/\s+/g, ' ').trim();
      return createEmptyState(this);
    }
    return res.state;
  }

  /** Guarda uma cópia dos dados inválidos antes de reiniciar. Retorna true se a cópia foi gravada. */
  backupCorrupted(raw) {
    try {
      return typeof this.adapter.backup === 'function' ? this.adapter.backup(raw) === true : false;
    } catch {
      return false; // sem espaço ou falha da ponte: segue sem a cópia, com aviso
    }
  }

  save() {
    this.state.updatedAt = nowIso();
    try {
      this.adapter.write(JSON.stringify(this.state));
    } catch (e) {
      this.status.persistent = false;
      this.status.error = 'Não foi possível salvar o progresso neste navegador (armazenamento cheio ou bloqueado).';
    }
    this.listeners.forEach(fn => { try { fn(this.state); } catch { /* listener isolado */ } });
  }

  subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }

  log(type, ref, detail) {
    this.state.history.push({ type, ref: ref || null, at: nowIso(), ...(detail ? { detail: String(detail).slice(0, 120) } : {}) });
    if (this.state.history.length > MAX_HISTORY) this.state.history.splice(0, this.state.history.length - MAX_HISTORY);
  }

  isLessonDone(id) { return Boolean(this.state.lessons[id]); }

  setLessonDone(id, done) {
    if (!isId(id)) return;
    if (done && !this.state.lessons[id]) {
      this.state.lessons[id] = { completedAt: nowIso() };
      this.log('lesson-complete', id);
    } else if (!done && this.state.lessons[id]) {
      delete this.state.lessons[id];
      this.log('lesson-uncomplete', id);
    }
    this.save();
  }

  visitLesson(id) {
    if (!isId(id)) return;
    this.state.lastLesson = { id, at: nowIso() };
    this.save();
  }

  recordAttempt(kind, id, { correct, total, passed }) {
    const bucket = kind === 'assessment' ? this.state.assessments : this.state.exercises;
    if (!isId(id)) return null;
    const attempt = cleanAttempt({ at: nowIso(), correct, total, passed });
    if (!attempt) return null;
    const entry = bucket[id] || { attempts: [], passedAt: null };
    entry.attempts.push(attempt);
    if (entry.attempts.length > 50) entry.attempts.shift();
    if (attempt.passed && !entry.passedAt) entry.passedAt = attempt.at;
    bucket[id] = entry;
    this.log(kind === 'assessment' ? 'assessment' : 'exercise', id, `${attempt.correct}/${attempt.total}`);
    this.save();
    return attempt;
  }

  markModuleCompleted(id) {
    if (!isId(id) || this.state.modules[id]) return;
    this.state.modules[id] = { completedAt: nowIso() };
    this.log('module-complete', id);
    this.save();
  }

  unmarkModule(id) {
    if (this.state.modules[id]) { delete this.state.modules[id]; this.save(); }
  }

  toggleFavorite(id) {
    if (!isId(id)) return false;
    const i = this.state.favorites.indexOf(id);
    if (i >= 0) this.state.favorites.splice(i, 1); else this.state.favorites.push(id);
    this.save();
    return i < 0;
  }

  setTheme(theme) {
    if (!['light', 'dark', 'system'].includes(theme)) return;
    this.state.preferences.theme = theme;
    this.save();
  }

  reset() {
    this.state = createEmptyState(this);
    this.log('reset', null);
    this.save();
  }

  exportJson() {
    return JSON.stringify({ ...this.state, exportedAt: nowIso() }, null, 2);
  }

  /** Importa progresso a partir de texto JSON. Substitui o estado atual se válido. */
  importJson(text) {
    if (typeof text !== 'string' || text.length > 2_000_000) return { ok: false, errors: ['Arquivo vazio ou grande demais (limite de 2 MB).'] };
    let parsed;
    try { parsed = JSON.parse(text); } catch { return { ok: false, errors: ['O arquivo não é um JSON válido.'] }; }
    const res = validateState(parsed, { courseId: this.courseId });
    if (!res.ok) return res;
    this.state = res.state;
    this.log('import', null);
    this.save();
    return res;
  }
}
