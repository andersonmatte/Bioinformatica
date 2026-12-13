import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanSequence, countNucleotides, gcContent, detectType, reverseComplement, complement,
  transcribe, reverseTranscribe, parseFasta, phredScores, phredToErrorProbability, parseFastq,
  baseComposition, wrapSequence, MAX_INPUT_CHARS
} from '../../assets/js/lib/bio.js';

test('cleanSequence remove espaços e números e aponta caracteres inválidos', () => {
  const r = cleanSequence('  1 atgc 61 gtXa\n');
  assert.equal(r.seq, 'ATGCGTXA');
  assert.deepEqual(r.invalid, [{ position: 7, char: 'X' }]);
  assert.throws(() => cleanSequence('A'.repeat(MAX_INPUT_CHARS + 1)), RangeError);
});

test('countNucleotides conta bases, ambíguas e gaps', () => {
  const c = countNucleotides('AACGTNRY-');
  assert.equal(c.A, 2); assert.equal(c.C, 1); assert.equal(c.G, 1); assert.equal(c.T, 1);
  assert.equal(c.N, 1); assert.equal(c.ambiguous, 2); assert.equal(c.gap, 1); assert.equal(c.length, 8);
});

test('gcContent exclui bases ambíguas do denominador', () => {
  assert.equal(gcContent('GGCC'), 1);
  assert.equal(gcContent('ATGC'), 0.5);
  assert.equal(gcContent('GCNN'), 1);
  assert.equal(gcContent('NNNN'), null);
  assert.equal(gcContent('AUGC'), 0.5);
});

test('detectType distingue DNA, RNA e proteína', () => {
  assert.equal(detectType('ATGCGT'), 'dna');
  assert.equal(detectType('AUGCGU'), 'rna');
  assert.equal(detectType('MKTAYIAKQR'), 'protein');
  assert.equal(detectType(''), 'unknown');
});

test('reverseComplement com DNA, RNA e IUPAC', () => {
  assert.equal(reverseComplement('ATGC'), 'GCAT');
  assert.equal(reverseComplement('AAGCTT'), 'AAGCTT'); // palíndromo HindIII
  assert.equal(reverseComplement('AUGC'), 'GCAU');
  assert.equal(reverseComplement('ARYN'), 'NRYT');
  assert.equal(complement('ATGC'), 'TACG');
  assert.throws(() => reverseComplement('ATGX'));
});

test('transcribe usa a fita codificadora por padrão e suporta fita molde', () => {
  assert.equal(transcribe('ATGGCC'), 'AUGGCC');
  assert.equal(transcribe('GGCCAT', { templateStrand: true }), 'AUGGCC');
  assert.throws(() => transcribe('AUG'));
  assert.equal(reverseTranscribe('AUGU'), 'ATGT');
});

test('parseFasta lê registros, calcula GC e reporta erros com linha', () => {
  const r = parseFasta('>seq1 desc\nATGC\nGGCC\n>seq2\nMKTAY\n');
  assert.equal(r.errors.length, 0);
  assert.equal(r.records.length, 2);
  assert.equal(r.records[0].id, 'seq1');
  assert.equal(r.records[0].description, 'desc');
  assert.equal(r.records[0].sequence, 'ATGCGGCC');
  assert.equal(r.records[0].gc, 0.75);
  assert.equal(r.records[1].type, 'protein');
  assert.equal(r.records[1].gc, null);

  const bad = parseFasta('ATGC\n>\n>dup\nAC\n>dup\nAC#\n>vazio\n');
  const msgs = bad.errors.map(e => e.message).join(' | ');
  assert.match(msgs, /antes de um cabeçalho/);
  assert.match(msgs, /Cabeçalho vazio/);
  assert.match(msgs, /Caracteres inválidos: #/);
  assert.match(msgs, /não possui sequência/);
  assert.ok(bad.warnings.some(w => /duplicado/.test(w.message)));
  assert.equal(bad.errors.find(e => /antes de um cabeçalho/.test(e.message)).line, 1);

  assert.equal(parseFasta('').errors.length, 1);
});

test('parseFasta respeita o limite de registros sem falhar', () => {
  const text = Array.from({ length: 5 }, (_, i) => `>s${i}\nACGT`).join('\n');
  const r = parseFasta(text, { maxRecords: 3 });
  assert.equal(r.records.length, 3);
  assert.equal(r.warnings.filter(w => /Limite/.test(w.message)).length, 1);
});

test('phredScores e probabilidade de erro (Phred+33)', () => {
  assert.deepEqual(phredScores('!+5?I'), [0, 10, 20, 30, 40]);
  assert.ok(Math.abs(phredToErrorProbability(30) - 0.001) < 1e-12);
  assert.ok(Math.abs(phredToErrorProbability(20) - 0.01) < 1e-12);
  assert.throws(() => phredScores(' '));
});

test('parseFastq valida estrutura e calcula médias', () => {
  const r = parseFastq('@r1 x\nACGT\n+\nII#I\n');
  assert.equal(r.errors.length, 0);
  assert.equal(r.records[0].id, 'r1');
  assert.deepEqual(r.records[0].scores, [40, 40, 2, 40]);
  assert.equal(r.records[0].minQuality, 2);
  assert.equal(r.records[0].meanQuality, 30.5);
  const bad = parseFastq('@r1\nACGT\n+\nIII\n');
  assert.match(bad.errors[0].message, /tamanhos diferentes/);
  assert.match(parseFastq('r1\nA\n+\nI').errors[0].message, /@/);
  assert.match(parseFastq('@r1\nA\n+').errors[0].message, /múltiplo de 4/);
});

test('baseComposition e wrapSequence', () => {
  const comp = baseComposition('AACG');
  assert.deepEqual(comp.map(c => c.base), ['A', 'C', 'G']);
  assert.equal(comp[0].fraction, 0.5);
  assert.equal(wrapSequence('ABCDEFG', 3), 'ABC\nDEF\nG');
});
