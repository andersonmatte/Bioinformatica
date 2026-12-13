// Vetores de ataque usados nos testes de regressão do sanitizador (tests/unit/sanitize.test.mjs e tests/e2e/security.mjs).
// Todos tentam executar `window.__pwn = 1` (ou registrar uma chamada em window.__pwn) por um caminho diferente.
const P = 'window.__pwn=1';

export const PAYLOADS = [
  // Elementos ativos
  ['script', `<script>${P}</script>`],
  ['script em maiúsculas', `<SCRIPT>${P}</SCRIPT>`],
  ['script aninhado quebrado', `<scr<script>ipt>${P}</script>`],
  ['svg onload', `<svg onload="${P}"></svg>`],
  ['svg script', `<svg><script>${P}</script></svg>`],
  ['svg animate', `<svg><animate onbegin="${P}" attributeName="x" dur="1s"></animate></svg>`],
  ['iframe javascript', `<iframe src="javascript:parent.__pwn=1"></iframe>`],
  ['iframe srcdoc', `<iframe srcdoc="<script>parent.__pwn=1</script>"></iframe>`],
  ['object data', `<object data="javascript:${P}"></object>`],
  ['embed src', `<embed src="javascript:${P}">`],
  ['form formaction', `<form><button formaction="javascript:${P}">b</button></form>`],
  ['input autofocus', `<input autofocus onfocus="${P}">`],
  ['template', `<template><img src="x" onerror="${P}"></template>`],
  ['textarea rcdata', `<textarea><img src="x" onerror="${P}"></textarea>`],
  ['title rcdata', `<title><img src="x" onerror="${P}"></title>`],
  ['style import', `<style>@import 'javascript:${P}';</style>`],
  ['meta refresh', `<meta http-equiv="refresh" content="0;url=javascript:${P}">`],
  ['base href', `<base href="javascript:/">`],
  ['isindex', `<isindex type="image" src="1" onerror="${P}">`],
  // Atributos de evento e sintaxe malformada
  ['img onerror', `<img src="x" onerror="${P}">`],
  ['img barra como separador', `<img/src=x/onerror=${P}>`],
  ['img quebra de linha antes do =', `<img src=x onerror\n=${P}>`],
  ['atributo sem aspas e tab', `<img\tsrc=x\tonerror=${P}>`],
  ['handler com entidade', `<img src=x onerror="&#119;indow.__pwn=1">`],
  ['a onmouseover', `<a href="x" onmouseover="${P}">hover</a>`],
  ['details ontoggle', `<details open ontoggle="${P}"><summary>s</summary></details>`],
  ['tag sem fechamento até o fim', `<img src=x onerror=${P}//`],
  ['aspas não fechadas', `<a href="x title='y' onmouseover=${P}>t</a>`],
  ['comentário abrupto', `<!--><img src=x onerror=${P}>-->`],
  ['comentário com --!>', `<!-- x --!><img src=x onerror=${P}>`],
  ['atributo que fecha a tag', `<p title="</p><img src=x onerror=${P}>">t</p>`],
  ['style com url', `<div style="background:url(javascript:${P})">d</div>`],
  // mXSS
  ['mXSS noscript', `<noscript><p title="</noscript><img src=x onerror=${P}>"></noscript>`],
  ['mXSS math/style', `<math><mtext><table><mglyph><style><img src=x onerror=${P}>`],
  ['mXSS svg/p', `<svg></p><style><a id="</style><img src=1 onerror=${P}>">`],
  // URLs
  ['href javascript', `<a id="u1" href="javascript:${P}">u1</a>`],
  ['href maiúsculas', `<a id="u2" href="JaVaScRiPt:${P}">u2</a>`],
  ['href entidade &#x09; (tab)', `<a id="u3" href="jav&#x09;ascript:${P}">u3</a>`],
  ['href entidade decimal', `<a id="u4" href="&#106;avascript:${P}">u4</a>`],
  ['href entidade sem ponto e vírgula', `<a id="u5" href="&#106avascript:${P}">u5</a>`],
  ['href entidades com zeros', `<a id="u6" href="&#0000106&#0000097vascript:${P}">u6</a>`],
  ['href &colon;', `<a id="u7" href="javascript&colon;${P}">u7</a>`],
  ['href espaço e LF no início', `<a id="u8" href=" &#x0A;javascript:${P}">u8</a>`],
  ['href caractere nulo', `<a id="u9" href="java\u0000script:${P}">u9</a>`],
  ['href entidade no meio', `<a id="u10" href="javas&#99;ript:${P}">u10</a>`],
  ['href data:text/html', `<a id="u11" href="data:text/html,<script>${P}</script>">u11</a>`],
  ['href vbscript', `<a id="u12" href="vbscript:msgbox(1)">u12</a>`],
  ['href com CR/LF internos', `<a id="u13" href="java\r\nscript:${P}">u13</a>`],
  ['img src data:svg', `<img src="data:image/svg+xml,<svg onload='${P}'>">`],
  ['srcset javascript', `<img src="a.png" srcset="javascript:${P} 1x">`],
  ['srcset segundo candidato', `<img src="a.png" srcset="b.png 1x, javascript:${P} 2x">`],
  // Colisão de identificadores reservados pela aplicação
  ['id page-data', `<p id="page-data">{"x":1}</p>`],
  ['id PortalBioNative', `<p id="PortalBioNative">x</p>`],
  ['form name PortalBioNative', `<form name="PortalBioNative"><input name="getItem"></form>`],
  ['id conteudo', `<div id="conteudo">x</div>`]
];

/** Conteúdo legítimo que deve sobreviver à sanitização. */
export const LEGIT = [
  ['parágrafo e ênfase', '<p>Texto <strong>forte</strong> e <em>ênfase</em> &amp; mais.</p>', /<p>Texto <strong>forte<\/strong> e <em>ênfase<\/em> &amp; mais\.<\/p>/],
  ['link externo', '<a href="https://www.ncbi.nlm.nih.gov/" target="_blank" rel="noopener">NCBI</a>', /<a href="https:\/\/www\.ncbi\.nlm\.nih\.gov\/" target="_blank" rel="noopener noreferrer">NCBI<\/a>/],
  ['link relativo', '<a href="../artigos/x.html">x</a>', /<a href="\.\.\/artigos\/x\.html">x<\/a>/],
  ['código com entidades', '<pre class="ql-syntax" spellcheck="false">if (a &lt; b) { x &gt; 0 }</pre>', /<pre class="ql-syntax" spellcheck="false">if \(a &lt; b\) \{ x &gt; 0 \}<\/pre>/],
  ['imagem', '<img src="../uploads/a.webp" alt="Figura" width="800" height="400">', /<img src="\.\.\/uploads\/a\.webp" alt="Figura" width="800" height="400" loading="lazy" decoding="async">/],
  ['âncora interna', '<h2 id="intro">Intro</h2><a href="#intro">ir</a>', /<h2 id="post-intro">Intro<\/h2><a href="#post-intro">ir<\/a>/],
  ['h1 vira h2', '<h1>Título</h1>', /^<h2>Título<\/h2>$/],
  ['lista', '<ul><li>a</li><li>b</li></ul>', /<ul><li>a<\/li><li>b<\/li><\/ul>/],
  ['srcset válido', '<img src="a.png" srcset="a.png 1x, b.png 2x" alt="">', /srcset="a\.png 1x, b\.png 2x"/]
];
