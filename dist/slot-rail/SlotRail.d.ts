interface AdSlotCardBase {
    id: string;
    type: string;
    lang: string;
    eyebrow: string;
    title: string;
    cta: {
        label: string;
        url: string;
    };
    campaignToken: string;
    icon?: {
        type: string;
        url?: string;
    };
    price?: {
        current: string;
        original?: string;
        currency: string;
    };
    badge?: string;
    detectedAt?: string;
    /** Age colour of detectedAt from tie-api (cita-hits hitAgeLevel: < 24 h green, < 48 h yellow, else red). */
    level?: "green" | "yellow" | "red";
    /** Devices that may show the card (slotForDevice); absent = every device. */
    platforms?: string[];
    /** Desktop target (cita hits → the extension); slotForDevice swaps it in. */
    ctaDesktop?: {
        label: string;
        url: string;
        badge?: string;
    };
    /** Set by slotForDevice: official Chrome Web Store badge shown on the card. */
    storeBadge?: string;
    /** Full-image card (promoslot, zhiyi 2026-11-22): the whole card is this picture; alt names the product. */
    image?: {
        url: string;
        width: number;
        height: number;
        alt: string;
    };
    /** iOS app card: copy shown instead inside an app build without the update gate (slotForRequest). */
    inApp?: {
        eyebrow: string;
        title: string;
        ctaLabel: string;
    };
}
interface OwnedCard extends AdSlotCardBase {
    source: "owned";
}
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
    footnote?: {
        text: string;
        linkLabel: string;
        linkUrl: string;
    };
    /** Set by slotForDevice for Mac user agents: the unfiltered slot, refiltered on an iPad. */
    ipadSource?: AdSlot;
}
/** Test seam: forget the current page view (a new document in the browser). */
export declare function resetPageViewForTests(): void;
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
export declare function SlotRail({ adSlot, site, placementId, ariaLabel, notes, ipadPending, }: {
    adSlot?: AdSlot | null;
    site: SlotRailSite;
    placementId?: string;
    ariaLabel?: string;
    /** Extra small print under the slot (tiehoy: the Amazon Associates statement under the promo slot). */
    notes?: Array<{
        text: string;
        lang?: string;
    }>;
    /** tiehoy: a Mac-UA slot waits for the iPad check before it shows (CSS th-rail[data-ipad-check]). */
    ipadPending?: boolean;
}): import("react").JSX.Element | null;
export declare function formatDetectedAt(detectedAt: string, lang: string): string;
/** Day only ("4 nov"), Madrid time — the small line above the clock in the /cita/ hub records. */
export declare function formatDetectedDay(detectedAt: string, lang: string): string;
/** 24 h clock ("00:09"), Madrid time. */
export declare function formatDetectedClock(detectedAt: string, lang: string): string;
export {};
