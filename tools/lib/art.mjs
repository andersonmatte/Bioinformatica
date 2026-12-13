// Ilustrações científicas originais geradas por código (SVG). Licença: a mesma do projeto.

const r = n => Math.round(n * 10) / 10;

/** Hélice dupla vertical com pares de bases coloridos. */
function helix({ cx, top, bottom, amp, period, cls = 'helix-strand' }) {
  const step = 4;
  let s1 = '', s2 = '';
  for (let y = top; y <= bottom; y += step) {
    const t = ((y - top) / period) * Math.PI * 2;
    const x1 = cx + amp * Math.sin(t);
    const x2 = cx - amp * Math.sin(t);
    s1 += `${y === top ? 'M' : 'L'}${r(x1)} ${y}`;
    s2 += `${y === top ? 'M' : 'L'}${r(x2)} ${y}`;
  }
  const pairs = ['AT', 'CG', 'GC', 'TA', 'CG', 'AT', 'GC', 'GC', 'TA', 'AT', 'CG', 'TA', 'GC', 'AT', 'CG', 'TA', 'GC', 'AT'];
  let rungs = '';
  let i = 0;
  for (let y = top + 10; y < bottom - 4; y += 19) {
    const t = ((y - top) / period) * Math.PI * 2;
    const x1 = cx + amp * Math.sin(t);
    const x2 = cx - amp * Math.sin(t);
    const depth = Math.cos(t);
    const pair = pairs[i++ % pairs.length];
    const color = pair === 'AT' || pair === 'TA' ? '#2DD4BF' : '#60A5FA';
    const op = r(0.45 + 0.45 * Math.abs(depth));
    rungs += `<line x1="${r(x1)}" y1="${y}" x2="${r(x2)}" y2="${y}" stroke="${color}" stroke-width="3" stroke-linecap="round" opacity="${op}"/>`;
    rungs += `<circle cx="${r(x1)}" cy="${y}" r="3.2" fill="${color}" opacity="${op}"/><circle cx="${r(x2)}" cy="${y}" r="3.2" fill="${color}" opacity="${op}"/>`;
  }
  return `<g class="${cls}">${rungs}<path d="${s1}" fill="none" stroke="#5EEAD4" stroke-width="3.2" stroke-linecap="round"/><path d="${s2}" fill="none" stroke="#93C5FD" stroke-width="3.2" stroke-linecap="round"/></g>`;
}

/** Trilha de leituras alinhadas com variantes destacadas (inspirada em visualizadores genômicos). */
function readsTrack(x, y, w) {
  const seq = 'ATGGCGTACGTTAGCCATCGGA';
  const cw = (w - 24) / seq.length;
  let txt = '';
  [...seq].forEach((b, i) => {
    const color = { A: '#5EEAD4', T: '#FCA5A5', G: '#FCD34D', C: '#93C5FD' }[b];
    txt += `<text x="${r(x + 12 + i * cw + cw / 2)}" y="${y + 30}" fill="${color}" font-size="12" font-family="ui-monospace, Consolas, monospace" text-anchor="middle">${b}</text>`;
  });
  const reads = [
    [0, 13], [3, 17], [6, 22], [1, 9], [9, 20], [4, 14], [12, 22], [7, 18]
  ];
  let bars = '';
  reads.forEach(([s, e], k) => {
    const yy = y + 44 + k * 11;
    bars += `<rect x="${r(x + 12 + s * cw)}" y="${yy}" width="${r((e - s) * cw)}" height="7" rx="3.5" fill="#334155"/>`;
    if (s <= 10 && e > 10) bars += `<rect x="${r(x + 12 + 10 * cw + 1)}" y="${yy}" width="${r(cw - 2)}" height="7" rx="1.5" fill="#F59E0B"/>`;
  });
  // cobertura
  let cov = '';
  for (let i = 0; i < seq.length; i++) {
    const depth = reads.filter(([s, e]) => i >= s && i < e).length;
    const h = depth * 5;
    cov += `<rect x="${r(x + 12 + i * cw + 1)}" y="${r(y + 160 - h)}" width="${r(cw - 2)}" height="${h}" rx="1" fill="${i === 10 ? '#F59E0B' : '#0D9488'}" opacity="${i === 10 ? 1 : 0.8}"/>`;
  }
  return `<g>
<rect x="${x}" y="${y}" width="${w}" height="178" rx="14" fill="#111C33" stroke="#22314F"/>
<circle cx="${x + 16}" cy="${y + 12}" r="3" fill="#475569"/><circle cx="${x + 26}" cy="${y + 12}" r="3" fill="#475569"/><circle cx="${x + 36}" cy="${y + 12}" r="3" fill="#475569"/>
<text x="${x + w - 12}" y="${y + 15}" fill="#64748B" font-size="10" font-family="ui-monospace, Consolas, monospace" text-anchor="end">chr7:117.559.590</text>
${txt}${bars}${cov}
<line x1="${x + 12}" y1="${y + 161}" x2="${x + w - 12}" y2="${y + 161}" stroke="#334155"/>
</g>`;
}

