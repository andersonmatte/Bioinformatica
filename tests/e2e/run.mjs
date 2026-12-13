#!/usr/bin/env node
/**
 * Testes ponta a ponta do Portal Bioinformática V2 (playwright-core + Google Chrome instalado).
 *   npm run e2e                      (usa o Chrome do sistema: channel "chrome")
 *   CHROME_PATH=/caminho/chrome npm run e2e
 *   AXE_PATH=/caminho/axe.min.js npm run e2e   (opcional: auditoria axe-core)
 * O site é servido em subdiretório (/Bioinformatica/) para validar a compatibilidade com o GitHub Pages.
 * Saídas: tests/output/report.json e tests/output/screenshots/*.png
 */
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const OUT = join(ROOT, 'tests/output');
const SHOTS = join(OUT, 'screenshots');
mkdirSync(SHOTS, { recursive: true });
const PORT = Number(process.env.PORT || 4173);
const BASE = `http://127.0.0.1:${PORT}/Bioinformatica/`;
const WIDTHS = [320, 360, 390, 768, 1024, 1440, 1920];

const results = [];
async function check(name, fn) {
  const t0 = Date.now();
  try {
    const detail = await fn();
    results.push({ name, ok: true, ms: Date.now() - t0, detail: detail || null });
    console.log(`  ✔ ${name}`);
  } catch (e) {
    results.push({ name, ok: false, ms: Date.now() - t0, error: String(e && e.stack || e).slice(0, 2000) });
    console.log(`  ✖ ${name}\n    ${String(e && e.message || e).split('\n').join('\n    ')}`);
  }
}
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

function startServer() {
  return new Promise((res, rej) => {
    const p = spawn(process.execPath, [join(ROOT, 'tools/serve.mjs'), '--port', String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });
    const timer = setTimeout(() => rej(new Error('Servidor não iniciou')), 10000);
    p.stdout.on('data', d => { if (String(d).includes('http://')) { clearTimeout(timer); res(p); } });
    p.on('exit', code => rej(new Error(`Servidor saiu com código ${code}`)));
  });
}

function sitemapPages() {
  const xml = readFileSync(join(ROOT, 'sitemap.xml'), 'utf8');
  const site = JSON.parse(readFileSync(join(ROOT, 'data/config.json'), 'utf8')).site.siteUrl;
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].replace(site, '')).map(p => (p === '' || p.endsWith('/') ? `${p}index.html` : p));
}

const server = await startServer();
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
const pages = sitemapPages();
const extraPages = ['404.html', 'busca/index.html', 'blog/post.html'];
console.log(`Testando ${pages.length + extraPages.length} páginas em ${BASE}`);

/** Cria contexto isolado que registra erros de console, exceções, violações de CSP e falhas de rede. */
async function newPage(viewport = { width: 1440, height: 900 }, opts = {}) {
  const context = await browser.newContext({ viewport, acceptDownloads: true, ...opts });
  const page = await context.newPage();
  page.problems = [];
  // Aguarda a inicialização dos módulos da página (sinal html[data-app-ready]) após navegar.
  const waitReady = () => (opts.javaScriptEnabled === false ? null : page.waitForSelector('html[data-app-ready]', { state: 'attached', timeout: 8000 }).catch(() => null));
  const goto = page.goto.bind(page);
  const reload = page.reload.bind(page);
  page.goto = async (u, o) => { const r = await goto(u, o); await waitReady(); return r; };
  page.reload = async o => { const r = await reload(o); await waitReady(); return r; };
  page.on('console', msg => { if (msg.type() === 'error') page.problems.push(`console: ${msg.text()}`); });
  page.on('pageerror', err => page.problems.push(`pageerror: ${err.message}`));
  page.on('requestfailed', req => { if (req.url().startsWith(BASE)) page.problems.push(`requestfailed: ${req.url()}`); });
  page.on('response', r => { if (r.url().startsWith(BASE) && r.status() >= 400 && !r.url().endsWith('/nao-existe.html')) page.problems.push(`HTTP ${r.status()}: ${r.url()}`); });
  return { context, page };
}

