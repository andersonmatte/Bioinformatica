// Templates de página (build-time).
import { esc, icon, stripTags, truncate, formatDatePtBR } from './html.mjs';
import { breadcrumb, canonicalFor } from './layout.mjs';
import { miniHelix } from './art.mjs';

const pad = n => String(n).padStart(2, '0');
const lvlBadge = (level, name) => `<span class="badge badge--lvl-${level}">${icon('layers')}Nível ${level} · ${esc(name)}</span>`;
const ext = (href, label, cls = '') => `<a class="${cls ? cls + ' ' : ''}ext-link" href="${esc(href)}" target="_blank" rel="noopener" data-external>${label}${icon('external')}<span class="visually-hidden"> (abre em nova aba)</span></a>`;
const fmtMinutes = m => (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60 ? (m % 60) + ' min' : ''}`.trim() : `${m} min`);
const progressBar = (id, label) => `<div><div class="progress-label"><span>${esc(label)}</span><span data-progress-text="${id}">—</span></div><span class="progress" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-progress="${id}"><span class="progress-bar"></span></span></div>`;

function pageHero(title, lead, root, crumbs, extra = '') {
  return `<section class="page-hero"><div class="container">${breadcrumb(crumbs, root)}<h1>${esc(title)}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}${extra}</div></section>`;
}

function toolTile(t, root, ctx) {
  const cat = ctx.toolsData.categories.find(c => c.id === t.category);
  return `<article class="card"><div class="card-meta"><span class="badge">${esc(cat.name)}</span>${lvlBadge(t.level, ctx.LEVELS[t.level])}</div><h3>${esc(t.name)}</h3><p>${esc(t.description)}</p><div class="card-foot">${ext(t.url, 'Site oficial')}</div></article>`;
}

/* ============================== INÍCIO ============================== */
export function home(ctx, root) {
  const { stats, modules, posts, toolsData, cfg } = ctx;
  const byLevel = [1, 2, 3].map(level => ({ level, mods: modules.filter(m => m.level === level) }));
  const levelDesc = {
    1: 'Biologia molecular, bancos de dados, ferramentas essenciais e formatos de arquivo.',
    2: 'Sequenciamento, pipelines, identificação de variantes e RNA-Seq.',
    3: 'Genômica comparativa, proteômica, CRISPR, single-cell, multi-ômica e IA.'
  };
  const featured = ['m02', 'm05', 'm08', 'm12'].map(id => modules.find(m => m.id === id));
  const featuredTools = ['ncbi', 'blast', 'ensembl', 'uniprot', 'galaxy', 'alphafold-db'].map(id => toolsData.tools.find(t => t.id === id)).filter(Boolean);
  const recent = posts.filter(p => p.id !== 'bem-vindo-ao-blog').slice(0, 3);
  const faqs = [
    ['Preciso saber programar para começar?', 'Não. O Nível 1 parte de conceitos de biologia molecular e do uso de bancos de dados pela web. Noções de programação (Python ou R) e de linha de comando ajudam a partir do Nível 2, e as aulas indicam materiais de apoio.'],
    ['O curso é gratuito? Preciso me cadastrar?', 'O acesso ao conteúdo é aberto e não exige cadastro. Seu progresso é salvo apenas no navegador do dispositivo que você está usando.'],
    ['Meu progresso fica salvo em outro computador ou celular?', 'Não automaticamente. Os dados ficam no armazenamento local (LocalStorage) deste navegador. Em “Meu aprendizado” você pode exportar o progresso em um arquivo JSON e importá-lo em outro dispositivo.'],
    ['O curso emite certificado?', 'Ainda não. A emissão de certificados está planejada para uma versão futura. A página de Certificação explica o que está previsto, sem promessa de validade acadêmica ou reconhecimento oficial.'],
    ['Posso usar as ferramentas do Laboratório com dados de pacientes?', 'Não. As ferramentas têm finalidade educacional, funcionam com dados sintéticos ou públicos e não devem ser usadas para diagnóstico clínico. Não insira dados genéticos pessoais ou clínicos.'],
    ['Como as aulas são referenciadas?', 'Cada aula lista referências a artigos científicos, documentação oficial de ferramentas ou instituições reconhecidas, com links para consulta.']
  ];
  return `
<section class="hero" aria-labelledby="hero-title">
  <div class="container hero-grid">
    <div>
      <span class="eyebrow">Curso aberto · ${stats.levels} níveis · ${stats.modules} módulos</span>
      <h1 id="hero-title">Aprenda <span class="hl">Bioinformática</span> do fundamental ao avançado.</h1>
      <p class="lead">Explore genômica, biologia molecular, análise de dados biológicos e inteligência artificial aplicada às ciências da vida em uma jornada estruturada de aprendizado.</p>
      <div class="btn-row">
        <a class="btn btn--primary btn--lg" href="${root}${modules[0].lessons[0].url}" data-continue-link>${icon('play')}<span data-continue-label>Começar a estudar</span></a>
        <a class="btn btn--on-dark btn--lg" href="${root}curso/index.html">Explorar o curso ${icon('arrow-right')}</a>
      </div>
      <p class="hero-note">Sem cadastro. Seu progresso fica salvo neste dispositivo.</p>
    </div>
    <div class="hero-art">${ctx.heroArt()}</div>
  </div>
</section>

<div class="container">
  <div class="stats" aria-label="Indicadores do curso">
    <div class="stat"><span class="stat-value">${stats.modules}</span><span class="stat-label">módulos</span></div>
    <div class="stat"><span class="stat-value">${stats.lessons}</span><span class="stat-label">aulas com referências</span></div>
    <div class="stat"><span class="stat-value">${stats.questions}</span><span class="stat-label">questões e exercícios</span></div>
    <div class="stat"><span class="stat-value">${stats.levels}</span><span class="stat-label">níveis de aprendizado</span></div>
  </div>
</div>

<section class="section" aria-labelledby="sec-o-que-e">
  <div class="container split">
    <div>
      <span class="eyebrow">Apresentação</span>
      <h2 id="sec-o-que-e">O que é Bioinformática?</h2>
      <p class="lead">É a área que une biologia, computação e estatística para organizar, analisar e interpretar dados biológicos — de uma única sequência de DNA a milhões de leituras de sequenciamento.</p>
      <p>Ela está presente no diagnóstico de doenças genéticas, na vigilância de vírus e bactérias, no melhoramento de plantas, no estudo da evolução e no desenvolvimento de medicamentos. Este curso apresenta esses temas em ordem, do conceito à prática.</p>
      <a class="btn" href="${root}${modules[0].lessons[0].url}">Ler a primeira aula ${icon('arrow-right')}</a>
    </div>
    <div class="grid grid--2">
      <div class="card"><span class="icon-tile">${icon('dna', { cls: 'icon--lg' })}</span><h3>Biologia</h3><p>DNA, RNA, proteínas, genes e as perguntas que motivam cada análise.</p></div>
      <div class="card"><span class="icon-tile icon-tile--blue">${icon('code', { cls: 'icon--lg' })}</span><h3>Computação</h3><p>Algoritmos, bancos de dados, formatos de arquivo e pipelines reprodutíveis.</p></div>
      <div class="card"><span class="icon-tile icon-tile--violet">${icon('chart', { cls: 'icon--lg' })}</span><h3>Estatística</h3><p>Qualidade, significância, normalização e avaliação de modelos.</p></div>
      <div class="card"><span class="icon-tile">${icon('cpu', { cls: 'icon--lg' })}</span><h3>Inteligência artificial</h3><p>Aprendizado de máquina aplicado a dados genômicos, com seus limites.</p></div>
    </div>
  </div>
</section>

<section class="section section--alt" aria-labelledby="sec-trilha">
  <div class="container">
    <div class="section-head"><span class="eyebrow">Trilha de aprendizado</span><h2 id="sec-trilha">Três níveis, doze módulos, uma sequência coerente</h2><p>Cada módulo depende do anterior. Você pode seguir a ordem sugerida ou ir direto ao tema que precisa.</p></div>
    <div class="path">
      ${byLevel.map(({ level, mods }) => `<div class="path-level" data-level="${level}">
        ${lvlBadge(level, ctx.LEVELS[level])}
        <h3 class="mt-4">${esc(ctx.LEVELS[level])}</h3>
        <p class="muted mb-0">${levelDesc[level]}</p>
        <ol>${mods.map(m => `<li><span class="path-num">${pad(m.number)}</span><div><a href="${root}${m.url}">${esc(m.title)}</a><div class="small muted">${m.lessons.length} aulas · avaliação com ${m.assessment.length} questões</div></div></li>`).join('')}</ol>
      </div>`).join('')}
    </div>
  </div>
</section>

<section class="section" aria-labelledby="sec-destaque">
  <div class="container">
    <div class="section-head"><span class="eyebrow">Módulos em destaque</span><h2 id="sec-destaque">Comece pelo que mais interessa a você</h2></div>
    <div class="grid grid--4">${featured.map(m => moduleCard(m, root, ctx)).join('')}</div>
  </div>
</section>

<section class="section section--alt" aria-labelledby="sec-como">
  <div class="container">
    <div class="section-head"><span class="eyebrow">Como funciona</span><h2 id="sec-como">Estude no seu ritmo, com acompanhamento</h2></div>
    <div class="steps">
      <div class="step"><h3>Leia a aula</h3><p>Objetivos, teoria, exemplos práticos, tabelas, resumo e referências em cada aula.</p></div>
      <div class="step"><h3>Fixe o conteúdo</h3><p>Exercícios curtos com correção imediata e explicação da alternativa correta.</p></div>
      <div class="step"><h3>Avalie-se</h3><p>Avaliação por módulo e avaliação final, com aprovação a partir de ${Math.round(cfg.course.passingScore * 100)}% de acertos.</p></div>
      <div class="step"><h3>Acompanhe</h3><p>Em “Meu aprendizado”, veja aulas concluídas, desempenho e histórico — sem cadastro.</p></div>
    </div>
  </div>
</section>

