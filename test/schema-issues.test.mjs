// Structured-data contract (live-gate rule `schema`): Google's hard requirements for the JSON-LD both sites emit.
// Origin: GSC sclt.es «Data sets: Invalid string length in field description» (Critical, first detected 2026-08-24,
// zh province Dataset 47–49 chars); tiehoy.com /zh/lote/soria/ same error 12-22. No repo had a contract, no gate read
// Google's verdict.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { schemaEvalSource, schemaIssues } from '../design-tokens/clarity-probe.mjs';

const dataset = (description, extra = {}) => JSON.stringify({ '@context': 'https://schema.org', '@type': 'Dataset', name: 'TIE Lote 追踪 — Soria', description, license: 'https://creativecommons.org/licenses/by/4.0/', ...extra });

test('a 49-character Dataset description is a hit; 50 and 70 pass; 5001 fails', () => {
  const zh49 = 'Soria（西班牙）各警局 TIE/NIE lote 每周推进情况，来自 SCLT 的定期观测。X'; // 48 + 1
  assert.equal([...zh49].length, 49);
  assert.match(schemaIssues([dataset(zh49)])[0], /description 49 chars/);
  assert.deepEqual(schemaIssues([dataset('x'.repeat(50))]), []);
  assert.deepEqual(schemaIssues([dataset('Soria（西班牙）各警局 TIE/NIE 居留卡 lote 的每周推进情况：每个办事处本周与上周推进了多少，来自 SCLT 的定期观测数据。')]), []);
  assert.match(schemaIssues([dataset('x'.repeat(5001))])[0], /description 5001 chars/);
});

test('code points, not UTF-16 units: 50 CJK characters pass', () => {
  assert.deepEqual(schemaIssues([dataset('观'.repeat(50))]), []);
});

test('Dataset without license or name is a hit; nested Dataset (isPartOf) is judged too', () => {
  const noLicense = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Dataset', name: 'n', description: 'x'.repeat(60) });
  assert.match(schemaIssues([noLicense])[0], /without license/);
  const noName = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Dataset', description: 'x'.repeat(60), license: 'l' });
  assert.match(schemaIssues([noName])[0], /without name/);
  const nested = dataset('x'.repeat(60), { isPartOf: { '@type': 'Dataset', name: 'Spain TIE Lote Tracker', description: 'short', license: 'l' } });
  assert.match(schemaIssues([nested])[0], /isPartOf Dataset "Spain TIE Lote Tracker" description 5 chars/);
});

test('FAQPage: empty answer or missing question name is a hit; a full one passes', () => {
  const faq = (qs) => JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qs });
  assert.deepEqual(schemaIssues([faq([{ '@type': 'Question', name: '¿Mi TIE ya está lista?', acceptedAnswer: { '@type': 'Answer', text: 'Consulta tu lote.' } }])]), []);
  assert.match(schemaIssues([faq([{ '@type': 'Question', name: 'q', acceptedAnswer: { '@type': 'Answer', text: ' ' } }])])[0], /without answer text/);
  assert.match(schemaIssues([faq([{ '@type': 'Question', acceptedAnswer: { '@type': 'Answer', text: 'a' } }])])[0], /question 1 without name/);
});

test('BreadcrumbList: the last item needs no URL, earlier items do', () => {
  const bc = (items) => JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, ...it })) });
  assert.deepEqual(schemaIssues([bc([{ name: 'SCLT', item: 'https://sclt.es/' }, { name: 'TIE', item: 'https://sclt.es/tie/' }, { name: 'Madrid' }])]), []);
  assert.match(schemaIssues([bc([{ name: 'SCLT' }, { name: 'Madrid' }])])[0], /item 1 "SCLT" without item URL/);
});

test('unparseable JSON-LD and a missing schema.org context are hits; an array root and @graph are walked', () => {
  assert.match(schemaIssues(['{"@type": "Dataset",'])[0], /does not parse/);
  assert.match(schemaIssues([JSON.stringify({ '@type': 'Dataset', name: 'n', description: 'x'.repeat(60), license: 'l' })])[0], /without schema.org @context/);
  const arr = JSON.stringify([{ '@context': 'https://schema.org', '@type': 'Dataset', name: 'a', description: 'x'.repeat(60), license: 'l' }, { '@context': 'https://schema.org', '@type': 'Dataset', name: 'b', description: 'short', license: 'l' }]);
  assert.match(schemaIssues([arr])[0], /script 1\[1\] Dataset "b" description 5 chars/);
  const graph = JSON.stringify({ '@context': 'https://schema.org', '@graph': [{ '@type': 'Dataset', name: 'g', description: 'short', license: 'l' }] });
  assert.match(schemaIssues([graph])[0], /Dataset "g" description 5 chars/);
});

test('the page-side source runs standalone against a document (no module scope): hits and the empty case', () => {
  const run = (bodies) => new Function('document', `return ${schemaEvalSource()};`)({
    querySelectorAll: () => bodies.map((textContent) => ({ textContent })),
  });
  const short = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Dataset', name: 'n', description: 'short', license: 'l' });
  assert.match(run([short]).schema[0], /description 5 chars/);
  assert.deepEqual(run([dataset('x'.repeat(60))]), { schema: [] });
  assert.deepEqual(run([]), { schema: [] });
});
