/** Dependency-free public route identity contract for TIEHoy. */
export declare const LOCALES: readonly ["en", "es", "fr", "ru", "zh", "ar"];
export type Locale = (typeof LOCALES)[number];
export declare const ROUTE_IDS: readonly ["home", "lote", "loteCheck", "loteNotify", "loteNotifyConfirmed", "loteProvince", "loteOffice", "citaPrevia", "citaPreviaAll", "citaPreviaBook", "citaAlerts", "citaPreviaProvince", "citaProvinceReport", "citaWeeklyArchive", "citaPreviaOffice", "pricing", "pausedOffices", "topicsIndex", "hubTieCardRenewal", "hubResidenceRenewal", "hubFamilyReunification", "hubInvitationLetter", "hubClave", "hubSelfEmployedTax", "guidesIndex", "guideDetail", "invitesIndex", "inviteDetail", "mentorsIndex", "lifeIndex", "lifeHave", "lifeNeed", "lifeHaveDetail", "lifeNeedDetail", "mentorTiger", "privacy", "cookies", "terms", "legalNotice", "contact", "about", "construction"];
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
export type LegacyPathResolution = Readonly<{
    action: "notFound";
    status: 404;
}> | Readonly<{
    action: "gone";
    status: 410;
}> | Readonly<{
    action: "redirect";
    status: 301;
    targetPath: string;
    /** Present only on office rules: where to go when the office resolver answers 404. */
    fallbackPath?: string;
    officeLookup?: Readonly<{
        page: "cita" | "lote";
        province: string;
        office: string;
    }>;
}>;
export declare const TIEHOY_ORIGIN = "https://tiehoy.com";
export declare const SCLT_ORIGIN = "https://sclt.es";
export declare const ROUTES: Readonly<Record<RouteId, RouteDefinition>>;
/**
 * Current historical path behavior from the Worker. `match` is deliberately
 * explicit: exact entries do not accept a slash variant, retirement entries
 * accept exactly one optional trailing slash, and prefix entries include their
 * required trailing slash. These are pathname-only policies.
 */
export declare const LEGACY_ROUTES: readonly LegacyRoute[];
export declare const LEGACY_PATTERNS: readonly LegacyPatternRoute[];
/** Build an active, locale-aware route path. Dynamic params must be raw canonical slugs. */
export declare function pathFor(id: RouteId | string, locale: Locale | string, params?: Readonly<Record<string, string>>): string;
/**
 * Resolve only a raw URL pathname against documented legacy behavior.
 * This function does not add or remove a slash and rejects query/fragment
 * input. A Worker adapter must preserve an incoming query when it constructs
 * a redirect URL from `targetPath`.
 */
export declare function resolveLegacyPath(pathname: string): LegacyPathResolution | null;
export declare function canonicalFor(id: RouteId | string, locale: Locale | string, params?: Readonly<Record<string, string>>): string;
/**
 * Locale alternate canonical URLs. An override is an active per-request subset;
 * x-default always selects a locale present in that subset.
 */
export declare function alternatesFor(id: RouteId | string, params?: Readonly<Record<string, string>>, localeOverride?: readonly (Locale | string)[]): Record<string, string>;
export declare function scltPathFor(id: RouteId | string, locale: Locale | string, params?: Readonly<Record<string, string>>): string | null;
export declare function scltCanonicalFor(id: RouteId | string, locale: Locale | string, params?: Readonly<Record<string, string>>): string | null;
/** React Router pattern without a leading slash. */
export declare function routerPattern(id: RouteId | string, locale: Locale | string): string;
export interface RouteMatch {
    readonly route: RouteDefinition;
    readonly locale: Locale;
    readonly params: Record<string, string>;
}
/** Match a raw public path. Queries, fragments, encodings, and non-canonical entity segments never match. */
export declare function matchRoute(path: string): RouteMatch | null;
export declare function sitemapRoutes(): RouteDefinition[];
export declare function sitemapStaticRoutes(): RouteDefinition[];
export declare function sitemapEntityRoutes(): RouteDefinition[];
export declare function deepLinkRoutes(): RouteDefinition[];
export declare function hubRoutes(): RouteDefinition[];
export declare function validateManifest(): string[];
export interface RouteRegistryJSON {
    readonly version: string;
    readonly locales: readonly string[];
    readonly routes: Readonly<Record<string, Omit<RouteDefinition, "id">>>;
    readonly legacy: readonly LegacyRoute[];
}
/** Stable SHA-256 of the JSON-exported route content, never date-derived. */
export declare const registryVersion: string;
export declare function toJSON(): RouteRegistryJSON;
/**
 * Visit cookie, set by the page itself (first-party, the site's registrable domain, 30-minute sliding window)
 * before its first beacon. Every request of the visit (beacons, checkout POSTs) then carries the same id; a
 * server-minted id raced itself when a new visitor's first beacons went out together.
 */
export declare const TRACKING_SESSION_COOKIE = "tiehoy_sid";
export declare const TRACKING_SESSION_MAX_AGE_S: number;
export type BeaconSurface = "page" | "checkout" | "hub" | "check" | "subscribe" | "province" | "payment";
/** Every event a page may beacon, with the surface the receiver records it under. */
export declare const BEACON_EVENTS: {
    readonly page_view: "page";
    readonly checkout_view: "checkout";
    readonly checkout_plan_select: "checkout";
    readonly checkout_submit: "checkout";
    readonly checkout_return: "checkout";
    readonly tie_hub_view: "hub";
    readonly tie_check_view: "check";
    readonly tie_subscribe_view: "subscribe";
    readonly lang_switch: "province";
    readonly tie_notify_cta_view: "subscribe";
    readonly tie_notify_cta_click: "subscribe";
    readonly tie_notify_checkout_view: "subscribe";
    readonly tie_notify_prefill_ok: "subscribe";
    readonly tie_notify_prefill_fail: "subscribe";
    readonly tie_notify_plan_select: "subscribe";
    readonly tie_notify_checkout_submit: "subscribe";
    readonly tie_notify_payment_redirect: "payment";
    readonly tie_notify_manual_destination_view: "payment";
};
export type BeaconEvent = keyof typeof BEACON_EVENTS;
export declare const BEACON_PRODUCTS: readonly ["notify", "book", "cita_alerts"];
export type BeaconProduct = (typeof BEACON_PRODUCTS)[number];
/**
 * Purchase entries: any link to one of these routes, on any page, is an offer entry whose exposure and click
 * are recorded with the product it sells. A new product's checkout route is added here once.
 */
export declare const OFFER_ENTRY_ROUTES: {
    readonly loteNotify: "notify";
    readonly citaPreviaBook: "book";
    readonly citaAlerts: "cita_alerts";
};
/**
 * Offer-entry events for every product; the product travels in the beacon. The names predate the other
 * products (journey.stage_map reads them as see_offer / click_offer): a product-neutral name needs a rebuild
 * of the D1 event table's CHECK, deferred until that table is trimmed to its retention window.
 */
export declare const OFFER_CTA_EVENTS: {
    readonly view: "tie_notify_cta_view";
    readonly click: "tie_notify_cta_click";
};