/** Pequeno gráfico de dispersão (ex.: PCA/expressão). */
function scatter(x, y, w, h) {
  const pts = [
    [.18, .3, 0], [.22, .42, 0], [.3, .35, 0], [.26, .22, 0], [.15, .45, 0], [.33, .27, 0],
    [.68, .7, 1], [.74, .62, 1], [.62, .78, 1], [.8, .74, 1], [.7, .84, 1], [.77, .55, 1],
    [.5, .5, 2], [.55, .42, 2], [.45, .58, 2]
  ];
  const colors = ['#2DD4BF', '#60A5FA', '#C4B5FD'];
  const dots = pts.map(([px, py, g]) => `<circle cx="${r(x + 14 + px * (w - 28))}" cy="${r(y + 14 + (1 - py) * (h - 28))}" r="4.2" fill="${colors[g]}" opacity=".9"/>`).join('');
  return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="#111C33" stroke="#22314F"/>
<line x1="${x + 14}" y1="${y + h - 14}" x2="${x + w - 14}" y2="${y + h - 14}" stroke="#334155"/><line x1="${x + 14}" y1="${y + 14}" x2="${x + 14}" y2="${y + h - 14}" stroke="#334155"/>${dots}</g>`;
}

/** Fita de proteína estilizada (hélice alfa + folha beta). */
function ribbon(x, y) {
  let d = `M${x} ${y}`;
  for (let i = 0; i < 5; i++) d += ` c 8 -18, 22 -18, 22 0 s -14 18, 0 18`;
  return `<g><path d="${d}" transform="translate(0 -9)" fill="none" stroke="#C4B5FD" stroke-width="4" stroke-linecap="round"/>
<path d="M${x + 112} ${y} l 46 0 l 0 -7 l 16 14 l -16 14 l 0 -7 l -46 0 z" fill="#A78BFA" opacity=".85"/></g>`;
}

export function heroArt() {
  return `<svg viewBox="0 0 520 440" role="img" aria-labelledby="hero-art-title hero-art-desc">
<title id="hero-art-title">Composição científica ilustrativa</title>
<desc id="hero-art-desc">Hélice dupla de DNA ao lado de uma trilha de leituras de sequenciamento alinhadas com uma variante destacada, um gráfico de dispersão de amostras e a representação de uma proteína.</desc>
${readsTrack(150, 24, 350)}
${scatter(150, 220, 170, 150)}
<g><rect x="332" y="220" width="168" height="150" rx="14" fill="#111C33" stroke="#22314F"/>${ribbon(350, 268)}
<text x="350" y="345" fill="#94A3B8" font-size="11" font-family="ui-monospace, Consolas, monospace">MKTAYIAKQRQISFVK</text></g>
${helix({ cx: 72, top: 20, bottom: 420, amp: 42, period: 190 })}
</svg>`;
}

/** Ilustração compacta usada no topo de páginas internas. */
export function miniHelix(cls = '') {
  return `<svg class="${cls}" viewBox="0 0 160 60" aria-hidden="true" focusable="false">${(() => {
    let s1 = '', s2 = '', rungs = '';
    for (let x = 0; x <= 160; x += 4) {
      const t = (x / 80) * Math.PI * 2;
      s1 += `${x ? 'L' : 'M'}${x} ${r(30 + 20 * Math.sin(t))}`;
      s2 += `${x ? 'L' : 'M'}${x} ${r(30 - 20 * Math.sin(t))}`;
      if (x % 12 === 6) rungs += `<line x1="${x}" y1="${r(30 + 20 * Math.sin(t))}" x2="${x}" y2="${r(30 - 20 * Math.sin(t))}" stroke="currentColor" stroke-opacity=".35" stroke-width="2"/>`;
    }
    return `${rungs}<path d="${s1}" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="${s2}" fill="none" stroke="currentColor" stroke-opacity=".6" stroke-width="2.5"/>`;
  })()}</svg>`;
}
