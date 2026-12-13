# Certificação — estudo para a V3

A V2 **não emite certificados**. A página `certificacao/index.html` é apenas informativa e mostra, com os dados locais, quais critérios o estudante já cumpriu.

## O que já está preparado

- Ids estáveis de módulos, aulas e avaliações, além de `courseId` e `curriculumVersion` (`data/config.json`).
- Registros com data: aulas (`completedAt`), módulos (`completedAt`), tentativas (`at`, acertos, nota) e aprovação (`passedAt`).
- Critérios explícitos em `assets/js/lib/progress.js`:
  - todas as aulas marcadas como lidas;
  - aprovação nas 12 avaliações de módulo (nota mínima `passingScore`);
  - aprovação na avaliação final (`finalExamPassingScore`).
- `completionRecord(state, curriculum, config)` gera um registro estruturado (módulos, melhores notas, datas, versão do currículo, `workloadHours`) com aviso de que não é certificado.
- Campo `workloadHours` reservado; **hoje `null`**: a carga horária ainda precisa ser definida pela instituição.

## Por que o LocalStorage não basta

- O estudante pode editar o LocalStorage ou importar um JSON alterado. Não há como provar que as aprovações são legítimas.
- Não há identificação: o registro não está ligado a uma pessoa.
- Não há verificação por terceiros: quem recebe o certificado não tem como confirmar sua autenticidade.
- As questões e respostas estão no código cliente; uma avaliação certificadora precisa de banco de questões protegido.

## Alternativa A — PDF gerado no navegador

O navegador gera um PDF a partir do `completionRecord`, com nome digitado pelo estudante.

- Prós: sem servidor, sem custo, rápido de implementar.
- Contras: falsificável, sem verificação e sem valor como comprovação. No máximo, um "comprovante de estudo pessoal".
- Se adotada, o documento deve dizer claramente que é uma **declaração de estudo autodeclarada**, sem validação.

## Alternativa B — certificado verificável com backend

1. Conta do estudante (e-mail verificado) e consentimento LGPD (finalidade, retenção, direitos do titular).
2. Avaliações aplicadas pelo servidor: banco de questões não exposto, sorteio, limite de tentativas e registro de tempo.
3. Progresso sincronizado no servidor (a ponte de armazenamento da V2 facilita a migração).
4. Emissão com código único e URL pública de verificação (`/certificados/<código>`), contendo nome, curso, versão do currículo, carga horária e data.
5. Assinatura digital (por exemplo, PDF assinado ou credencial verificável) e trilha de auditoria.

- Prós: verificável e confiável.
- Contras: exige infraestrutura, manutenção, custos recorrentes (hospedagem e e-mail), política de privacidade revisada e decisões institucionais (carga horária, responsável legal, CNPJ no documento).

## Recomendação

Adotar a **Alternativa B** quando houver decisão institucional e orçamento. Até lá, manter a V2 sem certificado, porque um PDF não verificável (A) pode ser confundido com comprovação formal. Caso seja necessário antes, usar a Alternativa A apenas como "declaração de estudo autodeclarada", com o aviso em destaque.

## Decisões pendentes (responsável: Webmatte)

- Carga horária oficial do curso e de cada módulo.
- Natureza do certificado (curso livre). Emissora prevista: Webmatte Soluções Web; certificado de Bioinformática previsto como gratuito.
- Dados institucionais no certificado (CNPJ 17.503.896/0001-24).
- Política de retenção de dados e base legal (LGPD).
