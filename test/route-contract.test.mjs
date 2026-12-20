import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

import {
  LEGACY_ROUTES,
  LOCALES,
  ROUTES,
  ROUTE_IDS,
  alternatesFor,
  canonicalFor,
  matchRoute,
  pathFor,
  registryVersion,
  resolveLegacyPath,
  routerPattern,
  toJSON,
  validateManifest,
} from "@dreamspain/tiehoy-route-contract";

const repositoryRoot = fileURLToPath(new URL("..", import.meta.url));

function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

function throws(fn, message) {
  assert.throws(fn, /route-contract/, message);
}

// The mandated source registry currently declares 33 IDs; this is a
// fidelity guard so unknown routes are never invented by the producer package.
test("exports the complete source manifest and explicit legacy dispositions", () => {
  assert.equal(ROUTE_IDS.length, 42);
  assert.equal(Object.keys(ROUTES).length, 42);
  assert.deepEqual(LOCALES, ["en", "es", "fr", "ru", "zh", "ar"]);
  assert.deepEqual(
    LEGACY_ROUTES,
    [
      { match: "exactOrTrailingSlash", path: "/es", action: "redirect", status: 301, to: "home", locale: "es" },
      { match: "prefix", path: "/tie/", action: "notFound", status: 404 },
      { match: "prefix", path: "/oficina/", action: "notFound", status: 404 },
      { match: "prefix", path: "/oficinas/", action: "notFound", status: 404 },
      { match: "prefix", path: "/office/", action: "notFound", status: 404 },
      { match: "exactOrTrailingSlash", path: "/residence-renewal", action: "gone", status: 410 },
      { match: "exactOrTrailingSlash", path: "/es/renovacion-residencia", action: "gone", status: 410 },
      { match: "exactOrTrailingSlash", path: "/renewal", action: "gone", status: 410 },
      { match: "exactOrTrailingSlash", path: "/es/renovacion", action: "gone", status: 410 },
      { match: "exact", path: "/tiger/", action: "redirect", status: 301, to: "mentorTiger", locale: "zh" },
      { match: "exact", path: "/en/tiger/", action: "redirect", status: 301, to: "mentorTiger", locale: "en" },
      { match: "exact", path: "/es/tiger/", action: "redirect", status: 301, to: "mentorTiger", locale: "es" },
      { match: "exact", path: "/fr/tiger/", action: "redirect", status: 301, to: "mentorTiger", locale: "fr" },
      { match: "exact", path: "/ru/tiger/", action: "redirect", status: 301, to: "mentorTiger", locale: "ru" },
      { match: "exact", path: "/zh/tiger/", action: "redirect", status: 301, to: "mentorTiger", locale: "zh" },
      { match: "exact", path: "/ar/tiger/", action: "redirect", status: 301, to: "mentorTiger", locale: "ar" },
      { match: "exact", path: "/zh/mentors/tiger/", action: "redirect", status: 301, to: "mentorTiger", locale: "zh" },
      { match: "exact", path: "/guides/tasa_790_012/", action: "redirect", status: 301, to: "guideDetail", locale: "en", params: { slug: "tasa-790-012" } },
      { match: "exact", path: "/es/guides/tasa_790_012/", action: "redirect", status: 301, to: "guideDetail", locale: "es", params: { slug: "tasa-790-012" } },
      { match: "exact", path: "/fr/guides/tasa_790_012/", action: "redirect", status: 301, to: "guideDetail", locale: "fr", params: { slug: "tasa-790-012" } },
      { match: "exact", path: "/ru/guides/tasa_790_012/", action: "redirect", status: 301, to: "guideDetail", locale: "ru", params: { slug: "tasa-790-012" } },
      { match: "exact", path: "/zh/guides/tasa_790_012/", action: "redirect", status: 301, to: "guideDetail", locale: "zh", params: { slug: "tasa-790-012" } },
      { match: "exact", path: "/ar/guides/tasa_790_012/", action: "redirect", status: 301, to: "guideDetail", locale: "ar", params: { slug: "tasa-790-012" } },
      { match: "exact", path: "/guides/tasa_790_012_invitation/", action: "redirect", status: 301, to: "guideDetail", locale: "en", params: { slug: "tasa-790-012-invitation" } },
      { match: "exact", path: "/es/guides/tasa_790_012_invitation/", action: "redirect", status: 301, to: "guideDetail", locale: "es", params: { slug: "tasa-790-012-invitation" } },
      { match: "exact", path: "/fr/guides/tasa_790_012_invitation/", action: "redirect", status: 301, to: "guideDetail", locale: "fr", params: { slug: "tasa-790-012-invitation" } },
      { match: "exact", path: "/ru/guides/tasa_790_012_invitation/", action: "redirect", status: 301, to: "guideDetail", locale: "ru", params: { slug: "tasa-790-012-invitation" } },
      { match: "exact", path: "/zh/guides/tasa_790_012_invitation/", action: "redirect", status: 301, to: "guideDetail", locale: "zh", params: { slug: "tasa-790-012-invitation" } },
      { match: "exact", path: "/ar/guides/tasa_790_012_invitation/", action: "redirect", status: 301, to: "guideDetail", locale: "ar", params: { slug: "tasa-790-012-invitation" } },
      { match: "exact", path: "/guides/student-to-work-modification/", action: "redirect", status: 301, to: "guideDetail", locale: "en", params: { slug: "student-to-work-spain" } },
      { match: "exact", path: "/es/guides/student-to-work-modification/", action: "redirect", status: 301, to: "guideDetail", locale: "es", params: { slug: "student-to-work-spain" } },
      { match: "exact", path: "/fr/guides/student-to-work-modification/", action: "redirect", status: 301, to: "guideDetail", locale: "fr", params: { slug: "student-to-work-spain" } },
      { match: "exact", path: "/ru/guides/student-to-work-modification/", action: "redirect", status: 301, to: "guideDetail", locale: "ru", params: { slug: "student-to-work-spain" } },
      { match: "exact", path: "/zh/guides/student-to-work-modification/", action: "redirect", status: 301, to: "guideDetail", locale: "zh", params: { slug: "student-to-work-spain" } },
      { match: "exact", path: "/ar/guides/student-to-work-modification/", action: "redirect", status: 301, to: "guideDetail", locale: "ar", params: { slug: "student-to-work-spain" } },
      { match: "exact", path: "/guides/student-to-work-permit-spain/", action: "redirect", status: 301, to: "guideDetail", locale: "en", params: { slug: "student-to-work-spain" } },
      { match: "exact", path: "/es/guides/student-to-work-permit-spain/", action: "redirect", status: 301, to: "guideDetail", locale: "es", params: { slug: "student-to-work-spain" } },
      { match: "exact", path: "/fr/guides/student-to-work-permit-spain/", action: "redirect", status: 301, to: "guideDetail", locale: "fr", params: { slug: "student-to-work-spain" } },
      { match: "exact", path: "/ru/guides/student-to-work-permit-spain/", action: "redirect", status: 301, to: "guideDetail", locale: "ru", params: { slug: "student-to-work-spain" } },
      { match: "exact", path: "/zh/guides/student-to-work-permit-spain/", action: "redirect", status: 301, to: "guideDetail", locale: "zh", params: { slug: "student-to-work-spain" } },
      { match: "exact", path: "/ar/guides/student-to-work-permit-spain/", action: "redirect", status: 301, to: "guideDetail", locale: "ar", params: { slug: "student-to-work-spain" } },
      { match: "exact", path: "/tax/", action: "redirect", status: 301, to: "hubSelfEmployedTax", locale: "en" },
      { match: "exact", path: "/es/impuestos/", action: "redirect", status: 301, to: "hubSelfEmployedTax", locale: "es" },
      { match: "exact", path: "/fr/tax/", action: "redirect", status: 301, to: "hubSelfEmployedTax", locale: "fr" },
      { match: "exact", path: "/ru/tax/", action: "redirect", status: 301, to: "hubSelfEmployedTax", locale: "ru" },
      { match: "exact", path: "/zh/tax/", action: "redirect", status: 301, to: "hubSelfEmployedTax", locale: "zh" },
      { match: "exact", path: "/ar/tax/", action: "redirect", status: 301, to: "hubSelfEmployedTax", locale: "ar" },
      { match: "exact", path: "/cita/avisos/", action: "redirect", status: 301, to: "citaAlerts", locale: "en" },
      { match: "exact", path: "/es/cita/avisos/", action: "redirect", status: 301, to: "citaAlerts", locale: "es" },
      { match: "exact", path: "/fr/cita/avisos/", action: "redirect", status: 301, to: "citaAlerts", locale: "fr" },
      { match: "exact", path: "/ru/cita/avisos/", action: "redirect", status: 301, to: "citaAlerts", locale: "ru" },
      { match: "exact", path: "/zh/cita/avisos/", action: "redirect", status: 301, to: "citaAlerts", locale: "zh" },
      { match: "exact", path: "/ar/cita/avisos/", action: "redirect", status: 301, to: "citaAlerts", locale: "ar" },
      { match: "exact", path: "/lote/alert/", action: "redirect", status: 301, to: "loteNotify", locale: "en" },
      { match: "exact", path: "/es/lote/alert/", action: "redirect", status: 301, to: "loteNotify", locale: "es" },
      { match: "exact", path: "/fr/lote/alert/", action: "redirect", status: 301, to: "loteNotify", locale: "fr" },
      { match: "exact", path: "/ru/lote/alert/", action: "redirect", status: 301, to: "loteNotify", locale: "ru" },
      { match: "exact", path: "/zh/lote/alert/", action: "redirect", status: 301, to: "loteNotify", locale: "zh" },
      { match: "exact", path: "/ar/lote/alert/", action: "redirect", status: 301, to: "loteNotify", locale: "ar" },
      { match: "exact", path: "/cita-previa/", action: "redirect", status: 301, to: "citaPrevia", locale: "en" },
      { match: "exact", path: "/es/cita-previa/", action: "redirect", status: 301, to: "citaPrevia", locale: "es" },
      { match: "exact", path: "/fr/cita-previa/", action: "redirect", status: 301, to: "citaPrevia", locale: "fr" },
      { match: "exact", path: "/ru/cita-previa/", action: "redirect", status: 301, to: "citaPrevia", locale: "ru" },
      { match: "exact", path: "/zh/cita-previa/", action: "redirect", status: 301, to: "citaPrevia", locale: "zh" },
      { match: "exact", path: "/ar/cita-previa/", action: "redirect", status: 301, to: "citaPrevia", locale: "ar" },
      { match: "prefix", path: "/cita-previa/", action: "notFound", status: 404 },
      { match: "prefix", path: "/es/cita-previa/", action: "notFound", status: 404 },
      { match: "prefix", path: "/fr/cita-previa/", action: "notFound", status: 404 },
      { match: "prefix", path: "/ru/cita-previa/", action: "notFound", status: 404 },
      { match: "prefix", path: "/zh/cita-previa/", action: "notFound", status: 404 },
      { match: "prefix", path: "/ar/cita-previa/", action: "notFound", status: 404 },
    ],
  );
  for (const id of ["privacy", "cookies", "terms", "legalNotice", "contact"]) {
    assert.deepEqual(ROUTES[id].activeLocales, LOCALES, `${id} must remain public in all live locales`);
  }
  assert.deepEqual(validateManifest(), []);
});

