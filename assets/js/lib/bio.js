/**
 * Funções bioinformáticas puras (sem DOM) usadas pelo Laboratório.
 * Testadas em tests/unit/bio.test.mjs com valores conhecidos.
 * Finalidade exclusivamente educacional.
 */

export const MAX_INPUT_CHARS = 1_000_000;

const DNA_COMPLEMENT = {
  A: 'T', T: 'A', U: 'A', G: 'C', C: 'G',
  R: 'Y', Y: 'R', S: 'S', W: 'W', K: 'M', M: 'K',
  B: 'V', V: 'B', D: 'H', H: 'D', N: 'N', '-': '-'
};

const IUPAC_NUCLEOTIDES = new Set('ACGTURYSWKMBDHVN-'.split(''));
const AMINO_ACIDS = new Set('ACDEFGHIKLMNPQRSTVWYBZXJUO*-'.split(''));

/**
 * Normaliza uma sequência: remove espaços, quebras de linha e números
 * (comuns em sequências copiadas de bancos como o GenBank) e converte para maiúsculas.
 * Retorna também os caracteres inválidos encontrados (posição 1-based na sequência limpa).
 */
export function cleanSequence(input, { alphabet = 'nucleotide' } = {}) {
  const raw = String(input ?? '');
  if (raw.length > MAX_INPUT_CHARS) {
    throw new RangeError(`Entrada maior que ${MAX_INPUT_CHARS.toLocaleString('pt-BR')} caracteres.`);
  }
  const seq = raw.replace(/[\s\d]+/g, '').toUpperCase();
  const valid = alphabet === 'protein' ? AMINO_ACIDS : IUPAC_NUCLEOTIDES;
  const invalid = [];
  for (let i = 0; i < seq.length; i++) {
    if (!valid.has(seq[i])) {
      invalid.push({ position: i + 1, char: seq[i] });
      if (invalid.length >= 50) break;
    }
  }
  return { seq, invalid };
}

/** Conta A, C, G, T, U, N, outros códigos IUPAC e gaps. */
export function countNucleotides(seq) {
  const counts = { A: 0, C: 0, G: 0, T: 0, U: 0, N: 0, ambiguous: 0, gap: 0, other: 0, length: 0 };
  for (const ch of String(seq).toUpperCase()) {
    if (ch === 'A' || ch === 'C' || ch === 'G' || ch === 'T' || ch === 'U' || ch === 'N') counts[ch]++;
    else if (ch === '-') counts.gap++;
    else if ('RYSWKMBDHV'.includes(ch)) counts.ambiguous++;
    else counts.other++;
  }
  counts.length = counts.A + counts.C + counts.G + counts.T + counts.U + counts.N + counts.ambiguous + counts.other;
  return counts;
}

/**
 * Conteúdo GC = (G + C) / (A + C + G + T + U).
 * Bases ambíguas (N, R, Y...) e gaps são excluídos do denominador.
 * Retorna null quando não há bases definidas.
 */
export function gcContent(seq) {
  const c = countNucleotides(seq);
  const defined = c.A + c.C + c.G + c.T + c.U;
  if (defined === 0) return null;
  return (c.G + c.C) / defined;
}

/** Detecta se a sequência parece DNA, RNA ou proteína. */
export function detectType(seq) {
  const s = String(seq).toUpperCase().replace(/[-*]/g, '');
  if (!s.length) return 'unknown';
  let acgtn = 0, u = 0, t = 0;
  for (const ch of s) {
    if ('ACGN'.includes(ch)) acgtn++;
    else if (ch === 'T') { acgtn++; t++; }
    else if (ch === 'U') { acgtn++; u++; }
  }
  const ratio = acgtn / s.length;
  if (ratio >= 0.9) {
    if (u > 0 && t === 0) return 'rna';
    return 'dna';
  }
  for (const ch of s) if (!AMINO_ACIDS.has(ch)) return 'unknown';
  return 'protein';
}

/** Complemento reverso com suporte a códigos IUPAC. Para RNA, A é complementado por U. */
export function reverseComplement(seq) {
  const s = String(seq).toUpperCase();
  const isRna = s.includes('U') && !s.includes('T');
  let out = '';
  for (let i = s.length - 1; i >= 0; i--) {
    const ch = s[i];
    let comp = DNA_COMPLEMENT[ch];
    if (comp === undefined) throw new Error(`Caractere inválido para complemento: "${ch}"`);
    if (isRna && comp === 'T') comp = 'U';
    out += comp;
  }
  return out;
}

/** Complemento (sem inverter). */
export function complement(seq) {
  return reverseComplement(seq).split('').reverse().join('');
}

/**
 * Transcrição DNA → RNA assumindo que a entrada é a fita codificadora (senso),
 * convenção usada por bancos de dados: basta substituir T por U.
 * Com `templateStrand: true`, a entrada é tratada como fita molde (3'→5' lida 5'→3')
 * e o RNA é o complemento reverso com U.
 */
export function transcribe(dna, { templateStrand = false } = {}) {
  const s = String(dna).toUpperCase();
  if (s.includes('U')) throw new Error('A sequência já contém U (parece RNA).');
  const coding = templateStrand ? reverseComplement(s) : s;
  return coding.replace(/T/g, 'U');
}

/** Transcrição reversa simplificada (RNA → cDNA na mesma orientação): U → T. */
export function reverseTranscribe(rna) {
  return String(rna).toUpperCase().replace(/U/g, 'T');
}

/**
 * Parser e validador de FASTA.
 * Retorna { records, errors, warnings }. Erros incluem número de linha (1-based).
 */
