#!/usr/bin/env node
/**
 * Confere as referências com DOI do curso no Crossref: o DOI existe e o título registrado
 * aparece no texto da referência. Ajuda a evitar citações erradas ou inexistentes.
 *   node tests/e2e/references.mjs
 * Saída: tests/output/references.json
 */
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));
mkdirSync(join(ROOT, 'tests/output'), { recursive: true });

const refs = new Map();
for (const f of readdirSync(join(ROOT, 'data/curso')).filter(x => /^m\d+\.json$/.test(x))) {
  const m = JSON.parse(readFileSync(join(ROOT, 'data/curso', f), 'utf8'));
  for (const l of m.lessons) for (const r of l.references) if (r.url && r.url.includes('doi.org/')) refs.set(r.url, { text: r.text, lesson: l.id });
}
for (const s of JSON.parse(readFileSync(join(ROOT, 'data/biblioteca.json'), 'utf8')).sections) {
  for (const it of s.items) if (it.url.includes('doi.org/')) refs.set(it.url, { text: `${it.source}. ${it.title}`, lesson: `biblioteca/${s.id}` });
}

const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/<[^>]+>/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
const similarity = (title, text) => {
  const words = norm(title).split(' ').filter(w => w.length > 3);
  if (!words.length) return 1;
  const hay = ` ${norm(text)} `;
  return words.filter(w => hay.includes(` ${w} `)).length / words.length;
};

const results = [];
const queue = [...refs.entries()];
await Promise.all(Array.from({ length: 4 }, async () => {
  while (queue.length) {
    const [url, ref] = queue.shift();
    const doi = decodeURIComponent(url.split('doi.org/')[1]);
    let r = { doi, lesson: ref.lesson };
    try {
      const res = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`, { headers: { 'User-Agent': 'portal-educacional-reference-check/1.0' } });
      if (res.ok) {
        const msg = (await res.json()).message;
        const title = (msg.title || [])[0] || '';
        const year = msg.issued?.['date-parts']?.[0]?.[0];
        const sim = similarity(title, ref.text);
        r = { ...r, source: 'crossref', title, year, similarity: Number(sim.toFixed(2)), yearInText: year ? (ref.text.includes(String(year)) || ref.text.includes(String(year + 1))) : null };
      } else {
        // DOIs registrados em outras agências (ex.: DataCite) não estão no Crossref.
        const h = await fetch(`https://doi.org/api/handles/${encodeURIComponent(doi)}`);
        const j = h.ok ? await h.json() : null;
        r = { ...r, source: 'doi-handle', exists: Boolean(j && j.responseCode === 1) };
      }
    } catch (e) {
      r.error = String(e.cause?.code || e);
    }
    results.push(r);
  }
}));

const problems = results.filter(r => r.error || (r.source === 'crossref' && (r.similarity < 0.6 || r.yearInText === false)) || (r.source === 'doi-handle' && !r.exists));
console.log(`${results.length} referências com DOI verificadas · ${problems.length} para revisar`);
for (const p of problems) console.log(`  ? ${p.doi} (${p.lesson}) → ${p.title ? `"${p.title}" ${p.year} · similaridade ${p.similarity}${p.yearInText === false ? ' · ano diverge' : ''}` : p.error || 'DOI não encontrado'}`);
writeFileSync(join(ROOT, 'tests/output/references.json'), JSON.stringify({ at: new Date().toISOString(), total: results.length, problems, results }, null, 2));
process.exit(problems.length ? 1 : 0);
