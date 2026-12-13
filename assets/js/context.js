/** Contexto compartilhado: configuração, currículo e instância única do armazenamento de progresso. */
import { config, curriculum } from './generated/site-data.js';
import { ProgressStore, pickAdapter } from './lib/storage.js';

let store = null;

export function getStore() {
  if (!store) {
    store = new ProgressStore(pickAdapter(config.storageKey), {
      courseId: config.courseId,
      curriculumVersion: config.curriculumVersion
    });
  }
  return store;
}

const lessonIndex = new Map();
for (const m of curriculum.modules) {
  m.lessons.forEach((l, i) => lessonIndex.set(l.id, { ...l, module: m, index: i }));
}

export function findLesson(id) { return lessonIndex.get(id) || null; }
export function findModule(id) { return curriculum.modules.find(m => m.id === id) || null; }

export { config, curriculum };