<section class="section" aria-labelledby="sec-ferramentas">
  <div class="container">
    <div class="section-head"><span class="eyebrow">Ferramentas científicas</span><h2 id="sec-ferramentas">Conheça os recursos usados por pesquisadores</h2><p>Um catálogo com ${stats.tools} bancos de dados e ferramentas, com descrição, finalidade, nível e link oficial.</p></div>
    <div class="grid grid--3">${featuredTools.map(t => toolTile(t, root, ctx)).join('')}</div>
    <p class="mt-5"><a class="btn" href="${root}ferramentas/index.html">Ver catálogo completo ${icon('arrow-right')}</a></p>
  </div>
</section>

<section class="section section--alt" aria-labelledby="sec-lab">
  <div class="container split">
    <div>
      <span class="eyebrow">Laboratório prático</span>
      <h2 id="sec-lab">Pratique com ferramentas que rodam no seu navegador</h2>
      <p class="lead">Conte nucleotídeos, calcule o conteúdo GC, gere o complemento reverso, transcreva DNA em RNA e valide arquivos FASTA. Nada é enviado a servidores.</p>
      <ul class="check-list"><li>Exemplos com dados sintéticos</li><li>Validação de entrada e mensagens claras</li><li>Atividades guiadas de FASTQ, BLAST, variantes e expressão gênica</li></ul>
      <a class="btn btn--primary" href="${root}laboratorio/index.html">${icon('flask')}Abrir o laboratório</a>
    </div>
    <div class="card" aria-hidden="true">
      <pre class="mb-0"><code>&gt;seq_exemplo sintética
ATGGCGTACGTTAGCCATCGGA
GC = 54,5 %   A=5  C=5  G=7  T=5
revcomp: TCCGATGGCTAACGTACGCCAT
RNA:     AUGGCGUACGUUAGCCAUCGGA</code></pre>
    </div>
  </div>
</section>

<section class="section" aria-labelledby="sec-publico">
  <div class="container">
    <div class="section-head"><span class="eyebrow">Público-alvo</span><h2 id="sec-publico">Para quem é este curso</h2></div>
    <div class="grid grid--4">
      <div class="card">${icon('graduation', { cls: 'icon--lg' })}<h3>Estudantes</h3><p>De biologia, biomedicina, farmácia, medicina, computação e áreas afins.</p></div>
      <div class="card">${icon('code', { cls: 'icon--lg' })}<h3>Profissionais de TI</h3><p>Que desejam aplicar programação e dados às ciências da vida.</p></div>
      <div class="card">${icon('microscope', { cls: 'icon--lg' })}<h3>Pesquisadores</h3><p>Que precisam entender análises genômicas e conversar com bioinformatas.</p></div>
      <div class="card">${icon('heart', { cls: 'icon--lg' })}<h3>Profissionais da saúde</h3><p>Interessados em genômica clínica, vigilância e medicina de precisão.</p></div>
    </div>
  </div>
</section>

<section class="section section--alt" aria-labelledby="sec-blog">
  <div class="container">
    <div class="section-head"><span class="eyebrow">Artigos recentes</span><h2 id="sec-blog">Do blog</h2></div>
    <div class="grid grid--3">${recent.map(p => postCard(p, root, 'blog/')).join('')}</div>
    <p class="mt-5"><a class="btn" href="${root}blog/index.html">Ver todos os artigos ${icon('arrow-right')}</a></p>
  </div>
</section>

<section class="section" aria-labelledby="sec-faq">
  <div class="container">
    <div class="section-head"><span class="eyebrow">Perguntas frequentes</span><h2 id="sec-faq">Dúvidas comuns</h2></div>
    <div class="faq">${faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><div><p>${esc(a)}</p></div></details>`).join('')}</div>
  </div>
</section>

<section class="section section--alt" aria-labelledby="sec-cert">
  <div class="container split">
    <div>
      <span class="badge badge--future">${icon('award')}Em planejamento</span>
      <h2 id="sec-cert" class="mt-4">Certificação futura</h2>
      <p class="lead">A emissão de certificados de conclusão está planejada para uma próxima versão. Nesta versão, o portal já registra localmente conclusões, avaliações e datas, preparando essa evolução.</p>
      <a class="btn" href="${root}certificacao/index.html">Entenda o que está previsto</a>
    </div>
    <div class="alert alert--info">${icon('info')}<div><p><strong>Transparência:</strong> nenhum certificado é emitido nesta versão, e não há promessa de validade acadêmica ou reconhecimento oficial.</p></div></div>
  </div>
</section>`;
}

function moduleCard(m, root, ctx) {
  const minutes = m.lessons.reduce((a, l) => a + l.minutes, 0);
  return `<article class="card card--link" data-module-card="${m.id}">
  <span class="icon-tile${m.level === 2 ? ' icon-tile--blue' : m.level === 3 ? ' icon-tile--violet' : ''}">${icon(m.icon, { cls: 'icon--lg' })}</span>
  <div class="card-meta"><span>Módulo ${pad(m.number)}</span>${lvlBadge(m.level, ctx.LEVELS[m.level])}</div>
  <h3><a class="card-link" href="${root}${m.url}">${esc(m.title)}</a></h3>
  <p>${esc(m.summary)}</p>
  <div class="card-foot"><span class="small muted">${icon('book')} ${m.lessons.length} aulas · ${icon('clock')} ${fmtMinutes(minutes)}</span><span class="badge" data-module-status="${m.id}" hidden></span></div>
  <span class="progress" aria-hidden="true" data-progress="${m.id}"><span class="progress-bar"></span></span>
</article>`;
}

function postCard(p, root, base) {
  const cover = p.cover ? `<div class="post-cover"><img src="${root}blog/${esc(p.cover)}" alt="" loading="lazy" decoding="async" width="600" height="400"></div>` : '';
  return `<article class="card card--link post-card" data-post data-category="${esc(p.category || '')}" data-search="${esc((p.title + ' ' + (p.subtitle || '') + ' ' + (p.tags || []).join(' ')).toLowerCase())}">
  ${cover}
  <div class="card-meta"><time datetime="${esc(p.date)}">${formatDatePtBR(p.date)}</time>${p.category ? `<span class="badge">${esc(p.category)}</span>` : ''}</div>
  <h3><a class="card-link" href="${root}blog/artigos/${esc(p.id)}.html">${esc(p.title)}</a></h3>
  ${p.subtitle ? `<p>${esc(p.subtitle)}</p>` : ''}
  <div class="card-foot"><div class="post-tags">${(p.tags || []).slice(0, 3).map(t => `<span class="badge">${esc(t)}</span>`).join('')}</div></div>
</article>`;
}

export function homeJsonLd(ctx) {
  const { cfg } = ctx;
  return [
    { '@context': 'https://schema.org', '@type': 'WebSite', name: cfg.site.name, url: cfg.site.siteUrl, inLanguage: 'pt-BR',
      publisher: { '@type': 'Organization', name: cfg.institution.name, url: cfg.institution.website },
      potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: `${cfg.site.siteUrl}busca/index.html?q={search_term_string}` }, 'query-input': 'required name=search_term_string' } },
    { '@context': 'https://schema.org', '@type': 'Organization', name: cfg.institution.name, url: cfg.institution.website, email: cfg.institution.email, telephone: cfg.institution.phoneE164, ...(cfg.institution.cnpj ? { taxID: cfg.institution.cnpj } : {}) }
  ];
}

/* ============================== CURSO ============================== */
export function courseIndex(ctx, root) {
  const { modules, stats, cfg, finalExam } = ctx;
  return `${pageHero(cfg.course.title, `${stats.modules} módulos em ${stats.levels} níveis, ${stats.lessons} aulas e cerca de ${fmtMinutes(stats.minutes)} de leitura estimada. Cada módulo termina com uma avaliação; o curso termina com uma avaliação final de ${finalExam.questions.length} questões.`, root, [{ label: 'Início', href: 'index.html' }, { label: 'Curso', href: 'curso/index.html' }],
    `<div class="mt-5" data-course-progress hidden>${progressBar('overall', 'Seu progresso geral (aulas lidas)')}</div>`)}
<div class="container section">
  <div class="alert alert--info">${icon('info')}<div><p><strong>Como a conclusão funciona:</strong> uma aula é concluída quando você a marca como lida. Um módulo é concluído quando todas as aulas foram lidas <em>e</em> a avaliação do módulo foi aprovada (mínimo de ${Math.round(cfg.course.passingScore * 100)}%). O tempo exibido é uma estimativa de leitura, não carga horária oficial.</p></div></div>
  ${[1, 2, 3].map(level => `<section class="mt-6" aria-labelledby="nivel-${level}">
    <div class="flex items-center gap-3 wrap mb-4"><h2 id="nivel-${level}" class="mb-0">Nível ${level} — ${esc(ctx.LEVELS[level])}</h2></div>
    <div class="grid grid--2">${modules.filter(m => m.level === level).map(m => moduleCard(m, root, ctx)).join('')}</div>
  </section>`).join('')}
  <section class="mt-6 panel" aria-labelledby="final-exam">
    <div class="flex between items-center wrap gap-3">
      <div><h2 id="final-exam" class="mb-0">${esc(finalExam.title)}</h2><p class="muted mb-0">${finalExam.questions.length} questões que abrangem todo o curso. Aprovação com ${Math.round(cfg.course.finalExamPassingScore * 100)}%.</p></div>
      <a class="btn btn--primary" href="${root}curso/avaliacao-final.html">${icon('quiz')}Fazer a avaliação final</a>
    </div>
  </section>
</div>`;
}

export function courseJsonLd(ctx) {
  const { cfg, modules } = ctx;
  return {
    '@context': 'https://schema.org', '@type': 'Course',
    name: cfg.course.title, description: cfg.site.description, inLanguage: 'pt-BR',
    url: canonicalFor(cfg.site.siteUrl, 'curso/index.html'),
    provider: { '@type': 'Organization', name: cfg.institution.name, sameAs: cfg.institution.website },
    isAccessibleForFree: true,
    educationalLevel: 'Fundamental a avançado',
    syllabusSections: modules.map(m => ({ '@type': 'Syllabus', name: `Módulo ${pad(m.number)} — ${m.title}`, description: m.summary }))
  };
}

