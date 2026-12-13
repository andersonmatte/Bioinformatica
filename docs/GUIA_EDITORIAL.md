# Guia editorial

O portal não tem painel administrativo on-line. Todo conteúdo é editado em arquivos JSON/HTML, revisado localmente e publicado via Git (commit + push para o branch publicado). Esse fluxo substitui o antigo `blog/admin.html`, removido porque permitia editar no navegador com uma "autenticação" apenas no cliente, que não oferece segurança real.

## Fluxo padrão

```bash
git switch -c conteudo/meu-ajuste       # trabalhe em um branch
# … edite data/, content/ ou blog/json/
npm run build                           # valida e gera as páginas
npm run serve                           # revise em http://localhost:8080/Bioinformatica/
npm test
git add -A && git commit -m "Conteúdo: …"
# abra um Pull Request para revisão; o merge no branch publicado atualiza o site
```

Nunca coloque senhas, tokens ou chaves no repositório: tudo nele é público.

## Blog

Os artigos ficam em `blog/json/posts.json` (e no legado `posts1.json`), no formato:

```json
{
  "id": "meu-artigo",
  "title": "Título",
  "subtitle": "Linha fina (aparece no card e na descrição)",
  "author": "Webmatte Soluções Web",
  "date": "2026-12-13",
  "category": "Programação",
  "tags": ["Python", "Genômica"],
  "cover": "uploads/meu-artigo.webp",
  "contentHtml": "<h2>…</h2><p>…</p>"
}
```

- Atalho: `node tools/new-post.mjs --id meu-artigo --title "Título" --category "Programação" --tags "Python,Genômica"`.
- O `id` vira a URL `blog/artigos/<id>.html` e não deve mudar depois de publicado.
- Categorias em uso: Dados de saúde, Ferramentas, Portal, Programação.
- Imagens: salve em `blog/uploads/` (prefira WebP, largura até 1600 px) e referencie com `../uploads/arquivo.webp` dentro de `contentHtml`; sempre com `alt`. Não use imagens base64 (o validador avisa).
- O HTML é sanitizado no build: `<script>`, `<iframe>`, `style`, atributos `on*` e links `javascript:` são removidos.
- Use somente imagens próprias ou com licença que permita o uso, citando a fonte.

## Ferramentas (`data/ferramentas.json`)

```json
{ "id": "nova-ferramenta", "name": "Nome", "category": "bancos", "level": 2,
  "provider": "Instituição mantenedora", "access": "Portal web",
  "url": "https://site-oficial/", "description": "O que é.", "purpose": "Para que serve.", "modules": ["m03"] }
```

- `category` deve existir em `categories`; `modules` deve conter ids existentes.
- Use o **link oficial** e atualize `verifiedAt` ao revisar os links (`npm run links`).
- Não afirme "gratuito", "ilimitado" ou "sem cadastro" sem confirmar no site oficial. Prefira descrever o tipo de acesso ("Portal web", "Software para instalação local").

## Glossário (`data/glossario.json`)

```json
{ "id": "novo-termo", "term": "Novo termo", "category": "Genômica", "definition": "Definição curta e precisa.", "lessons": ["m05-a01"], "aka": ["Sinônimo"] }
```

Para vincular o termo a uma aula, adicione o id também no campo `glossary` da aula. O validador confere os dois lados.

## Biblioteca (`data/biblioteca.json`)

Seções com itens `{ title, type, source, description, url }`. `url` pode ser interna (ex.: `biblioteca/mapa-mental.html`) ou externa (https). Publique apenas materiais próprios ou links para fontes oficiais; não republique material de terceiros sem autorização por escrito.

## Dados institucionais

Ficam em `data/config.json`, em `institution`:

| Campo | Situação em 13/12/2026 | Fonte |
| --- | --- | --- |
| `name` | Webmatte Soluções Web | webmatte.com.br |
| `address` | Rua Vinte e Cinco de Janeiro, 78 · Viamão — RS | webmatte.com.br |
| `email` | contato@webmatte.com.br | webmatte.com.br |
| `phone` / `whatsapp` | (51) 98575-5997 | webmatte.com.br |
| `cnpj` | 17.503.896/0001-24 (exibido no rodapé, Sobre, Privacidade, Termos e no JSON-LD da organização) | informado pela Webmatte Soluções Web; o build valida formato e dígitos verificadores |

Para corrigir qualquer dado, edite `data/config.json`, rode `npm run build` e confira o rodapé e as páginas Sobre e Contato. Não publique dados não confirmados pela empresa.

A curadoria educacional e a responsabilidade editorial são atribuídas à instituição (`institution.name`): rodapé, página Sobre, JSON-LD (`author`/`publisher` como `Organization`) e autoria dos artigos. Não há dados pessoais de autor na configuração; referências científicas mantêm seus autores originais.