// 1. Todas as páginas: sem erros e sem rolagem horizontal em 7 larguras
await check(`Todas as páginas (${pages.length + extraPages.length}) carregam sem erros e sem rolagem horizontal em ${WIDTHS.join(', ')} px`, async () => {
  const { context, page } = await newPage({ width: WIDTHS[0], height: 800 });
  const failures = [];
  for (const p of [...pages, ...extraPages]) {
    page.problems = [];
    await page.goto(BASE + p, { waitUntil: 'load' });
    await page.waitForTimeout(60);
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: 800 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (overflow > 1) {
        const culprit = await page.evaluate(() => {
          const vw = document.documentElement.clientWidth;
          const el = [...document.querySelectorAll('body *')].find(e => e.getBoundingClientRect().right > vw + 1 && getComputedStyle(e).position !== 'fixed');
          return el ? `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}` : '?';
        });
        failures.push(`${p} @${w}px: overflow ${overflow}px (${culprit})`);
      }
    }
    await page.setViewportSize({ width: WIDTHS[0], height: 800 });
    if (p !== 'blog/post.html') for (const pr of page.problems) failures.push(`${p}: ${pr}`);
  }
  await context.close();
  assert(!failures.length, failures.slice(0, 40).join('\n'));
  return `${pages.length + extraPages.length} páginas × ${WIDTHS.length} larguras`;
});

// 2. Metadados essenciais de SEO e acessibilidade em todas as páginas
await check('Cada página tem título, descrição, canonical, idioma, h1 único, skip link e imagens com alt', async () => {
  const { context, page } = await newPage();
  const failures = [];
  for (const p of pages) {
    await page.goto(BASE + p, { waitUntil: 'domcontentloaded' });
    const info = await page.evaluate(() => ({
      title: document.title,
      desc: document.querySelector('meta[name="description"]')?.content || '',
      canonical: document.querySelector('link[rel="canonical"]')?.href || '',
      lang: document.documentElement.lang,
      h1: document.querySelectorAll('h1').length,
      skip: Boolean(document.querySelector('a.skip-link[href="#conteudo"]')),
      imgsNoAlt: [...document.images].filter(i => !i.hasAttribute('alt')).length,
      og: Boolean(document.querySelector('meta[property="og:title"]')),
      dupIds: (() => { const ids = [...document.querySelectorAll('[id]')].map(e => e.id); return ids.filter((x, i) => ids.indexOf(x) !== i); })()
    }));
    if (!info.title || info.title.length < 10) failures.push(`${p}: título`);
    if (info.desc.length < 50 || info.desc.length > 170) failures.push(`${p}: descrição com ${info.desc.length} caracteres`);
    if (!info.canonical.startsWith('https://')) failures.push(`${p}: canonical`);
    if (info.lang !== 'pt-BR') failures.push(`${p}: lang=${info.lang}`);
    if (info.h1 !== 1) failures.push(`${p}: ${info.h1} h1`);
    if (!info.skip) failures.push(`${p}: sem skip link`);
    if (info.imgsNoAlt) failures.push(`${p}: ${info.imgsNoAlt} imagem(ns) sem alt`);
    if (!info.og) failures.push(`${p}: sem Open Graph`);
    if (info.dupIds.length) failures.push(`${p}: ids duplicados ${[...new Set(info.dupIds)].slice(0, 5).join(', ')}`);
  }
  await context.close();
  assert(!failures.length, failures.slice(0, 40).join('\n'));
});

// 3. Fluxo de aula: conclusão, persistência, desmarcar e favoritos
await check('Aula: marcar como concluída persiste, atualiza progresso e pode ser desmarcada', async () => {
  const { context, page } = await newPage();
  await page.goto(BASE + 'curso/fundamentos-da-bioinformatica/o-que-e-bioinformatica.html');
  await page.click('[data-complete]');
  assert(await page.getAttribute('[data-complete]', 'aria-pressed') === 'true', 'botão não ficou pressionado');
  await page.reload();
  assert(await page.getAttribute('[data-complete]', 'aria-pressed') === 'true', 'conclusão não persistiu após recarregar');
  const txt = await page.textContent('[data-progress-text="m01"]');
  assert(/1\/3/.test(txt), `progresso do módulo inesperado: ${txt}`);
  await page.click('[data-fav]');
  assert(await page.getAttribute('[data-fav]', 'aria-pressed') === 'true', 'favorito não marcado');
  await page.goto(BASE + 'curso/fundamentos-da-bioinformatica/index.html');
  assert(await page.$eval('[data-lesson-status="m01-a01"]', el => el.classList.contains('is-done')), 'status da aula não aparece no módulo');
  await page.goto(BASE + 'curso/fundamentos-da-bioinformatica/o-que-e-bioinformatica.html');
  await page.click('[data-complete]');
  assert(await page.getAttribute('[data-complete]', 'aria-pressed') === 'false', 'não desmarcou');
  assert(!page.problems.length, page.problems.join('\n'));
  await context.close();
});