test("constructs canonical localized paths without collapsing entity segments", () => {
  // zhiyi 12-19: Spanish home at /, English at /en/; /es/ 301s to /.
  assert.equal(pathFor("home", "es"), "/");
  assert.equal(pathFor("home", "en"), "/en/");
  assert.deepEqual(resolveLegacyPath("/es/"), { action: "redirect", status: 301, targetPath: "/" });
  assert.deepEqual(resolveLegacyPath("/es"), { action: "redirect", status: 301, targetPath: "/" });
  assert.equal(matchRoute("/en/")?.locale, "en");
  assert.equal(pathFor("pausedOffices", "es"), "/es/oficinas/pausadas/");
  assert.equal(pathFor("mentorTiger", "zh"), "/mentors/tiger/");
  assert.equal(pathFor("mentorTiger", "en"), "/en/mentors/tiger/");
  assert.equal(
    pathFor("citaPreviaOffice", "en", { province: "madrid", office: "alcala-de-henares" }),
    "/cita/madrid/alcala-de-henares/",
  );
  assert.equal(
    canonicalFor("guideDetail", "fr", { slug: "tie-spain-guide" }),
    "https://tiehoy.com/fr/guides/tie-spain-guide/",
  );
  throws(() => pathFor("citaPreviaOffice", "en", { province: "madrid" }), "missing segment");
  throws(() => pathFor("citaPreviaOffice", "en", { province: "madrid", office: "" }), "empty segment");
});

