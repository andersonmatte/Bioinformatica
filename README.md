# Portal Bioinformática — V2

Portal educacional de Bioinformática da **Webmatte Soluções Web**, publicado em <https://webmatte.com.br/Bioinformatica/>.
Curso aberto em 3 níveis e 12 módulos, com aulas, exercícios, avaliações, laboratório no navegador, catálogo de ferramentas, glossário, biblioteca e blog.

> Finalidade exclusivamente educacional. O portal não emite diagnósticos e não coleta dados pessoais.

## Números atuais (gerados pelo build)

| Item | Quantidade |
| --- | --- |
| Níveis / módulos / aulas | 3 / 12 / 36 |
| Exercícios de fixação | 72 |
| Questões de avaliação de módulo | 72 (6 por módulo) |
| Questões da avaliação final | 36 |
| Termos do glossário | 134 |
| Ferramentas no catálogo | 28 |
| Páginas HTML geradas | 104 (incluindo 17 redirecionamentos de URLs antigas) |

Os números ficam em `data/build-stats.json` após cada build.

## Como funciona

- **Site estático** (HTML, CSS, JavaScript modular), sem backend, sem frameworks e sem dependências em produção.
- As páginas são **geradas** por `tools/build.mjs` a partir de `data/` (JSON) e `content/` (fragmentos HTML) e **versionadas** no repositório: o GitHub Pages serve os arquivos como estão.
- Caminhos **relativos** em todas as páginas: funciona na raiz de um domínio ou em subdiretório (`/Bioinformatica/`).
- Progresso do estudante salvo **somente no navegador** (LocalStorage, esquema versionado), sem sincronização.

Detalhes em [docs/ARQUITETURA_V2.md](docs/ARQUITETURA_V2.md).

## Executar localmente

Requisitos: Node.js 20 ou superior.

```bash
npm run build      # valida os dados e gera as páginas
npm run serve      # http://localhost:8080/Bioinformatica/
npm test           # testes unitários (sem dependências)
```

Testes completos (navegador real, links e referências):

```bash
npm install        # instala playwright-core (apenas desenvolvimento)
npm run e2e        # usa o Google Chrome instalado
npm run links      # links internos, âncoras e links externos
npm run refs       # confere DOIs das referências no Crossref
```

Veja [docs/TESTES_V2.md](docs/TESTES_V2.md).

## Estrutura

```
index.html, 404.html, sitemap.xml, robots.txt, site.webmanifest   (gerados)
curso/ aprendizado/ laboratorio/ ferramentas/ glossario/ biblioteca/
blog/ sobre/ contato/ certificacao/ privacidade/ termos/ busca/     (gerados)
Estudos/*.html            redirecionamentos das URLs da V1 (gerados)
assets/css/main.css       design system
assets/js/                app.js, context.js, lib/ (lógica pura), ui/, pages/, generated/
assets/icons, assets/images
data/                     config.json, curso/mNN.json, avaliacao-final.json, glossario.json, ferramentas.json, biblioteca.json
content/aulas/            texto das aulas (fragmentos HTML)
blog/json/                artigos do blog (JSON)
tools/                    build.mjs, serve.mjs, new-post.mjs, lib/
tests/                    unit/ e e2e/
docs/                     documentação
```

## Tarefas comuns

| Quero… | Veja |
| --- | --- |
| Adicionar módulo, aula ou questão | [docs/ESTRUTURA_CURRICULAR.md](docs/ESTRUTURA_CURRICULAR.md) |
| Publicar artigo, adicionar ferramenta, termo ou material | [docs/GUIA_EDITORIAL.md](docs/GUIA_EDITORIAL.md) |
| Atualizar dados institucionais (CNPJ, endereço etc.) | [docs/GUIA_EDITORIAL.md](docs/GUIA_EDITORIAL.md#dados-institucionais) |
| Alterar cores e componentes | [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) |
| Publicar no GitHub Pages | [docs/DEPLOY_GITHUB_PAGES.md](docs/DEPLOY_GITHUB_PAGES.md) |
| Evoluir para app Android (WebView) | [docs/ROADMAP_V3_ANDROID.md](docs/ROADMAP_V3_ANDROID.md) |
| Planejar certificados | [docs/CERTIFICACAO_V3.md](docs/CERTIFICACAO_V3.md) |

Histórico de mudanças: [CHANGELOG.md](CHANGELOG.md).

## Privacidade e segurança

- Sem rastreadores, anúncios, cookies de terceiros ou scripts externos. O contador de visitas da V1 (Firebase) foi desativado.
- Content Security Policy restritiva (`script-src 'self'` + hash do script de tema; `connect-src 'self'`).
- Conteúdo do blog sanitizado no build; a interface insere dados dinâmicos somente como texto.
- O laboratório processa tudo localmente e orienta a não inserir dados genéticos pessoais ou clínicos.

## Responsabilidade

Curadoria educacional, desenvolvimento e responsabilidade editorial: Webmatte Soluções Web (CNPJ 17.503.896/0001-24).