// 4. Exercícios, avaliação de módulo e conclusão do módulo
async function answerAll(page, correct) {
  const data = JSON.parse(await page.textContent('#page-data'));
  const qs = data.questions || data.exercises;
  for (let i = 0; i < qs.length; i++) {
    const q = qs[i];
    const right = q.type === 'tf' ? (q.answer ? 0 : 1) : q.answer;
    const choice = correct ? right : (right === 0 ? 1 : 0);
    await page.check(`.quiz-q:nth-of-type(${i + 1}) input[value="${choice}"]`);
  }
  return qs.length;
}

await check('Exercícios e avaliação: feedback, nota, reprovação, aprovação e conclusão do módulo', async () => {
  const { context, page } = await newPage();
  await page.goto(BASE + 'curso/fundamentos-da-bioinformatica/o-que-e-bioinformatica.html');
  await page.click('[data-quiz-root="exercise"] button[type="submit"]');
  assert(/Falta|Faltam/.test(await page.textContent('[data-quiz-root="exercise"] [role="status"]')), 'não avisou questões sem resposta');
  await answerAll(page, true);
  await page.click('[data-quiz-root="exercise"] button[type="submit"]');
  assert(await page.$$eval('.quiz-feedback.is-correct', els => els.length) === 2, 'feedback de acerto ausente');

  await page.goto(BASE + 'curso/fundamentos-da-bioinformatica/avaliacao.html');
  let n = await answerAll(page, false);
  await page.click('[data-quiz-root="assessment"] button[type="submit"]');
  assert(await page.isVisible('.quiz-result.is-fail'), 'reprovação não exibida');
  await page.click('.quiz-result button');
  n = await answerAll(page, true);
  await page.click('[data-quiz-root="assessment"] button[type="submit"]');
  assert(await page.isVisible('.quiz-result.is-pass'), 'aprovação não exibida');
  assert((await page.textContent('.quiz-result')).includes(`${n} de ${n}`), 'contagem de acertos incorreta');
  assert(await page.$$eval('[data-attempts] tbody tr', r => r.length) === 2, 'histórico deveria ter 2 tentativas');

  for (const slug of ['o-que-e-bioinformatica', 'historia-e-evolucao', 'aplicacoes-e-saude']) {
    await page.goto(BASE + `curso/fundamentos-da-bioinformatica/${slug}.html`);
    await page.click('[data-complete]');
  }
  await page.goto(BASE + 'curso/index.html');
  assert((await page.textContent('[data-module-status="m01"]')).includes('Concluído'), 'módulo não marcado como concluído');
  assert(!page.problems.length, page.problems.join('\n'));
  await context.close();
});

