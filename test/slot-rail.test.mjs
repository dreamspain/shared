import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SlotRail } from "../dist/slot-rail/index.js";

const site = { apiBase: "https://api.tiehoy.com", assetOrigin: "", dotsLabel: "Promotions", slideLabel: (n) => `Slide ${n}` };
const topicCard = (slug, label, badge) => ({
  id: `topic-${slug}`, type: "topic", source: "owned", lang: "es", eyebrow: label, title: "", badge,
  cta: { label, url: `/es/guides/${slug}/` }, campaignToken: `topic_slot_${slug}`,
});
const render = (adSlot, extra = {}) => renderToStaticMarkup(createElement(SlotRail, { adSlot, site, ...extra }));

test("a topic card is the standard card: corner badge, one line, arrow — no quote, no peek strip", () => {
  const html = render({ context: "hub", layout: "single", cards: [topicCard("no-hay-citas-disponibles", "ICP muestra más citas de 0 a 7 h y los jueves", "AL PEDIR CITA")] });
  assert.match(html, /class="th-rail th-rail--single"/);
  assert.match(html, /<span class="th-rail-badge">AL PEDIR CITA<\/span>/);
  assert.match(html, /<span class="th-rail-eyebrow">ICP muestra más citas de 0 a 7 h y los jueves<\/span>/);
  assert.match(html, /class="th-rail-arrow"/);
  assert.doesNotMatch(html, /th-rail-strip|th-rail--strip|th-rail-quote|th-rail-link--guide|<q /);
  assert.doesNotMatch(html, /th-rail-title/, "no empty second line");
});

test("several cards turn as the finalized carousel with dots (zhiyi 10-15), never a strip", () => {
  const html = render({ context: "hub", layout: "carousel", cards: [topicCard("a", "Uno", "X"), topicCard("b", "Dos", "Y")] });
  assert.match(html, /th-rail--carousel/);
  assert.match(html, /class="th-rail-dots"/);
  assert.equal((html.match(/class="th-rail-dot( |")/g) || []).length, 2);
  assert.match(html, /aria-label="Slide 2"/);
});

test("more cards than one dot row holds: the same two lines around «‹ 1 / 15 ›» (zhiyi 01-01), up to 14 stay dots", () => {
  const cards = (n) => Array.from({ length: n }, (_, i) => topicCard(`c${i}`, `Card ${i}`, "X"));
  const dots = render({ context: "hub", layout: "carousel", cards: cards(14) });
  assert.equal((dots.match(/class="th-rail-dot( |")/g) || []).length, 14);
  assert.doesNotMatch(dots, /th-rail-count/);
  const counter = render({ context: "hub", layout: "carousel", cards: cards(15) });
  assert.match(counter, /class="th-rail-dots th-rail-dots--counter"/);
  assert.match(counter, /<span class="th-rail-count" aria-hidden="true">1 \/ 15<\/span>/);
  assert.equal((counter.match(/class="th-rail-dot( |")/g) || []).length, 0, "no dot row past 14");
  assert.match(counter, /aria-label="Slide 15"[^>]*>‹</, "back from the first card goes to the last");
  assert.match(counter, /aria-label="Slide 2"[^>]*>›</);
  assert.equal((counter.match(/th-rail-dots-line/g) || []).length, 2, "the finalized line motif stays");
});

test("sclt.es shows no amount on alert cards; tiehoy does", () => {
  const alert = { id: "ext", type: "app", source: "owned", lang: "es", eyebrow: "Alerta de lote", title: "", badge: "Chrome",
    price: { current: "3,99 €", currency: "EUR" }, icon: { type: "cws-badge", url: "https://x/badge.png" },
    cta: { label: "Alerta", url: "https://chromewebstore.google.com/x" }, campaignToken: "t" };
  const slot = { context: "hub", layout: "single", cards: [alert] };
  assert.match(render(slot), /th-rail-app-price/);
  assert.doesNotMatch(renderToStaticMarkup(createElement(SlotRail, { adSlot: slot, site: { ...site, showPrice: false } })), /th-rail-app-price/);
});

test("no cards renders nothing", () => {
  assert.equal(render({ context: "hub", layout: "single", cards: [] }), "");
  assert.equal(render(null), "");
});

test("the stylesheet carries no strip layout and no raw colour", () => {
  const css = readFileSync(new URL("../slot-rail/slot-rail.css", import.meta.url), "utf8");
  assert.doesNotMatch(css, /th-rail--strip|th-rail-strip|th-rail-quote|th-rail-link--guide/);
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/);
});
