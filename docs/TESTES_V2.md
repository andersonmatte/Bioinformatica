# Testes — Portal Bioinformática V2

## Comandos

| Comando | O que faz | Requisitos |
| --- | --- | --- |
| `npm run check` | Valida os dados (ids, campos, questões, glossário, ferramentas, URLs) | Node 20+ |
| `npm test` | 30 testes unitários (`node --test`): funções bioinformáticas, progresso, armazenamento, quiz, sanitização, caminhos | Node 20+ |
| `npm run e2e` | Suíte ponta a ponta no Chrome real, com o site servido em `/Bioinformatica/` | `npm install` + Google Chrome |
| `AXE_PATH=…/axe.min.js npm run e2e` | Inclui a auditoria axe-core (WCAG 2.0/2.1/2.2 A e AA) nos temas claro e escuro | arquivo `axe.min.js` (pacote `axe-core`) |
| `npm run links` | Links internos e âncoras (estático) + links externos (rede). `-- --internal` pula a rede | rede para externos |
| `npm run refs` | Confere no Crossref se cada DOI existe e se o título bate com a referência | rede |
| `npm run security` | Sanitiza os vetores de `tests/security/payloads.mjs` e os executa **sem CSP** em Chromium, Firefox e WebKit; exige que nada execute e que o controle sem sanitização execute (prova de que o teste detecta ataques) | `npm install`; Firefox/WebKit via `npx playwright-core install firefox webkit` (opcionais) |

Testes unitários específicos: `quiz-balance.test.mjs` (embaralhamento e estratégias de chute previsíveis: nenhuma pode atingir a nota mínima), `sanitize.test.mjs` (regressão de XSS e preservação de conteúdo legítimo) e `native-bridge.test.mjs` (ponte nativa simulada: cópia de segurança, falhas de leitura/escrita e compatibilidade com LocalStorage).

Saídas em `tests/output/` (ignorado pelo Git): `report.json`, `links.json`, `references.json`, `lighthouse.json` e `screenshots/`.

## Cobertura da suíte ponta a ponta (`tests/e2e/run.mjs`)

1. Todas as páginas do sitemap, mais 404, busca e o redirecionamento do blog (87 no total), em **320, 360, 390, 768, 1024, 1440 e 1920 px**: sem erros de console, exceções, violações de CSP, requisições com falha ou rolagem horizontal.
2. Metadados: título, descrição (50–170 caracteres), canonical, `lang="pt-BR"`, um único `h1`, skip link, `alt` em imagens, Open Graph e ids únicos.
3. Aula: concluir, persistir após recarregar, refletir no módulo, favoritar e desmarcar.
4. Exercícios e avaliação: aviso de questões em branco, feedback, reprovação, refazer, aprovação, histórico de tentativas e conclusão do módulo (leitura + aprovação).
5. Meu aprendizado: indicadores, exportação (download), importação inválida recusada, reinício com confirmação e importação válida restaurando o progresso.
6. Armazenamento corrompido: aviso exibido e cópia `pbio:backup:*` criada.
7. Laboratório: as 6 ferramentas com exemplos; resultados conferidos (complemento reverso, transcrição, GC de 86,67%), erros de entrada com `aria-invalid`.
8. Tema escuro persistente; menu móvel (Esc e retorno de foco); skip link; gaveta de aulas.
9. Busca global; filtros do catálogo e do glossário.
10. URLs antigas (`Estudos/*.html`, `blog/post.html?id=`) e 404 personalizada.
11. Leitura sem JavaScript.
12. Nenhuma menção ao material de terceiros removido e nenhum script ou estilo externo.
13. axe-core (opcional) em 16 páginas × 2 temas.
14. Capturas de tela: 10 páginas em desktop (1440 × 900) e mobile (390 × 844), claro e escuro.

## Resultados registrados em 13/12/2026

Ambiente: Windows 11, Node.js 24.13, Google Chrome 159, `playwright-core` 1.66, servidor local `tools/serve.mjs`.

| Verificação | Resultado |
| --- | --- |
| Build/validação | 0 erros; 1 aviso (CNPJ pendente) |
| Testes unitários | 30/30 aprovados |
| Ponta a ponta (com axe-core) | 17/17 verificações aprovadas |
| Links internos e âncoras | 6.881 verificados em 104 páginas, 0 quebrados |
| Referências com DOI (Crossref) | 116/116 encontradas, títulos conferem |
| Links externos | 188 únicos: 136 OK; 50 respondem 401/403 a robôs (editoras após o redirecionamento do DOI e Medium); 2 com falha (veja abaixo) |

Falhas externas conhecidas:
- `https://sift.bii.a-star.edu.sg/` respondeu 502 em todas as tentativas do dia (instabilidade do servidor oficial). O link é mantido por ser o endereço oficial; reavalie antes de publicar.
- `https://doi.org/10.7554/eLife.27041` respondeu 406 à requisição automatizada (negociação de conteúdo). O DOI existe e o título confere no Crossref.

### Lighthouse 13.8 (servidor local, sem compressão HTTP)

| Página | Mobile (Perf/A11y/BP/SEO) | Desktop |
| --- | --- | --- |
| Início | 100 / 100 / 100 / 100 | 98 / 100 / 100 / 100 |
| Curso | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| Aula (m07-a02) | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| Avaliação (m01) | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| Meu aprendizado | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| Laboratório | 99 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| Ferramentas | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| Glossário | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| Blog | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| Artigo | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |

LCP: 1,1–1,5 s (mobile simulado) e 0,3–0,4 s (desktop). CLS máximo: 0,086 (início, desktop). Os valores no GitHub Pages podem diferir (rede, cache, CDN); meça novamente após publicar, com o PageSpeed Insights.

Script de medição: o Lighthouse foi executado via API Node (`lighthouse` + `chrome-launcher`) em ambiente temporário, fora do repositório, para não adicionar dependências ao projeto. Para repetir: `npx lighthouse http://localhost:8080/Bioinformatica/ --view` com `npm run serve` ativo.

## Testes manuais recomendados antes de publicar

- Leitor de tela (NVDA ou TalkBack) em uma aula e em uma avaliação.
- Safari iOS e Firefox (a suíte automatizada usa Chrome).
- Navegação privada (o armazenamento pode ficar indisponível; deve aparecer o aviso no painel).
- Zoom de 200% e tamanho de fonte ampliado no sistema.