// 5. Meu aprendizado: painel, exportação, importação inválida/válida, reinício com confirmação
await check('Meu aprendizado: painel, exportar, importar (válido e inválido) e reiniciar com confirmação', async () => {
  const { context, page } = await newPage();
  await page.goto(BASE + 'curso/biologia-molecular-e-genetica/dna-rna-genes-e-cromossomos.html');
  await page.click('[data-complete]');
  await page.goto(BASE + 'aprendizado/index.html');
  await page.waitForSelector('.continue-card');
  assert((await page.textContent('[data-dashboard]')).includes('1 de 36 aulas'), 'contagem de aulas no painel');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-export]')]);
  const exported = join(OUT, 'progresso-exportado.json');
  await download.saveAs(exported);
  const json = JSON.parse(readFileSync(exported, 'utf8'));
  assert(json.schema === 'portal-bioinformatica/progress' && json.lessons['m02-a01'], 'exportação incompleta');

  const bad = join(OUT, 'invalido.json');
  writeFileSync(bad, JSON.stringify({ schema: 'outro', lessons: {} }));
  await page.setInputFiles('[data-import]', bad);
  await page.waitForSelector('[data-data-msg] .alert--danger');

  await page.click('[data-reset]');
  await page.click('text=Sim, apagar meu progresso');
  await page.waitForFunction(() => document.querySelector('[data-dashboard]').textContent.includes('0 de 36 aulas'));
  await page.setInputFiles('[data-import]', exported);
  await page.waitForSelector('[data-data-msg] .alert--success');
  assert((await page.textContent('[data-dashboard]')).includes('1 de 36 aulas'), 'importação não restaurou o progresso');
  assert(!page.problems.length, page.problems.join('\n'));
  await context.close();
});

await check('Armazenamento corrompido gera aviso e não quebra o painel', async () => {
  const { context, page } = await newPage();
  await page.goto(BASE + 'index.html');
  await page.evaluate(() => localStorage.setItem('pbio:v2', '{corrompido'));
  await page.goto(BASE + 'aprendizado/index.html');
  await page.waitForSelector('[data-dash-status] .alert');
  assert(await page.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('pbio:backup:'))), 'cópia de segurança não criada');
  assert(!page.problems.length, page.problems.join('\n'));
  await context.close();
});

// 6. Laboratório
await check('Laboratório: todas as ferramentas produzem resultado correto ou erro amigável', async () => {
  const { context, page } = await newPage({ width: 390, height: 800 });
  await page.goto(BASE + 'laboratorio/index.html');
  for (const id of ['contador', 'gc', 'complemento-reverso', 'transcricao', 'fasta', 'fastq']) {
    await page.click(`#${id} [data-example]`);
    await page.click(`#${id} button[type="submit"]`);
    const out = await page.textContent(`#${id} [data-output]`);
    assert(out.trim().length > 0, `${id}: sem saída`);
  }
  assert((await page.textContent('#complemento-reverso [data-output] pre')).replace(/\s/g, '') === 'GCTAACGTACGCCAT', 'complemento reverso incorreto');
  assert((await page.textContent('#transcricao [data-output] pre')).replace(/\s/g, '') === 'AUGGCGUACGUUAGCUAA', 'transcrição incorreta');
  assert((await page.textContent('#gc [data-output]')).includes('86,67%'), 'GC do exemplo incorreto');
  assert(await page.isVisible('#fasta [data-output] .alert--danger'), 'FASTA inválido não sinalizado');
  await page.fill('#gc textarea', 'ATGXYZ!');
  await page.click('#gc button[type="submit"]');
  assert(await page.isVisible('#gc [data-output] .alert--danger'), 'entrada inválida não sinalizada');
  assert(await page.getAttribute('#gc textarea', 'aria-invalid') === 'true', 'aria-invalid ausente');
  assert(!page.problems.length, page.problems.join('\n'));
  await context.close();
});

// 7. Tema, menu móvel, busca, filtros, compatibilidade de URLs
await check('Tema escuro persiste e respeita a escolha do usuário', async () => {
  const { context, page } = await newPage({ width: 1440, height: 900 }, { colorScheme: 'light' });
  await page.goto(BASE + 'index.html');
  assert(await page.getAttribute('html', 'data-theme') === 'light', 'tema inicial');
  await page.click('[data-theme-toggle]');
  await page.reload();
  assert(await page.getAttribute('html', 'data-theme') === 'dark', 'tema escuro não persistiu');
  await context.close();
});

await check('Menu móvel abre, fecha com Esc e devolve o foco', async () => {
  const { context, page } = await newPage({ width: 390, height: 800 });
  await page.goto(BASE + 'index.html');
  assert(!(await page.isVisible('#mobile-nav')), 'menu deveria iniciar fechado');
  await page.click('[data-menu-toggle]');
  assert(await page.isVisible('#mobile-nav'), 'menu não abriu');
  await page.keyboard.press('Escape');
  assert(!(await page.isVisible('#mobile-nav')), 'Esc não fechou o menu');
  assert(await page.evaluate(() => document.activeElement.hasAttribute('data-menu-toggle')), 'foco não retornou');
  await context.close();
});

