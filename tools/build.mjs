#!/usr/bin/env node
/**
 * Portal Bioinformática V2 — gerador de site estático.
 *
 *   node tools/build.mjs          gera todas as páginas a partir de data/, content/ e blog/json/
 *   node tools/build.mjs --check  apenas valida os dados (não escreve arquivos)
 *
 * Sem dependências externas. Saída compatível com GitHub Pages (raiz ou subdiretório).
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, icon, stripTags, truncate, formatDatePtBR, jsonForScript } from './lib/html.mjs';
import { renderPage, rootFor, breadcrumb, breadcrumbJsonLd, canonicalFor } from './lib/layout.mjs';
import { sanitizeHtml } from './lib/sanitize.mjs';
import { heroArt } from './lib/art.mjs';
import { validateAll } from './lib/validate.mjs';
import * as P from './lib/pages.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK_ONLY = process.argv.includes('--check');
const readJson = p => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const readText = p => readFileSync(join(ROOT, p), 'utf8');
const written = [];

function out(path, content) {
  if (CHECK_ONLY) return;
  const full = join(ROOT, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content, 'utf8');
  written.push(path);
}

/* ---------------- Carregamento ---------------- */
const cfg = readJson('data/config.json');
const moduleFiles = readdirSync(join(ROOT, 'data/curso')).filter(f => /^m\d{2}\.json$/.test(f)).sort();
const modules = moduleFiles.map(f => readJson(`data/curso/${f}`));
const finalExam = readJson('data/curso/avaliacao-final.json');
const toolsData = readJson('data/ferramentas.json');
const glossary = readJson('data/glossario.json');
const library = readJson('data/biblioteca.json');
const postFiles = readdirSync(join(ROOT, 'blog/json')).filter(f => f.endsWith('.json')).sort();
const posts = postFiles.flatMap(f => {
  const d = readJson(`blog/json/${f}`);
  return Array.isArray(d) ? d : d.posts || [];
}).sort((a, b) => String(b.date).localeCompare(String(a.date)));

const LEVELS = { 1: 'Fundamental', 2: 'Intermediário', 3: 'Avançado' };

// Conteúdo das aulas
for (const m of modules) {
  m.url = `curso/${m.slug}/index.html`;
  m.assessmentUrl = `curso/${m.slug}/avaliacao.html`;
  m.levelName = LEVELS[m.level];
  for (const l of m.lessons) {
    const file = `content/aulas/${l.id}.html`;
    l.content = existsSync(join(ROOT, file)) ? readText(file) : null;
    l.url = `curso/${m.slug}/${l.slug}.html`;
    l.moduleId = m.id;
  }
}

/* ---------------- Validação ---------------- */
const problems = validateAll({ cfg, modules, finalExam, toolsData, glossary, library, posts });
if (problems.errors.length) {
  console.error('\n✖ Erros de validação:\n' + problems.errors.map(e => '  - ' + e).join('\n'));
  process.exit(1);
}
if (problems.warnings.length) console.warn('⚠ Avisos:\n' + problems.warnings.map(e => '  - ' + e).join('\n'));

const allLessons = modules.flatMap(m => m.lessons);
const stats = {
  modules: modules.length,
  lessons: allLessons.length,
  exercises: allLessons.reduce((a, l) => a + l.exercises.length, 0),
  assessmentQuestions: modules.reduce((a, m) => a + m.assessment.length, 0),
  finalQuestions: finalExam.questions.length,
  levels: new Set(modules.map(m => m.level)).size,
  minutes: allLessons.reduce((a, l) => a + l.minutes, 0),
  tools: toolsData.tools.length,
  terms: glossary.terms.length,
  posts: posts.length
};
stats.questions = stats.exercises + stats.assessmentQuestions + stats.finalQuestions;
console.log(`✔ Dados válidos: ${stats.modules} módulos, ${stats.lessons} aulas, ${stats.questions} questões (${stats.exercises} exercícios + ${stats.assessmentQuestions} de módulos + ${stats.finalQuestions} da final), ${stats.tools} ferramentas, ${stats.terms} termos, ${stats.posts} artigos.`);
if (CHECK_ONLY) process.exit(0);

