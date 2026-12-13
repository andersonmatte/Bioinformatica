/** Laboratório: ferramentas educacionais executadas localmente no navegador. */
import { $, $$, h, svgIcon, copyText, toast } from '../lib/dom.js';
import {
  MAX_INPUT_CHARS, cleanSequence, countNucleotides, gcContent, reverseComplement, transcribe,
  parseFasta, parseFastq, phredToErrorProbability, wrapSequence, detectType
} from '../lib/bio.js';

const fmtPct = x => `${(x * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;
const fmtInt = n => n.toLocaleString('pt-BR');
const TYPE_LABEL = { dna: 'DNA', rna: 'RNA', protein: 'Proteína', unknown: 'Indeterminado' };

class InputError extends Error {}

/** Aceita sequência simples ou FASTA; retorna [{ id, seq }]. */
function readSequences(text) {
  const src = String(text).trim();
  if (!src) throw new InputError('Informe uma sequência.');
  if (src.length > MAX_INPUT_CHARS) throw new InputError(`Entrada maior que ${fmtInt(MAX_INPUT_CHARS)} caracteres.`);
  if (src.startsWith('>')) {
    const res = parseFasta(src);
    if (!res.records.length) throw new InputError(res.errors[0]?.message || 'FASTA inválido.');
    return res.records.filter(r => r.sequence.length).map(r => ({ id: r.id || '(sem identificador)', seq: r.sequence }));
  }
  const { seq, invalid } = cleanSequence(src);
  if (invalid.length) throw new InputError(`Caracteres inválidos para nucleotídeos: ${[...new Set(invalid.map(i => i.char))].slice(0, 8).join(' ')} (primeira ocorrência na posição ${invalid[0].position}).`);
  if (!seq.length) throw new InputError('Nenhuma base encontrada.');
  return [{ id: 'sequência', seq }];
}

function kv(pairs) {
  return h('dl', { class: 'lab-kv' }, pairs.map(([k, v]) => h('div', {}, h('dt', { text: k }), h('dd', { text: v }))));
}

function bars(counts) {
  const total = counts.length || 1;
  return h('div', { class: 'bars', role: 'img', 'aria-label': 'Composição de bases' }, ['A', 'C', 'G', 'T', 'U', 'N'].filter(b => counts[b] > 0).map(b => {
    const fill = h('span', { class: 'bar-fill', dataset: { base: b } });
    fill.style.width = `${(counts[b] / total) * 100}%`;
    return h('div', { class: 'bar-row' }, h('span', { class: `nt-${b}`, text: b }), h('span', { class: 'bar-track' }, fill), h('span', { text: fmtPct(counts[b] / total) }));
  }));
}

function seqBlock(seq, label) {
  const pre = h('pre', { class: 'fasta-seq', tabindex: '0', 'aria-label': label, text: wrapSequence(seq, 60) });
  const copy = h('button', { class: 'btn btn--sm', type: 'button', text: 'Copiar resultado', onclick: async () => toast(await copyText(seq) ? 'Sequência copiada.' : 'Não foi possível copiar.') });
  return [pre, h('div', { class: 'btn-row mt-2' }, copy)];
}

const TOOLS = {
  contador(text) {
    const records = readSequences(text);
    const seq = records.map(r => r.seq).join('');
    const c = countNucleotides(seq);
    const gc = gcContent(seq);
    return [
      records.length > 1 ? h('p', { class: 'small muted', text: `${records.length} registros FASTA somados.` }) : null,
      kv([['Comprimento', fmtInt(c.length)], ['A', fmtInt(c.A)], ['C', fmtInt(c.C)], ['G', fmtInt(c.G)], ['T', fmtInt(c.T)], ['U', fmtInt(c.U)], ['N', fmtInt(c.N)], ['Outros IUPAC', fmtInt(c.ambiguous)], ['GC', gc === null ? '—' : fmtPct(gc)]]),
      bars(c)
    ];
  },
  gc(text) {
    const records = readSequences(text);
    return [h('div', { class: 'table-wrap', tabindex: '0' }, h('table', {},
      h('caption', { class: 'visually-hidden', text: 'Conteúdo GC por sequência' }),
      h('thead', {}, h('tr', {}, ['Sequência', 'Comprimento', 'G + C', 'Bases definidas', 'Conteúdo GC'].map(t => h('th', { scope: 'col', text: t })))),
      h('tbody', {}, records.map(r => {
        const c = countNucleotides(r.seq);
        const gc = gcContent(r.seq);
        return h('tr', {}, h('td', { text: r.id }), h('td', { text: fmtInt(c.length) }), h('td', { text: fmtInt(c.G + c.C) }), h('td', { text: fmtInt(c.A + c.C + c.G + c.T + c.U) }), h('td', { text: gc === null ? '— (sem bases definidas)' : fmtPct(gc) }));
      })))),
    h('p', { class: 'small muted mb-0', text: 'GC = (G + C) ÷ (A + C + G + T/U). Bases ambíguas não entram no cálculo.' })];
  },
  'complemento-reverso'(text) {
    const records = readSequences(text);
    return records.flatMap(r => {
      const rc = reverseComplement(r.seq);
      return [h('p', { class: 'small mb-0', text: `${r.id} — ${fmtInt(rc.length)} bases (5′→3′)` }), ...seqBlock(rc, `Complemento reverso de ${r.id}`)];
    });
  },
  transcricao(text, form) {
    const template = form.elements.template && form.elements.template.checked;
    const records = readSequences(text);
    return records.flatMap(r => {
      if (detectType(r.seq) === 'rna') throw new InputError('A sequência já parece RNA (contém U e não contém T).');
      const rna = transcribe(r.seq, { templateStrand: template });
      return [h('p', { class: 'small mb-0', text: `${r.id} — mRNA (5′→3′), ${template ? 'a partir da fita molde' : 'a partir da fita codificadora'}` }), ...seqBlock(rna, `RNA de ${r.id}`)];
    });
  },
  fasta(text) {
    const src = String(text);
    if (!src.trim()) throw new InputError('Cole o conteúdo de um arquivo FASTA.');
    const res = parseFasta(src);
    const out = [];
    out.push(res.errors.length
      ? h('div', { class: 'alert alert--danger' }, svgIcon('alert'), h('div', {}, h('p', { text: `${res.errors.length} problema(s) encontrado(s):` }), h('ul', { class: 'mb-0' }, res.errors.slice(0, 30).map(e => h('li', { text: e.line ? `Linha ${e.line}: ${e.message}` : e.message })))))
      : h('div', { class: 'alert alert--success' }, svgIcon('check'), h('div', {}, h('p', { text: `FASTA válido: ${res.records.length} registro(s).` }))));
    if (res.warnings.length) out.push(h('div', { class: 'alert alert--warning' }, svgIcon('info'), h('div', {}, h('ul', { class: 'mb-0' }, res.warnings.slice(0, 20).map(w => h('li', { text: w.line ? `Linha ${w.line}: ${w.message}` : w.message }))))));
    for (const r of res.records.slice(0, 50)) {
      out.push(h('article', { class: 'fasta-record' },
        h('header', {}, h('span', { text: `>${r.header || '(cabeçalho vazio)'}` }), h('span', { class: 'small muted', text: `${fmtInt(r.length)} ${r.type === 'protein' ? 'aa' : 'nt'} · ${TYPE_LABEL[r.type]}${r.gc !== null && r.gc !== undefined ? ` · GC ${fmtPct(r.gc)}` : ''}` })),
        h('pre', { class: 'fasta-seq', tabindex: '0', text: r.sequence ? wrapSequence(r.sequence.slice(0, 3000), 60) + (r.sequence.length > 3000 ? '\n…' : '') : '(sem sequência)' })));
    }
    if (res.records.length > 50) out.push(h('p', { class: 'small muted', text: `Exibindo 50 de ${res.records.length} registros.` }));
    return out;
  },
  fastq(text) {
    const src = String(text).trim();
    if (!src) throw new InputError('Cole registros FASTQ (4 linhas por leitura).');
    if (src.length > MAX_INPUT_CHARS) throw new InputError(`Entrada maior que ${fmtInt(MAX_INPUT_CHARS)} caracteres.`);
    const res = parseFastq(src);
    const out = [];
    if (res.errors.length) out.push(h('div', { class: 'alert alert--danger' }, svgIcon('alert'), h('div', {}, h('ul', { class: 'mb-0' }, res.errors.slice(0, 20).map(e => h('li', { text: `Linha ${e.line}: ${e.message}` }))))));
    for (const r of res.records.slice(0, 30)) {
      const low = r.scores.filter(q => q < 20).length;
      const seqLine = h('p', { class: 'fasta-seq', 'aria-label': `Sequência de ${r.id}; bases com qualidade abaixo de 20 marcadas` });
      [...r.sequence].forEach((b, i) => {
        const q = r.scores[i];
        seqLine.append(q < 20 ? h('mark', { title: `Posição ${i + 1}: Q${q}`, text: b }) : document.createTextNode(b));
      });
      out.push(h('article', { class: 'fasta-record' },
        h('header', {}, h('span', { text: `@${r.id}` }), h('span', { class: 'small muted', text: `${r.sequence.length} bases` })),
        kv([['Qualidade média', `Q${r.meanQuality.toFixed(1)}`], ['Qualidade mínima', `Q${r.minQuality}`], ['Bases com Q < 20', `${low} (${fmtPct(low / r.scores.length)})`], ['Erro esperado (média)', fmtPct(r.scores.reduce((a, q) => a + phredToErrorProbability(q), 0) / r.scores.length)]]),
        seqLine,
        h('p', { class: 'small muted mb-0', text: `Escores por posição: ${r.scores.join(' ')}` })));
    }
    if (!res.records.length && !res.errors.length) throw new InputError('Nenhum registro FASTQ encontrado.');
    return out;
  }
};

export function init() {
  for (const section of $$('[data-lab-tool]')) {
    const id = section.dataset.labTool;
    const form = $('form[data-lab-form]', section);
    const output = $('[data-output]', section);
    const textarea = form.elements.input;
    const run = TOOLS[id];
    if (!run) continue;
    form.addEventListener('submit', e => {
      e.preventDefault();
      output.replaceChildren();
      textarea.removeAttribute('aria-invalid');
      try {
        output.append(...run(textarea.value, form).filter(Boolean));
      } catch (err) {
        textarea.setAttribute('aria-invalid', 'true');
        const message = err instanceof InputError || err instanceof RangeError || err instanceof Error ? err.message : 'Entrada inválida.';
        output.append(h('div', { class: 'alert alert--danger', role: 'alert' }, svgIcon('alert'), h('div', {}, h('p', { text: message }))));
      }
    });
    form.addEventListener('reset', () => { output.replaceChildren(); textarea.removeAttribute('aria-invalid'); });
    const ex = $('[data-example]', section);
    if (ex) ex.addEventListener('click', () => { textarea.value = ex.dataset.example; textarea.focus(); });
  }
}
