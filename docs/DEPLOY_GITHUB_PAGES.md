# Publicação no GitHub Pages

O site é 100% estático e os arquivos gerados são versionados. Publicar consiste em levar o branch revisado para o branch configurado no GitHub Pages (hoje, `master`). Não há etapa de build no servidor.

## Checklist antes de publicar

1. `npm run build` sem erros (o único aviso esperado é o do CNPJ pendente).
2. `npm test`: todos os testes aprovados.
3. `npm run e2e` e `npm run links`: sem falhas (veja docs/TESTES_V2.md).
4. `git status` limpo; os arquivos gerados estão no commit.
5. Revisão do Pull Request do branch de desenvolvimento.

## Publicação

```bash
git push origin feature/portal-bioinformatica-v2   # envia o branch
# abrir Pull Request → revisar → merge em master
```

O GitHub Pages atualiza o site alguns minutos após o merge. Confira:

- `https://webmatte.com.br/Bioinformatica/` (início);
- `…/curso/`, uma aula, `…/aprendizado/`, `…/laboratorio/`;
- URLs antigas: `…/Estudos/rna-seq.html` e `…/blog/post.html?id=instalando-biopython`;
- `…/sitemap.xml` e `…/pagina-inexistente` (deve mostrar a 404 do portal).

## Arquivos relevantes

- `.nojekyll`: desativa o Jekyll, para que todos os arquivos sejam servidos como estão.
- `404.html`: o GitHub Pages usa o `404.html` da raiz do site publicado. Se o repositório for publicado em outro caminho, ajuste `site.siteUrl` em `data/config.json` (o caminho base do 404 deriva dele) e rode o build.
- `sitemap.xml`: gerado com as URLs canônicas.
- `robots.txt`: gerado, mas **crawlers só leem o robots.txt da raiz do domínio**. Como o portal fica em `/Bioinformatica/`, adicione ao `robots.txt` do site principal (webmatte.com.br):

  ```
  Sitemap: https://webmatte.com.br/Bioinformatica/sitemap.xml
  ```

  Também é possível enviar o sitemap pelo Google Search Console.

## Domínio, HTTPS e cabeçalhos

- O domínio personalizado e o HTTPS são configurados no repositório do site principal ou nas configurações do Pages; a V2 não altera essa configuração.
- O GitHub Pages não permite definir cabeçalhos HTTP próprios. A CSP é aplicada por `<meta http-equiv>`; `X-Frame-Options`, `frame-ancestors` e HSTS personalizados não estão disponíveis. Se forem necessários, use um CDN/proxy à frente do Pages (o que pode ter custo; decisão do responsável).

## Mudança de endereço

Para publicar em outro domínio ou caminho, altere `site.siteUrl` em `data/config.json` e rode `npm run build`: canonical, Open Graph, sitemap, robots e o 404 são regenerados. As páginas usam caminhos relativos e não precisam de mais nada.

## Desfazer uma publicação

Reverta o merge (`git revert -m 1 <commit-do-merge>`) e faça push; o Pages volta à versão anterior. O histórico do Git preserva todas as versões.
