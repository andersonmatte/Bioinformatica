# Roadmap V3 — aplicativo Android (WebView)

A V2 **não** inclui o aplicativo. Este documento descreve o que já está preparado e como integrar.

## O que a V2 já oferece

| Requisito | Situação na V2 |
| --- | --- |
| URLs estáveis | Slugs e ids estáveis; links internos explícitos para `index.html`; funciona em subdiretório, via `https://` ou com assets locais (`file://`/`appassets`) |
| Sem pop-ups obrigatórios | Nenhum `alert/confirm/prompt`; confirmações são inline e avisos usam toast. `window.open` não é usado (links externos usam `target="_blank"`, que o app deve interceptar) |
| Abstração de armazenamento | `assets/js/lib/storage.js`: `pickAdapter()` escolhe ponte nativa → LocalStorage → memória |
| Offline | Páginas estáticas sem dependências externas; aviso de conexão (`.net-banner`); a busca mostra uma mensagem se o índice não carregar |
| Áreas seguras | `env(safe-area-inset-*)` no cabeçalho, nas gavetas e nos avisos; `viewport-fit=cover` |
| Toque | Alvos ≥ 44 px, gaveta de navegação, sem dependência de hover |
| Tema | Respeita `prefers-color-scheme`; preferência persistida |
| Downloads | A exportação usa `Blob` + `<a download>`; o app precisa tratar (veja abaixo) |

## Ponte nativa de armazenamento

Se existir `window.PortalBioNative` com `getItem(key)`, `setItem(key, value)` e, opcionalmente, `removeItem(key)`, o portal usa esse armazenamento em vez do LocalStorage. Assim, o app pode persistir o progresso em `SharedPreferences`/`DataStore` e, no futuro, sincronizá-lo.

```kotlin
class PortalBioBridge(private val prefs: SharedPreferences) {
    @JavascriptInterface fun getItem(key: String): String? = prefs.getString(key, null)
    @JavascriptInterface fun setItem(key: String, value: String) { prefs.edit().putString(key, value).apply() }
    @JavascriptInterface fun removeItem(key: String) { prefs.edit().remove(key).apply() }
}

webView.settings.javaScriptEnabled = true
webView.settings.domStorageEnabled = true          // LocalStorage, caso a ponte não seja usada
webView.addJavascriptInterface(PortalBioBridge(prefs), "PortalBioNative")
```

Contrato: métodos síncronos; `getItem` devolve string ou `null`. Retornos de outro tipo (objeto, Promise) ou exceções são tratados como falha: a sessão passa a usar memória e não sobrescreve os dados nativos. Dados corrompidos recebem cópia em `pbio:backup:<timestamp>` (via `setItem`) antes do reinício.

Exponha a ponte **somente** para conteúdo do próprio portal (assets locais via `WebViewAssetLoader` ou o domínio oficial), nunca para páginas externas.

## Recomendações de integração

1. **Conteúdo local + atualização:** empacote o site gerado nos assets e sirva com `WebViewAssetLoader` (`https://appassets.androidplatform.net/…`), garantindo o funcionamento offline. Atualizações chegam com novas versões do app ou com um mecanismo próprio de download de pacote (a definir).
2. **Links externos:** em `shouldOverrideUrlLoading`, abra domínios externos no navegador (Custom Tabs) e mantenha os internos no WebView.
3. **Exportação de progresso:** implemente `setDownloadListener` para URLs `blob:` ou ofereça na ponte um método `saveFile(name, content)` (exigiria um pequeno ajuste em `pages/dashboard.js`).
4. **Importação:** `WebChromeClient.onShowFileChooser` para o `<input type="file">`.
5. **Voltar:** `onBackPressed` → `webView.canGoBack()`.
6. **Tema do sistema:** com `WebSettingsCompat.setAlgorithmicDarkening(false)`, o CSS do portal controla o modo escuro.
7. **Sem rastreamento:** manter a política da V2 (nenhum SDK de anúncios ou analytics sem consentimento e atualização da Política de Privacidade).

## Pendências para a V3

- Decidir entre conteúdo empacotado e remoto (ou híbrido com cache).
- Definir a sincronização (exige backend e conta de usuário; veja CERTIFICACAO_V3.md).
- Testes instrumentados no Android (Espresso + WebView) e revisão de acessibilidade com TalkBack.
- Atualizar a Política de Privacidade para o app.
