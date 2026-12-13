#!/usr/bin/env node
/**
 * Regressão de segurança do sanitizador em navegadores reais, SEM CSP (apenas neste teste).
 * - Cada vetor de tests/security/payloads.mjs é sanitizado e carregado em uma página isolada.
 * - A página é exercitada (hover, foco, rolagem, cliques em links) e se verifica que nada executou.
 * - O DOM resultante é inspecionado: sem atributos de evento, elementos ativos, esquemas perigosos ou ids reservados.
 * - Controle: os mesmos vetores SEM sanitização precisam executar em parte, provando que o teste detecta execução.
 * Uso: node tests/e2e/security.mjs   (Chromium via Google Chrome; Firefox e WebKit se instalados pelo Playwright)
 */
import { chromium, firefox, webkit } from 'playwright-core';
import { sanitizeHtml } from '../../tools/lib/sanitize.mjs';
import { PAYLOADS } from '../security/payloads.mjs';

const RESERVED_IDS = ['page-data', 'conteudo', 'mobile-nav', 'header-q', 'mobile-q', 'rel-t', 'PortalBioNative'];
const doc = body => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>t</title></head><body><main id="host">${body}</main></body></html>`;

async function exercise(page) {
  await page.waitForTimeout(150);
  const els = await page.$$('main *');
  for (const el of els.slice(0, 40)) {
    await el.hover({ timeout: 300, force: true }).catch(() => {});
    await el.focus().catch(() => {});
  }
  await page.mouse.wheel(0, 400).catch(() => {});
  const risky = await page.$$eval('a[href]', as => as.map((a, i) => [i, a.protocol]).filter(([, p]) => !['http:', 'https:', 'mailto:'].includes(p)).map(([i]) => i));
  for (const i of risky) await page.locator('a[href]').nth(i).click({ timeout: 500, force: true, noWaitAfter: true }).catch(() => {});
  await page.waitForTimeout(200);
}

async function inspect(page) {
  return page.evaluate(reserved => {
    const issues = [];
    for (const el of document.querySelectorAll('main *')) {
      for (const a of el.attributes) {
        if (/^on/i.test(a.name)) issues.push(`atributo ${a.name}`);
        if (['style', 'srcdoc', 'formaction', 'action', 'data', 'xlink:href', 'name'].includes(a.name)) issues.push(`atributo ${a.name}`);
      }
      if (/^(SCRIPT|IFRAME|FRAME|OBJECT|EMBED|SVG|MATH|STYLE|FORM|INPUT|BUTTON|BASE|META|LINK|TEMPLATE|TEXTAREA|NOSCRIPT|SELECT)$/i.test(el.tagName)) issues.push(`elemento ${el.tagName}`);
      if (el.id && reserved.includes(el.id)) issues.push(`id reservado ${el.id}`);
    }
    for (const a of document.querySelectorAll('main a[href]')) if (!['http:', 'https:', 'mailto:'].includes(a.protocol)) issues.push(`href ${a.protocol}`);
    for (const img of document.querySelectorAll('main img')) {
      if (img.getAttribute('src') && !/^(https?:|data:image\/(png|jpeg|gif|webp);base64,)/i.test(img.src)) issues.push(`img src ${img.src.slice(0, 30)}`);
      if (img.srcset && /(^|,)\s*[a-z][a-z0-9+.-]*:(?!\/\/)/i.test(img.srcset)) issues.push('srcset com esquema');
    }
    if (window.PortalBioNative !== undefined) issues.push('window.PortalBioNative definido');
    return issues;
  }, RESERVED_IDS);
}

async function runEngine(name, type, opts) {
  let browser;
  try { browser = await type.launch(opts); } catch (e) { return { name, skipped: e.message.split('\n')[0] }; }
  const ctx = await browser.newContext({ bypassCSP: true });
  const failures = [];
  let controlExecuted = 0;
  for (const [label, raw] of PAYLOADS) {
    for (const mode of ['sanitizado', 'controle']) {
      const page = await ctx.newPage();
      let dialogs = 0;
      page.on('dialog', d => { dialogs++; d.dismiss().catch(() => {}); });
      const html = doc(mode === 'sanitizado' ? sanitizeHtml(raw) : raw);
      // Origem HTTP real (interceptada): URLs relativas resolvem e imagens inexistentes disparam erro de carga.
      await page.route('http://sec.test/**', r => (new URL(r.request().url()).pathname === '/'
        ? r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html })
        : r.fulfill({ status: 404, contentType: 'text/plain', body: '' })));
      await page.goto('http://sec.test/', { waitUntil: 'load', timeout: 5000 }).catch(() => {});
      await exercise(page);
      const pwn = await page.evaluate(() => window.__pwn).catch(() => undefined);
      if (mode === 'controle') {
        if (pwn || dialogs) controlExecuted++;
      } else {
        if (pwn || dialogs) failures.push(`${label}: EXECUTOU`);
        const issues = await inspect(page).catch(e => [`falha ao inspecionar: ${e.message}`]);
        if (issues.length) failures.push(`${label}: ${[...new Set(issues)].join('; ')}`);
      }
      await page.close();
    }
  }
  await browser.close();
  return { name, failures, controlExecuted };
}

const engines = [['chromium', chromium, { channel: 'chrome' }], ['firefox', firefox, {}], ['webkit', webkit, {}]];
let failed = false;
let ran = 0;
for (const [name, type, opts] of engines) {
  const r = await runEngine(name, type, opts);
  if (r.skipped) { console.log(`  - ${name}: não disponível (${r.skipped})`); continue; }
  ran++;
  // O controle precisa detectar execução em uma parte relevante dos vetores; do contrário o teste não prova nada.
  const controlOk = r.controlExecuted >= 10;
  const ok = !r.failures.length && controlOk;
  if (!ok) failed = true;
  console.log(`  ${ok ? '✔' : '✖'} ${name}: ${PAYLOADS.length} vetores sanitizados sem execução e sem resíduos perigosos (${r.failures.length} falha(s)); controle sem sanitização executou ${r.controlExecuted} vetor(es)`);
  for (const f of r.failures) console.log(`      ${f}`);
  if (!controlOk) console.log('      controle insuficiente: o teste não detectou execução nos vetores não sanitizados');
}
if (!ran) { console.log('Nenhum navegador disponível.'); process.exit(1); }
process.exit(failed ? 1 : 0);
