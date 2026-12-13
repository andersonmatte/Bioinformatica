# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). Versionamento semântico.

## [2.0.0] — 2026-12-13

### Adicionado
- Gerador estático sem dependências (`tools/build.mjs`) que valida os dados e gera 104 páginas HTML, `sitemap.xml`, `robots.txt`, `site.webmanifest`, índice de busca e estatísticas.
- Curso **Bioinformática: do fundamental ao avançado** (currículo 2026.1): 3 níveis, 12 módulos, 36 aulas com objetivos, teoria, exemplos, tabelas, resumo, conceitos-chave e referências reais (116 com DOI conferidos no Crossref).
- Motor de quiz (múltipla escolha e verdadeiro/falso) com feedback, explicações, nota, histórico de tentativas e refazer: 72 exercícios, 12 avaliações de módulo (6 questões cada) e avaliação final com 36 questões. Nota mínima configurável (padrão 70%).
- **Meu aprendizado**: progresso local versionado (aulas, módulos, exercícios, avaliações, favoritos, histórico, tema), painel com indicadores, continuar de onde parou, desmarcar aula, exportar/importar JSON validado e reiniciar com confirmação. Tratamento de armazenamento indisponível ou corrompido.
- **Laboratório**: contador de nucleotídeos, conteúdo GC, complemento reverso (IUPAC), DNA → RNA, validador/visualizador FASTA e leitor de qualidade FASTQ; 5 atividades guiadas (BLAST, FASTQ, variantes, expressão gênica, pipelines) com dados sintéticos.
- Catálogo de 28 ferramentas com busca e filtros por categoria e nível; glossário com 134 termos, navegação alfabética, busca e links para as aulas; biblioteca com mapa mental, resumo estruturado, referências e estudos de caso; busca global.
- Novo design system (claro/escuro com persistência, mobile-first, `prefers-reduced-motion`, ilustrações SVG próprias, ícones próprios).
- Páginas Sobre, Contato, Certificação (informativa), Política de Privacidade e Termos de Uso; página 404.
- SEO: títulos e descrições por página, canonical, Open Graph/Twitter, JSON-LD (Organization, WebSite, Course, LearningResource, BlogPosting, DefinedTermSet, BreadcrumbList), sitemap.
- Blog: páginas estáticas por artigo (`blog/artigos/<id>.html`), categorias, busca, compartilhamento e artigos relacionados; script `tools/new-post.mjs`.
- Testes: 30 testes unitários (`node --test`), suíte ponta a ponta com Chrome (87 páginas × 7 larguras, fluxos, acessibilidade com axe-core, capturas), verificação de links e de referências.
- Preparação para V3: adaptador de armazenamento com ponte nativa (`window.PortalBioNative`), registro de conclusão (`completionRecord`), IDs estáveis e versão de currículo.

### Alterado
- Página inicial, navegação e rodapé redesenhados; rodapé com dados institucionais verificados no site da Webmatte.
- `blog/post.html?id=…` passou a redirecionar para as páginas estáticas dos artigos.
- URLs antigas em `Estudos/*.html` passaram a redirecionar para o conteúdo correspondente do novo curso.
- Imagem do artigo de boas-vindas extraída do JSON (base64 de 3,1 MB) para `blog/uploads/` em WebP.
- Mapa mental movido para `assets/images/` (PNG + WebP); anotações da V1 movidas para `docs/legado/`.
- Link do PolyPhen-2 atualizado para HTTPS.

### Removido
- Curso e PDF de terceiros que eram exibidos no portal, com todas as referências e links.
- Painel `blog/admin.html` (edição no navegador sem autenticação real) e `blog/blog.js` (inseria HTML sem sanitização).
- Contador de visitas com Firebase/Firestore (script externo e chave no código cliente).
- Folhas de estilo e scripts da V1 (`css/portal.css`, `js/*.js`, `footer.html`) e a dependência de Google Fonts.

### Segurança
- CSP por meta tag, sem `eval`, sem `innerHTML` com dados dinâmicos, sanitização do HTML do blog no build, validação estrita do progresso importado.