test("rejects inactive locales, extra params, and unsafe dynamic raw slugs", () => {
  throws(() => pathFor("privacy", "ja"), "invalid locale");
  throws(() => routerPattern("privacy", "ja"), "invalid locale router pattern");
  throws(() => pathFor("home", "en", { unexpected: "value" }), "static extra param");
  throws(() => pathFor("guideDetail", "en", { slug: "valid-slug", extra: "value" }), "entity extra param");

  for (const slug of ["UPPER", "two--hyphens", "leading-", "-trailing", "dot.segment", "..", "has/slash", "encoded%2fslash", "has?query", "has#fragment", "line\nbreak"]) {
    throws(() => pathFor("guideDetail", "en", { slug }), `unsafe slug ${JSON.stringify(slug)}`);
  }
});

test("returns alternates whose x-default belongs to each request override", () => {
  const override = ["fr", "es"];
  const alternates = alternatesFor("guideDetail", { slug: "tie-spain-guide" }, override);
  assert.deepEqual(Object.keys(alternates), ["fr", "es", "x-default"]);
  // x-default = Spanish when the override has it (zhiyi 12-19), else the override's first locale.
  assert.equal(alternates["x-default"], alternates.es);
  assert.equal(alternatesFor("guideDetail", { slug: "tie-spain-guide" }, ["fr", "ru"])["x-default"], alternatesFor("guideDetail", { slug: "tie-spain-guide" }, ["fr", "ru"]).fr);
  assert.equal(alternatesFor("citaPrevia")["x-default"], "https://tiehoy.com/es/cita/");
  assert.equal(alternatesFor("home")["x-default"], "https://tiehoy.com/");
  assert.equal(alternatesFor("mentorTiger")["x-default"], alternatesFor("mentorTiger").zh);
  throws(() => alternatesFor("privacy", undefined, ["ja"]), "invalid override locale");
  throws(() => alternatesFor("home", undefined, []), "empty override");
});