await check('Navegação por teclado: skip link e gaveta de aulas com foco preso', async () => {
  const { context, page } = await newPage({ width: 390, height: 800 });
  await page.goto(BASE + 'curso/fundamentos-da-bioinformatica/historia-e-evolucao.html');
  await page.keyboard.press('Tab');
  assert(await page.evaluate(() => document.activeElement.classList.contains('skip-link')), 'skip link não é o primeiro foco');
  await page.click('[data-open-course-nav]');
  assert(await page.isVisible('.course-nav-drawer'), 'gaveta não abriu');
  await page.keyboard.press('Escape');
  assert(!(await page.$('.course-nav-drawer')), 'gaveta não fechou');
  await context.close();
});

await check('Busca global encontra aulas, glossário e ferramentas', async () => {
  const { context, page } = await newPage();
  await page.goto(BASE + 'busca/index.html?q=fastq');
  await page.waitForSelector('[data-search-results] li');
  const n = await page.$$eval('[data-search-results] li', l => l.length);
  assert(n >= 3, `poucos resultados: ${n}`);
  await page.fill('#busca-q', 'xyzinexistente');
  await page.waitForFunction(() => document.querySelector('[data-result-count]').textContent.includes('Nenhum'));
  assert(!page.problems.length, page.problems.join('\n'));
  await context.close();
  return `${n} resultados para "fastq"`;
});

await check('Filtros: ferramentas por categoria/nível e glossário por texto', async () => {
  const { context, page } = await newPage();
  await page.goto(BASE + 'ferramentas/index.html');
  const total = await page.$$eval('[data-tool]', l => l.length);
  await page.click('[data-filter-cat="variantes"]');
  const shown = await page.$$eval('[data-tool]:not([hidden])', l => l.length);
  assert(shown > 0 && shown < total, `filtro de categoria: ${shown}/${total}`);
  await page.fill('[data-filter-q]', 'zzzz');
  await page.waitForSelector('[data-empty]:not([hidden])');
  await page.goto(BASE + 'glossario/index.html');
  await page.fill('[data-filter-q]', 'phred');
  await page.waitForFunction(() => document.querySelectorAll('[data-term]:not([hidden])').length >= 1 && document.querySelectorAll('[data-term]:not([hidden])').length < 10);
  await context.close();
  return `${total} ferramentas no catálogo`;
});

