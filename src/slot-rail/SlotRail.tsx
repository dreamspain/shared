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
import { CAROUSEL_TIMING, SlideDots, useSlideshow, type SlideshowTiming } from "./slideshow.js";

/* ── Types (mirror tie-api AdSlot contract) ──────────────────── */

interface AdSlotCardBase {
  id: string;
  type: string;
  lang: string;
  eyebrow: string;
  title: string;
  cta: { label: string; url: string };
  campaignToken: string;
  icon?: { type: string; url?: string };
  price?: { current: string; original?: string; currency: string };
  badge?: string;
  detectedAt?: string;
  /** Age colour of detectedAt from tie-api (cita-hits hitAgeLevel: < 24 h green, < 48 h yellow, else red). */
  level?: "green" | "yellow" | "red";
  /** Devices that may show the card (slotForDevice); absent = every device. */
  platforms?: string[];
  /** Desktop target (cita hits → the extension); slotForDevice swaps it in. */
  ctaDesktop?: { label: string; url: string; badge?: string };
  /** Set by slotForDevice: official Chrome Web Store badge shown on the card. */
  storeBadge?: string;
  /** Full-image card (promoslot, zhiyi 2026-11-22): the whole card is this picture; alt names the product. */
  image?: { url: string; width: number; height: number; alt: string };
  /** iOS app card: copy shown instead inside an app build without the update gate (slotForRequest). */
  inApp?: { eyebrow: string; title: string; ctaLabel: string };
}

interface OwnedCard extends AdSlotCardBase { source: "owned"; }
interface PaidCard extends AdSlotCardBase {
  source: "paid";
  sponsorLabel: string;
  placementId: string;
  advertiserId: string;
}

export type AdSlotCard = OwnedCard | PaidCard;

export interface AdSlot {
  context: string;
  layout: "single" | "carousel" | "flip";
  /** Visible slot heading (promoslot); other slots are labelled by aria only. */
  heading?: string;
  /** Small note after the heading, e.g. «Enlaces de afiliado» when the cards are affiliate links. */
  headingNote?: string;
  cards: AdSlotCard[];
  ariaLabel?: string;
  placementId?: string;
  /** Small print under the slot, e.g. «Gratis · No es un servicio oficial · Privacidad». */
  footnote?: { text: string; linkLabel: string; linkUrl: string };
  /** Set by slotForDevice for Mac user agents: the unfiltered slot, refiltered on an iPad. */
  ipadSource?: AdSlot;
}

/* ── Page view + viewability (ad events) ─────────────────────────── */

// One page view id per page, shared by every rail on it (each rail used to mint its own: page views counted 1.7–2.3×,
// 2026-11-25). A new URL is a new page view; a re-render or a remounted rail on the same URL is not.
let pageView: { href: string; id: string; viewed: Set<string> } | null = null;

function currentPageView() {
  const href = typeof window !== "undefined" ? `${window.location?.pathname ?? ""}${window.location?.search ?? ""}` : "";
  if (!pageView || pageView.href !== href) {
    const id = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
    pageView = { href, id, viewed: new Set() };
  }
  return pageView;
}

/** Test seam: forget the current page view (a new document in the browser). */
export function resetPageViewForTests(): void {
  pageView = null;
}

// MRC viewable impression (display): at least 50% of the card's pixels on screen for at least 1 continuous second,
// counted only while the tab is visible. A browser that cannot measure it (no IntersectionObserver) counts nothing.
const VIEWABLE_RATIO = 0.5;
const VIEWABLE_MS = 1000;

/* ── Component ───────────────────────────────────────────────── */

/** What a site supplies beside the slot data: its words, its asset origin and its price policy. */
export interface SlotRailSite {
  /** Base of the ad-events sink ("" = same origin). */
  apiBase?: string;
  /** Origin of the site's own images (the orchid); "" = same origin. */
  assetOrigin?: string;
  /** Accessible names of the carousel dots, in the page language. */
  dotsLabel: string;
  slideLabel: (n: number) => string;
  /** false on sclt.es: alert cards show no amount there (zhiyi 12-19 «旧站，不再设立订购»). */
  showPrice?: boolean;
}