/* ---------------- Dados para o navegador ---------------- */
const curriculum = {
  courseId: cfg.course.id,
  curriculumVersion: cfg.course.curriculumVersion,
  finalExamId: finalExam.id,
  finalExamUrl: 'curso/avaliacao-final.html',
  modules: modules.map(m => ({
    id: m.id, number: m.number, title: m.title, level: m.level, url: m.url, assessmentUrl: m.assessmentUrl,
    lessons: m.lessons.map(l => ({ id: l.id, title: l.title, url: l.url, minutes: l.minutes }))
  }))
};
const publicConfig = {
  siteName: cfg.site.name,
  version: cfg.site.version,
  courseId: cfg.course.id,
  curriculumVersion: cfg.course.curriculumVersion,
  passingScore: cfg.course.passingScore,
  finalExamPassingScore: cfg.course.finalExamPassingScore,
  workloadHours: cfg.course.workloadHours,
  storageKey: cfg.storage.key,
  schemaVersion: cfg.storage.schemaVersion
};
out('assets/js/generated/site-data.js',
  `// Arquivo gerado por tools/build.mjs — não edite manualmente.\nexport const config = ${JSON.stringify(publicConfig, null, 2)};\nexport const curriculum = ${JSON.stringify(curriculum, null, 2)};\n`);

/* ---------------- Contexto compartilhado ---------------- */
const ctx = { cfg, modules, finalExam, toolsData, glossary, library, posts, stats, LEVELS, allLessons, heroArt };
const page = o => renderPage({ cfg, ...o });

/* ---------------- Páginas ---------------- */
// Início
out('index.html', page({ path: 'index.html', fullTitle: `${cfg.site.name} — Aprenda Bioinformática do fundamental ao avançado`, title: 'Aprenda Bioinformática do fundamental ao avançado', active: 'inicio', page: 'home', body: P.home(ctx, rootFor('index.html')), jsonLd: P.homeJsonLd(ctx) }));

// Curso
out('curso/index.html', page({ path: 'curso/index.html', title: cfg.course.title, description: `Curso estruturado em ${stats.levels} níveis e ${stats.modules} módulos: ${stats.lessons} aulas com exercícios e avaliações.`, active: 'curso', page: 'course', body: P.courseIndex(ctx, rootFor('curso/index.html')), jsonLd: [P.courseJsonLd(ctx), breadcrumbJsonLd([{ label: 'Início', href: 'index.html' }, { label: 'Curso', href: 'curso/index.html' }], cfg.site.siteUrl)] }));