export function modulePage(ctx, m, root) {
  const minutes = m.lessons.reduce((a, l) => a + l.minutes, 0);
  const idx = ctx.modules.indexOf(m);
  const prev = ctx.modules[idx - 1];
  const next = ctx.modules[idx + 1];
  return `${pageHero(`Módulo ${pad(m.number)} — ${m.title}`, esc(m.summary), root, [{ label: 'Início', href: 'index.html' }, { label: 'Curso', href: 'curso/index.html' }, { label: m.title, href: m.url }],
    `<div class="flex wrap gap-2 mt-4">${lvlBadge(m.level, m.levelName)}<span class="badge">${icon('book')}${m.lessons.length} aulas</span><span class="badge">${icon('clock')}${fmtMinutes(minutes)} de leitura</span><span class="badge">${icon('quiz')}${m.assessment.length} questões na avaliação</span></div>`)}
<div class="container section">
  <div class="dash-main mt-0">
    <div>
      <h2>Aulas</h2>
      <ol class="lesson-list">
        ${m.lessons.map((l, i) => `<li><a class="lesson-row" href="${root}${l.url}" data-lesson-row="${l.id}"><span class="status-dot" data-lesson-status="${l.id}" aria-hidden="true"></span><span><span class="lesson-row-title">${pad(m.number)}.${i + 1} ${esc(l.title)}</span><br><span class="lesson-row-meta">${l.minutes} min · ${l.exercises.length} exercícios<span class="visually-hidden" data-lesson-sr="${l.id}"></span></span></span>${icon('arrow-right')}</a></li>`).join('')}
        <li><a class="lesson-row" href="${root}${m.assessmentUrl}"><span class="icon-tile">${icon('quiz')}</span><span><span class="lesson-row-title">Avaliação do módulo</span><br><span class="lesson-row-meta">${m.assessment.length} questões · aprovação com ${Math.round(ctx.cfg.course.passingScore * 100)}% <span data-assessment-status="${m.id}"></span></span></span>${icon('arrow-right')}</a></li>
      </ol>
    </div>
    <aside class="stack">
      <div class="panel"><h2>Seu progresso</h2>${progressBar(m.id, 'Leitura do módulo')}<p class="small muted mt-4 mb-0" data-module-summary="${m.id}">Seu progresso é salvo neste dispositivo.</p></div>
      <div class="panel"><h2>Objetivos do módulo</h2><ul class="check-list mb-0">${m.objectives.map(o => `<li>${esc(o)}</li>`).join('')}</ul></div>
    </aside>
  </div>
  <nav class="pager" aria-label="Módulos">
    ${prev ? `<a class="prev" href="${root}${prev.url}"><small>Módulo anterior</small>${esc(prev.title)}</a>` : ''}
    ${next ? `<a class="next" href="${root}${next.url}"><small>Próximo módulo</small>${esc(next.title)}</a>` : `<a class="next" href="${root}curso/avaliacao-final.html"><small>Encerramento</small>Avaliação final do curso</a>`}
  </nav>
</div>`;
}

export function moduleJsonLd(ctx, m) {
  return { '@context': 'https://schema.org', '@type': 'Course', name: `Módulo ${pad(m.number)} — ${m.title}`, description: m.summary, inLanguage: 'pt-BR',
    url: canonicalFor(ctx.cfg.site.siteUrl, m.url), educationalLevel: m.levelName, isAccessibleForFree: true,
    provider: { '@type': 'Organization', name: ctx.cfg.institution.name, sameAs: ctx.cfg.institution.website },
    teaches: m.objectives };
}

function courseNav(ctx, current, root) {
  return `<nav class="course-nav" aria-label="Módulos e aulas do curso">
  <p class="course-nav-title">Conteúdo do curso</p>
  ${ctx.modules.map(m => `<details${m.id === current.moduleId ? ' open' : ''}><summary><span class="mod-num">${pad(m.number)}</span><span>${esc(m.title)}</span></summary>
    <ul>${m.lessons.map(l => `<li><a href="${root}${l.url}"${l.id === current.id ? ' aria-current="page"' : ''}><span class="status-dot" data-lesson-status="${l.id}" aria-hidden="true"></span><span>${esc(l.title)}</span></a></li>`).join('')}
    <li><a href="${root}${m.assessmentUrl}"><span class="status-dot" data-assessment-dot="${m.id}" aria-hidden="true"></span><span>Avaliação do módulo</span></a></li></ul></details>`).join('')}
  <p class="mt-4"><a class="btn btn--sm" href="${root}curso/avaliacao-final.html">${icon('award')}Avaliação final</a></p>
</nav>`;
}

export function lessonPage(ctx, m, l, prev, next, root) {
  const content = l.content.replaceAll('{{root}}', root)
    .replace(/<pre>/g, '<pre tabindex="0">');
  const sections = [...l.content.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)].map(x => ({ id: x[1], label: stripTags(x[2]) }));
  const toc = [{ id: 'objetivos', label: 'Objetivos' }, ...sections, { id: 'resumo', label: 'Resumo' }, { id: 'conceitos-chave', label: 'Conceitos-chave' }, { id: 'exercicios', label: 'Exercícios' }, { id: 'referencias', label: 'Referências' }];
  const tocList = `<ol>${toc.map(t => `<li><a href="#${t.id}">${esc(t.label)}</a></li>`).join('')}</ol>`;
  const idx = m.lessons.indexOf(l);
  const glossTerms = (l.glossary || []).map(id => ctx.glossary.terms.find(t => t.id === id)).filter(Boolean);
  const nextLink = next
    ? `<a class="next" href="${root}${next.url}"><small>Próxima aula</small>${esc(next.title)}</a>`
    : `<a class="next" href="${root}${m.assessmentUrl}"><small>Fim do módulo</small>Avaliação do módulo ${pad(m.number)}</a>`;
  return `<div class="container lesson-layout">
  ${courseNav(ctx, l, root)}
  <article class="lesson-main" aria-labelledby="lesson-title">
    ${breadcrumb([{ label: 'Início', href: 'index.html' }, { label: 'Curso', href: 'curso/index.html' }, { label: `Módulo ${pad(m.number)}`, href: m.url }, { label: l.title, href: l.url }], root)}
    <div class="lesson-toolbar">
      <button class="btn btn--sm open-course-nav" type="button" data-open-course-nav aria-haspopup="dialog">${icon('list')}Aulas do curso</button>
      <button class="btn btn--sm fav-btn" type="button" data-fav="${l.id}" aria-pressed="false">${icon('star')}<span>Favoritar</span></button>
      <button class="btn btn--sm btn--ghost" type="button" data-share>${icon('share')}Compartilhar</button>
    </div>
    <header class="lesson-head">
      <div class="lesson-meta"><span>Módulo ${pad(m.number)} · ${esc(m.title)}</span>${lvlBadge(m.level, m.levelName)}</div>
      <h1 id="lesson-title">${esc(l.title)}</h1>
      <div class="lesson-meta"><span>${icon('clock')} ${l.minutes} min de leitura</span><span>·</span><span>Aula ${idx + 1} de ${m.lessons.length}</span><span class="badge badge--success" data-lesson-done-badge hidden>${icon('check')}Concluída</span></div>
      <div class="lesson-progress">${progressBar(m.id, 'Progresso do módulo')}${progressBar('overall', 'Progresso geral')}</div>
    </header>
    <details class="toc-mobile"><summary>Nesta aula</summary>${tocList}</details>
    <section class="lesson-box objectives" id="objetivos" aria-labelledby="objetivos-t"><h2 id="objetivos-t">Objetivos de aprendizado</h2><ul class="check-list">${l.objectives.map(o => `<li>${esc(o)}</li>`).join('')}</ul></section>
    <div class="prose">${content}</div>
    <section class="lesson-box" id="resumo" aria-labelledby="resumo-t"><h2 id="resumo-t">Resumo</h2><p class="mb-0">${esc(l.summary)}</p></section>
    <section class="lesson-box" id="conceitos-chave" aria-labelledby="cc-t"><h2 id="cc-t">Conceitos-chave</h2><div class="key-concepts">${l.keyConcepts.map(k => `<span class="badge">${esc(k)}</span>`).join('')}</div>
      ${glossTerms.length ? `<p class="mt-4 mb-0 small">No glossário: ${glossTerms.map(t => `<a href="${root}glossario/index.html#${t.id}">${esc(t.term)}</a>`).join(' · ')}</p>` : ''}</section>
    <section id="exercicios" aria-labelledby="ex-t" class="mt-6"><h2 id="ex-t">Exercícios de fixação</h2><p class="muted">Responda para receber a correção e a explicação. Os resultados ficam no seu histórico.</p><div data-quiz-root="exercise"><noscript><p class="alert alert--warning">Ative o JavaScript para responder aos exercícios.</p></noscript></div></section>
    <section class="lesson-box refs" id="referencias" aria-labelledby="ref-t"><h2 id="ref-t">Referências</h2><ol>${l.references.map(r => `<li>${esc(r.text)}${r.url ? ` ${ext(r.url, 'Acessar')}` : ''}</li>`).join('')}</ol></section>
    <div class="complete-box" data-complete-box>
      <div><strong data-complete-title>Terminou a leitura?</strong><p class="mb-0 small muted" data-complete-text>Marque a aula como concluída para registrar seu progresso.</p></div>
      <button class="btn btn--primary" type="button" data-complete="${l.id}" aria-pressed="false">${icon('check')}<span>Marcar como concluída</span></button>
    </div>
    <nav class="pager" aria-label="Navegação entre aulas">
      ${prev ? `<a class="prev" href="${root}${prev.url}"><small>Aula anterior</small>${esc(prev.title)}</a>` : ''}
      ${nextLink}
    </nav>
  </article>
  <aside class="toc" aria-label="Sumário da aula"><p class="course-nav-title">Nesta aula</p>${tocList}</aside>
</div>`;
}