export function SlotRail({
  adSlot,
  site,
  placementId,
  ariaLabel,
  notes,
  ipadPending = false,
}: {
  adSlot?: AdSlot | null;
  site: SlotRailSite;
  placementId?: string;
  ariaLabel?: string;
  /** Extra small print under the slot (tiehoy: the Amazon Associates statement under the promo slot). */
  notes?: Array<{ text: string; lang?: string }>;
  /** tiehoy: a Mac-UA slot waits for the iPad check before it shows (CSS th-rail[data-ipad-check]). */
  ipadPending?: boolean;
}) {
  if (!adSlot?.cards?.length) return null;
  const slot = adSlot;

  const slotPlacementId = placementId ?? slot.placementId ?? "";
  const slotAriaLabel = ariaLabel ?? slot.ariaLabel;
  const isCitaHits = slotPlacementId === "cita_hits";
  const isPromo = slotPlacementId === "promovale_deals";
  const isLote = slot.cards.every((card) => card.type === "lote");

  function sendEvent(card: AdSlotCard, eventType: "view" | "click") {
    const cardPlacement = (card as PaidCard).placementId || slotPlacementId || "";
    const view = currentPageView();
    const dedupeKey = `${card.id}:${cardPlacement}:${eventType}`;
    if (eventType === "view") {
      // Once per card slot per page view: the server counts views, it can no longer drop a repeat.
      if (view.viewed.has(dedupeKey)) return;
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
    } catch { /* best effort */ }
  }

  const isFlip = slot.layout === "flip" && slot.cards.length > 1;
  const isCarousel = !isFlip && slot.layout === "carousel" && slot.cards.length > 1;
  const rootClass = [
    "th-rail",
    isFlip ? "th-rail--flip" : isCarousel ? "th-rail--carousel" : "th-rail--single",
    isCitaHits ? "tiehoy-rail--cita-hits" : "",
    isLote ? "th-rail--lote" : isPromo ? "th-rail--promo" : "",
  ].filter(Boolean).join(" ");
  const card = (c: AdSlotCard) => <CardItem key={c.id} card={c} site={site} onView={sendEvent} onClick={sendEvent} />;

  return (
    <div className={rootClass} data-offer-placement={`rail_${slotPlacementId || "slot"}`} {...(ipadPending ? { "data-ipad-check": "" } : {})} {...(slotAriaLabel ? { role: "region" as const, "aria-label": slotAriaLabel } : {})}>
      {slot.heading ? (
        <h2 className="th-rail-heading">
          {slot.heading}
          {slot.headingNote ? <span className="th-rail-heading-note"> · {slot.headingNote}</span> : null}
        </h2>
      ) : null}
      {isFlip || isCarousel ? (
        <Slideshow cards={slot.cards} render={card} mode={isFlip ? "flip" : "carousel"} site={site} />
      ) : card(slot.cards[0])}
      {slot.footnote && /^https:\/\//.test(slot.footnote.linkUrl) ? (
        <p className="th-rail-footnote">
          {slot.footnote.text} · <a href={slot.footnote.linkUrl}>{slot.footnote.linkLabel}</a>
        </p>
      ) : null}
      {(notes ?? []).map((n) => <p key={n.text} className="th-rail-footnote" lang={n.lang}>{n.text}</p>)}
    </div>
  );
}

/* ── Apple SVG ──────────────────────────────────────────────── */

function AppleSvg() {
  return (
    <svg className="th-rail-apple" viewBox="0 0 814 1000" aria-hidden="true" data-brand-mark="">
      <path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 40.8s-105.6-57.8-155.5-127.4c-58.5-81.8-105.8-209.3-105.8-330.8 0-194.4 126.4-297.5 250.8-297.5 66.1 0 121.2 43.4 162.7 43.4 39.5 0 101.1-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8.6 15.6 1.3 18.2 2.6.6 6.4 1.3 10.2 1.3 45.4 0 103.4-30.4 139.5-71.4z" fill="currentColor" />
    </svg>
  );
}

/* ── Store marks (alert cards) ─────────────────────────────── */

/** Chrome mark in Chrome's own colours (shape: simple-icons googlechrome, CC0). */
function ChromeMark() {
  return (
    <svg className="th-rail-mark-svg" viewBox="0 0 24 24" aria-hidden="true" data-brand-mark="">
      <path d="M12 0C8.21 0 4.831 1.757 2.632 4.501l3.953 6.848A5.454 5.454 0 0 1 12 6.545h10.691A12 12 0 0 0 12 0z" fill="#EA4335" />
      <path d="M1.931 5.47A11.943 11.943 0 0 0 0 12c0 6.012 4.42 10.991 10.189 11.864l3.953-6.847a5.45 5.45 0 0 1-6.865-2.29z" fill="#34A853" />
      <path d="M15.273 7.636a5.446 5.446 0 0 1 1.45 7.09l.002.001h-.002l-5.344 9.257c.206.01.413.016.621.016 6.627 0 12-5.373 12-12 0-1.54-.29-3.011-.818-4.364z" fill="#FBBC04" />
      <path d="M12 16.364a4.364 4.364 0 1 1 0-8.728 4.364 4.364 0 0 1 0 8.728Z" fill="#4285F4" />
    </svg>
  );
}

