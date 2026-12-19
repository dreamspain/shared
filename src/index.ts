/** Dependency-free public route identity contract for TIEHoy. */

/** Freeze nested registry data so consumers cannot alter routing behavior at runtime. */
function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
    for (const key of Reflect.ownKeys(value)) {
      deepFreeze((value as Record<PropertyKey, unknown>)[key]);
    }
    Object.freeze(value);
  }
  return value;
}

export const LOCALES = deepFreeze(["en", "es", "fr", "ru", "zh", "ar"] as const);
export type Locale = (typeof LOCALES)[number];

export const ROUTE_IDS = deepFreeze([
  "home", "lote", "loteCheck", "loteNotify", "loteNotifyConfirmed", "loteProvince", "loteOffice",
  "citaPrevia", "citaPreviaAll", "citaPreviaBook", "citaAlerts", "citaPreviaProvince",
  "citaProvinceReport", "citaWeeklyArchive", "citaPreviaOffice", "pricing",
  "pausedOffices", "topicsIndex", "hubTieCardRenewal", "hubResidenceRenewal",
  "hubFamilyReunification", "hubInvitationLetter", "hubClave", "hubSelfEmployedTax", "guidesIndex", "guideDetail",
  "invitesIndex", "inviteDetail", "mentorsIndex", "lifeIndex", "lifeHave", "lifeNeed",
  "lifeHaveDetail", "lifeNeedDetail",
  "mentorTiger", "privacy", "cookies", "terms", "legalNotice", "contact", "about", "construction",
] as const);
export type RouteId = (typeof ROUTE_IDS)[number];

export interface RouteDefinition {
  readonly id: RouteId;
  readonly kind: "static" | "entity";
  /** Path slug without locale prefix. EN and non-ES locales use this slug. */
  readonly slug: string;
  /** ES-specific slug when it differs from the regular slug. */
  readonly esSlug?: string;
  /** Locale that receives the unprefixed path; defaults to en. */
  readonly defaultLocale?: Locale;
  /** Dynamic segment names, in slug order. */
  readonly params?: readonly string[];
  /** Locales that have an active public route. */
  readonly activeLocales: readonly Locale[];
  readonly indexability: "indexable" | "noindex" | "excluded";
  readonly sitemap: "static" | "entity" | "never";
  readonly scltSlug?: string;
  readonly deepLink: boolean;
}

/** Explicit pathname semantics for a historical route policy. */
export type LegacyMatch = "exact" | "exactOrTrailingSlash" | "prefix";

export interface LegacyNotFoundRoute {
  readonly match: LegacyMatch;
  readonly path: string;
  readonly action: "notFound";
  readonly status: 404;
}

export interface LegacyGoneRoute {
  readonly match: LegacyMatch;
  readonly path: string;
  readonly action: "gone";
  readonly status: 410;
}

export interface LegacyRedirectRoute {
  readonly match: LegacyMatch;
  readonly path: string;
  readonly action: "redirect";
  readonly status: 301;
  /** Route identity used to compute the canonical redirect target. */
  readonly to: RouteId;
  /** Locale used to compute the canonical redirect target. */
  readonly locale: Locale;
  /** Target route params; values must be raw canonical slugs. */
  readonly params?: Readonly<Record<string, string>>;
}

/** A historical path policy with explicit matching and HTTP semantics. */
export type LegacyRoute = LegacyNotFoundRoute | LegacyGoneRoute | LegacyRedirectRoute;

/**
 * Rule-based legacy URLs (RC10/RC8, zhiyi apply 2026-11-12): any locale, any slug — not a GSC snapshot.
 * `pattern` is the locale-less old path: literal segments plus `:param` segments (raw slugs) that feed `to`.
 * An office rule names `fallback` (the province route) and `officeLookup` (the page whose office resolver
 * decides existence); the Worker adapter resolves the office and uses `fallbackPath` when it answers 404.
 * A `:province` rule may name `allTo` for the reserved province slug `all`.
 */
export interface LegacyPatternRoute {
  readonly pattern: string;
  readonly to: RouteId;
  readonly fallback?: RouteId;
  readonly officeLookup?: "cita" | "lote";
  readonly allTo?: RouteId;
}

export type LegacyPathResolution =
  | Readonly<{ action: "notFound"; status: 404 }>
  | Readonly<{ action: "gone"; status: 410 }>
  | Readonly<{
      action: "redirect"; status: 301; targetPath: string;
      /** Present only on office rules: where to go when the office resolver answers 404. */
      fallbackPath?: string;
      officeLookup?: Readonly<{ page: "cita" | "lote"; province: string; office: string }>;
    }>;

export const TIEHOY_ORIGIN = "https://tiehoy.com";
export const SCLT_ORIGIN = "https://sclt.es";

const ALL_LOCALES: readonly Locale[] = LOCALES;