await check('URLs antigas redirecionam (blog/post.html?id= e Estudos/*.html)', async () => {
  const { context, page } = await newPage();
  await page.goto(BASE + 'blog/post.html?id=instalando-biopython');
  await page.waitForURL(/blog\/artigos\/instalando-biopython\.html$/);
  await page.goto(BASE + 'Estudos/curso-bioinformatica.html');
  await page.waitForURL(/curso\/(index\.html)?$/, { timeout: 5000 });
  await page.goto(BASE + 'Estudos/rna-seq.html');
  await page.waitForURL(/curso\/transcriptomica-e-rna-seq\//, { timeout: 5000 });
  await page.goto(BASE + 'nao-existe.html');
  assert((await page.textContent('h1')).includes('não encontrada'), '404 personalizada');
  await context.close();
});

await check('Sem JavaScript, o conteúdo de leitura continua acessível', async () => {
  const { context, page } = await newPage({ width: 1440, height: 900 }, { javaScriptEnabled: false });
  await page.goto(BASE + 'curso/variant-calling/identificacao-de-variantes.html');
  const words = (await page.textContent('.prose')).split(/\s+/).length;
  assert(words > 250, 'conteúdo da aula ausente sem JS');
  await context.close();
});

// 8. Política: nenhuma referência ao curso de terceiros removido, nenhum script externo
await check('Nenhuma referência ao material de terceiros removido e nenhum script/estilo externo', async () => {
  const banned = new RegExp(['FAM', 'ART'].join(''), 'i');
  const offenders = [];
  const walk = dir => {
    for (const f of readdirSync(dir)) {
      if (['.git', 'node_modules', '.idea', 'tests'].includes(f)) continue;
      const p = join(dir, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(html|js|mjs|json|md|css|txt|xml)$/.test(f)) {
        const t = readFileSync(p, 'utf8');
        if (banned.test(t)) offenders.push(relative(ROOT, p));
        if (/\.html$/.test(f) && /<script[^>]+src="https?:|<link[^>]+href="https?:[^"]+\.css/.test(t)) offenders.push(`${relative(ROOT, p)} (recurso externo)`);
      }
    }
  };
  walk(ROOT);
  assert(!offenders.length, offenders.join('\n'));
  assert(!existsSync(join(ROOT, 'Estudos/Bioinformatica.pdf')), 'PDF de terceiros ainda presente');
});

// 9. Auditoria axe-core opcional
if (process.env.AXE_PATH && existsSync(process.env.AXE_PATH)) {
  const axeSrc = readFileSync(process.env.AXE_PATH, 'utf8');
  await check('axe-core (WCAG 2.x A/AA) sem violações sérias nas páginas principais, temas claro e escuro', async () => {
    const failures = [];
    for (const scheme of ['light', 'dark']) {
      const { context, page } = await newPage({ width: 1440, height: 900 }, { colorScheme: scheme, bypassCSP: true });
      for (const p of ['index.html', 'curso/index.html', 'curso/fundamentos-da-bioinformatica/index.html', 'curso/fundamentos-da-bioinformatica/o-que-e-bioinformatica.html', 'curso/fundamentos-da-bioinformatica/avaliacao.html', 'aprendizado/index.html', 'laboratorio/index.html', 'ferramentas/index.html', 'glossario/index.html', 'biblioteca/index.html', 'blog/index.html', 'blog/artigos/instalando-biopython.html', 'sobre/index.html', 'contato/index.html', 'certificacao/index.html', 'busca/index.html']) {
        await page.goto(BASE + p, { waitUntil: 'load' });
        await page.waitForTimeout(150);
        await page.addScriptTag({ content: axeSrc });
        const v = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations
          .filter(x => ['serious', 'critical'].includes(x.impact)).map(x => `${x.id} (${x.nodes.length}): ${x.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')}`));
        v.forEach(x => failures.push(`[${scheme}] ${p}: ${x}`));
      }
      await context.close();
    }
    assert(!failures.length, failures.slice(0, 30).join('\n'));
  });
}

// 10. Capturas de tela
await check('Capturas de tela (desktop 1440 e mobile 390; claro e escuro)', async () => {
  const shots = [['home', 'index.html'], ['curso', 'curso/index.html'], ['aula', 'curso/variant-calling/identificacao-de-variantes.html'], ['avaliacao', 'curso/fundamentos-da-bioinformatica/avaliacao.html'], ['aprendizado', 'aprendizado/index.html'], ['laboratorio', 'laboratorio/index.html'], ['ferramentas', 'ferramentas/index.html'], ['glossario', 'glossario/index.html'], ['blog', 'blog/index.html'], ['artigo', 'blog/artigos/leitor-fasta-biojava-brca1.html']];
  const files = [];
  for (const [vp, w, h] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    for (const scheme of ['light', 'dark']) {
      const { context, page } = await newPage({ width: w, height: h }, { colorScheme: scheme, deviceScaleFactor: 1 });
      for (const [name, p] of shots) {
        if (scheme === 'dark' && !['home', 'aula', 'laboratorio'].includes(name)) continue;
        await page.goto(BASE + p, { waitUntil: 'load' });
        await page.waitForTimeout(200);
        const file = join(SHOTS, `${name}-${vp}-${scheme}.png`);
        await page.screenshot({ path: file, fullPage: false });
        files.push(relative(ROOT, file));
      }
      await context.close();
    }
  }
  return `${files.length} arquivos em tests/output/screenshots`;
});

await browser.close();
server.kill();
const failed = results.filter(r => !r.ok);
writeFileSync(join(OUT, 'report.json'), JSON.stringify({ at: new Date().toISOString(), base: BASE, passed: results.length - failed.length, failed: failed.length, results }, null, 2));
console.log(`\n${results.length - failed.length}/${results.length} verificações aprovadas. Relatório: tests/output/report.json`);
process.exit(failed.length ? 1 : 0);