test("matches only active, raw-slug route paths", () => {
  assert.deepEqual(matchRoute("/cita/madrid/alcala-de-henares"), {
    route: ROUTES.citaPreviaOffice,
    locale: "en",
    params: { province: "madrid", office: "alcala-de-henares" },
  });
  assert.deepEqual(matchRoute("/es/oficinas/pausadas/"), {
    route: ROUTES.pausedOffices,
    locale: "es",
    params: {},
  });
  assert.deepEqual(matchRoute("/es/lote/madrid/"), {
    route: ROUTES.loteProvince,
    locale: "es",
    params: { province: "madrid" },
  });
  // Static lote siblings stay ahead of the province entity.
  assert.equal(matchRoute("/lote/check/").route.id, "loteCheck");
  assert.equal(matchRoute("/zh/lote/notify/").route.id, "loteNotify");
  assert.equal(pathFor("loteProvince", "en", { province: "madrid" }), "/lote/madrid/");
  assert.deepEqual(matchRoute("/es/lote/madrid/avenida-de-los-poblados/"), {
    route: ROUTES.loteOffice,
    locale: "es",
    params: { province: "madrid", office: "avenida-de-los-poblados" },
  });
  // The three-segment static sibling stays ahead of the office entity.
  assert.equal(matchRoute("/lote/notify/confirmed/").route.id, "loteNotifyConfirmed");
  assert.equal(pathFor("loteOffice", "en", { province: "madrid", office: "alcorcon" }), "/lote/madrid/alcorcon/");
  assert.equal(matchRoute("/cita/madrid/alcorcon/").route.id, "citaPreviaOffice");
  assert.deepEqual(matchRoute("/fr/privacy/"), {
    route: ROUTES.privacy,
    locale: "fr",
    params: {},
  });
  for (const path of ["/guides/UPPER/", "/guides/%2f/", "/guides/a%2Fb/", "/guides/../", "/guides/has?query/"]) {
    assert.equal(matchRoute(path), null, `must reject ${path}`);
  }
});