export const ROUTES: Readonly<Record<RouteId, RouteDefinition>> = deepFreeze({
  // zhiyi 12-19: tiehoy.com/ shows Spanish; the English home moves to /en/ (the old /es/ 301s to /).
  home: { id: "home", kind: "static", slug: "", defaultLocale: "es", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", scltSlug: "tie", deepLink: false },
  lote: { id: "lote", kind: "static", slug: "lote", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: true },
  loteCheck: { id: "loteCheck", kind: "static", slug: "lote/check", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", scltSlug: "tie/consultar", deepLink: true },
  loteNotify: { id: "loteNotify", kind: "static", slug: "lote/notify", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: false },
  loteNotifyConfirmed: { id: "loteNotifyConfirmed", kind: "static", slug: "lote/notify/confirmed", activeLocales: ALL_LOCALES, indexability: "noindex", sitemap: "never", deepLink: false },
  // Province lote progress (2026-11-04): split off /cita/:province/, which keeps appointment detections only.
  // sclt.es/tie/:province/ serves the same lote content, so its scltSlug moved here.
  loteProvince: { id: "loteProvince", kind: "entity", slug: "lote/:province", params: ["province"], activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "entity", scltSlug: "tie/:province", deepLink: false },
  loteOffice: { id: "loteOffice", kind: "entity", slug: "lote/:province/:office", params: ["province", "office"], activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "entity", scltSlug: "tie/:province/:office", deepLink: false },
  citaPrevia: { id: "citaPrevia", kind: "static", slug: "cita", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: false },
  citaPreviaAll: { id: "citaPreviaAll", kind: "static", slug: "cita/all", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: false },
  citaPreviaBook: { id: "citaPreviaBook", kind: "static", slug: "cita/book", activeLocales: ALL_LOCALES, indexability: "noindex", sitemap: "never", deepLink: false },
  citaAlerts: { id: "citaAlerts", kind: "static", slug: "cita/alerts", activeLocales: ALL_LOCALES, indexability: "noindex", sitemap: "never", deepLink: false },
  citaPreviaProvince: { id: "citaPreviaProvince", kind: "entity", slug: "cita/:province", params: ["province"], activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "entity", deepLink: false },
  citaProvinceReport: { id: "citaProvinceReport", kind: "entity", slug: "lote/:province/informe", params: ["province"], activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "entity", scltSlug: "tie/:province/informe", deepLink: false },
  citaWeeklyArchive: { id: "citaWeeklyArchive", kind: "entity", slug: "lote/informe/:week", params: ["week"], activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "entity", deepLink: false },
  citaPreviaOffice: { id: "citaPreviaOffice", kind: "entity", slug: "cita/:province/:office", params: ["province", "office"], activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "entity", deepLink: false },
  pausedOffices: { id: "pausedOffices", kind: "static", slug: "offices/paused", esSlug: "oficinas/pausadas", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: false },
  topicsIndex: { id: "topicsIndex", kind: "static", slug: "topics", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: true },
  hubTieCardRenewal: { id: "hubTieCardRenewal", kind: "static", slug: "tie-card-renewal", esSlug: "renovacion-tie", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: true },
  hubResidenceRenewal: { id: "hubResidenceRenewal", kind: "static", slug: "topics/residence-renewal", esSlug: "topics/renovacion-residencia", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: true },
  hubFamilyReunification: { id: "hubFamilyReunification", kind: "static", slug: "topics/family-reunification", esSlug: "topics/reagrupacion-familiar", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: true },
  hubInvitationLetter: { id: "hubInvitationLetter", kind: "static", slug: "topics/invitation-letter", esSlug: "topics/carta-de-invitacion", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: true },
  hubClave: { id: "hubClave", kind: "static", slug: "topics/clave", esSlug: "topics/clave", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: true },
  hubSelfEmployedTax: { id: "hubSelfEmployedTax", kind: "static", slug: "topics/self-employed-tax", esSlug: "topics/autonomos-impuestos", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: false },
  guidesIndex: { id: "guidesIndex", kind: "static", slug: "guides", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: true },
  guideDetail: { id: "guideDetail", kind: "entity", slug: "guides/:slug", params: ["slug"], activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "entity", deepLink: true },
  invitesIndex: { id: "invitesIndex", kind: "static", slug: "invites", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: false },
  inviteDetail: { id: "inviteDetail", kind: "entity", slug: "invites/:slug", params: ["slug"], activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "entity", deepLink: false },
  mentorsIndex: { id: "mentorsIndex", kind: "static", slug: "mentors", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: false },
  lifeIndex: { id: "lifeIndex", kind: "static", slug: "life", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: false },
  lifeHave: { id: "lifeHave", kind: "static", slug: "life/have", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: false },
  lifeNeed: { id: "lifeNeed", kind: "static", slug: "life/need", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: false },
  lifeHaveDetail: { id: "lifeHaveDetail", kind: "entity", slug: "life/have/:id", params: ["id"], activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "entity", deepLink: false },
  lifeNeedDetail: { id: "lifeNeedDetail", kind: "entity", slug: "life/need/:id", params: ["id"], activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "entity", deepLink: false },
  mentorTiger: { id: "mentorTiger", kind: "static", slug: "mentors/tiger", defaultLocale: "zh", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: false },
  privacy: { id: "privacy", kind: "static", slug: "privacy", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: false },
  cookies: { id: "cookies", kind: "static", slug: "cookies", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: false },
  terms: { id: "terms", kind: "static", slug: "terms", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: false },
  legalNotice: { id: "legalNotice", kind: "static", slug: "legal-notice", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: false },
  // Price board for every paid service (zhiyi 2026-11-14): main nav entry after Lote.
  pricing: { id: "pricing", kind: "static", slug: "pricing", esSlug: "precios", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "static", deepLink: false },
  contact: { id: "contact", kind: "static", slug: "contact", activeLocales: ALL_LOCALES, indexability: "noindex", sitemap: "never", deepLink: false },
  // zhiyi 12-19 apply (trust layer §1): /about/. Spanish copy first; the sitemap lists it once every language has its
  // own copy (until then other locales serve the Spanish fallback, which pageFacts marks non-indexable).
  about: { id: "about", kind: "static", slug: "about", activeLocales: ALL_LOCALES, indexability: "indexable", sitemap: "never", deepLink: false },
  construction: { id: "construction", kind: "static", slug: "construction", activeLocales: ALL_LOCALES, indexability: "noindex", sitemap: "never", deepLink: false },
});

/**
 * Current historical path behavior from the Worker. `match` is deliberately
 * explicit: exact entries do not accept a slash variant, retirement entries
 * accept exactly one optional trailing slash, and prefix entries include their
 * required trailing slash. These are pathname-only policies.
 */
export const LEGACY_ROUTES: readonly LegacyRoute[] = deepFreeze<LegacyRoute[]>([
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
  // 2026-10-28 underscore slug rename; GSC 28d impressions>0 (元要求 §三.3 301 rule).
  { match: "exact", path: "/guides/tasa_790_012/", action: "redirect", status: 301, to: "guideDetail", locale: "en", params: { slug: "tasa-790-012" } },
  { match: "exact", path: "/es/guides/tasa_790_012/", action: "redirect", status: 301, to: "guideDetail", locale: "es", params: { slug: "tasa-790-012" } },
  { match: "exact", path: "/fr/guides/tasa_790_012/", action: "redirect", status: 301, to: "guideDetail", locale: "fr", params: { slug: "tasa-790-012" } },
  { match: "exact", path: "/ru/guides/tasa_790_012/", action: "redirect", status: 301, to: "guideDetail", locale: "ru", params: { slug: "tasa-790-012" } },
  { match: "exact", path: "/zh/guides/tasa_790_012/", action: "redirect", status: 301, to: "guideDetail", locale: "zh", params: { slug: "tasa-790-012" } },
  { match: "exact", path: "/ar/guides/tasa_790_012/", action: "redirect", status: 301, to: "guideDetail", locale: "ar", params: { slug: "tasa-790-012" } },
  // 2026-10-28 underscore slug rename; GSC 28d impressions>0 (元要求 §三.3 301 rule).
  { match: "exact", path: "/guides/tasa_790_012_invitation/", action: "redirect", status: 301, to: "guideDetail", locale: "en", params: { slug: "tasa-790-012-invitation" } },
  { match: "exact", path: "/es/guides/tasa_790_012_invitation/", action: "redirect", status: 301, to: "guideDetail", locale: "es", params: { slug: "tasa-790-012-invitation" } },
  { match: "exact", path: "/fr/guides/tasa_790_012_invitation/", action: "redirect", status: 301, to: "guideDetail", locale: "fr", params: { slug: "tasa-790-012-invitation" } },
  { match: "exact", path: "/ru/guides/tasa_790_012_invitation/", action: "redirect", status: 301, to: "guideDetail", locale: "ru", params: { slug: "tasa-790-012-invitation" } },
  { match: "exact", path: "/zh/guides/tasa_790_012_invitation/", action: "redirect", status: 301, to: "guideDetail", locale: "zh", params: { slug: "tasa-790-012-invitation" } },
  { match: "exact", path: "/ar/guides/tasa_790_012_invitation/", action: "redirect", status: 301, to: "guideDetail", locale: "ar", params: { slug: "tasa-790-012-invitation" } },
  // 2026-10-31 student-to-work guides merged into student-to-work-spain (94477a79); GSC 28d impressions>0 on
  // ar/fr student-to-work-modification and ru student-to-work-permit-spain (元要求 §三.3 301 rule).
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
  // /tax/ → /topics/self-employed-tax/ (2026-11-14, zhiyi: tax is a topic; its main-nav slot goes to Pricing).
  { match: "exact", path: "/tax/", action: "redirect", status: 301, to: "hubSelfEmployedTax", locale: "en" },
  { match: "exact", path: "/es/impuestos/", action: "redirect", status: 301, to: "hubSelfEmployedTax", locale: "es" },
  { match: "exact", path: "/fr/tax/", action: "redirect", status: 301, to: "hubSelfEmployedTax", locale: "fr" },
  { match: "exact", path: "/ru/tax/", action: "redirect", status: 301, to: "hubSelfEmployedTax", locale: "ru" },
  { match: "exact", path: "/zh/tax/", action: "redirect", status: 301, to: "hubSelfEmployedTax", locale: "zh" },
  { match: "exact", path: "/ar/tax/", action: "redirect", status: 301, to: "hubSelfEmployedTax", locale: "ar" },
  // /cita/avisos/ → /cita/alerts/ (2026-11-13, zhiyi: English slugs like cita/book). Alert mails and Stripe
  // return URLs carry ?cancel= / ?resume= / ?step=ok: the Worker keeps the query on this redirect.
  { match: "exact", path: "/cita/avisos/", action: "redirect", status: 301, to: "citaAlerts", locale: "en" },
  { match: "exact", path: "/es/cita/avisos/", action: "redirect", status: 301, to: "citaAlerts", locale: "es" },
  { match: "exact", path: "/fr/cita/avisos/", action: "redirect", status: 301, to: "citaAlerts", locale: "fr" },
  { match: "exact", path: "/ru/cita/avisos/", action: "redirect", status: 301, to: "citaAlerts", locale: "ru" },
  { match: "exact", path: "/zh/cita/avisos/", action: "redirect", status: 301, to: "citaAlerts", locale: "zh" },
  { match: "exact", path: "/ar/cita/avisos/", action: "redirect", status: 301, to: "citaAlerts", locale: "ar" },
  // /lote/alert/ → /lote/notify/ (2026-11-24, zhiyi: the lote alert product is called «alert» on pricing and in
  // conversation; the page keeps its notify slug). Query kept by the Worker, like /cita/avisos/.
  { match: "exact", path: "/lote/alert/", action: "redirect", status: 301, to: "loteNotify", locale: "en" },
  { match: "exact", path: "/es/lote/alert/", action: "redirect", status: 301, to: "loteNotify", locale: "es" },
  { match: "exact", path: "/fr/lote/alert/", action: "redirect", status: 301, to: "loteNotify", locale: "fr" },
  { match: "exact", path: "/ru/lote/alert/", action: "redirect", status: 301, to: "loteNotify", locale: "ru" },
  { match: "exact", path: "/zh/lote/alert/", action: "redirect", status: 301, to: "loteNotify", locale: "zh" },
  { match: "exact", path: "/ar/lote/alert/", action: "redirect", status: 301, to: "loteNotify", locale: "ar" },
  // cita-previa → cita (2026-10-28). Province/office URLs now go through LEGACY_PATTERNS (RC10, 2026-11-12);
  // the prefix 404s below only catch what no rule matches.
  { match: "exact", path: "/cita-previa/", action: "redirect", status: 301, to: "citaPrevia", locale: "en" },
  // The hub's other locales were live at the same slug until 10-28 and are still crawled (CF logs 11-18..21:
  // Googlebot /es/ and /zh/); without these they fell into the prefix 404s below.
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
]);

export const LEGACY_PATTERNS: readonly LegacyPatternRoute[] = deepFreeze<LegacyPatternRoute[]>([
  // /oficina/ was replaced by /cita/ (zhiyi 2026-11-12).
  { pattern: "/oficina/:province/:office/", to: "citaPreviaOffice", fallback: "citaPreviaProvince", officeLookup: "cita" },
  { pattern: "/oficina/:province/", to: "citaPreviaProvince", allTo: "citaPreviaAll" },
  // /cita-previa/ office pages carried lote content (2026-11-04 split): office → lote, province → cita.
  { pattern: "/cita-previa/:province/:office/", to: "loteOffice", fallback: "loteProvince", officeLookup: "lote" },
  { pattern: "/cita-previa/:province/", to: "citaPreviaProvince", allTo: "citaPreviaAll" },
  // The weekly lote reports moved from /cita/ to /lote/ (RC8, 2026-11-12); the route IDs keep their identity.
  { pattern: "/cita/:province/informe/", to: "citaProvinceReport" },
  { pattern: "/cita/informe/:week/", to: "citaWeeklyArchive" },
]);

function matchLegacyPattern(pattern: string, rest: string): Record<string, string> | null {
  const want = pattern.split("/").filter(Boolean);
  const got = rest.split("/").filter(Boolean);
  if (want.length !== got.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < want.length; i++) {
    if (want[i].startsWith(":")) {
      if (!RAW_SLUG.test(got[i])) return null;
      params[want[i].slice(1)] = got[i];
    } else if (want[i] !== got[i]) return null;
  }
  return params;
}

function resolveLegacyPattern(pathname: string): LegacyPathResolution | null {
  if (!pathname.endsWith("/")) return null;
  const m = /^\/([a-z]{2})(\/.*)$/.exec(pathname);
  if (m?.[1] === "en") return null;
  const prefixed = m !== null && LOCALES.includes(m[1] as Locale);
  const locale = (prefixed ? m![1] : "en") as Locale;
  const rest = prefixed ? m![2] : pathname;
  for (const rule of LEGACY_PATTERNS) {
    const params = matchLegacyPattern(rule.pattern, rest);
    if (!params) continue;
    if (rule.allTo && params.province === "all") {
      return deepFreeze({ action: "redirect" as const, status: 301 as const, targetPath: pathFor(rule.allTo, locale) });
    }
    const targetPath = pathFor(rule.to, locale, params);
    if (!rule.fallback || !rule.officeLookup) return deepFreeze({ action: "redirect" as const, status: 301 as const, targetPath });
    return deepFreeze({
      action: "redirect" as const, status: 301 as const, targetPath,
      fallbackPath: pathFor(rule.fallback, locale, { province: params.province }),
      officeLookup: { page: rule.officeLookup, province: params.province, office: params.office },
    });
  }
  return null;
}

const RAW_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function fail(message: string): never {
  throw new Error(`[tiehoy-route-contract] ${message}`);
}

function routeFor(id: RouteId | string): RouteDefinition {
  const route = ROUTES[id as RouteId];
  return route ?? fail(`unknown route: ${JSON.stringify(id)}`);
}

function resolveDefaultLocale(route: RouteDefinition): Locale {
  return route.defaultLocale ?? "en";
}

/**
 * The hreflang x-default locale: the route's own default when it sets one (home es, mentorTiger zh), else Spanish —
 * the readers are in Spain (zhiyi 12-19: Spanish searchers got the English root pages). Unprefixed paths stay English.
 */
function resolveXDefaultLocale(route: RouteDefinition): Locale {
  return route.defaultLocale ?? "es";
}

function assertActiveLocale(route: RouteDefinition, locale: Locale | string): asserts locale is Locale {
  if (!LOCALES.includes(locale as Locale)) fail(`invalid locale: ${JSON.stringify(locale)}`);
  if (!route.activeLocales.includes(locale as Locale)) fail(`inactive locale ${JSON.stringify(locale)} for route ${JSON.stringify(route.id)}`);
}

function assertParams(route: RouteDefinition, params?: Readonly<Record<string, string>>): void {
  const expected = route.params ?? [];
  const supplied = Object.keys(params ?? {});
  for (const key of supplied) {
    if (!expected.includes(key)) fail(`route ${JSON.stringify(route.id)} received unknown param ${JSON.stringify(key)}`);
  }
  for (const key of expected) {
    const value = params?.[key];
    if (typeof value !== "string" || !RAW_SLUG.test(value)) {
      fail(`route ${JSON.stringify(route.id)} requires canonical raw-slug param ${JSON.stringify(key)}`);
    }
  }
}

function slugFor(route: RouteDefinition, locale: Locale): string {
  return locale === "es" && route.esSlug ? route.esSlug : route.slug;
}

function pathFromSlug(route: RouteDefinition, locale: Locale, params?: Readonly<Record<string, string>>): string {
  let slug = slugFor(route, locale);
  for (const param of route.params ?? []) slug = slug.replace(`:${param}`, params![param]);
  if (/:\w+/.test(slug)) fail(`route ${JSON.stringify(route.id)} retained an unresolved dynamic segment`);
  const suffix = slug === "" ? "/" : `/${slug}/`;
  return locale === resolveDefaultLocale(route) ? suffix : `/${locale}${suffix}`;
}

/** Build an active, locale-aware route path. Dynamic params must be raw canonical slugs. */
export function pathFor(id: RouteId | string, locale: Locale | string, params?: Readonly<Record<string, string>>): string {
  const route = routeFor(id);
  assertActiveLocale(route, locale);
  assertParams(route, params);
  return pathFromSlug(route, locale, params);
}

/**
 * Resolve only a raw URL pathname against documented legacy behavior.
 * This function does not add or remove a slash and rejects query/fragment
 * input. A Worker adapter must preserve an incoming query when it constructs
 * a redirect URL from `targetPath`.
 */
export function resolveLegacyPath(pathname: string): LegacyPathResolution | null {
  if (typeof pathname !== "string" || !pathname.startsWith("/") || /[?#]/.test(pathname)) return null;
  // Order: exact entries, then rules, then prefix catch-alls (a rule must win over its prefix 404).
  const ordered = [...LEGACY_ROUTES.filter((r) => r.match !== "prefix"), null, ...LEGACY_ROUTES.filter((r) => r.match === "prefix")];
  for (const legacy of ordered) {
    if (legacy === null) {
      const rule = resolveLegacyPattern(pathname);
      if (rule) return rule;
      continue;
    }
    const matches = legacy.match === "exact"
      ? pathname === legacy.path
      : legacy.match === "exactOrTrailingSlash"
        ? pathname === legacy.path || pathname === `${legacy.path}/`
        : pathname.startsWith(legacy.path);
    if (!matches) continue;
    if (legacy.action === "redirect") {
      return deepFreeze({ action: "redirect" as const, status: 301 as const, targetPath: pathFor(legacy.to, legacy.locale, legacy.params) });
    }
    if (legacy.action === "gone") return deepFreeze({ action: "gone" as const, status: 410 as const });
    return deepFreeze({ action: "notFound" as const, status: 404 as const });
  }
  return null;
}

export function canonicalFor(id: RouteId | string, locale: Locale | string, params?: Readonly<Record<string, string>>): string {
  return `${TIEHOY_ORIGIN}${pathFor(id, locale, params)}`;
}

/**
 * Locale alternate canonical URLs. An override is an active per-request subset;
 * x-default always selects a locale present in that subset.
 */
export function alternatesFor(id: RouteId | string, params?: Readonly<Record<string, string>>, localeOverride?: readonly (Locale | string)[]): Record<string, string> {
  const route = routeFor(id);
  const locales = localeOverride ? [...localeOverride] : [...route.activeLocales];
  if (locales.length === 0) fail(`locale override for route ${JSON.stringify(route.id)} must not be empty`);
  const unique = new Set<string>();
  for (const locale of locales) {
    assertActiveLocale(route, locale);
    if (unique.has(locale)) fail(`locale override for route ${JSON.stringify(route.id)} contains duplicate ${JSON.stringify(locale)}`);
    unique.add(locale);
  }
  assertParams(route, params);
  const result: Record<string, string> = {};
  for (const locale of locales) result[locale] = canonicalFor(route.id, locale, params);
  const defaultLocale = resolveXDefaultLocale(route);
  const xDefaultLocale = unique.has(defaultLocale) ? defaultLocale : locales[0] as Locale;
  result["x-default"] = result[xDefaultLocale];
  return result;
}

export function scltPathFor(id: RouteId | string, locale: Locale | string, params?: Readonly<Record<string, string>>): string | null {
  const route = routeFor(id);
  assertActiveLocale(route, locale);
  assertParams(route, params);
  if (!route.scltSlug) return null;
  let slug = route.scltSlug;
  for (const param of route.params ?? []) slug = slug.replace(`:${param}`, params![param]);
  if (/:\w+/.test(slug)) fail(`route ${JSON.stringify(route.id)} retained an unresolved SCLT dynamic segment`);
  return locale === "es" ? `/${slug}/` : `/${locale}/${slug}/`;
}

export function scltCanonicalFor(id: RouteId | string, locale: Locale | string, params?: Readonly<Record<string, string>>): string | null {
  const path = scltPathFor(id, locale, params);
  return path === null ? null : `${SCLT_ORIGIN}${path}`;
}

/** React Router pattern without a leading slash. */
export function routerPattern(id: RouteId | string, locale: Locale | string): string {
  const route = routeFor(id);
  assertActiveLocale(route, locale);
  const slug = slugFor(route, locale);
  if (slug === "") return locale === resolveDefaultLocale(route) ? "" : locale;
  return locale === resolveDefaultLocale(route) ? slug : `${locale}/${slug}`;
}

export interface RouteMatch {
  readonly route: RouteDefinition;
  readonly locale: Locale;
  readonly params: Record<string, string>;
}

/** Match a raw public path. Queries, fragments, encodings, and non-canonical entity segments never match. */
export function matchRoute(path: string): RouteMatch | null {
  if (typeof path !== "string" || !path.startsWith("/") || /[?#%\u0000-\u001F\u007F]/.test(path)) return null;
  const normalized = path === "/" ? path : path.endsWith("/") ? path : `${path}/`;
  if (normalized.includes("//")) return null;
  const inputSegments = normalized === "/" ? [] : normalized.slice(1, -1).split("/");

  // Most literal segments wins, like React Router's ranking: /lote/x/informe/ is the report, not an office
  // named "informe". Ties keep declaration order.
  let best: { match: RouteMatch; literals: number } | null = null;
  for (const id of ROUTE_IDS) {
    const route = ROUTES[id];
    for (const locale of route.activeLocales) {
      const prefix = locale === resolveDefaultLocale(route) ? [] : [locale];
      const routeSegments = slugFor(route, locale) === "" ? [] : slugFor(route, locale).split("/");
      if (inputSegments.length !== prefix.length + routeSegments.length) continue;
      const params: Record<string, string> = {};
      let matches = true;
      for (let i = 0; i < prefix.length; i++) if (inputSegments[i] !== prefix[i]) matches = false;
      for (let i = 0; i < routeSegments.length && matches; i++) {
        const expected = routeSegments[i];
        const actual = inputSegments[prefix.length + i];
        if (expected.startsWith(":")) {
          if (!RAW_SLUG.test(actual)) matches = false;
          else params[expected.slice(1)] = actual;
        } else if (actual !== expected) matches = false;
      }
      if (!matches) continue;
      const literals = routeSegments.filter((seg) => !seg.startsWith(":")).length;
      if (!best || literals > best.literals) best = { match: { route, locale, params }, literals };
    }
  }
  return best ? deepFreeze(best.match) : null;
}

export function sitemapRoutes(): RouteDefinition[] {
  return deepFreeze(Object.values(ROUTES).filter((route) => route.sitemap !== "never"));
}
export function sitemapStaticRoutes(): RouteDefinition[] {
  return deepFreeze(Object.values(ROUTES).filter((route) => route.sitemap === "static"));
}
export function sitemapEntityRoutes(): RouteDefinition[] {
  return deepFreeze(Object.values(ROUTES).filter((route) => route.sitemap === "entity"));
}
export function deepLinkRoutes(): RouteDefinition[] {
  return deepFreeze(Object.values(ROUTES).filter((route) => route.deepLink));
}
export function hubRoutes(): RouteDefinition[] {
  return deepFreeze(Object.values(ROUTES).filter((route) => route.id.startsWith("hub")));
}

export function validateManifest(): string[] {
  const errors: string[] = [];
  const staticPaths = new Set<string>();
  if (new Set(ROUTE_IDS).size !== ROUTE_IDS.length) errors.push("ROUTE_IDS contains duplicates");
  for (const id of ROUTE_IDS) {
    const route = ROUTES[id];
    if (!route) { errors.push(`ROUTE_IDS entry ${JSON.stringify(id)} is missing from ROUTES`); continue; }
    if (route.id !== id) errors.push(`ROUTES[${JSON.stringify(id)}].id does not match`);
    if (route.slug.startsWith("/") || route.esSlug?.startsWith("/")) errors.push(`Route ${JSON.stringify(id)} has a leading slash in a slug`);
    if (!route.activeLocales.length) errors.push(`Route ${JSON.stringify(id)} has no active locales`);
    for (const locale of route.activeLocales) if (!LOCALES.includes(locale)) errors.push(`Route ${JSON.stringify(id)} has invalid locale ${JSON.stringify(locale)}`);
    if (!route.activeLocales.includes(resolveDefaultLocale(route))) errors.push(`Route ${JSON.stringify(id)} default locale is inactive`);
    const slugParams = [...route.slug.matchAll(/:(\w+)/g)].map((match) => match[1]);
    const declared = route.params ?? [];
    if (route.kind === "entity" && (!declared.length || slugParams.length !== declared.length || slugParams.some((param, i) => param !== declared[i]))) errors.push(`Entity route ${JSON.stringify(id)} params do not match slug`);
    if (route.kind === "static" && (declared.length || slugParams.length)) errors.push(`Static route ${JSON.stringify(id)} must not have params`);
    if (route.kind === "static") for (const locale of route.activeLocales) {
      const path = pathFromSlug(route, locale);
      if (staticPaths.has(path)) errors.push(`Duplicate static path ${JSON.stringify(path)}`);
      staticPaths.add(path);
    }
  }
  for (const key of Object.keys(ROUTES)) if (!ROUTE_IDS.includes(key as RouteId)) errors.push(`ROUTES contains undeclared route ${JSON.stringify(key)}`);
  for (const rule of LEGACY_PATTERNS) {
    const target = ROUTES[rule.to];
    const params = rule.pattern.split("/").filter((seg) => seg.startsWith(":")).map((seg) => seg.slice(1));
    if (!rule.pattern.startsWith("/") || !rule.pattern.endsWith("/")) errors.push(`Legacy pattern ${rule.pattern} must start and end with /`);
    if (!target) errors.push(`Legacy pattern ${rule.pattern} references unknown target`);
    else if ([...(target.params ?? [])].sort().join() !== [...params].sort().join()) errors.push(`Legacy pattern ${rule.pattern} params differ from ${rule.to}`);
    if (rule.fallback && (ROUTES[rule.fallback]?.params ?? []).join() !== "province") errors.push(`Legacy pattern ${rule.pattern} fallback must take only province`);
    if (Boolean(rule.fallback) !== Boolean(rule.officeLookup) || (rule.officeLookup && !(params.includes("province") && params.includes("office")))) errors.push(`Legacy pattern ${rule.pattern} fallback/officeLookup apply to office rules together`);
    if (rule.allTo && ((ROUTES[rule.allTo]?.params ?? []).length || !params.includes("province"))) errors.push(`Legacy pattern ${rule.pattern} allTo must be static on a province rule`);
  }
  for (const legacy of LEGACY_ROUTES) {
    const candidate = legacy as { match: string; path: string; action: string; status: number; to?: string; locale?: string };
    if (!candidate.path.startsWith("/")) errors.push(`Legacy path ${JSON.stringify(candidate.path)} must start with /`);
    if (/[?#]/.test(candidate.path)) errors.push(`Legacy path ${JSON.stringify(candidate.path)} must be pathname-only`);
    if (candidate.match !== "exact" && candidate.match !== "exactOrTrailingSlash" && candidate.match !== "prefix") errors.push(`Legacy path ${JSON.stringify(candidate.path)} has invalid match semantics`);
    if (candidate.match === "exactOrTrailingSlash" && candidate.path.endsWith("/")) errors.push(`Legacy path ${JSON.stringify(candidate.path)} must omit the optional trailing slash`);
    if (candidate.action === "redirect") {
      if (candidate.status !== 301) errors.push(`Legacy redirect ${JSON.stringify(candidate.path)} must have status 301`);
      if (!candidate.to || !ROUTES[candidate.to as RouteId]) errors.push(`Legacy redirect ${JSON.stringify(candidate.path)} references unknown target`);
      else if (!candidate.locale || !ROUTES[candidate.to as RouteId].activeLocales.includes(candidate.locale as Locale)) errors.push(`Legacy redirect ${JSON.stringify(candidate.path)} has inactive target locale`);
      else {
        const targetRoute = ROUTES[candidate.to as RouteId];
        const expectedParams = targetRoute.params ?? [];
        if (expectedParams.length) {
          const redirect = legacy as LegacyRedirectRoute;
          const suppliedKeys = Object.keys(redirect.params ?? {}).sort();
          const expectedKeys = [...expectedParams].sort();
          if (suppliedKeys.length !== expectedKeys.length || !expectedKeys.every((key, index) => suppliedKeys[index] === key)) {
            errors.push(`Legacy redirect ${JSON.stringify(candidate.path)} has invalid target params`);
          } else {
            try {
              pathFor(candidate.to as RouteId, candidate.locale as Locale, redirect.params);
            } catch {
              errors.push(`Legacy redirect ${JSON.stringify(candidate.path)} has invalid target params`);
            }
          }
        }
      }
    }
    if (candidate.action === "gone" && candidate.status !== 410) errors.push(`Legacy gone route ${JSON.stringify(candidate.path)} must have status 410`);
    if (candidate.action === "notFound" && candidate.status !== 404) errors.push(`Legacy notFound route ${JSON.stringify(candidate.path)} must have status 404`);
  }
  return errors;
}

export interface RouteRegistryJSON {
  readonly version: string;
  readonly locales: readonly string[];
  readonly routes: Readonly<Record<string, Omit<RouteDefinition, "id">>>;
  readonly legacy: readonly LegacyRoute[];
}

type RegistryContent = Omit<RouteRegistryJSON, "version">;

function registryContent(): RegistryContent {
  return {
    locales: [...LOCALES],
    routes: Object.fromEntries(ROUTE_IDS.map((id) => {
      const { id: _id, ...route } = ROUTES[id];
      return [id, route];
    })),
    legacy: LEGACY_ROUTES.map((route) => ({ ...route })),
  };
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/** Small synchronous SHA-256 implementation so this contract has no runtime dependency, including Node built-ins. */
function sha256Hex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const bitLength = bytes.length * 8;
  const paddedLength = (((bytes.length + 9 + 63) >> 6) << 6);
  const data = new Uint8Array(paddedLength);
  data.set(bytes);
  data[bytes.length] = 0x80;
  const view = new DataView(data.buffer);
  view.setUint32(paddedLength - 8, Math.floor(bitLength / 0x100000000), false);
  view.setUint32(paddedLength - 4, bitLength >>> 0, false);
  const hash = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const k = new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
  const w = new Uint32Array(64);
  for (let offset = 0; offset < data.length; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) { const a = w[i - 15], b = w[i - 2]; const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3); const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0; }
    let [a,b,c,d,e,f,g,h] = hash;
    for (let i = 0; i < 64; i++) { const s1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7)); const choice = (e & f) ^ (~e & g); const temp1 = (h + s1 + choice + k[i] + w[i]) >>> 0; const s0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10)); const majority = (a & b) ^ (a & c) ^ (b & c); const temp2 = (s0 + majority) >>> 0; h = g; g = f; f = e; e = (d + temp1) >>> 0; d = c; c = b; b = a; a = (temp1 + temp2) >>> 0; }
    hash[0] = (hash[0] + a) >>> 0; hash[1] = (hash[1] + b) >>> 0; hash[2] = (hash[2] + c) >>> 0; hash[3] = (hash[3] + d) >>> 0; hash[4] = (hash[4] + e) >>> 0; hash[5] = (hash[5] + f) >>> 0; hash[6] = (hash[6] + g) >>> 0; hash[7] = (hash[7] + h) >>> 0;
  }
  return Array.from(hash, (word) => word.toString(16).padStart(8, "0")).join("");
}

/** Stable SHA-256 of the JSON-exported route content, never date-derived. */
export const registryVersion = `sha256:${sha256Hex(stableStringify(registryContent()))}`;

export function toJSON(): RouteRegistryJSON {
  return deepFreeze({ version: registryVersion, ...registryContent() });
}

// ── Tracking contract ───────────────────────────────────────────────
// One list shared by the sender (tiehoy pages, app/lib/track.ts) and the receiver (tie-api /api/page-beacon).
// Before this, each side kept its own copy and a beacon the receiver did not list was rejected with a 400
// nobody saw (cita ad slots, 11-13..11-24).

/**
 * Visit cookie, set by the page itself (first-party, the site's registrable domain, 30-minute sliding window)
 * before its first beacon. Every request of the visit (beacons, checkout POSTs) then carries the same id; a
 * server-minted id raced itself when a new visitor's first beacons went out together.
 */
export const TRACKING_SESSION_COOKIE = "tiehoy_sid";
export const TRACKING_SESSION_MAX_AGE_S = 30 * 60;

export type BeaconSurface = "page" | "checkout" | "hub" | "check" | "subscribe" | "province" | "payment";

/** Every event a page may beacon, with the surface the receiver records it under. */
export const BEACON_EVENTS = deepFreeze({
  page_view: "page",
  checkout_view: "checkout",
  checkout_plan_select: "checkout",
  checkout_submit: "checkout",
  checkout_return: "checkout",
  tie_hub_view: "hub",
  tie_check_view: "check",
  tie_subscribe_view: "subscribe",
  lang_switch: "province",
  tie_notify_cta_view: "subscribe",
  tie_notify_cta_click: "subscribe",
  tie_notify_checkout_view: "subscribe",
  tie_notify_prefill_ok: "subscribe",
  tie_notify_prefill_fail: "subscribe",
  tie_notify_plan_select: "subscribe",
  tie_notify_checkout_submit: "subscribe",
  tie_notify_payment_redirect: "payment",
  tie_notify_manual_destination_view: "payment",
} as const satisfies Record<string, BeaconSurface>);
export type BeaconEvent = keyof typeof BEACON_EVENTS;

export const BEACON_PRODUCTS = deepFreeze(["notify", "book", "cita_alerts"] as const);
export type BeaconProduct = (typeof BEACON_PRODUCTS)[number];

/**
 * Purchase entries: any link to one of these routes, on any page, is an offer entry whose exposure and click
 * are recorded with the product it sells. A new product's checkout route is added here once.
 */
export const OFFER_ENTRY_ROUTES = deepFreeze({
  loteNotify: "notify",
  citaPreviaBook: "book",
  citaAlerts: "cita_alerts",
} as const satisfies Partial<Record<RouteId, BeaconProduct>>);

/**
 * Offer-entry events for every product; the product travels in the beacon. The names predate the other
 * products (journey.stage_map reads them as see_offer / click_offer): a product-neutral name needs a rebuild
 * of the D1 event table's CHECK, deferred until that table is trimmed to its retention window.
 */
export const OFFER_CTA_EVENTS = deepFreeze({ view: "tie_notify_cta_view", click: "tie_notify_cta_click" } as const satisfies Record<"view" | "click", BeaconEvent>);