export function parseFasta(text, { maxRecords = 500 } = {}) {
  const src = String(text ?? '');
  if (src.length > MAX_INPUT_CHARS) {
    return { records: [], errors: [{ line: 0, message: `Arquivo maior que ${MAX_INPUT_CHARS.toLocaleString('pt-BR')} caracteres.` }], warnings: [] };
  }
  const lines = src.replace(/\r\n?/g, '\n').split('\n');
  const records = [];
  const errors = [];
  const warnings = [];
  let current = null;

  const finish = () => {
    if (!current || current === 'limit') return;
    if (!current.sequence.length) {
      errors.push({ line: current.line, message: `O registro "${current.id || '(sem identificador)'}" não possui sequência.` });
    }
    current.length = current.sequence.length;
    current.type = detectType(current.sequence);
    current.gc = current.type === 'dna' || current.type === 'rna' ? gcContent(current.sequence) : null;
    records.push(current);
  };

  lines.forEach((rawLine, idx) => {
    const lineNo = idx + 1;
    const line = rawLine.trim();
    if (!line) return;
    if (line.startsWith(';')) { warnings.push({ line: lineNo, message: 'Linha de comentário (;) ignorada.' }); return; }
    if (line.startsWith('>')) {
      finish();
      if (records.length >= maxRecords) {
        if (current !== 'limit') warnings.push({ line: lineNo, message: `Limite de ${maxRecords} registros atingido; o restante foi ignorado.` });
        current = 'limit';
        return;
      }
      const header = line.slice(1).trim();
      if (!header) errors.push({ line: lineNo, message: 'Cabeçalho vazio: após ">" deve haver um identificador.' });
      const [id, ...rest] = header.split(/\s+/);
      current = { header, id: id || '', description: rest.join(' '), sequence: '', line: lineNo };
      if (id && records.some(r => r.id === id)) warnings.push({ line: lineNo, message: `Identificador duplicado: "${id}".` });
      return;
    }
    if (current === 'limit') return;
    if (!current) {
      errors.push({ line: lineNo, message: 'Sequência encontrada antes de um cabeçalho iniciado por ">".' });
      current = { header: '', id: '', description: '', sequence: '', line: lineNo };
    }
    const seqLine = line.replace(/\s+/g, '').toUpperCase();
    const bad = [...seqLine].filter(ch => !IUPAC_NUCLEOTIDES.has(ch) && !AMINO_ACIDS.has(ch));
    if (bad.length) {
      errors.push({ line: lineNo, message: `Caracteres inválidos: ${[...new Set(bad)].slice(0, 8).join(' ')}` });
    }
    current.sequence += seqLine.replace(/[^A-Z*-]/g, '');
  });
  if (current !== 'limit') finish();
  if (!records.length && !errors.length) errors.push({ line: 0, message: 'Nenhum registro FASTA encontrado.' });
  return { records, errors, warnings };
}

/** Converte uma string de qualidade FASTQ em escores Phred (offset padrão 33 — Sanger/Illumina 1.8+). */
export function phredScores(quality, offset = 33) {
  const out = [];
  for (const ch of String(quality)) {
    const q = ch.charCodeAt(0) - offset;
    if (q < 0 || q > 93) throw new Error(`Caractere de qualidade fora do intervalo Phred+${offset}: "${ch}"`);
    out.push(q);
  }
  return out;
}

/** Probabilidade de erro associada a um escore Phred: P = 10^(-Q/10). */
export function phredToErrorProbability(q) {
  return Math.pow(10, -q / 10);
}

/** Parser simples de FASTQ (4 linhas por registro). */
export function parseFastq(text, { maxRecords = 200 } = {}) {
  const lines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n').filter(l => l.trim() !== '');
  const records = [];
  const errors = [];
  if (lines.length % 4 !== 0) errors.push({ line: lines.length, message: 'O número de linhas não é múltiplo de 4.' });
  for (let i = 0; i + 3 < lines.length && records.length < maxRecords; i += 4) {
    const [h, s, p, q] = lines.slice(i, i + 4).map(l => l.trim());
    const lineNo = i + 1;
    if (!h.startsWith('@')) { errors.push({ line: lineNo, message: 'Cabeçalho deve começar com "@".' }); continue; }
    if (!p.startsWith('+')) { errors.push({ line: lineNo + 2, message: 'Terceira linha deve começar com "+".' }); continue; }
    if (s.length !== q.length) { errors.push({ line: lineNo + 3, message: `Sequência (${s.length}) e qualidade (${q.length}) têm tamanhos diferentes.` }); continue; }
    let scores;
    try { scores = phredScores(q); } catch (e) { errors.push({ line: lineNo + 3, message: e.message }); continue; }
    const mean = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
    records.push({ id: h.slice(1).split(/\s+/)[0], sequence: s.toUpperCase(), quality: q, scores, meanQuality: mean, minQuality: Math.min(...scores) });
  }
  return { records, errors };
}

/** Distribuição percentual de cada base, útil para gráficos. */
export function baseComposition(seq) {
  const c = countNucleotides(seq);
  const total = c.length || 1;
  return ['A', 'C', 'G', 'T', 'U', 'N'].filter(b => c[b] > 0).map(b => ({ base: b, count: c[b], fraction: c[b] / total }));
}

/** Formata uma sequência em linhas de largura fixa (padrão FASTA: 60 ou 70). */
export function wrapSequence(seq, width = 60) {
  const s = String(seq);
  const out = [];
  for (let i = 0; i < s.length; i += width) out.push(s.slice(i, i + width));
  return out.join('\n');
}