test("resolves legacy paths with explicit semantics without general normalization", () => {
  assert.deepEqual(resolveLegacyPath("/tie/historical"), { action: "notFound", status: 404 });
  assert.deepEqual(resolveLegacyPath("/office/"), { action: "notFound", status: 404 });
  assert.equal(resolveLegacyPath("/tie"), null, "prefix must include its documented trailing slash");
  assert.equal(resolveLegacyPath("/office?legacy=1"), null, "pathname resolver must not parse query strings");

  for (const pathname of ["/residence-renewal", "/es/renovacion-residencia", "/renewal", "/es/renovacion"]) {
    for (const variant of [pathname, `${pathname}/`]) {
      const requestPathname = new URL(`https://tiehoy.com${variant}?legacy=1`).pathname;
      assert.equal(requestPathname, variant, "Worker adapters must pass URL.pathname");
      assert.deepEqual(resolveLegacyPath(requestPathname), { action: "gone", status: 410 }, requestPathname);
    }
    for (const nonmatch of [`${pathname}//`, `${pathname}/archive`, `${pathname}-archive`]) {
      assert.equal(resolveLegacyPath(nonmatch), null, `${nonmatch} must not match the retirement`);
    }
  }

  assert.deepEqual(resolveLegacyPath("/tiger/"), { action: "redirect", status: 301, targetPath: "/mentors/tiger/" });
  // RC10 (2026-11-12): /oficina/ and /cita-previa/ are rules, not a GSC snapshot.
  assert.deepEqual(resolveLegacyPath("/es/oficina/barcelona/terrassa/"), {
    action: "redirect", status: 301, targetPath: "/es/cita/barcelona/terrassa/",
    fallbackPath: "/es/cita/barcelona/", officeLookup: { page: "cita", province: "barcelona", office: "terrassa" },
  });
  assert.deepEqual(resolveLegacyPath("/oficina/madrid/"), { action: "redirect", status: 301, targetPath: "/cita/madrid/" });
  assert.deepEqual(resolveLegacyPath("/zh/cita-previa/zaragoza/"), { action: "redirect", status: 301, targetPath: "/zh/cita/zaragoza/" });
  assert.deepEqual(resolveLegacyPath("/cita-previa/alicante/elche/"), {
    action: "redirect", status: 301, targetPath: "/lote/alicante/elche/",
    fallbackPath: "/lote/alicante/", officeLookup: { page: "lote", province: "alicante", office: "elche" },
  });
  assert.deepEqual(resolveLegacyPath("/fr/cita-previa/all/"), { action: "redirect", status: 301, targetPath: "/fr/cita/all/" });
  assert.deepEqual(resolveLegacyPath("/cita-previa/"), { action: "redirect", status: 301, targetPath: "/cita/" });
  assert.deepEqual(resolveLegacyPath("/es/oficina/"), null, "locale root of a retired tree has no rule and no es prefix entry");
  assert.deepEqual(resolveLegacyPath("/oficina/"), { action: "notFound", status: 404 });
  assert.deepEqual(resolveLegacyPath("/oficina/madrid/x/extra/"), { action: "notFound", status: 404 });
  assert.deepEqual(resolveLegacyPath("/es/cita-previa/Madrid/"), { action: "notFound", status: 404 }, "unsafe slug falls to the prefix 404");
  assert.equal(resolveLegacyPath("/en/oficina/madrid/"), null, "en has no locale prefix");
  assert.deepEqual(resolveLegacyPath("/es/tiger/"), { action: "redirect", status: 301, targetPath: "/es/mentors/tiger/" });
  assert.deepEqual(resolveLegacyPath("/zh/mentors/tiger/"), { action: "redirect", status: 301, targetPath: "/mentors/tiger/" });
  assert.equal(resolveLegacyPath("/es/tiger"), null, "exact alias must retain its slash requirement");
  assert.equal(resolveLegacyPath("/tiger/?utm=legacy"), null, "query preservation belongs to the Worker adapter");

  assert.deepEqual(resolveLegacyPath("/es/guides/tasa_790_012/"), {
    action: "redirect",
    status: 301,
    targetPath: "/es/guides/tasa-790-012/",
  });
  assert.deepEqual(resolveLegacyPath("/guides/tasa_790_012_invitation/"), {
    action: "redirect",
    status: 301,
    targetPath: "/guides/tasa-790-012-invitation/",
  });
  assert.equal(resolveLegacyPath("/es/guides/tasa_790_012"), null, "exact legacy paths require trailing slash");

  const underscoreGuideLegacyPaths = [
    ["/guides/tasa_790_012/", "/guides/tasa-790-012/"],
    ["/es/guides/tasa_790_012/", "/es/guides/tasa-790-012/"],
    ["/fr/guides/tasa_790_012/", "/fr/guides/tasa-790-012/"],
    ["/ru/guides/tasa_790_012/", "/ru/guides/tasa-790-012/"],
    ["/zh/guides/tasa_790_012/", "/zh/guides/tasa-790-012/"],
    ["/ar/guides/tasa_790_012/", "/ar/guides/tasa-790-012/"],
    ["/guides/tasa_790_012_invitation/", "/guides/tasa-790-012-invitation/"],
    ["/es/guides/tasa_790_012_invitation/", "/es/guides/tasa-790-012-invitation/"],
    ["/fr/guides/tasa_790_012_invitation/", "/fr/guides/tasa-790-012-invitation/"],
    ["/ru/guides/tasa_790_012_invitation/", "/ru/guides/tasa-790-012-invitation/"],
    ["/zh/guides/tasa_790_012_invitation/", "/zh/guides/tasa-790-012-invitation/"],
    ["/ar/guides/tasa_790_012_invitation/", "/ar/guides/tasa-790-012-invitation/"],
  ];
  for (const [legacyPath, targetPath] of underscoreGuideLegacyPaths) {
    assert.deepEqual(
      resolveLegacyPath(legacyPath),
      { action: "redirect", status: 301, targetPath },
      legacyPath,
    );
  }
});