export function lessonJsonLd(ctx, m, l) {
  return { '@context': 'https://schema.org', '@type': 'LearningResource', name: l.title, description: l.summary, inLanguage: 'pt-BR',
    learningResourceType: 'Aula', educationalLevel: m.levelName, timeRequired: `PT${l.minutes}M`, teaches: l.objectives, keywords: l.keyConcepts.join(', '),
    url: canonicalFor(ctx.cfg.site.siteUrl, l.url), isAccessibleForFree: true,
    isPartOf: { '@type': 'Course', name: ctx.cfg.course.title, url: canonicalFor(ctx.cfg.site.siteUrl, 'curso/index.html') },
    author: { '@type': 'Organization', name: ctx.cfg.institution.name }, publisher: { '@type': 'Organization', name: ctx.cfg.institution.name } };
}

export function assessmentPage(ctx, a, root) {
  const crumbs = [{ label: 'Início', href: 'index.html' }, { label: 'Curso', href: 'curso/index.html' }];
  if (a.module) crumbs.push({ label: a.module.title, href: a.module.url }, { label: 'Avaliação', href: a.module.assessmentUrl });
  else crumbs.push({ label: 'Avaliação final', href: 'curso/avaliacao-final.html' });
  return `${pageHero(a.title, esc(a.subtitle), root, crumbs, `<div class="flex wrap gap-2 mt-4"><span class="badge">${icon('quiz')}${a.questions.length} questões</span><span class="badge">${icon('target')}Aprovação: ${Math.round(a.passingScore * 100)}%</span><span class="badge">${icon('refresh')}Tentativas ilimitadas</span></div>`)}
<div class="container container--narrow section">
  <div class="alert alert--info">${icon('info')}<div><p>Responda todas as questões e envie. Você verá a correção, a explicação de cada questão e sua pontuação. A aprovação é educacional e fica registrada somente neste dispositivo.${a.final ? ' A avaliação final não substitui as avaliações de cada módulo.' : ''}</p></div></div>
  <div data-quiz-root="assessment"><div class="skeleton skeleton-card" aria-hidden="true"></div><noscript><p class="alert alert--warning">Ative o JavaScript para realizar a avaliação.</p></noscript></div>
  <section class="mt-6" aria-labelledby="hist-t"><h2 id="hist-t">Histórico de tentativas</h2><div data-attempts><p class="muted">Nenhuma tentativa registrada neste dispositivo.</p></div></section>
  ${a.module ? `<p class="mt-5"><a class="btn" href="${root}${a.module.url}">${icon('arrow-left')}Voltar ao módulo</a></p>` : `<p class="mt-5"><a class="btn" href="${root}aprendizado/index.html">Ver meu aprendizado</a></p>`}
</div>`;
}

/* ============================== MEU APRENDIZADO ============================== */
export function dashboard(ctx, root) {
  return `${pageHero('Meu aprendizado', 'Seu progresso no curso, armazenado somente neste navegador e dispositivo.', root, [{ label: 'Início', href: 'index.html' }, { label: 'Meu aprendizado', href: 'aprendizado/index.html' }])}
<div class="container section">
  <div class="alert alert--info">${icon('shield')}<div><p class="mb-0"><strong>Onde ficam seus dados:</strong> o progresso é salvo no armazenamento local (LocalStorage) deste navegador. Não há cadastro, envio a servidores ou sincronização automática entre dispositivos. Limpar os dados do navegador apaga o progresso — use “Exportar progresso” para guardar uma cópia.</p></div></div>
  <div data-dash-status></div>
  <div data-dashboard aria-live="polite">
    <div class="dash-grid" aria-hidden="true"><div class="skeleton skeleton-card"></div><div class="skeleton skeleton-card"></div><div class="skeleton skeleton-card"></div><div class="skeleton skeleton-card"></div></div>
    <noscript><p class="alert alert--warning">Ative o JavaScript para visualizar seu progresso.</p></noscript>
  </div>
  <section class="panel mt-6" aria-labelledby="dados-t">
    <h2 id="dados-t">Seus dados</h2>
    <p class="muted">Exporte um arquivo JSON para guardar uma cópia ou levar o progresso para outro navegador. A importação valida a estrutura e a versão do arquivo antes de substituir o progresso atual.</p>
    <div class="btn-row">
      <button class="btn" type="button" data-export>${icon('download')}Exportar progresso</button>
      <label class="btn" for="import-file">${icon('upload')}Importar progresso</label>
      <input class="visually-hidden" id="import-file" type="file" accept="application/json,.json" data-import>
      <button class="btn btn--danger" type="button" data-reset>${icon('refresh')}Reiniciar progresso</button>
    </div>
    <div class="mt-4" data-data-msg role="status" aria-live="polite"></div>
  </section>
</div>`;
}

/* ============================== LABORATÓRIO ============================== */
function labTool({ id, title, iconName, intro, label, placeholder, example, button, options = '' }) {
  return `<section class="lab-tool" id="${id}" aria-labelledby="${id}-t" data-lab-tool="${id}">
  <h2 id="${id}-t"><span class="icon-tile">${icon(iconName)}</span>${esc(title)}</h2>
  <p class="muted">${intro}</p>
  <form data-lab-form novalidate>
    <div class="field"><label for="${id}-in">${esc(label)}</label><textarea class="textarea" id="${id}-in" name="input" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="${esc(placeholder)}" aria-describedby="${id}-hint"></textarea><span class="field-hint" id="${id}-hint">Aceita letras maiúsculas ou minúsculas; espaços e números são ignorados.</span></div>
    ${options}
    <div class="btn-row"><button class="btn btn--primary" type="submit">${esc(button)}</button><button class="btn" type="button" data-example="${esc(example)}">Usar exemplo</button><button class="btn btn--ghost" type="reset">Limpar</button></div>
  </form>
  <div class="lab-output" data-output aria-live="polite"></div>
</section>`;
}