/** Apple mark in TIE Hoy gold (zhiyi 2026-11-12); the mark's own fill, like Chrome's colours. */
const APPLE_MARK_GOLD = "#B08D57";

/* ── Business icons (citaslot) ──────────────────────────────── */

/** One line icon per ICP business, so the reader finds their procedure at a glance. */
const BUSINESS_ICON_PATHS: Record<string, string> = {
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

function BusinessIcon({ kind }: { kind: string }) {
  const d = BUSINESS_ICON_PATHS[kind];
  if (!d) return null;
  return (
    <svg className="th-rail-biz" viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ── Slideshow (carousel mode) ────────────────────────────── */

/* Flip starts 2 s after the citaslot carousel and turns every 5 s, so two
   neighbouring slots never move at the same moment. */
const FLIP_TIMING: SlideshowTiming = { firstDelayMs: 6000, delayMs: 5000, afterInteractionMs: 5000 };

function Slideshow({
  cards,
  render,
  mode,
  site,
}: {
  cards: AdSlotCard[];
  render: (c: AdSlotCard) => ReturnType<typeof CardItem>;
  mode: "carousel" | "flip";
  site: SlotRailSite;
}) {
  const isFlip = mode === "flip";
  const { active, goTo, pauseHandlers, swipeHandlers } = useSlideshow(cards.length, isFlip ? FLIP_TIMING : CAROUSEL_TIMING);

  return (
    <div className="th-rail-slideshow" {...pauseHandlers} {...(isFlip ? {} : swipeHandlers)}>
      <div
        className="th-rail-track"
        style={{ transform: isFlip ? `translateY(-${active * 100}%)` : `translateX(-${active * 100}%)` }}
      >
        {cards.map(render)}
      </div>
      {isFlip ? null : (
        <SlideDots count={cards.length} active={active} onSelect={goTo} groupLabel={site.dotsLabel} itemLabel={(i) => site.slideLabel(i + 1)} />
      )}
    </div>
  );
}

/* ── Detection date/time (cita-hit cards) ──────────────────────── */

/** ICP publishes slots on Spanish mainland time; showing it avoids viewer-zone ambiguity. */
const DETECTION_TIME_ZONE = "Europe/Madrid";

export function formatDetectedAt(detectedAt: string, lang: string): string {
  const ms = Date.parse(detectedAt);
  if (!Number.isFinite(ms)) return "";
  return new Intl.DateTimeFormat(lang, {
    timeZone: DETECTION_TIME_ZONE, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
    hourCycle: "h23", // ICP slots are 24 h Madrid time in every language
  }).format(ms);
}

/** Day only ("4 nov"), Madrid time — the small line above the clock in the /cita/ hub records. */
export function formatDetectedDay(detectedAt: string, lang: string): string {
  const ms = Date.parse(detectedAt);
  if (!Number.isFinite(ms)) return "";
  return new Intl.DateTimeFormat(lang, { timeZone: DETECTION_TIME_ZONE, day: "numeric", month: "short" }).format(ms);
}

/** 24 h clock ("00:09"), Madrid time. */
export function formatDetectedClock(detectedAt: string, lang: string): string {
  const ms = Date.parse(detectedAt);
  if (!Number.isFinite(ms)) return "";
  return new Intl.DateTimeFormat(lang, { timeZone: DETECTION_TIME_ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(ms);
}

function DetectedTime({ detectedAt, lang, level }: { detectedAt: string; lang: string; level?: "green" | "yellow" | "red" }) {
  return (
    // Workers and browser ICU data can differ in punctuation; the text is a timestamp.
    <time className={level ? `th-rail-detected th-age--${level}` : "th-rail-detected"} dateTime={detectedAt} suppressHydrationWarning>
      {formatDetectedAt(detectedAt, lang)}
    </time>
  );
}

/* ── Card ────────────────────────────────────────────────────── */

function CardItem({
  card,
  site,
  onView,
  onClick,
}: {
  card: AdSlotCard;
  site: SlotRailSite;
  onView: (c: AdSlotCard, t: "view") => void;
  onClick: (c: AdSlotCard, t: "click") => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined" || typeof document === "undefined") return;
    let inView = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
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
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        inView = !!entry && entry.isIntersecting && entry.intersectionRatio >= VIEWABLE_RATIO;
        arm();
      },
      { threshold: [0, VIEWABLE_RATIO] },
    );
    io.observe(el);
    document.addEventListener("visibilitychange", arm);
    return stop;
  }, [card.id, (card as PaidCard).placementId]);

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

  return (
    <div className="th-rail-card" ref={ref}>
      {isPaid && <span className="th-rail-sponsor">{(card as PaidCard).sponsorLabel}</span>}
      {card.badge && !isLote && !isAlert && !isHit ? <span className="th-rail-badge">{card.badge}</span> : null}
      <a
        className={`th-rail-link${isApp ? " th-rail-link--app" : ""}${isExt ? " th-rail-link--ext" : ""}${isLote ? " th-rail-link--lote" : ""}${isPic ? " th-rail-link--pic" : ""}`}
        href={card.cta.url}
        // A picture card is an affiliate link (Amazon): marked sponsored for search engines.
        {...(isInternal ? {} : { target: "_blank", rel: isPic ? "sponsored noopener noreferrer" : "noopener noreferrer" })}
        // Picture cards: the image alt names the link. Text cards: the visible text is the name (WCAG 2.4.4 purpose and
        // 2.5.3 label in name — an aria-label without the shown price failed axe, 11-24).
        aria-label={isPic ? card.image!.alt : undefined}
        onClick={() => onClick(card, "click")}
      >
        {isPic ? (
          <img src={card.image!.url} alt={card.image!.alt} width={card.image!.width} height={card.image!.height}
            loading="lazy" decoding="async" className="th-rail-pic" />
        ) : isLote ? (
          <>
            <span className="th-rail-lote-head">
              <span className="th-rail-lote-office">{card.title}</span>
              <span className="th-rail-lote-num">{card.badge}</span>
            </span>
            <span className="th-rail-lote-meta">{card.eyebrow}</span>
            {card.icon?.url ? <img src={card.icon.url} alt="" width={120} height={34} className="th-rail-cws" /> : null}
          </>
        ) : isExt ? (
          <>
            <img src={orchid} alt="" width={18} height={18} className="th-rail-orchid" />
            <span className="th-rail-ext-head">
              <span className="th-rail-brand">TIE <em>Hoy</em></span>
              <span className="th-rail-ext-free">{card.eyebrow}</span>
            </span>
            <span className="th-rail-ext-tags">{card.title}</span>
            <span className="th-rail-ext-rule" aria-hidden="true" />
            <img src={card.icon!.url} alt="" width={120} height={34} className="th-rail-cws" />
          </>
        ) : isAlert ? (
          <>
            <span className="th-rail-eyebrow">{card.eyebrow}</span>
            {site.showPrice !== false ? <span className="th-rail-app-price">{card.price!.current}</span> : null}
            {card.icon?.type === "cws-badge" || card.icon?.type === "apple" ? (
              <span className="th-rail-mark" role="img" aria-label={card.badge} title={card.badge}
                style={card.icon.type === "apple" ? { color: APPLE_MARK_GOLD } : undefined}>
                {card.icon.type === "apple" ? <AppleSvg /> : <ChromeMark />}
              </span>
            ) : null}
            <span className="th-rail-arrow" aria-hidden="true">→</span>
          </>
        ) : isApp ? (
          <>
            {card.icon?.type === "apple" && (
              <AppleSvg />
            )}
            <span className="th-rail-eyebrow">{card.eyebrow}</span>
            <img src={orchid} alt="" width={18} height={18} className="th-rail-orchid" />
            <span className="th-rail-brand">TIE <em>Hoy</em></span>
            <span className="th-rail-arrow" aria-hidden="true">→</span>
          </>
        ) : (
          <>
            {card.icon?.type === "apple" && <AppleSvg />}
            {card.icon?.type === "orchid" && (
              <img src={orchid} alt="" width={18} height={18} className="th-rail-orchid" />
            )}
            {card.icon?.type === "thumb" && card.icon.url ? (
              <img src={card.icon.url} alt="" width={44} height={44} loading="lazy" decoding="async" className="th-rail-thumb" />
            ) : null}
            {card.icon?.type.startsWith("business:") ? <BusinessIcon kind={card.icon.type.slice("business:".length)} /> : null}
            <span className="th-rail-eyebrow">{card.eyebrow}</span>
            {card.title && <span className="th-rail-title">{card.title}</span>}
            {card.detectedAt ? (
              <DetectedTime detectedAt={card.detectedAt} lang={card.lang} level={card.level} />
            ) : null}
            {isHit && card.badge ? <span className="th-rail-badge">{card.badge}</span> : null}
            {card.price && (
              <span className="th-rail-price">
                {card.price.original && <s>{card.price.original}</s>}
                <b>{card.price.current}</b>
              </span>
            )}
            {card.storeBadge ? (
              <img src={card.storeBadge} alt="" width={106} height={30} className="th-rail-cws th-rail-cws--small" />
            ) : (
              <span className="th-rail-arrow" aria-hidden="true">→</span>
            )}
          </>
        )}
      </a>
    </div>
  );
}