test("freezes exported registry state so mutations cannot change route identity", () => {
  const originalPath = pathFor("privacy", "fr");
  const originalVersion = registryVersion;
  const originalJSON = toJSON();

  assert.equal(Object.isFrozen(LOCALES), true);
  assert.equal(Object.isFrozen(ROUTE_IDS), true);
  assert.equal(Object.isFrozen(ROUTES), true);
  assert.equal(Object.isFrozen(ROUTES.privacy), true);
  assert.equal(Object.isFrozen(ROUTES.privacy.activeLocales), true);
  assert.equal(Object.isFrozen(LEGACY_ROUTES), true);
  assert.equal(Object.isFrozen(LEGACY_ROUTES[0]), true);

  assert.throws(() => { ROUTES.privacy.activeLocales.push("en"); }, TypeError);
  assert.throws(() => { ROUTES.privacy.slug = "compromised"; }, TypeError);
  assert.throws(() => { LEGACY_ROUTES[0].path = "/compromised/"; }, TypeError);
  assert.throws(() => { LOCALES.push("en"); }, TypeError);

  const exportedJSON = toJSON();
  assert.equal(Object.isFrozen(exportedJSON), true);
  assert.throws(() => { exportedJSON.routes.privacy.slug = "compromised"; }, TypeError);
  assert.equal(pathFor("privacy", "fr"), originalPath);
  assert.equal(registryVersion, originalVersion);
  assert.deepEqual(toJSON(), originalJSON);
});

test("publishes a deterministic content-addressed registry version", () => {
  assert.match(registryVersion, /^sha256:[a-f0-9]{64}$/);
  const manifest = toJSON();
  assert.equal(manifest.version, registryVersion);
  const { version, ...content } = manifest;
  const expected = `sha256:${createHash("sha256").update(stableStringify(content)).digest("hex")}`;
  assert.equal(registryVersion, expected);
  assert.notEqual(registryVersion, new Date().toISOString().slice(0, 10));
});

