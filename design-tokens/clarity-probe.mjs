// Rendered clarity probe — runs inside the page (Playwright page.evaluate(clarityProbe)).
// Measures what the static check-css gate cannot: the colors and opacity the browser actually paints.
//   translucent — visible element (area ≥ 400px²) whose effective opacity < 1, outside transient states
//   gradient    — visible element painting a gradient background
//   contrast    — visible text below 4.5:1 (3:1 for ≥ 24px, or ≥ 18.66px bold) against its painted background
//   blur        — anything that paints soft instead of sharp (zhiyi 11-30: «绝对不允许模糊的存在，一点也不允许»):
//                 translucent background or text colour (alpha < 1), filter / backdrop-filter, text-shadow, blend
//                 modes, SVG fill/stroke opacity, text under 12px or thinner than 400, a raster <img> painted larger
//                 than its pixels at the page's devicePixelRatio
//   families    — colour families the page paints (text, background, border, SVG fill/stroke): neutrals (chroma <
//                 0.1; brand orchid #76506c is 0.149, a colour) are one, hues within 25° are one. A page may paint at most FAMILY_LIMIT (元要求-页面与视觉 §五,
//                 zhiyi 11-30 «≤4 色系»); above it every family is listed. How often a family is used is not capped.
//                 A third-party brand mark keeps its owner's colours and is not counted: the consumer tags it
//                 [data-brand-mark] (zhiyi 11-30 «要遵守人家原来的色彩…不可硬改»: Chrome's four colours, the App Store mark).
// Returns { translucent, gradient, contrast, blur, families } arrays of short descriptors.
export function clarityProbe() {
  const parse = (c) => { const m = c.match(/[\d.]+/g); if (!m) return null; const [r, g, b, a = 1] = m.map(Number); return { r, g, b, a }; };
  const lum = ({ r, g, b }) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
    .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const visible = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const bgOf = (e) => {
    for (let n = e; n; n = n.parentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c && c.a >= 1) return c; }
    return { r: 252, g: 251, b: 248, a: 1 };
  };
  const name = (e) => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : ''}`;
  const out = { translucent: [], gradient: [], contrast: [], blur: [], families: [] };
  const FAMILY_LIMIT = 4;
  const painted = new Map(); // "r,g,b" -> first element painting it
  const paint = (c, e) => { const p = c && parse(c); if (p && p.a > 0) { const k = `${p.r},${p.g},${p.b}`; if (!painted.has(k)) painted.set(k, name(e)); } };
  const translucent = (c) => { const p = c && parse(c); return p && p.a > 0 && p.a < 1; };
  const dpr = window.devicePixelRatio || 1;
  for (const e of [document.documentElement, document.body, ...document.querySelectorAll('body *')]) {
    if (!visible(e)) continue;
    const s = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    const op = parseFloat(s.opacity);
    if (op > 0 && op < 1 && r.width * r.height >= 400 && !e.matches(':hover, :active, :focus')) out.translucent.push(`${name(e)} opacity ${op}`);
    if (/gradient\(/.test(s.backgroundImage)) out.gradient.push(name(e));
    const hasText = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const brand = e.closest('[data-brand-mark]');
    if (!brand) paint(s.backgroundColor, e);
    for (const side of ['Top', 'Right', 'Bottom', 'Left']) if (!brand && parseFloat(s[`border${side}Width`]) > 0 && s[`border${side}Style`] !== 'none') paint(s[`border${side}Color`], e);
    if (e.closest('svg') && !brand) { if (s.fill !== 'none') paint(s.fill, e); if (s.stroke !== 'none') paint(s.stroke, e); }
    if (translucent(s.backgroundColor)) out.blur.push(`${name(e)} background ${s.backgroundColor}`);
    if (s.filter !== 'none') out.blur.push(`${name(e)} filter ${s.filter}`);
    if (s.backdropFilter && s.backdropFilter !== 'none') out.blur.push(`${name(e)} backdrop-filter ${s.backdropFilter}`);
    if (s.mixBlendMode !== 'normal' || (s.backgroundBlendMode && s.backgroundBlendMode !== 'normal')) out.blur.push(`${name(e)} blend ${s.mixBlendMode}/${s.backgroundBlendMode}`);
    if (e.closest('svg') && (parseFloat(s.fillOpacity) < 1 || parseFloat(s.strokeOpacity) < 1)) out.blur.push(`${name(e)} svg opacity ${s.fillOpacity}/${s.strokeOpacity}`);
    if (e.tagName === 'IMG' && e.complete && e.naturalWidth && !/\.svg(\?|$)/i.test(e.currentSrc)) {
      const need = r.width * dpr;
      if (e.naturalWidth + 1 < need) out.blur.push(`${name(e)} ${e.currentSrc.split('/').pop().slice(0, 40)} ${e.naturalWidth}px painted at ${Math.round(need)}px`);
    }
    if (!hasText) continue;
    if (s.textShadow !== 'none') out.blur.push(`${name(e)} text-shadow`);
    if (translucent(s.color)) out.blur.push(`${name(e)} text colour ${s.color}`);
    if (parseFloat(s.fontSize) < 12) out.blur.push(`${name(e)} "${e.textContent.trim().slice(0, 20)}" ${s.fontSize}`);
    if (parseInt(s.fontWeight, 10) < 400) out.blur.push(`${name(e)} "${e.textContent.trim().slice(0, 20)}" weight ${s.fontWeight}`);
    if (e.closest('svg')) continue;
    if (!brand) paint(s.color, e);
    const fg = parse(s.color); if (!fg || fg.a === 0) continue;
    const size = parseFloat(s.fontSize); const bold = parseInt(s.fontWeight, 10) >= 700;
    const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
    const cr = ratio(fg, bgOf(e));
    if (cr < need) out.contrast.push(`${name(e)} "${e.textContent.trim().slice(0, 30)}" ${cr.toFixed(2)} < ${need}`);
  }
  let neutral = null; const fams = [];
  for (const [k, who] of painted) {
    const [r, g, b] = k.split(',').map((v) => Number(v) / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    if (d < 0.1) { neutral ??= who; continue; }
    const hue = (mx === r ? 60 * (((g - b) / d) % 6) : mx === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4)) + 360;
    const h = hue % 360;
    const hex = '#' + k.split(',').map((v) => Number(v).toString(16).padStart(2, '0')).join('');
    const f = fams.find((x) => Math.min(Math.abs(h - x.hue), 360 - Math.abs(h - x.hue)) <= 25);
    if (f) f.cols.push(`${hex} ${who}`); else fams.push({ hue: h, cols: [`${hex} ${who}`] });
  }
  const all = [...(neutral ? [`neutral ${neutral}`] : []), ...fams.map((f) => f.cols.slice(0, 3).join(' / '))];
  if (all.length > FAMILY_LIMIT) out.families = all;
  return out;
}

// Structured-data contract (zhiyi 12-22, GSC sclt.es «Data sets: Invalid string length in field description», Critical,
// first detected 2026-08-24 and never caught: the zh Dataset description was 47–49 characters on 20 province pages;
// tiehoy.com /zh/lote/soria/ carried the same error). Hand-written JSON-LD templates had no contract in any repo and
// no gate read Google's verdict. This probe checks every <script type="application/ld+json"> against Google's hard
// requirements for the types both sites emit; a hit is a Google ERROR → the item loses rich-result eligibility, so the
// gate treats `schema` like `blur` / `families`: zero is the only pass.
//   Dataset      name non-empty; description 50–5000 characters (code points); license present (Google recommended,
//                flagged as a warning on every tiehoy province page 12-22 — a warning today, a critical tomorrow)
//   FAQPage      every Question has a name and a non-empty acceptedAnswer.text
//   BreadcrumbList  every ListItem has a name; every item but the last has an item/@id URL
//   any script   must parse as JSON and carry @context schema.org
// Pure helper for tests and for the browser probe below; `texts` = the script bodies.
export function schemaIssues(texts) {
  const out = [];
  const len = (s) => (typeof s === 'string' ? [...s].length : 0);
  const str = (v) => (typeof v === 'string' ? v : v && typeof v === 'object' && typeof v['@value'] === 'string' ? v['@value'] : '');
  const walk = (node, path, hit) => {
    if (Array.isArray(node)) { node.forEach((n, i) => walk(n, `${path}[${i}]`, hit)); return; }
    if (!node || typeof node !== 'object') return;
    const type = Array.isArray(node['@type']) ? node['@type'].join('|') : node['@type'];
    if (type === 'Dataset') {
      const name = str(node.name), desc = str(node.description), n = len(desc);
      if (!name) hit(`${path} Dataset without name`);
      if (n < 50 || n > 5000) hit(`${path} Dataset "${name.slice(0, 40)}" description ${n} chars (Google: 50–5000)`);
      if (!node.license) hit(`${path} Dataset "${name.slice(0, 40)}" without license`);
    }
    if (type === 'FAQPage') {
      const qs = Array.isArray(node.mainEntity) ? node.mainEntity : node.mainEntity ? [node.mainEntity] : [];
      if (!qs.length) hit(`${path} FAQPage without mainEntity`);
      qs.forEach((q, i) => {
        if (!str(q && q.name)) hit(`${path} FAQPage question ${i + 1} without name`);
        const a = q && q.acceptedAnswer; const t = Array.isArray(a) ? a.map((x) => str(x && x.text)).join('') : str(a && a.text);
        if (!t.trim()) hit(`${path} FAQPage "${str(q && q.name).slice(0, 40)}" without answer text`);
      });
    }
    if (type === 'BreadcrumbList') {
      const items = Array.isArray(node.itemListElement) ? node.itemListElement : [];
      items.forEach((it, i) => {
        if (!str(it && it.name)) hit(`${path} BreadcrumbList item ${i + 1} without name`);
        const ref = it && (it.item && (typeof it.item === 'string' ? it.item : it.item['@id'] || it.item.url) || it['@id']);
        if (i < items.length - 1 && !ref) hit(`${path} BreadcrumbList item ${i + 1} "${str(it && it.name).slice(0, 30)}" without item URL`);
      });
    }
    for (const [k, v] of Object.entries(node)) if (k !== '@context' && v && typeof v === 'object') walk(v, `${path}.${k}`, hit);
  };
  texts.forEach((text, i) => {
    let data;
    try { data = JSON.parse(text); } catch (e) { out.push(`script ${i + 1} JSON-LD does not parse: ${String(e.message || e).slice(0, 60)}`); return; }
    const root = Array.isArray(data) ? data : [data];
    const ctx = root.map((d) => (d && d['@context']) || (d && d['@graph'] && d['@context']));
    if (!ctx.some((c) => typeof c === 'string' ? /schema\.org/.test(c) : c && JSON.stringify(c).includes('schema.org'))) out.push(`script ${i + 1} JSON-LD without schema.org @context`);
    root.forEach((d, j) => walk(d && d['@graph'] ? d['@graph'] : d, `script ${i + 1}${root.length > 1 ? `[${j}]` : ''}`, (m) => out.push(m)));
  });
  return out;
}

// Browser side: collect the page's JSON-LD bodies and judge them. Returns { schema: [descriptors] }.
export function schemaProbe() {
  const texts = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent || '');
  return { schema: schemaIssues(texts) };
}

// The source `page.evaluate` runs: both functions re-declared inside the page, because a module export is not in
// scope there. (12-22: `(${fn})` alone evaluates a function expression and binds nothing — schemaProbe then threw
// ReferenceError in SCLT CI 51014050006 and rolled the release back; this builder is unit-tested against a fake document.)
export function schemaEvalSource() {
  return `(() => { const schemaIssues = ${schemaIssues.toString()}; return (${schemaProbe.toString()})(); })()`;
}

// Rendered spacing probe (opt-in: live-gate --spacing; zhiyi apply 2026-12-06, 元要求-页面与视觉 §五): every visible
// element's padding, block margins and flex/grid gaps must be a step of the spacing scale (tokens.css --tie-space-*).
// Inline margins are skipped (auto centring resolves to arbitrary px). 0 and 1px (hairline offset) pass.
// stack — the page's top-level blocks (the first element under <main> with two or more children, and every .th-stack):
//   the space between two adjacent blocks must be one semantic step (--tie-space-block / --tie-space-section, read from
//   the page's own tokens) or 0; any other gap is listed. The page container owns this space (th-stack).
// Returns { spacing, stack } — one descriptor per off-scale value / off-rhythm gap.
export function spacingProbe() {
  const SCALE = new Set([0, 1, 2, 4, 8, 12, 16, 24, 32, 40, 48, 64, 80]);
  const name = (e) => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : ''}`;
  const out = { spacing: [], stack: [] };
  const root = getComputedStyle(document.documentElement);
  const step = (v) => parseFloat(root.getPropertyValue(v)) || NaN;
  const RHYTHM = new Set([0, step('--tie-space-block'), step('--tie-space-section')]);
  const shown = (e) => { const r = e.getBoundingClientRect(); return r.height > 0 && getComputedStyle(e).display !== 'none'; };
  const containers = new Set(document.querySelectorAll('.th-stack'));
  let top = document.querySelector('main');
  while (top && [...top.children].filter(shown).length === 1) top = [...top.children].find(shown);
  if (top) containers.add(top);
  for (const c of containers) {
    const kids = [...c.children].filter(shown);
    for (let i = 1; i < kids.length; i++) {
      const gap = Math.round(kids[i].getBoundingClientRect().top - kids[i - 1].getBoundingClientRect().bottom);
      if (!RHYTHM.has(gap)) out.stack.push(`${name(c)}: ${name(kids[i - 1])} → ${name(kids[i])} ${gap}px`);
    }
  }
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('svg') || e.closest('[data-brand-mark]')) continue;
    const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
    if (r.width === 0 || r.height === 0 || s.display === 'none' || s.visibility === 'hidden') continue;
    const props = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'marginTop', 'marginBottom'];
    if (/flex|grid/.test(s.display)) props.push('rowGap', 'columnGap');
    for (const p of props) {
      const v = s[p]; if (!v || v === 'normal') continue;
      const n = Math.abs(parseFloat(v));
      if (!Number.isNaN(n) && !SCALE.has(Math.round(n * 100) / 100)) out.spacing.push(`${name(e)} ${p} ${v}`);
    }
  }
  return out;
}
