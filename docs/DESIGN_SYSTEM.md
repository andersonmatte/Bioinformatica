# Design System — Portal Bioinformática V2

Arquivo único: `assets/css/main.css`. Abordagem mobile-first, tokens em variáveis CSS e temas claro e escuro.

## Paleta institucional

| Token | Valor | Uso |
| --- | --- | --- |
| `--c-navy` | `#0F172A` | Texto principal, hero, blocos de código |
| `--c-teal` | `#0D9488` | Marca; detalhes e ilustrações |
| `--c-blue` | `#2563EB` | Foco, links de destaque |
| `--bg` (claro) | `#F8FAFC` | Fundo |
| `--c-slate` | `#64748B` | Elementos neutros |

Para garantir contraste WCAG AA em textos e botões, alguns papéis usam tons mais escuros da mesma família: `--primary: #0F766E` (teal 700) e `--accent: #1D4ED8` (blue 700). No tema escuro (`[data-theme="dark"]`), os tokens semânticos (`--bg`, `--surface`, `--text`, `--primary`…) são redefinidos com tons claros.

Níveis do curso: `--lvl-1` (teal, Fundamental), `--lvl-2` (azul, Intermediário), `--lvl-3` (violeta, Avançado), sempre com texto, nunca só com cor.

## Tipografia e espaçamento

- Fonte do sistema (`--font-sans`) e monoespaçada do sistema (`--font-mono`): nenhuma fonte externa é carregada.
- Escala fluida: `--fs-xs` … `--fs-3xl` (com `clamp`).
- Espaçamento: `--sp-1` (0,25 rem) a `--sp-9` (6 rem). Raios: `--radius-sm/--radius/--radius-lg/--radius-pill`.
- Larguras: `.container` (1200 px), `.container--narrow` (leitura).

## Componentes

| Componente | Classes |
| --- | --- |
| Botões | `.btn`, `.btn--primary`, `.btn--ghost`, `.btn--danger`, `.btn--sm`, `.btn--lg`, `.icon-btn` |
| Cards | `.card`, `.card--link` (link esticado com `.card-link`), `.card-meta`, `.card-foot` |
| Selos | `.badge`, `.badge--success`, `.badge--lvl-1/2/3` |
| Chips de filtro | `.chip` com `aria-pressed` |
| Navegação | `.site-header`, `.nav-link[aria-current]`, `.mobile-nav`, `.breadcrumb`, `.skip-link` |
| Progresso | `.progress` + `.progress-bar`, `.progress-label`, `.status-dot.is-done` |
| Estados | `.alert(--info/--success/--warning/--danger)`, `.empty-state`, `.skeleton`, `.toast`, `.net-banner` |
| Aula | `.lesson-layout`, `.course-nav`, `.course-nav-drawer`, `.toc`, `.toc-mobile`, `.prose`, `.callout(--example/--warning)`, `.flow`, `.lesson-box`, `.complete-box`, `.pager` |
| Quiz | `.quiz`, `.quiz-q`, `.quiz-opt.is-correct/.is-wrong`, `.quiz-feedback`, `.quiz-result.is-pass/.is-fail` |
| Laboratório | `.lab-tool`, `.lab-kv`, `.bars`/`.bar-fill[data-base]`, `.fasta-record`, `.activity` |
| Painel | `.dash-grid`, `.dash-card`, `.continue-card`, `.panel`, `.mod-progress`, `.history` |
| Tabelas | sempre dentro de `.table-wrap` (rolagem horizontal própria, focável) |

## Ícones e ilustrações

- Ícones SVG próprios (traço de 2 px) em `tools/lib/html.mjs` (`icon(name)`), inseridos inline com `aria-hidden`. Para um ícone novo, adicione o `path` em `ICONS`.
- Ilustrações científicas próprias em `tools/lib/art.mjs` (hélice, leituras alinhadas, dispersão, proteína), com `role="img"` e descrição.
- Sem emojis na interface e sem imagens de terceiros.

## Acessibilidade

- Contraste AA verificado com axe-core nos dois temas.
- Foco visível (`:focus-visible` com contorno `--focus`), skip link, `aria-current` na navegação, `aria-pressed` em botões de alternância, `aria-live` em resultados.
- Alvos de toque com pelo menos 44 px nos controles principais.
- `prefers-reduced-motion`: animações e transições desativadas. Há estilos de impressão para as aulas.
- Áreas seguras (`env(safe-area-inset-*)`) no cabeçalho, nas gavetas e nos avisos fixos (preparo para WebView).

## Regras

1. Não use `style=""` no HTML: a CSP bloqueia.
2. Novas cores entram como tokens, com par claro/escuro, e precisam passar no teste de contraste (`npm run e2e` com `AXE_PATH`).
3. Estado nunca é indicado só por cor: use texto ou ícone também.