for (const [mi, m] of modules.entries()) {
  const root = rootFor(m.url);
  out(m.url, page({ path: m.url, title: `Módulo ${String(m.number).padStart(2, '0')} — ${m.title}`, description: truncate(m.summary, 158), active: 'curso', page: 'module', body: P.modulePage(ctx, m, root), pageData: { moduleId: m.id },
    jsonLd: [P.moduleJsonLd(ctx, m), breadcrumbJsonLd([{ label: 'Início', href: 'index.html' }, { label: 'Curso', href: 'curso/index.html' }, { label: m.title, href: m.url }], cfg.site.siteUrl)] }));
  for (const [li, l] of m.lessons.entries()) {
    const prev = li > 0 ? m.lessons[li - 1] : (mi > 0 ? modules[mi - 1].lessons.at(-1) : null);
    const next = li < m.lessons.length - 1 ? m.lessons[li + 1] : null;
    const lroot = rootFor(l.url);
    out(l.url, page({ path: l.url, title: `${l.title} — Módulo ${String(m.number).padStart(2, '0')}`, description: truncate(l.summary, 158), active: 'curso', page: 'lesson', ogType: 'article',
      body: P.lessonPage(ctx, m, l, prev, next, lroot),
      pageData: { lessonId: l.id, moduleId: m.id, exercises: l.exercises, passingScore: cfg.course.passingScore },
      jsonLd: [P.lessonJsonLd(ctx, m, l), breadcrumbJsonLd([{ label: 'Início', href: 'index.html' }, { label: 'Curso', href: 'curso/index.html' }, { label: m.title, href: m.url }, { label: l.title, href: l.url }], cfg.site.siteUrl)] }));
  }
  out(m.assessmentUrl, page({ path: m.assessmentUrl, title: `Avaliação — Módulo ${String(m.number).padStart(2, '0')}: ${m.title}`, description: `Avaliação do módulo ${m.title} com ${m.assessment.length} questões e feedback explicativo.`, active: 'curso', page: 'assessment',
    body: P.assessmentPage(ctx, { id: m.id, title: `Avaliação do Módulo ${String(m.number).padStart(2, '0')}`, subtitle: m.title, module: m, questions: m.assessment, passingScore: cfg.course.passingScore }, rootFor(m.assessmentUrl)),
    pageData: { assessmentId: m.id, moduleId: m.id, questions: m.assessment, passingScore: cfg.course.passingScore, kind: 'module' } }));
}
out('curso/avaliacao-final.html', page({ path: 'curso/avaliacao-final.html', title: 'Avaliação final do curso', description: `Avaliação final com ${finalExam.questions.length} questões que abrangem os ${stats.modules} módulos do curso.`, active: 'curso', page: 'assessment',
  body: P.assessmentPage(ctx, { id: finalExam.id, title: finalExam.title, subtitle: 'Abrange os 12 módulos do curso', questions: finalExam.questions, passingScore: cfg.course.finalExamPassingScore, final: true }, rootFor('curso/avaliacao-final.html')),
  pageData: { assessmentId: finalExam.id, questions: finalExam.questions, passingScore: cfg.course.finalExamPassingScore, kind: 'final' } }));

// Meu aprendizado
out('aprendizado/index.html', page({ path: 'aprendizado/index.html', title: 'Meu aprendizado', description: 'Acompanhe seu progresso no curso: aulas concluídas, módulos, avaliações e histórico — armazenados somente neste dispositivo.', active: 'aprendizado', page: 'dashboard', body: P.dashboard(ctx, rootFor('aprendizado/index.html')) }));

// Laboratório
out('laboratorio/index.html', page({ path: 'laboratorio/index.html', title: 'Laboratório prático', description: 'Ferramentas interativas executadas no navegador: contador de nucleotídeos, conteúdo GC, complemento reverso, transcrição DNA→RNA e validador FASTA.', active: 'ferramentas', page: 'lab', body: P.lab(ctx, rootFor('laboratorio/index.html')) }));

// Ferramentas
out('ferramentas/index.html', page({ path: 'ferramentas/index.html', title: 'Catálogo de ferramentas científicas', description: `Catálogo com ${stats.tools} bancos de dados e ferramentas de Bioinformática organizados por categoria, com links oficiais e módulos relacionados.`, active: 'ferramentas', page: 'tools', body: P.toolsPage(ctx, rootFor('ferramentas/index.html')) }));

// Glossário
out('glossario/index.html', page({ path: 'glossario/index.html', title: 'Glossário científico', description: `Glossário pesquisável com ${stats.terms} termos de genética, genômica, sequenciamento, estatística e machine learning.`, active: 'biblioteca', page: 'glossary', body: P.glossaryPage(ctx, rootFor('glossario/index.html')), jsonLd: [P.glossaryJsonLd(ctx)] }));

