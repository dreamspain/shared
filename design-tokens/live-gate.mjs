#!/usr/bin/env node
/**
 * Live visual clarity gate (shared by tiehoy-web and sclt.es releases).
 * Renders each page at 402×874, devicePixelRatio 3 (the phones zhiyi reads on), in Playwright Chromium (consumer
 * provides @playwright/test) and runs clarityProbe: translucent elements, gradient backgrounds, text under 4.5:1, blur
 * and colour families. Translucent / gradient / contrast ratchet against the consumer's baseline; blur and more than
 * 4 colour families take no baseline — any hit fails (zhiyi 11-30 «绝对不允许模糊的存在，一点也不允许»; 元要求-页面与视觉
 * §五 «≤4 色系»). A failure exits 1 so the release phase fails (and rolls back / alerts).
 *
 * --pages  JSON list of { "path": "/tie/" } or { "id": "loteNotify", "lang": "es", "params": {...} }
 *          (ids resolve through this package's route contract, so renames never break the list)
 * --spacing  also run spacingProbe (padding / block margins / gaps on the --tie-space-* scale), ratcheting per page
 *           (tiehoy-web; zhiyi apply 2026-12-06). --spacing-only runs spacingProbe alone (an all-page-types list whose
 *           pages the clarity rules have not been baselined on).
 * Usage: live-gate.mjs --origin <url> --pages <pages.json> --baseline <baseline.json> [--spacing | --spacing-only] [--update-baseline]
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { pathFor } from '../dist/index.js';
import { clarityProbe, schemaEvalSource, spacingProbe } from './clarity-probe.mjs';

const args = process.argv.slice(2);
const argOf = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const origin = (argOf('--origin') || '').replace(/\/$/, '');
const pagesFile = argOf('--pages');
const baselineFile = argOf('--baseline');
if (!origin || !pagesFile || !baselineFile) {
  console.error('usage: live-gate.mjs --origin <url> --pages <pages.json> --baseline <baseline.json> [--spacing | --spacing-only] [--update-baseline]');
  process.exit(2);
}
const pages = JSON.parse(readFileSync(resolve(pagesFile), 'utf8'));
const baseline = existsSync(resolve(baselineFile)) ? JSON.parse(readFileSync(resolve(baselineFile), 'utf8')) : {};
const next = {};
const failures = [];
const ZERO = new Set(['blur', 'families', 'schema']); // no baseline, no ratchet: zero is the only pass (schema: Google ERROR = no rich result)
// Playwright's default headless UA gets Cloudflare's block page on sclt.es: the gate then measured that page, not
// ours (12-20 SCLT CI 50684013829 rolled back on the block page's 300-weight text). A real phone UA reaches the site,
// as SCLT scripts/check-vertical-gaps.mjs learned the same day; a page that still shows the wall is «not measured».
const PHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const BOT_WALL = '#cf-wrapper, #challenge-form, #cf-challenge-running, .cf-error-details';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, userAgent: PHONE_UA });
  for (const entry of pages) {
    const path = entry.path ?? pathFor(entry.id, entry.lang, entry.params);
    const key = entry.path ?? `${entry.id}:${entry.lang}`;
    const url = origin + path;
    // The release host is the cita machine: a phone reconnecting on USB adds or drops a network interface and Chromium
    // aborts the navigation with ERR_NETWORK_CHANGED (12-22: two tiehoy releases rolled back on it, both pages fine).
    // That is the host, not the page: retry only that error, up to three times; anything else fails as before.
    for (let attempt = 1; ; attempt++) {
      try {
        await page.goto(url, { waitUntil: 'load', timeout: 45000 });
        break;
      } catch (error) {
        if (attempt >= 3 || !String(error?.message).includes('net::ERR_NETWORK_CHANGED')) throw error;
        await page.waitForTimeout(3000);
      }
    }
    await page.waitForTimeout(2500);
    if (await page.locator(BOT_WALL).count()) {
      failures.push(`not measured ${url}: Cloudflare block page, not ours`);
      continue;
    }
    const spacingOnly = args.includes('--spacing-only');
    const found = spacingOnly ? {} : await page.evaluate(clarityProbe);
    // Structured data: the helper is a module export, so it is re-declared inside the page before the probe runs.
    if (!spacingOnly) Object.assign(found, await page.evaluate(schemaEvalSource()));
    if (spacingOnly || args.includes('--spacing')) Object.assign(found, await page.evaluate(spacingProbe));
    next[key] = Object.fromEntries(Object.entries(found).map(([k, v]) => [k, v.length]));
    for (const [rule, hits] of Object.entries(found)) {
      const allowed = ZERO.has(rule) ? 0 : baseline[key]?.[rule] ?? 0;
      if (hits.length > allowed) failures.push(`${rule} ${url}: ${hits.length} > baseline ${allowed}\n    ${hits.slice(0, 6).join('\n    ')}`);
    }
  }
} finally {
  await browser.close();
}
if (args.includes('--update-baseline')) {
  writeFileSync(resolve(baselineFile), JSON.stringify(next, null, 2) + '\n');
  console.log(`live clarity baseline written (${Object.keys(next).length} pages)`);
} else if (failures.length) {
  console.error('Live visual clarity gate FAILED:\n  ' + failures.join('\n  '));
  process.exit(1);
} else {
  console.log(`Live visual clarity gate PASS: ${Object.keys(next).length} pages`);
}
