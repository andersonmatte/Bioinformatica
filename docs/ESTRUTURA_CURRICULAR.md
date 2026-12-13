# Estrutura curricular

Curso: **Bioinformática: do fundamental ao avançado**. Id `bioinformatica-fundamental-ao-avancado`, versão de currículo `2026.2`.
Carga horária: não definida (`workloadHours: null`). O tempo de leitura estimado das 36 aulas soma cerca de 9 horas, sem contar exercícios e práticas.

## Níveis e módulos

| Nível | Módulo | Aulas |
| --- | --- | --- |
| 1 — Fundamental | 01 Fundamentos da Bioinformática | O que é Bioinformática · História e evolução · Áreas de aplicação e saúde |
| 1 — Fundamental | 02 Biologia Molecular e Genética | DNA, RNA, genes e cromossomos · Replicação, transcrição e tradução · Mutações e variabilidade |
| 1 — Fundamental | 03 Bancos de Dados e Ferramentas | NCBI, GenBank, Ensembl e UniProt · BLAST · SIFT e PolyPhen |
| 1 — Fundamental | 04 Formatos de Arquivos Biológicos | FASTA e FASTQ · SAM e BAM · VCF, BED, GFF e GTF |
| 2 — Intermediário | 05 Sequenciamento de Nova Geração | Fundamentos e tecnologias · Qualidade e QC · Interpretação de resultados |
| 2 — Intermediário | 06 Pipelines Bioinformáticos | Organização e pré-processamento · Alinhamento de leituras · Automação e reprodutibilidade |
| 2 — Intermediário | 07 Variant Calling | SNPs, indels e variantes estruturais · Identificação de variantes · Anotação, interpretação e limitações |
| 2 — Intermediário | 08 Transcriptômica e RNA-Seq | Fundamentos · Quantificação e expressão diferencial · RNA-Seq avançado e visualização |
| 3 — Avançado | 09 Genômica Comparativa e Metagenômica | Homologia e ortologia · Filogenia molecular · Microbioma e metagenômica |
| 3 — Avançado | 10 Proteômica Estrutural e CRISPR | Estrutura de proteínas e bancos · Modelagem estrutural e AlphaFold · CRISPR: fundamentos, aplicações e ética |
| 3 — Avançado | 11 Single Cell e Multi-Omics | scRNA-seq · Populações celulares · Integração multiômica |
| 3 — Avançado | 12 Machine Learning e IA | Fundamentos · Classificação, agrupamento e avaliação · IA na genômica: limitações e responsabilidade |

Avaliações: cada módulo tem 6 questões (mínimo exigido: 5). A avaliação final tem 36 questões, 3 por módulo (mínimo exigido: 30). A nota mínima é `course.passingScore` / `course.finalExamPassingScore` em `data/config.json` (padrão 0,7).

## Identificadores estáveis

- Módulo: `mNN` (ex.: `m07`). Aula: `mNN-aNN` (ex.: `m07-a02`). Exercício: `mNN-aNN-eN`. Questão de módulo: `mNN-qN`. Questão final: `f-mNN-N`. Avaliação final: `final`.
- **Nunca reutilize nem renomeie ids publicados**: o progresso dos estudantes e a futura certificação dependem deles. Para remover uma aula, retire-a e registre no CHANGELOG; não reaproveite o id.
- Slugs formam as URLs (`curso/<slug-do-módulo>/<slug-da-aula>.html`). Mudar um slug quebra links: se for inevitável, adicione um redirecionamento no mapa `LEGACY` de `tools/build.mjs`.
- Mudanças de conteúdo relevantes (novas aulas, questões alteradas) devem incrementar `course.curriculumVersion`.

## Como adicionar uma aula

1. Em `data/curso/mNN.json`, adicione ao array `lessons`:

```json
{
  "id": "m05-a04",
  "slug": "minha-nova-aula",
  "title": "Título da aula",
  "minutes": 15,
  "objectives": ["…"],
  "keyConcepts": ["…"],
  "summary": "Resumo em um parágrafo.",
  "glossary": ["fastq", "phred"],
  "references": [{ "text": "Autor A et al. Título. Revista, vol(n): pág., ano.", "url": "https://doi.org/…" }],
  "exercises": [
    { "id": "m05-a04-e1", "type": "mc", "prompt": "Pergunta?", "options": ["A", "B", "C", "D"], "answer": 1, "explanation": "Por que B está correta." },
    { "id": "m05-a04-e2", "type": "tf", "prompt": "Afirmação.", "answer": true, "explanation": "Justificativa." }
  ]
}
```

2. Crie `content/aulas/m05-a04.html` com o texto da aula:
   - seções `<h2 id="slug-da-secao">`, que viram o sumário;
   - uma seção final `<h2 id="exemplo">Exemplo prático</h2>` com `<div class="callout callout--example">`;
   - tabelas dentro de `<div class="table-wrap" tabindex="0">`;
   - links internos com `{{root}}` (ex.: `{{root}}laboratorio/index.html#gc`);
   - sem `<script>` e sem `style=""`; pelo menos 250 palavras.
3. Rode `npm run build`. O validador aponta campos ausentes, ids duplicados e termos de glossário inexistentes.
4. Rode `npm test` e `npm run refs` para conferir os DOIs.

## Como adicionar um módulo

Crie `data/curso/m13.json` com `id`, `number`, `slug`, `title`, `level` (1–3), `icon` (nome de `ICONS` em `tools/lib/html.mjs`), `summary`, `objectives`, `lessons` e `assessment` (≥ 5 questões). Adicione as aulas em `content/aulas/`. Inclua questões do novo módulo em `data/curso/avaliacao-final.json` (campo `module`). O validador avisa se a final não cobrir algum módulo.

## Como adicionar ou editar questões

- Múltipla escolha: `{ "type": "mc", "options": [...], "answer": <índice a partir de 0> }`.
- Verdadeiro/falso: `{ "type": "tf", "answer": true | false }`.
- `explanation` é obrigatória: explique por que a resposta está certa.
- Evite alternativas repetidas e enunciados ambíguos. Uma alteração de gabarito em questão publicada deve aparecer no CHANGELOG.
- As alternativas são embaralhadas a cada tentativa; a posição no JSON não importa, mas o índice em `answer` identifica a alternativa e não deve ser reaproveitado para outro conteúdo.
- Evite pistas: a correta não deve ser sistematicamente a mais longa (ou a segunda mais longa), distratores devem ser plausíveis (equívocos reais) e o gabarito V/F deve ficar equilibrado, sem palavras absolutas ("sempre", "nunca") como única marca das falsas. `npm test` (quiz-balance) reprova o conjunto se alguma estratégia de chute previsível atingir a nota mínima.

## Política científica

- Somente referências reais e verificáveis (DOI, documentação oficial, livros de instituições). Nunca invente autores, títulos, anos ou DOIs.
- Exemplos com dados **sintéticos** ou públicos; nada de dados de pacientes.
- Quando houver incerteza ou limitação, explicite-a no texto.
