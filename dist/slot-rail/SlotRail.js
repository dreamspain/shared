import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
/**
 * SlotRail — the standard slot rail of tiehoy.com and sclt.es (registered standard block «slot-rail»).
 * Single card: quiet strip. Carousel: horizontal slideshow with dots + autoplay (zhiyi 10-15 finalized). Flip:
 * vertical billboard (appslot on desktop), no dots, slower and offset so it never moves with the citaslot carousel.
 * Empty cards array or undefined → renders nothing (valid state).
 *
 * One component for both sites (zhiyi 12-20 «标准件建立好以后，各个网站里直接引用»). A site passes the slot data it
 * read and its own words (dot labels), asset origin and price policy; it never copies or restyles the card.
 * Written against the React API; sclt.es runs it on Preact through @astrojs/preact compat.
 * Reuse-census: `git grep -n -E "from \"\./Slideshow\"|components/SlotRail\"" origin/main -- app` -> tiehoy
 * app/components/SlotRail.tsx (moved here; tiehoy keeps a thin adapter) and the sclt.es Preact port
 * src/components/islands/PageSlots.tsx (hand-synced copy that drifted; now imports this).
 */
import { useEffect, useRef } from "react";
import { CAROUSEL_TIMING, SlideDots, useSlideshow } from "./slideshow.js";
/* ── Page view + viewability (ad events) ─────────────────────────── */
// One page view id per page, shared by every rail on it (each rail used to mint its own: page views counted 1.7–2.3×,
// 2026-11-25). A new URL is a new page view; a re-render or a remounted rail on the same URL is not.
let pageView = null;
function currentPageView() {
    const href = typeof window !== "undefined" ? `${window.location?.pathname ?? ""}${window.location?.search ?? ""}` : "";
    if (!pageView || pageView.href !== href) {
        const id = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
        pageView = { href, id, viewed: new Set() };
    }
    return pageView;
}
/** Test seam: forget the current page view (a new document in the browser). */
export function resetPageViewForTests() {
    pageView = null;
}
// MRC viewable impression (display): at least 50% of the card's pixels on screen for at least 1 continuous second,
// counted only while the tab is visible. A browser that cannot measure it (no IntersectionObserver) counts nothing.
const VIEWABLE_RATIO = 0.5;
const VIEWABLE_MS = 1000;
export function SlotRail({ adSlot, site, placementId, ariaLabel, notes, ipadPending = false, }) {
    if (!adSlot?.cards?.length)
        return null;
    const slot = adSlot;
    const slotPlacementId = placementId ?? slot.placementId ?? "";
    const slotAriaLabel = ariaLabel ?? slot.ariaLabel;
    const isCitaHits = slotPlacementId === "cita_hits";
    const isPromo = slotPlacementId === "promovale_deals";
    const isLote = slot.cards.every((card) => card.type === "lote");
    function sendEvent(card, eventType) {
        const cardPlacement = card.placementId || slotPlacementId || "";
        const view = currentPageView();
        const dedupeKey = `${card.id}:${cardPlacement}:${eventType}`;
        if (eventType === "view") {
            // Once per card slot per page view: the server counts views, it can no longer drop a repeat.
            if (view.viewed.has(dedupeKey))
                return;
            view.viewed.add(dedupeKey);
        }
        const payload = {
            pageViewId: view.id,
            cardId: card.id,
            placementId: cardPlacement,
            campaignToken: card.campaignToken,
            source: card.source,
            eventType,
            context: slot.context,
            path: typeof window !== "undefined" ? (window.location?.pathname ?? "") : "",
            lang: card.lang,
        };
        try {
            navigator.sendBeacon(`${site.apiBase || ""}/api/ad-events`, new Blob([JSON.stringify(payload)], { type: "application/json" }));
        }
        catch { /* best effort */ }
    }
    const isFlip = slot.layout === "flip" && slot.cards.length > 1;
    const isCarousel = !isFlip && slot.layout === "carousel" && slot.cards.length > 1;
    const rootClass = [
        "th-rail",
        isFlip ? "th-rail--flip" : isCarousel ? "th-rail--carousel" : "th-rail--single",
        isCitaHits ? "tiehoy-rail--cita-hits" : "",
        isLote ? "th-rail--lote" : isPromo ? "th-rail--promo" : "",
    ].filter(Boolean).join(" ");
    const card = (c) => _jsx(CardItem, { card: c, site: site, onView: sendEvent, onClick: sendEvent }, c.id);
    return (_jsxs("div", { className: rootClass, "data-offer-placement": `rail_${slotPlacementId || "slot"}`, ...(ipadPending ? { "data-ipad-check": "" } : {}), ...(slotAriaLabel ? { role: "region", "aria-label": slotAriaLabel } : {}), children: [slot.heading ? (_jsxs("h2", { className: "th-rail-heading", children: [slot.heading, slot.headingNote ? _jsxs("span", { className: "th-rail-heading-note", children: [" \u00B7 ", slot.headingNote] }) : null] })) : null, isFlip || isCarousel ? (_jsx(Slideshow, { cards: slot.cards, render: card, mode: isFlip ? "flip" : "carousel", site: site })) : card(slot.cards[0]), slot.footnote && /^https:\/\//.test(slot.footnote.linkUrl) ? (_jsxs("p", { className: "th-rail-footnote", children: [slot.footnote.text, " \u00B7 ", _jsx("a", { href: slot.footnote.linkUrl, children: slot.footnote.linkLabel })] })) : null, (notes ?? []).map((n) => _jsx("p", { className: "th-rail-footnote", lang: n.lang, children: n.text }, n.text))] }));
}
/* ── Apple SVG ──────────────────────────────────────────────── */
function AppleSvg() {
    return (_jsx("svg", { className: "th-rail-apple", viewBox: "0 0 814 1000", "aria-hidden": "true", "data-brand-mark": "", children: _jsx("path", { d: "M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 40.8s-105.6-57.8-155.5-127.4c-58.5-81.8-105.8-209.3-105.8-330.8 0-194.4 126.4-297.5 250.8-297.5 66.1 0 121.2 43.4 162.7 43.4 39.5 0 101.1-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8.6 15.6 1.3 18.2 2.6.6 6.4 1.3 10.2 1.3 45.4 0 103.4-30.4 139.5-71.4z", fill: "currentColor" }) }));
}
/* ── Store marks (alert cards) ─────────────────────────────── */
/** Chrome mark in Chrome's own colours (shape: simple-icons googlechrome, CC0). */
function ChromeMark() {
    return (_jsxs("svg", { className: "th-rail-mark-svg", viewBox: "0 0 24 24", "aria-hidden": "true", "data-brand-mark": "", children: [_jsx("path", { d: "M12 0C8.21 0 4.831 1.757 2.632 4.501l3.953 6.848A5.454 5.454 0 0 1 12 6.545h10.691A12 12 0 0 0 12 0z", fill: "#EA4335" }), _jsx("path", { d: "M1.931 5.47A11.943 11.943 0 0 0 0 12c0 6.012 4.42 10.991 10.189 11.864l3.953-6.847a5.45 5.45 0 0 1-6.865-2.29z", fill: "#34A853" }), _jsx("path", { d: "M15.273 7.636a5.446 5.446 0 0 1 1.45 7.09l.002.001h-.002l-5.344 9.257c.206.01.413.016.621.016 6.627 0 12-5.373 12-12 0-1.54-.29-3.011-.818-4.364z", fill: "#FBBC04" }), _jsx("path", { d: "M12 16.364a4.364 4.364 0 1 1 0-8.728 4.364 4.364 0 0 1 0 8.728Z", fill: "#4285F4" })] }));
}
/** Apple mark in TIE Hoy gold (zhiyi 2026-11-12); the mark's own fill, like Chrome's colours. */
const APPLE_MARK_GOLD = "#B08D57";
/* ── Business icons (citaslot) ──────────────────────────────── */
/** One line icon per ICP business, so the reader finds their procedure at a glance. */
const BUSINESS_ICON_PATHS = {
    // fingerprint
    tie_fingerprints: "M12 3a7 7 0 0 0-7 7v3M19 10a7 7 0 0 0-7-7M8.5 20c1-2 1.5-4.5 1.5-7a2 2 0 0 1 4 0c0 3-.5 5.5-1.6 8M16.5 18.5c.4-1.7.5-3.5.5-5.5a5 5 0 0 0-10 0c0 1.2-.1 2.4-.3 3.5M12 13c0 3.5-.7 6-2 8",
    // residence card
    tie_collection: "M3.5 6.5h17v11h-17zM7 10.5h4M7 13.5h6M15.5 10h2.5v3.5h-2.5z",
    // envelope
    carta_invitacion: "M3.5 6.5h17v11h-17zM3.5 7l8.5 6.5L20.5 7",
    // numbered document
    asignacion_nie: "M6.5 3.5h8l3 3v14h-11zM14.5 3.5v3h3M9 11h6M9 14h6M9 17h3",
    // return arrow
    autorizacion_regreso: "M9 6.5L4.5 11 9 15.5M4.5 11H15a4.5 4.5 0 0 1 0 9h-2.5",
};
function BusinessIcon({ kind }) {
    const d = BUSINESS_ICON_PATHS[kind];
    if (!d)
        return null;
    return (_jsx("svg", { className: "th-rail-biz", viewBox: "0 0 24 24", "aria-hidden": "true", children: _jsx("path", { d: d, fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", strokeLinejoin: "round" }) }));
}
/* ── Slideshow (carousel mode) ────────────────────────────── */
/* Flip starts 2 s after the citaslot carousel and turns every 5 s, so two
   neighbouring slots never move at the same moment. */
const FLIP_TIMING = { firstDelayMs: 6000, delayMs: 5000, afterInteractionMs: 5000 };
function Slideshow({ cards, render, mode, site, }) {
    const isFlip = mode === "flip";
    const { active, goTo, pauseHandlers, swipeHandlers } = useSlideshow(cards.length, isFlip ? FLIP_TIMING : CAROUSEL_TIMING);
    return (_jsxs("div", { className: "th-rail-slideshow", ...pauseHandlers, ...(isFlip ? {} : swipeHandlers), children: [_jsx("div", { className: "th-rail-track", style: { transform: isFlip ? `translateY(-${active * 100}%)` : `translateX(-${active * 100}%)` }, children: cards.map(render) }), isFlip ? null : (_jsx(SlideDots, { count: cards.length, active: active, onSelect: goTo, groupLabel: site.dotsLabel, itemLabel: (i) => site.slideLabel(i + 1) }))] }));
}
/* ── Detection date/time (cita-hit cards) ──────────────────────── */
/** ICP publishes slots on Spanish mainland time; showing it avoids viewer-zone ambiguity. */
const DETECTION_TIME_ZONE = "Europe/Madrid";
export function formatDetectedAt(detectedAt, lang) {
    const ms = Date.parse(detectedAt);
    if (!Number.isFinite(ms))
        return "";
    return new Intl.DateTimeFormat(lang, {
        timeZone: DETECTION_TIME_ZONE, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
        hourCycle: "h23", // ICP slots are 24 h Madrid time in every language
    }).format(ms);
}
/** Day only ("4 nov"), Madrid time — the small line above the clock in the /cita/ hub records. */
export function formatDetectedDay(detectedAt, lang) {
    const ms = Date.parse(detectedAt);
    if (!Number.isFinite(ms))
        return "";
    return new Intl.DateTimeFormat(lang, { timeZone: DETECTION_TIME_ZONE, day: "numeric", month: "short" }).format(ms);
}
/** 24 h clock ("00:09"), Madrid time. */
export function formatDetectedClock(detectedAt, lang) {
    const ms = Date.parse(detectedAt);
    if (!Number.isFinite(ms))
        return "";
    return new Intl.DateTimeFormat(lang, { timeZone: DETECTION_TIME_ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(ms);
}
function DetectedTime({ detectedAt, lang, level }) {
    return (
    // Workers and browser ICU data can differ in punctuation; the text is a timestamp.
    _jsx("time", { className: level ? `th-rail-detected th-age--${level}` : "th-rail-detected", dateTime: detectedAt, suppressHydrationWarning: true, children: formatDetectedAt(detectedAt, lang) }));
}
/* ── Card ────────────────────────────────────────────────────── */
function CardItem({ card, site, onView, onClick, }) {
    const ref = useRef(null);
    useEffect(() => {
        const el = ref.current;
        if (!el || typeof IntersectionObserver === "undefined" || typeof document === "undefined")
            return;
        let inView = false;
        let timer;
        const stop = () => {
            io.disconnect();
            document.removeEventListener("visibilitychange", arm);
            clearTimeout(timer);
        };
        // (Re)start the 1 s clock whenever the card is >= 50% visible in a visible tab; any interruption resets it.
        function arm() {
            clearTimeout(timer);
            timer = undefined;
            if (inView && document.visibilityState === "visible") {
                timer = setTimeout(() => {
                    onView(card, "view");
                    stop();
                }, VIEWABLE_MS);
            }
        }
        const io = new IntersectionObserver((entries) => {
            const entry = entries[entries.length - 1];
            inView = !!entry && entry.isIntersecting && entry.intersectionRatio >= VIEWABLE_RATIO;
            arm();
        }, { threshold: [0, VIEWABLE_RATIO] });
        io.observe(el);
        document.addEventListener("visibilitychange", arm);
        return stop;
    }, [card.id, card.placementId]);
    const isPaid = card.source === "paid";
    const isApp = card.type === "app" && card.source === "owned";
    // Legacy extension card (no price): orchid · TIE Hoy · gratis / tagline | CWS badge.
    const isExt = isApp && card.icon?.type === "cws-badge" && !!card.icon.url && !card.price;
    // Alert card (zhiyi 2026-11-12): one line — alert name · price · store mark · →
    // (Chrome in its colours, Apple in gold); `badge` = the store's name, as the mark's label.
    const isAlert = isApp && !!card.price;
    // Today's lote (zhiyi 2026-11-10): office + «lote N» large, «Province · hoy» small, CWS badge.
    const isLote = card.type === "lote";
    const isInternal = card.cta.url.startsWith("/");
    const isPic = !!card.image?.url;
    // Cita-hit card: its Cl@ve pool label sits in the card's second row, beside the arrow (zhiyi go 2026-12-03).
    const isHit = !!card.detectedAt;
    const orchid = `${site.assetOrigin ?? ""}/sw/images/sclt_orchid_real_transparent-05.png`;
    return (_jsxs("div", { className: "th-rail-card", ref: ref, children: [isPaid && _jsx("span", { className: "th-rail-sponsor", children: card.sponsorLabel }), card.badge && !isLote && !isAlert && !isHit ? _jsx("span", { className: "th-rail-badge", children: card.badge }) : null, _jsx("a", { className: `th-rail-link${isApp ? " th-rail-link--app" : ""}${isExt ? " th-rail-link--ext" : ""}${isLote ? " th-rail-link--lote" : ""}${isPic ? " th-rail-link--pic" : ""}`, href: card.cta.url, ...(isInternal ? {} : { target: "_blank", rel: isPic ? "sponsored noopener noreferrer" : "noopener noreferrer" }), "aria-label": isPic ? card.image.alt : undefined, onClick: () => onClick(card, "click"), children: isPic ? (_jsx("img", { src: card.image.url, alt: card.image.alt, width: card.image.width, height: card.image.height, loading: "lazy", decoding: "async", className: "th-rail-pic" })) : isLote ? (_jsxs(_Fragment, { children: [_jsxs("span", { className: "th-rail-lote-head", children: [_jsx("span", { className: "th-rail-lote-office", children: card.title }), _jsx("span", { className: "th-rail-lote-num", children: card.badge })] }), _jsx("span", { className: "th-rail-lote-meta", children: card.eyebrow }), card.icon?.url ? _jsx("img", { src: card.icon.url, alt: "", width: 120, height: 34, className: "th-rail-cws" }) : null] })) : isExt ? (_jsxs(_Fragment, { children: [_jsx("img", { src: orchid, alt: "", width: 18, height: 18, className: "th-rail-orchid" }), _jsxs("span", { className: "th-rail-ext-head", children: [_jsxs("span", { className: "th-rail-brand", children: ["TIE ", _jsx("em", { children: "Hoy" })] }), _jsx("span", { className: "th-rail-ext-free", children: card.eyebrow })] }), _jsx("span", { className: "th-rail-ext-tags", children: card.title }), _jsx("span", { className: "th-rail-ext-rule", "aria-hidden": "true" }), _jsx("img", { src: card.icon.url, alt: "", width: 120, height: 34, className: "th-rail-cws" })] })) : isAlert ? (_jsxs(_Fragment, { children: [_jsx("span", { className: "th-rail-eyebrow", children: card.eyebrow }), site.showPrice !== false ? _jsx("span", { className: "th-rail-app-price", children: card.price.current }) : null, card.icon?.type === "cws-badge" || card.icon?.type === "apple" ? (_jsx("span", { className: "th-rail-mark", role: "img", "aria-label": card.badge, title: card.badge, style: card.icon.type === "apple" ? { color: APPLE_MARK_GOLD } : undefined, children: card.icon.type === "apple" ? _jsx(AppleSvg, {}) : _jsx(ChromeMark, {}) })) : null, _jsx("span", { className: "th-rail-arrow", "aria-hidden": "true", children: "\u2192" })] })) : isApp ? (_jsxs(_Fragment, { children: [card.icon?.type === "apple" && (_jsx(AppleSvg, {})), _jsx("span", { className: "th-rail-eyebrow", children: card.eyebrow }), _jsx("img", { src: orchid, alt: "", width: 18, height: 18, className: "th-rail-orchid" }), _jsxs("span", { className: "th-rail-brand", children: ["TIE ", _jsx("em", { children: "Hoy" })] }), _jsx("span", { className: "th-rail-arrow", "aria-hidden": "true", children: "\u2192" })] })) : (_jsxs(_Fragment, { children: [card.icon?.type === "apple" && _jsx(AppleSvg, {}), card.icon?.type === "orchid" && (_jsx("img", { src: orchid, alt: "", width: 18, height: 18, className: "th-rail-orchid" })), card.icon?.type === "thumb" && card.icon.url ? (_jsx("img", { src: card.icon.url, alt: "", width: 44, height: 44, loading: "lazy", decoding: "async", className: "th-rail-thumb" })) : null, card.icon?.type.startsWith("business:") ? _jsx(BusinessIcon, { kind: card.icon.type.slice("business:".length) }) : null, _jsx("span", { className: "th-rail-eyebrow", children: card.eyebrow }), card.title && _jsx("span", { className: "th-rail-title", children: card.title }), card.detectedAt ? (_jsx(DetectedTime, { detectedAt: card.detectedAt, lang: card.lang, level: card.level })) : null, isHit && card.badge ? _jsx("span", { className: "th-rail-badge", children: card.badge }) : null, card.price && (_jsxs("span", { className: "th-rail-price", children: [card.price.original && _jsx("s", { children: card.price.original }), _jsx("b", { children: card.price.current })] })), card.storeBadge ? (_jsx("img", { src: card.storeBadge, alt: "", width: 106, height: 30, className: "th-rail-cws th-rail-cws--small" })) : (_jsx("span", { className: "th-rail-arrow", "aria-hidden": "true", children: "\u2192" }))] })) })] }));
}