test("pins the compiler and packs exactly the public package surface", () => {
  const packageJSON = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.match(packageJSON.devDependencies?.typescript ?? "", /^\d+\.\d+\.\d+$/);
  assert.equal(typeof packageJSON.scripts?.["check:dist"], "string");

  const pack = JSON.parse(execFileSync("npm", ["pack", "--json", "--dry-run"], {
    cwd: repositoryRoot,
    encoding: "utf8",
  }));
  assert.equal(pack.length, 1);
  assert.deepEqual(
    pack[0].files.map((entry) => entry.path).sort(),
    ["README.md", "design-tokens/check-css.mjs", "design-tokens/clarity-probe.mjs", "design-tokens/live-gate.mjs", "design-tokens/tokens.css", "dist/index.d.ts", "dist/index.js",
      // Standard slot rail (12-20): component, slideshow and its one stylesheet.
      "dist/slot-rail/SlotRail.d.ts", "dist/slot-rail/SlotRail.js", "dist/slot-rail/index.d.ts", "dist/slot-rail/index.js",
      "dist/slot-rail/slideshow.d.ts", "dist/slot-rail/slideshow.js", "package.json", "slot-rail/slot-rail.css"].sort(),
  );
});

test("cita-previa → cita: rules 301 every province/office URL; only unmatched shapes are 404", () => {
  assert.equal(pathFor("citaPrevia", "es"), "/es/cita/");
  assert.equal(pathFor("citaPreviaOffice", "en", { province: "murcia", office: "yecla" }), "/cita/murcia/yecla/");
  assert.deepEqual(resolveLegacyPath("/es/cita-previa/murcia/yecla/"), {
    action: "redirect", status: 301, targetPath: "/es/lote/murcia/yecla/",
    fallbackPath: "/es/lote/murcia/", officeLookup: { page: "lote", province: "murcia", office: "yecla" },
  });
  assert.deepEqual(resolveLegacyPath("/cita-previa/"), { action: "redirect", status: 301, targetPath: "/cita/" });
  assert.deepEqual(resolveLegacyPath("/fr/cita-previa/all/"), { action: "redirect", status: 301, targetPath: "/fr/cita/all/" });
  // Every locale of the old hub 301s, as RC10 made every province/office URL do (was 404 from the 10-28 GSC snapshot).
  assert.deepEqual(resolveLegacyPath("/es/cita-previa/"), { action: "redirect", status: 301, targetPath: "/es/cita/" });
  assert.deepEqual(resolveLegacyPath("/fr/cita-previa/"), { action: "redirect", status: 301, targetPath: "/fr/cita/" });
  assert.deepEqual(resolveLegacyPath("/ru/cita-previa/"), { action: "redirect", status: 301, targetPath: "/ru/cita/" });
  assert.deepEqual(resolveLegacyPath("/zh/cita-previa/"), { action: "redirect", status: 301, targetPath: "/zh/cita/" });
  assert.deepEqual(resolveLegacyPath("/ar/cita-previa/"), { action: "redirect", status: 301, targetPath: "/ar/cita/" });
  assert.deepEqual(resolveLegacyPath("/zh/cita-previa/madrid/getafe/"), {
    action: "redirect", status: 301, targetPath: "/zh/lote/madrid/getafe/",
    fallbackPath: "/zh/lote/madrid/", officeLookup: { page: "lote", province: "madrid", office: "getafe" },
  });
  assert.equal(matchRoute("/cita-previa/murcia/"), null, "old prefix is no longer a route");
});

test("citaAlerts is a noindex static page under /cita/alerts/; /cita/avisos/ 301s in every locale", () => {
  assert.equal(pathFor("citaAlerts", "en"), "/cita/alerts/");
  assert.equal(pathFor("citaAlerts", "es"), "/es/cita/alerts/");
  assert.equal(ROUTES.citaAlerts.indexability, "noindex");
  assert.equal(ROUTES.citaAlerts.sitemap, "never");
  for (const [legacy, target] of [
    ["/cita/avisos/", "/cita/alerts/"], ["/es/cita/avisos/", "/es/cita/alerts/"], ["/fr/cita/avisos/", "/fr/cita/alerts/"],
    ["/ru/cita/avisos/", "/ru/cita/alerts/"], ["/zh/cita/avisos/", "/zh/cita/alerts/"], ["/ar/cita/avisos/", "/ar/cita/alerts/"],
  ]) {
    assert.deepEqual(resolveLegacyPath(legacy), { action: "redirect", status: 301, targetPath: target });
  }
  assert.equal(matchRoute("/cita/alerts/")?.route?.id ?? matchRoute("/cita/alerts/")?.id, "citaAlerts");
});