// Biblioteca
out('biblioteca/index.html', page({ path: 'biblioteca/index.html', title: 'Biblioteca educacional', description: 'Mapas mentais, resumos, referências bibliográficas, estudos de caso e bases de conhecimento científico.', active: 'biblioteca', page: 'library', body: P.libraryPage(ctx, rootFor('biblioteca/index.html')) }));
out('biblioteca/mapa-mental.html', page({ path: 'biblioteca/mapa-mental.html', title: 'Mapa mental de Bioinformática', description: 'Mapa mental com os principais tópicos da Bioinformática: biologia molecular, técnicas, bancos de dados, análise de sequências e aplicações.', active: 'biblioteca', body: P.mindMapPage(ctx, rootFor('biblioteca/mapa-mental.html')) }));
out('biblioteca/resumo-estruturado.html', page({ path: 'biblioteca/resumo-estruturado.html', title: 'Resumo estruturado de Biologia Molecular e Bioinformática', description: 'Resumo de revisão: DNA, RNA, replicação, transcrição, tradução, técnicas moleculares, bancos de dados, BLAST, SIFT e PolyPhen.', active: 'biblioteca', body: P.summaryPage(ctx, rootFor('biblioteca/resumo-estruturado.html'), readText('content/biblioteca/resumo-estruturado.html')) }));
out('biblioteca/referencias.html', page({ path: 'biblioteca/referencias.html', title: 'Referências bibliográficas do curso', description: 'Todas as referências científicas e documentações oficiais citadas nas aulas do curso, agrupadas por módulo.', active: 'biblioteca', body: P.referencesPage(ctx, rootFor('biblioteca/referencias.html')) }));

// Blog
out('blog/index.html', page({ path: 'blog/index.html', title: 'Blog', description: 'Artigos sobre Bioinformática, ciência de dados em saúde, programação científica e dados abertos.', active: 'blog', page: 'blog', body: P.blogIndex(ctx, rootFor('blog/index.html')), pageData: { posts: posts.map(p => P.postSummary(p)) } }));
for (const post of posts) {
  const path = `blog/artigos/${post.id}.html`;
  const root = rootFor(path);
  out(path, page({ path, title: post.title, description: truncate((post.subtitle || '').length >= 80 ? post.subtitle : [post.subtitle, stripTags(post.contentHtml).replace(post.title, '').trim()].filter(Boolean).join(' — '), 158), active: 'blog', page: 'post', ogType: 'article', image: post.cover ? `blog/${post.cover}` : undefined,
    body: P.postPage(ctx, post, sanitizeHtml(post.contentHtml), root),
    jsonLd: [P.postJsonLd(ctx, post), breadcrumbJsonLd([{ label: 'Início', href: 'index.html' }, { label: 'Blog', href: 'blog/index.html' }, { label: post.title, href: path }], cfg.site.siteUrl)] }));
}
// Compatibilidade: blog/post.html?id=... redireciona para a página estática do artigo
out('blog/post.html', page({ path: 'blog/post.html', title: 'Artigo', description: 'Redirecionando para o artigo.', active: 'blog', page: 'post-redirect', noindex: true, canonical: canonicalFor(cfg.site.siteUrl, 'blog/index.html'), body: P.postRedirect(ctx, rootFor('blog/post.html')), pageData: { ids: posts.map(p => p.id) } }));

// Institucionais
const simple = [
  ['sobre/index.html', 'Sobre o portal', 'Missão, autoria, créditos e a instituição responsável pelo Portal Bioinformática.', 'sobre', P.aboutPage],
  ['contato/index.html', 'Contato', 'Canais oficiais de contato da Webmatte Soluções Web.', null, P.contactPage],
  ['certificacao/index.html', 'Certificação (futura)', 'Informações sobre a certificação de conclusão planejada para versões futuras do portal.', null, P.certificationPage],
  ['privacidade/index.html', 'Política de Privacidade', 'Como o Portal Bioinformática trata dados: armazenamento local, ausência de rastreadores e direitos do titular.', null, P.privacyPage],
  ['termos/index.html', 'Termos de Uso', 'Condições de uso do Portal Bioinformática, finalidade educacional e responsabilidades.', null, P.termsPage],
  ['busca/index.html', 'Busca', 'Busque aulas, termos do glossário, ferramentas e artigos do Portal Bioinformática.', null, P.searchPage]
];
for (const [path, title, description, active, fn] of simple) {
  const isSearch = path.split('/')[0] === 'busca';
  // A busca interna não é indexada (noindex, follow) e fica fora do sitemap; os links dela continuam rastreáveis.
  out(path, page({ path, title, description, active, noindex: isSearch, page: isSearch ? 'search' : (path.startsWith('certificacao') ? 'certification' : 'static'), body: fn(ctx, rootFor(path)) }));
}