export function lab(ctx, root) {
  const ex1 = '>seq_sintetica_1 exemplo educacional\nATGGCGTACGTTAGCCATCGGA\nTTAGGCCATNNACGT';
  const tools = [
    labTool({ id: 'contador', title: 'Contador de nucleotídeos', iconName: 'chart', intro: 'Conta A, C, G, T, U e N em uma sequência (ou arquivo FASTA) e mostra a composição percentual.', label: 'Sequência de DNA/RNA ou FASTA', placeholder: '>minha_seq\nATGC...', example: ex1, button: 'Contar nucleotídeos' }),
    labTool({ id: 'gc', title: 'Calculadora de conteúdo GC', iconName: 'target', intro: 'Calcula a proporção de G + C entre as bases definidas (A, C, G, T/U). Bases ambíguas, como N, ficam fora do denominador. Para FASTA, calcula por registro.', label: 'Sequência ou FASTA', placeholder: 'GCGCATAT...', example: '>gc_alto\nGCGCGGCCGCGATGC\n>gc_baixo\nATATTAAATGCATAT', button: 'Calcular GC' }),
    labTool({ id: 'complemento-reverso', title: 'Complemento reverso', iconName: 'refresh', intro: 'Gera o complemento reverso (fita oposta lida de 5′ para 3′), com suporte a códigos IUPAC como R, Y e N.', label: 'Sequência de DNA', placeholder: 'ATGCGT...', example: 'ATGGCGTACGTTAGC', button: 'Gerar complemento reverso' }),
    labTool({ id: 'transcricao', title: 'Conversor de DNA para RNA', iconName: 'dna', intro: 'Transcreve DNA em RNA. Por convenção, a entrada é tratada como fita codificadora (troca T por U). Marque a opção abaixo se a entrada for a fita molde.', label: 'Sequência de DNA (5′→3′)', placeholder: 'ATGGCC...', example: 'ATGGCGTACGTTAGCTAA', button: 'Transcrever',
      options: '<div class="field"><label class="flex items-center gap-2"><input type="checkbox" name="template"> A sequência informada é a fita molde (template)</label></div>' }),
    labTool({ id: 'fasta', title: 'Visualizador e validador FASTA', iconName: 'file', intro: 'Verifica a estrutura de um arquivo FASTA (cabeçalhos, sequências vazias, caracteres inválidos, identificadores duplicados) e exibe cada registro com tamanho, tipo e GC.', label: 'Conteúdo FASTA', placeholder: '>id descrição\nSEQUÊNCIA', example: '>gene_A sintético\nATGAAACGCATTAGCACCACCATTACCACCACCATCACC\n>proteina_B sintética\nMKTAYIAKQRQISFVKSHFSRQ\n>registro_vazio\n>gene_A duplicado\nATGXXZ', button: 'Validar e visualizar' }),
    labTool({ id: 'fastq', title: 'Leitor de qualidade FASTQ', iconName: 'layers', intro: 'Interpreta registros FASTQ (4 linhas), converte os caracteres de qualidade em escores Phred (codificação Phred+33) e destaca bases com Q &lt; 20.', label: 'Registros FASTQ', placeholder: '@read1\nACGT\n+\nIIII', example: '@read_sintetico_1\nATGGCGTACGTTAGCCATCG\n+\nIIIIIIIIHHHGGF@:5/+#\n@read_sintetico_2\nTTAGGCCATAACGTACGGAT\n+\n?????>>>>==<<;;::99#', button: 'Interpretar qualidade' })
  ];
  const activities = [
    { id: 'atividade-blast', title: 'Interpretando um resultado de BLAST', lesson: 'm03-a02', body: `<p>Uma sequência de 600 pb foi submetida ao BLASTn. Os três primeiros resultados (dados sintéticos) foram:</p>
<div class="table-wrap" tabindex="0"><table><thead><tr><th>Sequência no banco</th><th>Cobertura da consulta</th><th>Identidade</th><th>E-value</th></tr></thead><tbody>
<tr><td>Espécie X, gene 16S rRNA</td><td>100%</td><td>99,5%</td><td>0,0</td></tr><tr><td>Espécie Y, gene 16S rRNA</td><td>100%</td><td>97,1%</td><td>0,0</td></tr><tr><td>Espécie Z, gene não relacionado</td><td>8%</td><td>92,0%</td><td>3,2</td></tr></tbody></table></div>
<p><strong>Pergunta:</strong> qual resultado é mais confiável para identificar a origem da sequência, e por que o terceiro deve ser descartado?</p>`,
      answer: 'O primeiro: alinha toda a consulta (cobertura de 100%) com a maior identidade. O terceiro cobre só 8% da consulta e tem E-value 3,2 — seriam esperados cerca de 3 alinhamentos tão bons quanto esse por acaso, portanto não é significativo. Mesmo com 99,5% de identidade, a identificação de espécie pelo 16S tem limites e deve ser confirmada com outros marcadores quando necessário.' },
    { id: 'atividade-fastq', title: 'Interpretando um arquivo FASTQ', lesson: 'm04-a01', body: `<pre><code>@read_042
GATTACAGATTACA
+
IIIIIIII###III</code></pre><p><strong>Pergunta:</strong> usando a codificação Phred+33, qual é a qualidade das posições 9 a 11? O que isso indica?</p>`,
      answer: 'O caractere "#" tem código ASCII 35; 35 − 33 = Q2, ou seja, probabilidade de erro de cerca de 63% (10^(−0,2)). As posições 9–11 são pouco confiáveis e candidatas a corte (trimming) ou mascaramento. O caractere "I" (ASCII 73) corresponde a Q40, probabilidade de erro de 0,01%. Use o leitor FASTQ acima para conferir.' },
    { id: 'atividade-variantes', title: 'Interpretando variantes em um VCF', lesson: 'm07-a03', body: `<pre><code>#CHROM POS     ID  REF ALT QUAL FILTER INFO          FORMAT  AMOSTRA
chr1   10450   .   C   T   812  PASS   DP=64;AF=0.5  GT:DP   0/1:64
chr1   20871   .   G   A   14   LowQ   DP=5;AF=1.0   GT:DP   1/1:5
chr2   3300    .   AT  A   590  PASS   DP=51;AF=0.5  GT:DP   0/1:51</code></pre><p><strong>Pergunta:</strong> classifique cada variante (tipo e zigosidade) e indique qual delas merece mais cautela.</p>`,
      answer: 'chr1:10450 C>T é um SNV heterozigoto (0/1), com boa qualidade (QUAL 812) e profundidade 64. chr1:20871 G>A aparece como homozigoto alternativo (1/1), mas com QUAL 14, apenas 5 leituras e filtro "LowQ": merece cautela e confirmação. chr2:3300 AT>A é uma deleção de 1 base (indel) heterozigota. Lembre-se: os dados são sintéticos e a interpretação clínica de variantes exige diretrizes (como ACMG/AMP) e profissionais habilitados.' },
    { id: 'atividade-expressao', title: 'Analisando expressão gênica diferencial', lesson: 'm08-a02', body: `<div class="table-wrap" tabindex="0"><table><thead><tr><th>Gene</th><th>log2 fold change</th><th>p ajustado (FDR)</th></tr></thead><tbody>
<tr><td>GENE_A</td><td>3,1</td><td>0,0004</td></tr><tr><td>GENE_B</td><td>−1,8</td><td>0,012</td></tr><tr><td>GENE_C</td><td>2,6</td><td>0,31</td></tr><tr><td>GENE_D</td><td>0,1</td><td>0,0001</td></tr></tbody></table></div>
<p><strong>Pergunta:</strong> considerando FDR &lt; 0,05 e |log2FC| ≥ 1, quais genes são diferencialmente expressos e em que direção?</p>`,
      answer: 'GENE_A (aumenta ~8,6 vezes, pois 2^3,1 ≈ 8,6) e GENE_B (diminui ~3,5 vezes) atendem aos dois critérios. GENE_C tem efeito grande, mas não é significativo (FDR 0,31). GENE_D é significativo, mas a mudança é muito pequena (≈1,07 vez) para o limiar adotado. Os limiares são convenções de análise e devem ser definidos antes de olhar os resultados.' },
    { id: 'atividade-pipeline', title: 'Introdução a pipelines: ordene as etapas', lesson: 'm06-a01', body: `<p>Ordene as etapas de um fluxo típico de chamada de variantes germinativas a partir de leituras curtas:</p><ul><li>(a) Chamada de variantes (VCF)</li><li>(b) Controle de qualidade das leituras (FastQC)</li><li>(c) Alinhamento ao genoma de referência (BAM)</li><li>(d) Anotação funcional das variantes</li><li>(e) Remoção de adaptadores e bases de baixa qualidade</li><li>(f) Marcação de duplicatas</li></ul>`,
      answer: 'Ordem: (b) controle de qualidade → (e) limpeza/trimming → (c) alinhamento → (f) marcação de duplicatas → (a) chamada de variantes → (d) anotação. Em um pipeline reprodutível, cada etapa registra versões de software, parâmetros e a versão do genoma de referência.' }
  ];
  const lessonUrl = id => ctx.allLessons.find(l => l.id === id)?.url;
  return `${pageHero('Laboratório prático', 'Ferramentas educacionais executadas inteiramente no seu navegador e atividades guiadas com dados sintéticos.', root, [{ label: 'Início', href: 'index.html' }, { label: 'Laboratório', href: 'laboratorio/index.html' }])}
<div class="container section">
  <div class="alert alert--warning">${icon('alert')}<div><p class="mb-0"><strong>Finalidade educacional.</strong> Estas ferramentas não devem ser usadas para diagnóstico clínico ou decisões de saúde. Use apenas dados sintéticos ou públicos e <strong>não insira dados genéticos pessoais ou clínicos</strong>. O processamento ocorre localmente; nada é enviado a servidores. Limite: 1 milhão de caracteres por entrada.</p></div></div>
  <nav class="lab-index" aria-label="Ferramentas do laboratório">${['contador:Nucleotídeos', 'gc:Conteúdo GC', 'complemento-reverso:Complemento reverso', 'transcricao:DNA → RNA', 'fasta:FASTA', 'fastq:FASTQ', 'atividades:Atividades guiadas'].map(s => { const [id, l] = s.split(':'); return `<a class="chip" href="#${id}">${esc(l)}</a>`; }).join('')}</nav>
  <div class="stack">${tools.join('')}</div>
  <section class="mt-6" id="atividades" aria-labelledby="ativ-t">
    <div class="section-head"><h2 id="ativ-t">Atividades guiadas</h2><p>Exercícios de interpretação com dados sintéticos. Tente responder antes de abrir a resposta comentada.</p></div>
    <div class="grid grid--2">${activities.map(a => `<article class="activity" id="${a.id}"><h3>${esc(a.title)}</h3>${a.body.replace(/<pre>/g, '<pre tabindex="0">')}<details><summary>Ver resposta comentada</summary><p>${esc(a.answer)}</p></details>${lessonUrl(a.lesson) ? `<p class="small mb-0 mt-4">Aula relacionada: <a href="${root}${lessonUrl(a.lesson)}">${esc(ctx.allLessons.find(l => l.id === a.lesson).title)}</a></p>` : ''}</article>`).join('')}</div>
  </section>
</div>`;
}

/* ============================== FERRAMENTAS ============================== */
export function toolsPage(ctx, root) {
  const { toolsData, modules, LEVELS } = ctx;
  const cards = toolsData.tools.map(t => {
    const cat = toolsData.categories.find(c => c.id === t.category);
    const mods = (t.modules || []).map(id => modules.find(m => m.id === id));
    return `<article class="card tool-card" data-tool data-category="${t.category}" data-level="${t.level}" data-search="${esc((t.name + ' ' + t.description + ' ' + t.purpose + ' ' + cat.name).toLowerCase())}">
  <div class="card-meta"><span class="badge">${esc(cat.name)}</span>${lvlBadge(t.level, LEVELS[t.level])}</div>
  <h3>${esc(t.name)}</h3>
  <p>${esc(t.description)}</p>
  <dl class="tool-detail"><div><dt>Finalidade:</dt> <dd>${esc(t.purpose)}</dd></div>${t.provider ? `<div><dt>Mantido por:</dt> <dd>${esc(t.provider)}</dd></div>` : ''}${t.access ? `<div><dt>Acesso:</dt> <dd>${esc(t.access)}</dd></div>` : ''}${mods.length ? `<div><dt>Módulos:</dt> <dd>${mods.map(m => `<a href="${root}${m.url}">${pad(m.number)} ${esc(m.title)}</a>`).join(', ')}</dd></div>` : ''}</dl>
  ${t.availabilityNote ? `<p class="small muted">${esc(t.availabilityNote)}</p>` : ''}<div class="card-foot">${ext(t.url, 'Site oficial', 'btn btn--sm')}</div>
</article>`;
  }).join('');
  return `${pageHero('Catálogo de ferramentas científicas', `${toolsData.tools.length} bancos de dados e ferramentas de Bioinformática, com descrição, finalidade, nível e link oficial. Condições de acesso e custos podem mudar: confira sempre o site oficial.`, root, [{ label: 'Início', href: 'index.html' }, { label: 'Ferramentas', href: 'ferramentas/index.html' }],
    `<p class="mt-4 mb-0"><a class="btn btn--primary" href="${root}laboratorio/index.html">${icon('flask')}Ferramentas interativas do Laboratório</a></p>`)}
<div class="container section">
  <div class="toolbar" data-filter-root>
    <div class="chips" role="group" aria-label="Filtrar por categoria"><button class="chip" type="button" aria-pressed="true" data-filter-cat="">Todas</button>${toolsData.categories.map(c => `<button class="chip" type="button" aria-pressed="false" data-filter-cat="${c.id}">${esc(c.name)}</button>`).join('')}</div>
    <div class="flex gap-3 wrap items-center">
      <label class="visually-hidden" for="tool-level">Nível</label>
      <select class="select" id="tool-level" data-filter-level><option value="">Todos os níveis</option>${[1, 2, 3].map(l => `<option value="${l}">${LEVELS[l]}</option>`).join('')}</select>
      <div class="search-box"><label class="visually-hidden" for="tool-q">Buscar ferramenta</label>${icon('search')}<input class="input" id="tool-q" type="search" placeholder="Buscar ferramenta…" data-filter-q maxlength="80"></div>
    </div>
  </div>
  <h2 class="visually-hidden">Lista de ferramentas</h2>
  <p class="result-count" data-result-count role="status" aria-live="polite">${toolsData.tools.length} ferramentas</p>
  <div class="grid grid--3" data-filter-list>${cards}</div>
  <div class="empty-state" data-empty hidden>${icon('search')}<p>Nenhuma ferramenta corresponde aos filtros.</p></div>
  <p class="small muted mt-6">Links verificados em ${esc(toolsData.verifiedAt)}. Este catálogo é informativo e não possui vínculo com as instituições mantenedoras.</p>
</div>`;
}