test("weekly lote report routes: province report and weekly archive", () => {
  assert.equal(pathFor("citaProvinceReport", "es", { province: "madrid" }), "/es/lote/madrid/informe/");
  assert.equal(pathFor("citaProvinceReport", "en", { province: "madrid" }), "/lote/madrid/informe/");
  assert.equal(pathFor("citaWeeklyArchive", "es", { week: "2026-w44" }), "/es/lote/informe/2026-w44/");
  assert.equal(pathFor("citaWeeklyArchive", "zh", { week: "2026-w44" }), "/zh/lote/informe/2026-w44/");
  assert.equal(matchRoute("/es/lote/madrid/informe/")?.route.id ?? matchRoute("/es/lote/madrid/informe/")?.id, "citaProvinceReport");
  // RC8 (2026-11-12): the old /cita/ report URLs 301 to /lote/ in every locale.
  assert.deepEqual(resolveLegacyPath("/es/cita/madrid/informe/"), { action: "redirect", status: 301, targetPath: "/es/lote/madrid/informe/" });
  assert.deepEqual(resolveLegacyPath("/cita/informe/2026-w44/"), { action: "redirect", status: 301, targetPath: "/lote/informe/2026-w44/" });
  assert.equal(resolveLegacyPath("/cita/madrid/getafe/"), null, "live cita office pages are not legacy");
  assert.equal(matchRoute("/lote/informe/2026-w44/")?.route.id ?? matchRoute("/lote/informe/2026-w44/")?.id, "citaWeeklyArchive");
  assert.equal(ROUTES.citaProvinceReport.indexability, "indexable");
  assert.equal(ROUTES.citaWeeklyArchive.indexability, "indexable");
});

test("life detail routes: city-code ids, both sides, all locales", () => {
  assert.equal(pathFor("lifeHaveDetail", "en", { id: "alicante-a02" }), "/life/have/alicante-a02/");
  assert.equal(pathFor("lifeNeedDetail", "zh", { id: "madrid-b10" }), "/zh/life/need/madrid-b10/");
  assert.equal(canonicalFor("lifeHaveDetail", "es", { id: "santa-cruz-a00" }), "https://tiehoy.com/es/life/have/santa-cruz-a00/");
  assert.equal(matchRoute("/fr/life/have/alicante-a02/")?.route.id, "lifeHaveDetail");
  assert.equal(matchRoute("/life/have/")?.route.id, "lifeHave");
  assert.equal(ROUTES.lifeHaveDetail.sitemap, "entity");
});

test("hubSelfEmployedTax is a public topic at /topics/self-employed-tax/ (es /topics/autonomos-impuestos/)", () => {
  assert.equal(pathFor("hubSelfEmployedTax", "en"), "/topics/self-employed-tax/");
  assert.equal(pathFor("hubSelfEmployedTax", "es"), "/es/topics/autonomos-impuestos/");
  assert.equal(pathFor("hubSelfEmployedTax", "zh"), "/zh/topics/self-employed-tax/");
  assert.equal(ROUTES.hubSelfEmployedTax.indexability, "indexable");
  assert.equal(ROUTES.hubSelfEmployedTax.sitemap, "static");
  assert.equal(ROUTES.hubSelfEmployedTax.deepLink, false);
  for (const [path, locale] of [["/tax/", "en"], ["/es/impuestos/", "es"], ["/fr/tax/", "fr"], ["/ru/tax/", "ru"], ["/zh/tax/", "zh"], ["/ar/tax/", "ar"]]) {
    const rule = LEGACY_ROUTES.find(r => r.path === path);
    assert.ok(rule && rule.status === 301 && rule.to === "hubSelfEmployedTax" && rule.locale === locale, path);
  }
});

test("pricing is an indexable static page at /pricing/ (es /precios/)", () => {
  assert.equal(pathFor("pricing", "en"), "/pricing/");
  assert.equal(pathFor("pricing", "es"), "/es/precios/");
  assert.equal(pathFor("pricing", "ar"), "/ar/pricing/");
  assert.equal(ROUTES.pricing.indexability, "indexable");
  assert.equal(ROUTES.pricing.sitemap, "static");
});

test("about page: /about/ and /es/about/, not in the sitemap until every language has copy (12-19)", () => {
  assert.equal(pathFor("about", "es"), "/es/about/");
  assert.equal(pathFor("about", "en"), "/about/");
  assert.equal(ROUTES.about.sitemap, "never");
});