// 404 (GitHub Pages): caminhos absolutos a partir do subdiretório configurado
const basePath = new URL(cfg.site.siteUrl).pathname;
out('404.html', page({ path: '404.html', rootOverride: basePath, title: 'Página não encontrada', description: 'A página solicitada não foi encontrada.', noindex: true, body: P.notFound(ctx, basePath) }));

// Busca: índice
out('data/search-index.json', JSON.stringify(P.searchIndex(ctx)));

// Páginas legadas (V1) → novos endereços
const LEGACY = {
  'Estudos/resumo-bioinformatica.html': 'biblioteca/resumo-estruturado.html',
  'Estudos/mapa-mental-bioinformatica.html': 'biblioteca/mapa-mental.html',
  'Estudos/guia-ferramentas-bioinformatica.html': modules.find(m => m.id === 'm03').url,
  'Estudos/pipeline-bioinformatica.html': modules.find(m => m.id === 'm06').url,
  'Estudos/formatos-arquivos-bioinformatica.html': modules.find(m => m.id === 'm04').url,
  'Estudos/rna-seq.html': allLessons.find(l => l.id === 'm08-a01').url,
  'Estudos/rna-seq-avancado.html': allLessons.find(l => l.id === 'm08-a03').url,
  'Estudos/machine-learning-genomica.html': modules.find(m => m.id === 'm12').url,
  'Estudos/ngs.html': modules.find(m => m.id === 'm05').url,
  'Estudos/variant-calling.html': modules.find(m => m.id === 'm07').url,
  'Estudos/genomica-comparativa.html': allLessons.find(l => l.id === 'm09-a01').url,
  'Estudos/metagenomica.html': allLessons.find(l => l.id === 'm09-a03').url,
  'Estudos/proteomica-estrutural.html': allLessons.find(l => l.id === 'm10-a01').url,
  'Estudos/crispr-bioinformatica.html': allLessons.find(l => l.id === 'm10-a03').url,
  'Estudos/single-cell.html': allLessons.find(l => l.id === 'm11-a01').url,
  'Estudos/multiomics.html': allLessons.find(l => l.id === 'm11-a03').url,
  'Estudos/curso-bioinformatica.html': 'curso/index.html'
};
for (const [from, to] of Object.entries(LEGACY)) {
  const root = rootFor(from);
  out(from, P.legacyRedirect(ctx, { from, to, root, canonical: canonicalFor(cfg.site.siteUrl, to), neutral: from.endsWith('curso-bioinformatica.html') }));
}

/* ---------------- SEO / PWA ---------------- */
const sitemapPaths = written.filter(p => p.endsWith('.html') && !p.startsWith('Estudos/') && !['404.html', 'blog/post.html', 'busca/index.html'].includes(p));
const postDate = Object.fromEntries(posts.map(p => [`blog/artigos/${p.id}.html`, p.date]));
out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapPaths.map(p => `  <url><loc>${esc(canonicalFor(cfg.site.siteUrl, p))}</loc>${postDate[p] ? `<lastmod>${postDate[p]}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
out('robots.txt', `# Válido quando o portal é servido na raiz de um domínio próprio.\n# Em subdiretório (ex.: /Bioinformatica/), adicione a linha Sitemap abaixo ao robots.txt da raiz do domínio.\nUser-agent: *\nAllow: /\nSitemap: ${new URL('sitemap.xml', cfg.site.siteUrl).href}\n`);
out('site.webmanifest', JSON.stringify({
  name: cfg.site.name, short_name: 'Bioinformática', lang: 'pt-BR', start_url: './index.html', scope: './', display: 'standalone',
  background_color: '#F8FAFC', theme_color: '#0F172A', description: cfg.site.description,
  icons: [{ src: 'assets/icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'assets/icons/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'assets/icons/favicon.svg', sizes: 'any', type: 'image/svg+xml' }]
}, null, 2));

writeFileSync(join(ROOT, 'data/build-stats.json'), JSON.stringify({ ...stats, pages: written.filter(p => p.endsWith('.html')).length }, null, 2) + '\n');
console.log(`✔ ${written.length} arquivos gerados (${written.filter(p => p.endsWith('.html')).length} páginas HTML).`);
