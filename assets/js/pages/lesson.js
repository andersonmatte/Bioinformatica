/** Página de aula: conclusão, favoritos, exercícios, gaveta de navegação e sumário ativo. */
import { $, $$, h, readPageData, toast } from '../lib/dom.js';
import { syncModuleCompletion, moduleStatus } from '../lib/progress.js';
import { getStore, curriculum, findModule } from '../context.js';
import { renderQuiz } from '../ui/quiz.js';

export function init() {
  const data = readPageData();
  if (!data || !data.lessonId) return;
  const store = getStore();
  store.visitLesson(data.lessonId);

  initComplete(store, data);
  initFavorite(store, data.lessonId);
  initExercises(store, data);
  initDrawer();
  initTocHighlight();
}

function initComplete(store, data) {
  const btn = $('[data-complete]');
  const box = $('[data-complete-box]');
  const title = $('[data-complete-title]');
  const text = $('[data-complete-text]');
  const badge = $('[data-lesson-done-badge]');
  if (!btn) return;
  const mod = findModule(data.moduleId);
  const sync = () => {
    const done = store.isLessonDone(data.lessonId);
    btn.setAttribute('aria-pressed', String(done));
    btn.querySelector('span').textContent = done ? 'Desmarcar conclusão' : 'Marcar como concluída';
    btn.classList.toggle('btn--primary', !done);
    box.classList.toggle('is-done', done);
    if (badge) badge.hidden = !done;
    if (done && mod) {
      const st = moduleStatus(store.state, mod);
      title.textContent = 'Aula concluída';
      text.textContent = st.readComplete && !st.assessmentPassed
        ? 'Você leu todas as aulas deste módulo. Faça a avaliação do módulo para concluí-lo.'
        : 'Leitura registrada neste dispositivo. Você pode desmarcar a qualquer momento.';
    } else {
      title.textContent = 'Terminou a leitura?';
      text.textContent = 'Marque a aula como concluída para registrar seu progresso.';
    }
  };
  btn.addEventListener('click', () => {
    const done = !store.isLessonDone(data.lessonId);
    store.setLessonDone(data.lessonId, done);
    const newly = syncModuleCompletion(store, curriculum);
    sync();
    toast(newly.length ? 'Módulo concluído! Parabéns.' : done ? 'Aula marcada como concluída.' : 'Conclusão removida.');
  });
  sync();
}

function initFavorite(store, lessonId) {
  const btn = $('[data-fav]');
  if (!btn) return;
  const sync = () => {
    const fav = store.state.favorites.includes(lessonId);
    btn.setAttribute('aria-pressed', String(fav));
    btn.querySelector('span').textContent = fav ? 'Favoritada' : 'Favoritar';
  };
  btn.addEventListener('click', () => {
    const added = store.toggleFavorite(lessonId);
    sync();
    toast(added ? 'Aula adicionada aos favoritos.' : 'Aula removida dos favoritos.');
  });
  sync();
}

function initExercises(store, data) {
  const root = $('[data-quiz-root="exercise"]');
  if (!root || !Array.isArray(data.exercises) || !data.exercises.length) return;
  const last = store.state.exercises[data.lessonId];
  renderQuiz(root, data.exercises, {
    kind: 'exercise',
    passingScore: data.passingScore,
    onResult: r => store.recordAttempt('exercise', data.lessonId, { correct: r.correct, total: r.total, passed: r.passed })
  });
  if (last && last.attempts.length) {
    const a = last.attempts[last.attempts.length - 1];
    root.prepend(h('p', { class: 'small muted', text: `Sua última tentativa: ${a.correct}/${a.total} acertos.` }));
  }
}

/** Gaveta acessível com a navegação do curso (telas menores). */
function initDrawer() {
  const openBtn = $('[data-open-course-nav]');
  const nav = $('.course-nav');
  if (!openBtn || !nav) return;
  let drawer = null;
  const close = () => {
    if (!drawer) return;
    drawer.remove();
    drawer = null;
    document.body.classList.remove('nav-open');
    openBtn.focus();
  };
  openBtn.addEventListener('click', () => {
    const panel = nav.cloneNode(true);
    panel.removeAttribute('aria-label');
    const closeBtn = h('button', { class: 'btn btn--sm mb-4', type: 'button', text: 'Fechar' });
    closeBtn.addEventListener('click', close);
    panel.prepend(closeBtn);
    drawer = h('div', { class: 'course-nav-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Aulas do curso' }, panel);
    drawer.addEventListener('click', e => { if (e.target === drawer) close(); });
    drawer.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      const items = $$('a, button, summary', drawer).filter(el => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const lastEl = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
    });
    document.body.append(drawer);
    document.body.classList.add('nav-open');
    const current = panel.querySelector('[aria-current="page"]');
    (current || closeBtn).focus();
    if (current) current.scrollIntoView({ block: 'center' });
  });
}

/** Destaca no sumário a seção visível. */
function initTocHighlight() {
  const links = $$('.toc a[href^="#"]');
  if (!links.length || !('IntersectionObserver' in window)) return;
  const map = new Map(links.map(a => [decodeURIComponent(a.getAttribute('href').slice(1)), a]));
  const targets = [...map.keys()].map(id => document.getElementById(id)).filter(Boolean);
  const visible = new Set();
  const io = new IntersectionObserver(entries => {
    for (const e of entries) { if (e.isIntersecting) visible.add(e.target.id); else visible.delete(e.target.id); }
    const firstVisible = targets.find(t => visible.has(t.id));
    if (!firstVisible) return;
    links.forEach(a => a.removeAttribute('aria-current'));
    map.get(firstVisible.id)?.setAttribute('aria-current', 'location');
  }, { rootMargin: '-80px 0px -60% 0px' });
  targets.forEach(t => io.observe(t));
}
