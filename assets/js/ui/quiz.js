/**
 * Motor de quiz reutilizável (exercícios de aula, avaliações de módulo e avaliação final).
 * Tipos: múltipla escolha ("mc") e verdadeiro/falso ("tf"). A pontuação vem de lib/quiz-core.js.
 */
import { h, svgIcon, percent } from '../lib/dom.js';
import { normalizeQuestion, scoreQuiz, optionOrder } from '../lib/quiz-core.js';

let quizSeq = 0;

/**
 * @param {HTMLElement} container
 * @param {Array} questions questões no formato de data/curso/*.json
 * @param {{ kind: 'exercise'|'assessment', passingScore: number, onResult?: Function, submitLabel?: string }} opts
 */
export function renderQuiz(container, questions, opts) {
  const qs = questions.map(normalizeQuestion);
  const uid = `quiz${++quizSeq}`;
  const isAssessment = opts.kind === 'assessment';

  // Cada chamada de draw() inicia uma nova tentativa: as alternativas de múltipla escolha
  // são embaralhadas, e a ordem fica fixa até o estudante clicar em "Refazer".
  const draw = () => {
    container.replaceChildren();
    const form = h('form', { class: 'quiz', novalidate: true, 'aria-label': isAssessment ? 'Avaliação' : 'Exercícios de fixação' });
    qs.forEach((q, i) => {
      const legendId = `${uid}-${i}-l`;
      const fs = h('fieldset', { class: 'quiz-q', 'aria-describedby': `${uid}-${i}-fb`, dataset: { qid: q.id } },
        h('legend', { id: legendId }, h('span', { class: 'quiz-num', text: `Questão ${i + 1} de ${qs.length}${q.type === 'tf' ? ' · Verdadeiro ou falso' : ''}` }), q.prompt),
        h('div', { class: 'quiz-opts' }, optionOrder(q).map(j =>
          h('label', { class: 'quiz-opt', dataset: { option: `${q.id}:${j}` } }, h('input', { type: 'radio', name: `${uid}-${i}`, value: String(j) }), h('span', { text: q.options[j] })))),
        h('div', { class: 'quiz-feedback', id: `${uid}-${i}-fb`, hidden: true, 'aria-live': 'polite' }));
      form.append(fs);
    });
    const msg = h('p', { class: 'small mb-0', role: 'status', 'aria-live': 'polite' });
    const submit = h('button', { class: 'btn btn--primary', type: 'submit', text: opts.submitLabel || (isAssessment ? 'Enviar avaliação' : 'Corrigir respostas') });
    form.append(h('div', { class: 'quiz-actions' }, submit, msg));
    form.addEventListener('submit', e => {
      e.preventDefault();
      const answers = {};
      const missing = [];
      qs.forEach((q, i) => {
        const checked = form.querySelector(`input[name="${uid}-${i}"]:checked`);
        if (checked) answers[q.id] = Number(checked.value);
        else missing.push(i);
      });
      if (missing.length) {
        msg.textContent = missing.length === 1
          ? `Falta responder a questão ${missing[0] + 1}.`
          : `Faltam ${missing.length} questões sem resposta (primeira: questão ${missing[0] + 1}).`;
        const first = form.querySelector(`input[name="${uid}-${missing[0]}"]`);
        if (first) first.focus();
        return;
      }
      const result = scoreQuiz(questions, answers, opts.passingScore);
      showResult(form, result, submit, msg);
    });
    container.append(form);
  };

  const showResult = (form, result, submit, msg) => {
    result.details.forEach((d, i) => {
      const q = qs[i];
      const fs = form.children[i];
      fs.querySelectorAll('input').forEach(inp => { inp.disabled = true; });
      fs.querySelectorAll('.quiz-opt').forEach(lab => {
        const j = Number(lab.querySelector('input').value); // índice original, independente da posição visual
        if (j === d.correctIndex) lab.classList.add('is-correct');
        else if (j === d.given) lab.classList.add('is-wrong');
      });
      const fb = fs.querySelector('.quiz-feedback');
      fb.className = `quiz-feedback ${d.correct ? 'is-correct' : 'is-wrong'}`;
      fb.replaceChildren(
        h('strong', {}, svgIcon(d.correct ? 'check' : 'x'), d.correct ? ' Resposta correta.' : ` Resposta incorreta. Correta: ${q.options[d.correctIndex]}.`),
        q.explanation ? h('span', { text: q.explanation }) : null);
      fb.hidden = false;
    });
    submit.remove();
    msg.textContent = '';
    const passTxt = `${Math.round(opts.passingScore * 100)}%`;
    const box = h('div', { class: `quiz-result ${result.passed ? 'is-pass' : 'is-fail'}`, tabindex: '-1', role: 'status' },
      h('h3', { class: 'h3 mb-2', text: isAssessment ? (result.passed ? 'Aprovado(a)' : 'Ainda não aprovado(a)') : 'Resultado' }),
      h('p', { text: `Você acertou ${result.correct} de ${result.total} questões (${percent(result.score)}).` }),
      isAssessment ? h('p', { class: 'small muted', text: result.passed ? `Parabéns! A nota mínima é ${passTxt}. A aprovação foi registrada neste dispositivo.` : `A nota mínima é ${passTxt}. Revise as explicações e tente novamente — as tentativas são ilimitadas.` }) : null,
      h('div', { class: 'btn-row' }, h('button', { class: 'btn', type: 'button', text: 'Refazer', onclick: () => { draw(); container.querySelector('input')?.focus(); } })));
    form.append(box);
    box.focus();
    if (typeof opts.onResult === 'function') opts.onResult(result);
  };

  draw();
}

/** Tabela com o histórico de tentativas (mais recentes primeiro). */
export function renderAttempts(container, entry, passingScore) {
  container.replaceChildren();
  if (!entry || !entry.attempts.length) {
    container.append(h('p', { class: 'muted', text: 'Nenhuma tentativa registrada neste dispositivo.' }));
    return;
  }
  const fmt = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  const rows = [...entry.attempts].reverse().map((a, i) => h('tr', {},
    h('td', { text: String(entry.attempts.length - i) }),
    h('td', { text: fmt.format(new Date(a.at)) }),
    h('td', { text: `${a.correct}/${a.total}` }),
    h('td', { text: percent(a.score) }),
    h('td', { text: a.passed ? 'Aprovado' : 'Não aprovado' })));
  const best = entry.attempts.reduce((b, a) => (a.score > b.score ? a : b));
  container.append(
    h('p', { class: 'small' }, `Melhor nota: ${percent(best.score)} · Nota mínima: ${Math.round(passingScore * 100)}%`,
      entry.passedAt ? ` · Aprovado(a) em ${fmt.format(new Date(entry.passedAt))}` : ''),
    h('div', { class: 'table-wrap', tabindex: '0' }, h('table', { class: 'attempts' },
      h('caption', { class: 'visually-hidden', text: 'Histórico de tentativas' }),
      h('thead', {}, h('tr', {}, ['#', 'Data', 'Acertos', 'Nota', 'Situação'].map(t => h('th', { scope: 'col', text: t })))),
      h('tbody', {}, rows))));
}
