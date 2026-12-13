// Validação estrutural dos dados educacionais antes da geração do site.
import { normalizeQuestion } from '../../assets/js/lib/quiz-core.js';

const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function validateAll({ cfg, modules, finalExam, toolsData, glossary, library, posts }) {
  const errors = [];
  const warnings = [];
  const ids = new Set();
  const uniq = (id, where) => {
    if (!ID.test(id)) errors.push(`${where}: identificador inválido "${id}"`);
    if (ids.has(id)) errors.push(`${where}: identificador duplicado "${id}"`);
    ids.add(id);
  };
  const checkQuestion = (q, where) => {
    try { normalizeQuestion(q); } catch (e) { errors.push(`${where}: ${e.message}`); }
    if (!q.prompt || q.prompt.length < 10) errors.push(`${where}: enunciado ausente ou curto (${q.id})`);
    if (!q.explanation || q.explanation.length < 15) errors.push(`${where}: explicação ausente ou curta (${q.id})`);
    if (q.type === 'mc' && new Set(q.options).size !== q.options.length) errors.push(`${where}: alternativas repetidas (${q.id})`);
    uniq(q.id, where);
  };
  const checkUrl = (u, where) => {
    try { const x = new URL(u); if (x.protocol !== 'https:') warnings.push(`${where}: URL não-HTTPS ${u}`); } catch { errors.push(`${where}: URL inválida ${u}`); }
  };

  if (!(cfg.course.passingScore > 0 && cfg.course.passingScore <= 1)) errors.push('config: passingScore deve estar entre 0 e 1');
  if (modules.length !== 12) warnings.push(`Esperados 12 módulos; encontrados ${modules.length}`);

  const lessonIds = new Set();
  for (const m of modules) {
    const w = `Módulo ${m.id}`;
    uniq(m.id, w);
    if (!SLUG.test(m.slug)) errors.push(`${w}: slug inválido`);
    if (![1, 2, 3].includes(m.level)) errors.push(`${w}: nível inválido`);
    if (!m.lessons?.length) errors.push(`${w}: sem aulas`);
    if ((m.assessment || []).length < 5) errors.push(`${w}: avaliação com menos de 5 questões`);
    for (const l of m.lessons || []) {
      const lw = `Aula ${l.id}`;
      uniq(l.id, lw);
      lessonIds.add(l.id);
      if (!SLUG.test(l.slug)) errors.push(`${lw}: slug inválido`);
      for (const f of ['title', 'summary']) if (!l[f]) errors.push(`${lw}: campo "${f}" ausente`);
      if (!(l.minutes > 0)) errors.push(`${lw}: tempo estimado ausente`);
      if (!l.objectives?.length) errors.push(`${lw}: objetivos ausentes`);
      if (!l.keyConcepts?.length) errors.push(`${lw}: conceitos-chave ausentes`);
      if (!l.references?.length) errors.push(`${lw}: referências ausentes`);
      if (!l.exercises?.length) errors.push(`${lw}: exercícios ausentes`);
      if (!l.content) errors.push(`${lw}: arquivo content/aulas/${l.id}.html ausente`);
      else {
        const words = l.content.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
        if (words < 250) errors.push(`${lw}: conteúdo muito curto (${words} palavras)`);
        if (!/<h2 id="/.test(l.content)) errors.push(`${lw}: conteúdo sem seções <h2 id>`);
        if (/<script/i.test(l.content)) errors.push(`${lw}: conteúdo não pode conter <script>`);
        if (/style="/i.test(l.content)) errors.push(`${lw}: conteúdo não pode conter style inline (CSP)`);
        if (!/id="exemplo/.test(l.content)) warnings.push(`${lw}: sem seção de exemplo prático (id="exemplo")`);
      }
      (l.references || []).forEach((r, i) => { if (!r.text) errors.push(`${lw}: referência ${i + 1} sem texto`); if (r.url) checkUrl(r.url, lw); });
      (l.exercises || []).forEach(q => checkQuestion(q, lw));
    }
    (m.assessment || []).forEach(q => checkQuestion(q, `${w} (avaliação)`));
  }

  if (!finalExam.id) errors.push('Avaliação final sem id');
  else uniq(finalExam.id, 'Avaliação final');
  if ((finalExam.questions || []).length < 30) errors.push(`Avaliação final com ${finalExam.questions?.length || 0} questões (mínimo 30)`);
  (finalExam.questions || []).forEach(q => checkQuestion(q, 'Avaliação final'));
  const finalModules = new Set((finalExam.questions || []).map(q => q.module));
  for (const m of modules) if (!finalModules.has(m.id)) warnings.push(`Avaliação final não cobre ${m.id}`);

  const glossIds = new Set();
  for (const t of glossary.terms) {
    if (!ID.test(t.id)) errors.push(`Glossário: id inválido ${t.id}`);
    if (glossIds.has(t.id)) errors.push(`Glossário: duplicado ${t.id}`);
    glossIds.add(t.id);
    if (!t.term || !t.definition) errors.push(`Glossário ${t.id}: termo/definição ausente`);
    for (const lid of t.lessons || []) if (!lessonIds.has(lid)) errors.push(`Glossário ${t.id}: aula inexistente ${lid}`);
  }
  if (glossary.terms.length < 60) errors.push(`Glossário com ${glossary.terms.length} termos (mínimo 60)`);
  for (const m of modules) for (const l of m.lessons) for (const g of l.glossary || []) if (!glossIds.has(g)) errors.push(`Aula ${l.id}: termo de glossário inexistente "${g}"`);

  const cats = new Set(toolsData.categories.map(c => c.id));
  const toolIds = new Set();
  for (const t of toolsData.tools) {
    if (toolIds.has(t.id)) errors.push(`Ferramenta duplicada ${t.id}`);
    toolIds.add(t.id);
    if (!cats.has(t.category)) errors.push(`Ferramenta ${t.id}: categoria inexistente`);
    for (const f of ['name', 'description', 'purpose', 'url']) if (!t[f]) errors.push(`Ferramenta ${t.id}: campo ${f} ausente`);
    if (![1, 2, 3].includes(t.level)) errors.push(`Ferramenta ${t.id}: nível inválido`);
    checkUrl(t.url, `Ferramenta ${t.id}`);
    for (const mid of t.modules || []) if (!modules.some(m => m.id === mid)) errors.push(`Ferramenta ${t.id}: módulo inexistente ${mid}`);
  }

  for (const s of library.sections) for (const it of s.items) {
    if (!it.title || !it.url) errors.push(`Biblioteca: item incompleto em ${s.id}`);
    if (/^https?:/.test(it.url)) checkUrl(it.url, `Biblioteca ${s.id}`);
  }

  const postIds = new Set();
  for (const p of posts) {
    if (!p.id || !/^[a-z0-9-]+$/.test(p.id)) errors.push(`Blog: id inválido "${p.id}"`);
    if (postIds.has(p.id)) errors.push(`Blog: id duplicado ${p.id}`);
    postIds.add(p.id);
    if (!p.title || !p.date || !p.contentHtml) errors.push(`Blog ${p.id}: título, data ou conteúdo ausente`);
    if (/data:image/.test(p.contentHtml || '')) warnings.push(`Blog ${p.id}: imagem embutida em base64 — prefira arquivos em blog/uploads/`);
  }
  if (cfg.institution.cnpj === null) warnings.push('Institucional: CNPJ pendente (não exibido até ser verificado).');
  else if (!isValidCnpj(cfg.institution.cnpj)) errors.push(`Institucional: CNPJ inválido "${cfg.institution.cnpj}" (formato 00.000.000/0000-00 e dígitos verificadores).`);
  return { errors, warnings };
}

/** CNPJ no formato 00.000.000/0000-00 com dígitos verificadores corretos (módulo 11). */
export function isValidCnpj(value) {
  if (typeof value !== 'string' || !/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/.test(value)) return false;
  const d = value.replace(/\D/g, '').split('').map(Number);
  if (d.every(x => x === d[0])) return false;
  const dv = n => { const w = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]; const r = w.reduce((a, x, i) => a + x * d[i], 0) % 11; return r < 2 ? 0 : 11 - r; };
  return dv(12) === d[12] && dv(13) === d[13];
}