/* ============================== GLOSSÁRIO ============================== */
export function glossaryPage(ctx, root) {
  const terms = [...ctx.glossary.terms].sort((a, b) => a.term.localeCompare(b.term, 'pt-BR'));
  const letter = t => t.term.normalize('NFD').replace(/[\u0300-\u036f]/g, '')[0].toUpperCase();
  const groups = {};
  for (const t of terms) (groups[letter(t)] ||= []).push(t);
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const cats = [...new Set(terms.map(t => t.category))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  return `${pageHero('Glossário científico', `${terms.length} termos de genética, biologia molecular, genômica, transcriptômica, proteômica, sequenciamento, estatística e machine learning.`, root, [{ label: 'Início', href: 'index.html' }, { label: 'Biblioteca', href: 'biblioteca/index.html' }, { label: 'Glossário', href: 'glossario/index.html' }])}
<div class="container section">
  <div class="toolbar" data-filter-root>
    <div class="search-box"><label class="visually-hidden" for="gl-q">Buscar termo</label>${icon('search')}<input class="input" id="gl-q" type="search" placeholder="Buscar termo ou definição…" data-filter-q maxlength="80"></div>
    <div><label class="visually-hidden" for="gl-cat">Área</label><select class="select" id="gl-cat" data-filter-cat-select><option value="">Todas as áreas</option>${cats.map(c => `<option>${esc(c)}</option>`).join('')}</select></div>
  </div>
  <nav class="alpha-nav" aria-label="Navegação alfabética">${alphabet.map(l => groups[l] ? `<a href="#letra-${l}">${l}</a>` : `<span aria-hidden="true">${l}</span>`).join('')}</nav>
  <p class="result-count" data-result-count role="status" aria-live="polite">${terms.length} termos</p>
  <div data-filter-list>
  ${Object.keys(groups).sort().map(l => `<section class="glossary-group" id="letra-${l}" data-group><h2>${l}</h2><dl class="glossary-list">${groups[l].map(t => {
    const lessons = (t.lessons || []).map(id => ctx.allLessons.find(x => x.id === id));
    return `<div class="glossary-item" id="${t.id}" data-term data-category="${esc(t.category)}" data-search="${esc((t.term + ' ' + (t.aka || []).join(' ') + ' ' + t.definition).toLowerCase())}"><dt>${esc(t.term)}${t.aka?.length ? ` <span class="small muted">(${esc(t.aka.join(', '))})</span>` : ''} <span class="badge">${esc(t.category)}</span></dt><dd>${esc(t.definition)}${lessons.length ? `<br><span class="small">Veja: ${lessons.map(x => `<a href="${root}${x.url}">${esc(x.title)}</a>`).join(' · ')}</span>` : ''}</dd></div>`;
  }).join('')}</dl></section>`).join('')}
  </div>
  <div class="empty-state" data-empty hidden>${icon('search')}<p>Nenhum termo encontrado.</p></div>
</div>`;
}

export function glossaryJsonLd(ctx) {
  return { '@context': 'https://schema.org', '@type': 'DefinedTermSet', name: 'Glossário científico — Portal Bioinformática', inLanguage: 'pt-BR',
    hasDefinedTerm: ctx.glossary.terms.map(t => ({ '@type': 'DefinedTerm', name: t.term, description: t.definition, url: canonicalFor(ctx.cfg.site.siteUrl, `glossario/index.html`) + '#' + t.id })) };
}

/* ============================== BIBLIOTECA ============================== */
export function libraryPage(ctx, root) {
  const resolveUrl = u => (/^https?:/.test(u) ? u : root + u);
  return `${pageHero('Biblioteca educacional', 'Materiais complementares do curso: mapas mentais, resumos, guias, referências, estudos de caso e bases de conhecimento.', root, [{ label: 'Início', href: 'index.html' }, { label: 'Biblioteca', href: 'biblioteca/index.html' }])}
<div class="container section">
  <nav class="lab-index" aria-label="Seções da biblioteca">${ctx.library.sections.map(s => `<a class="chip" href="#${s.id}">${esc(s.title)}</a>`).join('')}</nav>
  ${ctx.library.sections.map(s => `<section class="mt-6" id="${s.id}" aria-labelledby="${s.id}-t"><h2 id="${s.id}-t">${esc(s.title)}</h2><p class="muted">${esc(s.description)}</p>
    <div class="grid grid--3">${s.items.map(it => {
      const external = /^https?:/.test(it.url);
      return `<article class="card card--link"><div class="card-meta"><span class="badge">${esc(it.type)}</span>${it.source ? `<span>${esc(it.source)}</span>` : ''}</div><h3>${external ? `<a class="card-link" href="${esc(it.url)}" target="_blank" rel="noopener" data-external>${esc(it.title)}<span class="visually-hidden"> (abre em nova aba)</span></a>` : `<a class="card-link" href="${esc(resolveUrl(it.url))}">${esc(it.title)}</a>`}</h3><p>${esc(it.description)}</p>${external ? `<div class="card-foot"><span class="small muted">${icon('external')} Site externo</span></div>` : ''}</article>`;
    }).join('')}</div></section>`).join('')}
  <div class="alert mt-6">${icon('info')}<div><p class="mb-0"><strong>Procedência dos materiais:</strong> a biblioteca reúne apenas conteúdo próprio do portal e links para fontes oficiais. Materiais de terceiros sem autorização de redistribuição não são republicados.</p></div></div>
</div>`;
}

export function mindMapPage(ctx, root) {
  const branches = [
    ['Biologia molecular', ['DNA, RNA e dogma central', 'Replicação', 'Transcrição', 'Tradução']],
    ['Técnicas moleculares', ['Extração de DNA e RNA', 'PCR', 'Sequenciamento']],
    ['Bancos de dados', ['NCBI e GenBank', 'EBI e UniProt', 'PDB', 'KEGG']],
    ['Análise de sequências', ['Formato FASTA', 'Alinhamento', 'BLAST']],
    ['Predição de mutação', ['SIFT', 'PolyPhen']],
    ['Predição de splicing', ['NNSPLICE', 'RESCUE-ESE', 'Human Splicing Finder (HSF)']],
    ['Computação', ['Linux', 'Python', 'Perl', 'R']],
    ['Aplicações', ['Medicina', 'Farmacêutica', 'Biotecnologia', 'Agricultura']]
  ];
  return `${pageHero('Mapa mental de Bioinformática', 'Visão geral dos tópicos estudados no Nível 1 do curso.', root, [{ label: 'Início', href: 'index.html' }, { label: 'Biblioteca', href: 'biblioteca/index.html' }, { label: 'Mapa mental', href: 'biblioteca/mapa-mental.html' }])}
<div class="container section">
  <figure class="panel"><picture><source srcset="${root}assets/images/mapa-mental-bioinformatica.webp" type="image/webp"><img src="${root}assets/images/mapa-mental-bioinformatica.png" width="2146" height="1058" alt="Mapa mental com o tema central Bioinformática e oito ramos; a descrição completa está em texto logo abaixo." loading="lazy" decoding="async"></picture>
  <figcaption class="small muted mt-4">Mapa mental: ${esc(ctx.cfg.institution.name)}. <a href="${root}assets/images/mapa-mental-bioinformatica.png" download>Baixar imagem (PNG)</a></figcaption></figure>
  <section class="mt-6" aria-labelledby="mm-texto"><h2 id="mm-texto">Versão em texto</h2>
  <div class="grid grid--4">${branches.map(([b, items]) => `<div class="card"><h3>${esc(b)}</h3><ul class="mb-0">${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}</div></section>
  <p class="mt-6"><a class="btn btn--primary" href="${root}${ctx.modules[0].url}">Estudar o Módulo 01 ${icon('arrow-right')}</a></p>
</div>`;
}

export function summaryPage(ctx, root, html) {
  return `${pageHero('Resumo estruturado de Biologia Molecular e Bioinformática', 'Material de revisão rápida. Para o conteúdo completo, com referências, siga as aulas dos módulos 01 a 03.', root, [{ label: 'Início', href: 'index.html' }, { label: 'Biblioteca', href: 'biblioteca/index.html' }, { label: 'Resumo estruturado', href: 'biblioteca/resumo-estruturado.html' }])}
<div class="container container--narrow section"><div class="prose">${html.replaceAll('{{root}}', root).replace(/<pre>/g, '<pre tabindex="0">')}</div></div>`;
}

export function referencesPage(ctx, root) {
  return `${pageHero('Referências bibliográficas do curso', 'Artigos científicos, documentação oficial e materiais institucionais citados nas aulas, agrupados por módulo.', root, [{ label: 'Início', href: 'index.html' }, { label: 'Biblioteca', href: 'biblioteca/index.html' }, { label: 'Referências', href: 'biblioteca/referencias.html' }])}
<div class="container container--narrow section refs">
${ctx.modules.map(m => {
    const seen = new Set();
    const refs = m.lessons.flatMap(l => l.references).filter(r => (seen.has(r.text) ? false : seen.add(r.text)));
    return `<section class="mt-6"><h2>Módulo ${pad(m.number)} — ${esc(m.title)}</h2><ol>${refs.map(r => `<li>${esc(r.text)}${r.url ? ` ${ext(r.url, 'Acessar')}` : ''}</li>`).join('')}</ol></section>`;
  }).join('')}
</div>`;
}

/* ============================== BLOG ============================== */
export function postSummary(p) {
  return { id: p.id, title: p.title, subtitle: p.subtitle || '', date: p.date, category: p.category || '', tags: p.tags || [] };
}

export function blogIndex(ctx, root) {
  const cats = [...new Set(ctx.posts.map(p => p.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  return `${pageHero('Blog', 'Artigos sobre Bioinformática, programação científica e ciência de dados aplicada à saúde.', root, [{ label: 'Início', href: 'index.html' }, { label: 'Blog', href: 'blog/index.html' }])}
<div class="container section">
  <div class="toolbar" data-filter-root>
    <div class="chips" role="group" aria-label="Filtrar por categoria"><button class="chip" type="button" aria-pressed="true" data-filter-cat="">Todas</button>${cats.map(c => `<button class="chip" type="button" aria-pressed="false" data-filter-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <div class="search-box"><label class="visually-hidden" for="blog-q">Buscar no blog</label>${icon('search')}<input class="input" id="blog-q" type="search" placeholder="Buscar artigos…" data-filter-q maxlength="80"></div>
  </div>
  <h2 class="visually-hidden">Lista de artigos</h2>
  <p class="result-count" data-result-count role="status" aria-live="polite">${ctx.posts.length} artigos</p>
  <div class="grid grid--3" data-filter-list>${ctx.posts.map(p => postCard(p, root)).join('')}</div>
  <div class="empty-state" data-empty hidden>${icon('search')}<p>Nenhum artigo encontrado.</p></div>
</div>`;
}

export function postPage(ctx, post, safeHtml, root) {
  const related = ctx.posts.filter(p => p.id !== post.id)
    .map(p => ({ p, score: (p.tags || []).filter(t => (post.tags || []).includes(t)).length + (p.category && p.category === post.category ? 2 : 0) }))
    .sort((a, b) => b.score - a.score || String(b.p.date).localeCompare(String(a.p.date))).slice(0, 3).map(x => x.p);
  const url = canonicalFor(ctx.cfg.site.siteUrl, `blog/artigos/${post.id}.html`);
  const shareText = encodeURIComponent(`${post.title} — ${url}`);
  return `<div class="container container--narrow">
  <header class="article-head">
    ${breadcrumb([{ label: 'Início', href: 'index.html' }, { label: 'Blog', href: 'blog/index.html' }, { label: post.title, href: '' }], root)}
    <div class="card-meta mb-4"><time datetime="${esc(post.date)}">${formatDatePtBR(post.date)}</time>${post.author ? `<span>· ${esc(post.author)}</span>` : ''}${post.category ? `<span class="badge">${esc(post.category)}</span>` : ''}</div>
    <h1>${esc(post.title)}</h1>
    ${post.subtitle ? `<p class="lead">${esc(post.subtitle)}</p>` : ''}
    <div class="post-tags">${(post.tags || []).map(t => `<span class="badge">${esc(t)}</span>`).join('')}</div>
  </header>
  <article class="prose article-body">${safeHtml.replace(/<pre(?=[\s>])(?![^>]*tabindex)/g, '<pre tabindex="0"')}</article>
  <div class="share" aria-label="Compartilhar">
    <strong class="small">Compartilhar:</strong>
    <button class="btn btn--sm" type="button" data-share>${icon('share')}Compartilhar</button>
    <button class="btn btn--sm" type="button" data-copy-link="${esc(url)}">${icon('copy')}Copiar link</button>
    <a class="btn btn--sm" href="https://wa.me/?text=${shareText}" target="_blank" rel="noopener" data-external>WhatsApp<span class="visually-hidden"> (abre em nova aba)</span></a>
    <a class="btn btn--sm" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}" target="_blank" rel="noopener" data-external>LinkedIn<span class="visually-hidden"> (abre em nova aba)</span></a>
  </div>
  ${related.length ? `<section class="section" aria-labelledby="rel-t"><h2 id="rel-t">Artigos relacionados</h2><div class="grid">${related.map(p => postCard(p, root)).join('')}</div></section>` : ''}
  <p class="mb-5"><a class="btn" href="${root}blog/index.html">${icon('arrow-left')}Voltar ao blog</a></p>
</div>`;
}

export function postJsonLd(ctx, post) {
  return { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.subtitle || undefined, datePublished: post.date, inLanguage: 'pt-BR',
    author: { '@type': 'Organization', name: ctx.cfg.institution.name, url: ctx.cfg.institution.website },
    publisher: { '@type': 'Organization', name: ctx.cfg.institution.name, url: ctx.cfg.institution.website },
    mainEntityOfPage: canonicalFor(ctx.cfg.site.siteUrl, `blog/artigos/${post.id}.html`),
    ...(post.cover ? { image: new URL(`blog/${post.cover}`, ctx.cfg.site.siteUrl).href } : {}),
    keywords: (post.tags || []).join(', ') };
}

export function postRedirect(ctx, root) {
  return `<div class="container container--narrow section"><h1>Abrindo artigo…</h1><p data-redirect-msg>Se o redirecionamento não acontecer, <a href="${root}blog/index.html">acesse a lista de artigos</a>.</p></div>`;
}

/* ============================== INSTITUCIONAIS ============================== */
export function aboutPage(ctx, root) {
  const { cfg } = ctx;
  return `${pageHero('Sobre o Portal Bioinformática', 'Uma plataforma educacional aberta para aprender Bioinformática em português, do fundamental ao avançado.', root, [{ label: 'Início', href: 'index.html' }, { label: 'Sobre', href: 'sobre/index.html' }])}
<div class="container section">
  <div class="split">
    <div class="prose">
      <h2>Missão do portal</h2>
      <p>Organizar o estudo de Bioinformática em uma trilha clara, com conteúdo referenciado, exercícios e prática, acessível a estudantes e profissionais de diferentes formações.</p>
      <h2>Princípios</h2>
      <ul>
        <li><strong>Rigor científico:</strong> cada aula cita fontes verificáveis — artigos, documentação oficial e instituições reconhecidas.</li>
        <li><strong>Privacidade:</strong> sem cadastro, sem rastreadores e com progresso salvo apenas no seu dispositivo.</li>
        <li><strong>Acessibilidade:</strong> navegação por teclado, contraste adequado, modo escuro e layout responsivo.</li>
        <li><strong>Finalidade educacional:</strong> o conteúdo não substitui formação acadêmica, orientação profissional ou diagnóstico clínico.</li>
      </ul>
      <h2>Histórico</h2>
      <p>A primeira versão (V1) reunia páginas de estudo e resumos pessoais. A V2 reorganizou esse material em um curso com ${ctx.stats.modules} módulos, ${ctx.stats.lessons} aulas, avaliações, laboratório interativo, glossário e biblioteca.</p>
    </div>
    <div class="stack">
      <div class="panel"><h2>Curadoria e responsabilidade editorial</h2><p class="mb-0">A curadoria educacional, o conteúdo do curso e do blog e a responsabilidade editorial do portal são da <strong>${esc(cfg.institution.name)}</strong>. Correções podem ser enviadas pelos <a href="${root}contato/index.html">canais oficiais de contato</a>.</p></div>
      <div class="panel"><h2>Instituição responsável</h2><p><strong>${esc(cfg.institution.name)}</strong><br>${esc(cfg.institution.description)}</p>${cfg.institution.cnpj ? `<p>CNPJ: ${esc(cfg.institution.cnpj)}</p>` : ''}<p class="mb-0">${ext(cfg.institution.website, 'webmatte.com.br')} · <a href="${root}contato/index.html">Contato</a></p></div>
      <div class="panel"><h2>Créditos técnicos</h2><ul class="mb-0 small"><li>Site estático em HTML, CSS e JavaScript, sem frameworks e sem dependências de terceiros em tempo de execução.</li><li>Ilustrações e ícones desenhados para o projeto em SVG.</li><li>Hospedagem: GitHub Pages.</li></ul></div>
    </div>
  </div>
</div>`;
}

export function contactPage(ctx, root) {
  const i = ctx.cfg.institution;
  return `${pageHero('Contato', `Canais oficiais da ${esc(i.name)}, responsável pelo Portal Bioinformática.`, root, [{ label: 'Início', href: 'index.html' }, { label: 'Contato', href: 'contato/index.html' }])}
<div class="container section">
  <div class="grid grid--3">
    <div class="card">${icon('mail', { cls: 'icon--lg' })}<h2 class="h3">E-mail</h2><p><a href="mailto:${esc(i.email)}">${esc(i.email)}</a></p></div>
    <div class="card">${icon('phone', { cls: 'icon--lg' })}<h2 class="h3">Telefone e WhatsApp</h2><p><a href="tel:${esc(i.phoneE164)}">${esc(i.phoneDisplay)}</a></p><p>${ext(i.whatsappUrl, 'Conversar pelo WhatsApp')}</p></div>
    <div class="card">${icon('pin', { cls: 'icon--lg' })}<h2 class="h3">Endereço comercial</h2><p>${esc(i.address)}</p><p>${ext(i.website, 'webmatte.com.br')}</p></div>
  </div>
  <div class="alert alert--info mt-6">${icon('info')}<div><p class="mb-0">Este portal não possui formulário de contato e não coleta dados pessoais. Ao escrever por e-mail ou WhatsApp, não envie dados de saúde ou informações genéticas pessoais.</p></div></div>
</div>`;
}

export function certificationPage(ctx, root) {
  const { cfg } = ctx;
  return `${pageHero('Certificação (futura)', 'O que está previsto para a certificação de conclusão do curso — e o que ainda não existe.', root, [{ label: 'Início', href: 'index.html' }, { label: 'Certificação', href: 'certificacao/index.html' }])}
<div class="container container--narrow section">
  <div class="alert alert--warning">${icon('alert')}<div><p class="mb-0"><strong>Nenhum certificado é emitido nesta versão.</strong> Não há, neste momento, promessa de validade acadêmica, reconhecimento por órgãos oficiais ou data definida para emissão.</p></div></div>
  <div class="prose">
    <h2>O que já está preparado</h2>
    <p>O portal registra localmente, no seu navegador, as informações que uma futura certificação precisaria considerar:</p>
    <ul>
      <li>identificador e versão curricular do curso (<code>${esc(cfg.course.id)}</code>, versão <code>${esc(cfg.course.curriculumVersion)}</code>);</li>
      <li>aulas concluídas e datas de conclusão;</li>
      <li>módulos concluídos (leitura completa e avaliação aprovada);</li>
      <li>tentativas e melhores resultados nas avaliações de cada módulo e na avaliação final;</li>
      <li>critério de aprovação configurado: ${Math.round(cfg.course.passingScore * 100)}% de acertos.</li>
    </ul>
    <h2>Critérios educacionais atuais</h2>
    <p>Considera-se que você cumpriu a trilha, para fins de acompanhamento pessoal, quando concluir a leitura de todas as aulas, for aprovado(a) nas ${ctx.stats.modules} avaliações de módulo e na avaliação final.</p>
    <h2>Previsão</h2>
    <p>Quando disponível, a certificação de conclusão deste curso será emitida pela <strong>${esc(cfg.institution.name)}</strong>. Para o curso de Bioinformática, a previsão é de certificado <strong>gratuito</strong>. A emissão ainda não está disponível e não há data definida.</p>
    <h2>Por que o progresso local não basta para um certificado</h2>
    <p>Dados salvos no navegador podem ser alterados pelo próprio usuário e não podem ser verificados por terceiros. Por isso, um certificado confiável exige validação em servidor, identificação do estudante e um endereço público de verificação. Essas decisões serão tomadas em uma versão futura.</p>
  </div>
  <div class="panel mt-6" data-eligibility><h2>Sua situação neste dispositivo</h2><p class="muted mb-0">Carregando…</p></div>
</div>`;
}

export function privacyPage(ctx, root) {
  const i = ctx.cfg.institution;
  return `${pageHero('Política de Privacidade', 'Como o Portal Bioinformática trata informações. Versão de 13/12/2026.', root, [{ label: 'Início', href: 'index.html' }, { label: 'Privacidade', href: 'privacidade/index.html' }])}
<div class="container container--narrow section"><div class="prose">
  <h2>Resumo</h2>
  <ul>
    <li>O portal <strong>não exige cadastro</strong> e não possui formulários que enviem dados pessoais.</li>
    <li><strong>Não utilizamos</strong> cookies de rastreamento, anúncios, pixels ou serviços de análise de terceiros.</li>
    <li>Seu progresso de estudo fica <strong>somente no seu navegador</strong> (LocalStorage) e não é transmitido para nós.</li>
  </ul>
  <h2>Dados armazenados no seu dispositivo</h2>
  <p>Para o funcionamento de “Meu aprendizado”, o navegador guarda localmente: aulas concluídas, última aula acessada, resultados de exercícios e avaliações, favoritos, histórico de estudo e a preferência de tema (claro/escuro). Esses dados não identificam você e podem ser apagados a qualquer momento em “Meu aprendizado” → “Reiniciar progresso” ou nas configurações do navegador.</p>
  <h2>Ferramentas do laboratório</h2>
  <p>As sequências inseridas no Laboratório são processadas apenas no seu navegador e não são armazenadas nem enviadas. Mesmo assim, não insira dados genéticos pessoais ou clínicos.</p>
  <h2>Hospedagem</h2>
  <p>O portal é hospedado no GitHub Pages. Como qualquer servidor web, o provedor de hospedagem pode registrar dados técnicos de acesso (como endereço IP) para segurança e operação, conforme a política de privacidade do próprio GitHub.</p>
  <h2>Links externos</h2>
  <p>Links para bancos de dados, ferramentas e redes sociais levam a sites de terceiros, com políticas próprias. Esses links são identificados com um ícone de site externo.</p>
  <h2>Seus direitos (LGPD)</h2>
  <p>Como não coletamos dados pessoais em servidores, não há registros a corrigir ou excluir de nossa parte. Dúvidas sobre esta política podem ser enviadas para <a href="mailto:${esc(i.email)}">${esc(i.email)}</a>.</p>
  <h2>Responsável</h2>
  <p>${esc(i.name)}${i.cnpj ? ` — CNPJ ${esc(i.cnpj)}` : ''} — ${esc(i.address)}.</p>
</div></div>`;
}

export function termsPage(ctx, root) {
  const i = ctx.cfg.institution;
  return `${pageHero('Termos de Uso', 'Condições para uso do Portal Bioinformática. Versão de 13/12/2026.', root, [{ label: 'Início', href: 'index.html' }, { label: 'Termos', href: 'termos/index.html' }])}
<div class="container container--narrow section"><div class="prose">
  <h2>1. Finalidade educacional</h2>
  <p>O Portal Bioinformática oferece conteúdo e ferramentas com finalidade exclusivamente educacional. O material não constitui aconselhamento médico, diagnóstico, laudo, nem substitui a formação acadêmica ou a orientação de profissionais habilitados.</p>
  <h2>2. Ferramentas interativas</h2>
  <p>As ferramentas do Laboratório são simplificadas e destinadas ao aprendizado. Seus resultados não devem ser utilizados em decisões clínicas, diagnósticas ou regulatórias. Não insira dados genéticos pessoais ou clínicos.</p>
  <h2>3. Progresso e avaliações</h2>
  <p>O progresso, as notas e as aprovações são registrados apenas no navegador do usuário, sem verificação por terceiros. Aprovações têm caráter educacional e não equivalem a certificação, diploma ou reconhecimento oficial.</p>
  <h2>4. Conteúdo e referências</h2>
  <p>Buscamos precisão científica e citamos fontes em cada aula. Ainda assim, o conhecimento científico evolui; recomenda-se consultar as referências originais. Correções podem ser sugeridas pelos canais de contato.</p>
  <h2>5. Propriedade intelectual</h2>
  <p>Os textos, ilustrações e o código do portal são de responsabilidade da ${esc(i.name)}, salvo indicação em contrário. Marcas e nomes de ferramentas citadas pertencem a seus respectivos titulares; sua menção não implica vínculo ou endosso.</p>
  <h2>6. Links externos</h2>
  <p>Não nos responsabilizamos pelo conteúdo, disponibilidade, custos ou condições de uso de sites de terceiros.</p>
  <h2>7. Responsável e contato</h2>
  <p>${esc(i.name)}${i.cnpj ? ` — CNPJ ${esc(i.cnpj)}` : ''} — <a href="mailto:${esc(i.email)}">${esc(i.email)}</a>.</p>
</div></div>`;
}

export function searchPage(ctx, root) {
  return `${pageHero('Busca', 'Encontre aulas, módulos, termos do glossário, ferramentas e artigos.', root, [{ label: 'Início', href: 'index.html' }, { label: 'Busca', href: 'busca/index.html' }])}
<div class="container container--narrow section">
  <form class="search-box mb-5" role="search" action="${root}busca/index.html" method="get" data-search-form>
    <label class="visually-hidden" for="busca-q">Termo de busca</label>${icon('search')}<input class="input" id="busca-q" name="q" type="search" placeholder="Ex.: FASTQ, variante, RNA-Seq…" maxlength="80" autofocus>
  </form>
  <p class="result-count" data-result-count role="status" aria-live="polite"></p>
  <ol class="lesson-list" data-search-results></ol>
  <noscript><p class="alert alert--warning">A busca requer JavaScript. Navegue pelo <a href="${root}curso/index.html">curso</a> ou pelo <a href="${root}glossario/index.html">glossário</a>.</p></noscript>
</div>`;
}

export function notFound(ctx, root) {
  return `<div class="container container--narrow section text-center">
  ${miniHelix('icon--xl')}
  <h1>Página não encontrada</h1>
  <p class="lead">O endereço pode ter mudado com a nova versão do portal.</p>
  <p><a class="btn btn--primary" href="${root}index.html">Ir para o início</a> <a class="btn" href="${root}curso/index.html">Ver o curso</a> <a class="btn" href="${root}busca/index.html">Buscar</a></p>
</div>`;
}

/* ============================== BUSCA (índice) ============================== */
export function searchIndex(ctx) {
  const items = [];
  for (const m of ctx.modules) {
    items.push({ k: 'Módulo', t: `Módulo ${pad(m.number)} — ${m.title}`, u: m.url, d: m.summary, x: m.objectives.join(' ') });
    for (const l of m.lessons) {
      items.push({ k: 'Aula', t: l.title, u: l.url, d: truncate(l.summary, 180), x: truncate(l.keyConcepts.join(' ') + ' ' + stripTags(l.content), 4000) });
    }
  }
  for (const t of ctx.glossary.terms) items.push({ k: 'Glossário', t: t.term, u: `glossario/index.html#${t.id}`, d: truncate(t.definition, 180), x: (t.aka || []).join(' ') });
  for (const t of ctx.toolsData.tools) items.push({ k: 'Ferramenta', t: t.name, u: 'ferramentas/index.html', d: truncate(t.description, 180), x: t.purpose });
  for (const p of ctx.posts) items.push({ k: 'Artigo', t: p.title, u: `blog/artigos/${p.id}.html`, d: p.subtitle || '', x: (p.tags || []).join(' ') + ' ' + truncate(stripTags(p.contentHtml), 1500) });
  for (const [t, u, d] of [['Laboratório prático', 'laboratorio/index.html', 'Contador de nucleotídeos, conteúdo GC, complemento reverso, DNA para RNA, FASTA e FASTQ.'], ['Meu aprendizado', 'aprendizado/index.html', 'Progresso, avaliações, exportação e importação.'], ['Biblioteca educacional', 'biblioteca/index.html', 'Mapas mentais, resumos, referências e bases de conhecimento.'], ['Certificação (futura)', 'certificacao/index.html', 'O que está previsto para certificados.']]) items.push({ k: 'Página', t, u, d, x: '' });
  return items;
}

/* ============================== LEGADO ============================== */
export function legacyRedirect(ctx, { to, root, canonical, neutral }) {
  const target = root + to;
  const body = neutral
    ? `<h1>Curso de Bioinformática</h1><p>Esta página foi substituída. O Portal Bioinformática agora oferece um curso próprio, estruturado em ${ctx.stats.modules} módulos e ${ctx.stats.levels} níveis, com exercícios, avaliações e acompanhamento de progresso.</p>`
    : `<h1>Este conteúdo mudou de endereço</h1><p>O material desta página foi revisado e incorporado ao novo curso do Portal Bioinformática.</p>`;
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Redirecionando · ${esc(ctx.cfg.site.name)}</title>
<meta name="robots" content="noindex, follow">
<link rel="canonical" href="${esc(canonical)}">
<meta http-equiv="refresh" content="0; url=${esc(target)}">
<link rel="stylesheet" href="${root}assets/css/main.css?v=${ctx.cfg.site.version}">
</head>
<body>
<main class="container container--narrow section">
${body}
<p><a class="btn btn--primary" href="${esc(target)}">Continuar para a nova página</a></p>
</main>
</body>
</html>
`;
}
