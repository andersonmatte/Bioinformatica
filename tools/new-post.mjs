#!/usr/bin/env node
/**
 * Cria o esqueleto de um novo artigo do blog em blog/json/posts.json.
 *   node tools/new-post.mjs --id meu-artigo --title "Título do artigo" [--category "Programação"] [--tags "Python,Genômica"]
 * Depois: edite o contentHtml, rode `npm run build`, revise localmente (`npm run serve`) e faça commit.
 * Substitui o antigo painel blog/admin.html (removido por expor edição sem autenticação real).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const args = process.argv.slice(2);
const opt = name => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };

const id = opt('id');
const title = opt('title');
if (!id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || !title) {
  console.error('Uso: node tools/new-post.mjs --id meu-artigo --title "Título" [--category "Categoria"] [--tags "a,b"]');
  console.error('O id deve conter apenas letras minúsculas, números e hífens.');
  process.exit(1);
}

const file = join(ROOT, 'blog/json/posts.json');
const data = JSON.parse(readFileSync(file, 'utf8'));
const allIds = new Set();
for (const f of ['posts.json', 'posts1.json']) {
  try { JSON.parse(readFileSync(join(ROOT, 'blog/json', f), 'utf8')).posts.forEach(p => allIds.add(p.id)); } catch { /* arquivo opcional */ }
}
if (allIds.has(id)) { console.error(`Já existe um artigo com o id "${id}".`); process.exit(1); }

const config = JSON.parse(readFileSync(join(ROOT, 'data/config.json'), 'utf8'));
data.posts.unshift({
  id,
  title,
  subtitle: '',
  author: config.institution.name,
  date: new Date().toISOString().slice(0, 10),
  category: opt('category') || '',
  tags: (opt('tags') || '').split(',').map(s => s.trim()).filter(Boolean),
  contentHtml: '<h2>Introdução</h2>\n<p>Escreva aqui o conteúdo do artigo.</p>'
});
writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
console.log(`Artigo "${id}" criado em blog/json/posts.json. Edite o conteúdo e rode: npm run build`);
