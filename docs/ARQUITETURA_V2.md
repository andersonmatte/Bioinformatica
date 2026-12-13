# Arquitetura — Portal Bioinformática V2

## Visão geral

```
data/*.json ─┐                      ┌─> *.html (104 páginas)       ─┐
content/*.html ┼─> tools/build.mjs ──┼─> sitemap.xml, robots.txt     ├─> GitHub Pages (arquivos estáticos)
blog/json/*.json ┘   (validação)     ├─> data/search-index.json      │
                                     └─> assets/js/generated/site-data.js ┘
                                                     │
                       navegador: assets/js/app.js ──┴─> módulos por página + LocalStorage
```

Princípios:

1. **Sem backend e sem dependências em produção.** Só HTML, CSS, JavaScript (módulos ES) e JSON.
2. **HTML gerado e versionado.** O conteúdo aparece sem JavaScript (SEO, leitores de tela, WebView), e o GitHub Pages publica o repositório como está, sem etapa de CI.
3. **Caminhos relativos.** Cada página conhece sua profundidade (`rootFor`) e usa `../`; o site funciona na raiz ou em subdiretório. A única exceção é o `404.html`, que usa o caminho base absoluto (`/Bioinformatica/`), porque o GitHub Pages o serve em qualquer URL.
4. **Links internos explícitos para `index.html`.** Funcionam também via `file://` e em WebView com assets locais. As URLs canônicas omitem `index.html`.
5. **Dados separados da apresentação.** Currículo, questões, glossário, ferramentas e biblioteca ficam em JSON validado no build.

## Build (`tools/build.mjs`)

| Etapa | Arquivo |
| --- | --- |
| Carregar configuração, módulos, aulas, questões, glossário, ferramentas, biblioteca e posts | `tools/build.mjs` |
| Validar ids, slugs, campos obrigatórios, número mínimo de questões, URLs, termos e referências cruzadas | `tools/lib/validate.mjs` |
| Layout comum: `<head>`, CSP, Open Graph, cabeçalho, rodapé | `tools/lib/layout.mjs` |
| Modelos de página | `tools/lib/pages.mjs` |
| Ilustrações SVG próprias | `tools/lib/art.mjs` |
| Escape de HTML, ícones, utilitários | `tools/lib/html.mjs` |
| Sanitização do HTML dos artigos do blog | `tools/lib/sanitize.mjs` |

`npm run check` só valida. Erros interrompem o build; avisos (como o CNPJ pendente) são listados.

Arquivos gerados (não edite à mão): todas as páginas `.html` fora de `content/`, `tools/` e `docs/`; `sitemap.xml`; `robots.txt`; `site.webmanifest`; `data/search-index.json`; `data/build-stats.json`; `assets/js/generated/site-data.js`.

## Front-end

| Arquivo | Responsabilidade |
| --- | --- |
| `assets/js/app.js` | Tema, menu móvel, links externos, aviso offline, compartilhamento; importa o módulo da página conforme `body[data-page]` e sinaliza `html[data-app-ready]` |
| `assets/js/context.js` | Configuração e currículo gerados, instância única do `ProgressStore` |
| `assets/js/lib/storage.js` | Esquema do progresso, validação, migração, adaptadores (LocalStorage, memória, ponte nativa) |
| `assets/js/lib/progress.js` | Regras: status de módulo, progresso geral, próxima aula, elegibilidade, registro de conclusão |
| `assets/js/lib/quiz-core.js` | Normalização e pontuação de questões (puro) |
| `assets/js/lib/bio.js` | Funções bioinformáticas do laboratório (puras, testadas) |
| `assets/js/lib/dom.js` | Criação segura de elementos (somente `textContent`), toast, utilitários |
| `assets/js/ui/progress-ui.js` | Reflete o progresso nos atributos `data-*` das páginas |
| `assets/js/ui/quiz.js` | Interface do quiz e histórico de tentativas |
| `assets/js/pages/*.js` | Aula, avaliação, painel, laboratório, filtros, busca, redirecionamento do blog, certificação |

Os dados de cada página vão em `<script type="application/json" id="page-data">`, serializado com `jsonForScript`, que impede o fechamento da tag.

## Modelo de progresso (LocalStorage `pbio:v2`)

```json
{
  "schema": "portal-bioinformatica/progress",
  "schemaVersion": 1,
  "courseId": "bioinformatica-fundamental-ao-avancado",
  "curriculumVersion": "2026.2",
  "createdAt": "ISO-8601", "updatedAt": "ISO-8601",
  "lessons": { "m01-a01": { "completedAt": "ISO" } },
  "lastLesson": { "id": "m01-a02", "at": "ISO" },
  "exercises": { "m01-a01": { "attempts": [{ "at": "ISO", "correct": 2, "total": 2, "score": 1, "passed": true }], "passedAt": "ISO" } },
  "assessments": { "m01": { "attempts": [], "passedAt": null }, "final": { "attempts": [], "passedAt": null } },
  "modules": { "m01": { "completedAt": "ISO" } },
  "favorites": ["m03-a02"],
  "history": [{ "type": "lesson-complete", "ref": "m01-a01", "at": "ISO" }],
  "preferences": { "theme": "dark" }
}
```

Regras, mantidas separadas de propósito:

- **Leitura concluída**: o estudante marcou todas as aulas do módulo.
- **Avaliação aprovada**: alguma tentativa atingiu a nota mínima (`passedAt` nunca é apagado por tentativas piores).
- **Módulo concluído**: leitura concluída **e** avaliação aprovada (`syncModuleCompletion`); desmarcar uma aula reabre o módulo.
- **Trilha cumprida**: todos os módulos concluídos **e** avaliação final aprovada.

Robustez:
- Dados corrompidos ou incompatíveis: uma cópia é salva em `pbio:backup:<timestamp>`, o estado é reiniciado e o painel exibe um aviso.
- LocalStorage indisponível: o adaptador em memória é usado e o painel avisa.
- Importação: limite de 2 MB, validação de `schema`, `schemaVersion` (recusa versões mais novas; migra as antigas por `migrate()`), `courseId` e de cada campo.
- O tema também fica em `pbio:theme` e é aplicado por um script inline antes da pintura, permitido na CSP por hash.

## Segurança

- CSP (meta): `default-src 'self'; script-src 'self' 'sha256-…'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'`. O hash é recalculado a cada build.
- Atributos `style` são proibidos (o validador recusa `style=` nas aulas). Larguras dinâmicas usam o CSSOM (`el.style.width`), que a CSP permite.
- Sem `eval`, `new Function` nem `innerHTML` com dados.
- Links externos com `rel="noopener noreferrer"`.
- Cabeçalhos HTTP (HSTS, `X-Frame-Options`) não são configuráveis no GitHub Pages: veja DEPLOY_GITHUB_PAGES.md.

## Compatibilidade

- Navegadores atuais (módulos ES, `:has()` não é usado em funcionalidades essenciais).
- Sem JavaScript: todo o conteúdo de leitura, a navegação e os links continuam disponíveis; quizzes, painel e laboratório mostram aviso em `<noscript>`.
- URLs da V1: `Estudos/*.html` redirecionam (meta refresh + link + `canonical`, com `noindex`); `blog/post.html?id=` redireciona via JavaScript para `blog/artigos/<id>.html`.
