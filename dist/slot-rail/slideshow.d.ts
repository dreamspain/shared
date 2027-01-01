/**
 * Slideshow behaviour of the standard slot rail (and tiehoy's Life photos).
 * Autoplay pauses on hover, focus, hidden tab and prefers-reduced-motion; swipe and dots move by hand.
 * Finalized by zhiyi 10-15: «标准的 carousel with indicator dots + autoplay 模式», dots = short line · dot · short line.
 * Styles: .th-rail-track / .th-rail-dots in slot-rail/slot-rail.css.
 * Reuse-census: `git grep -n -E "from \"\./Slideshow\"|components/SlotRail\"" origin/main -- app` -> tiehoy
 * app/components/Slideshow.tsx (moved here unchanged; tiehoy re-exports it) and the sclt.es PageSlots.tsx Preact port
 * (its own slideshow copy, deleted) — this is the move of the existing wheel into the shared package, not a new one.
 */
import { type FocusEvent, type TouchEvent } from "react";
export interface SlideshowTiming {
    /** Delay before the first automatic turn. */
    firstDelayMs: number;
    delayMs: number;
    /** Delay after the reader moved the slideshow by hand. */
    afterInteractionMs: number;
}
/** Default pace: ad carousel and Life photos. 3 s a card, 5 s after a hand move (zhiyi 2027-01-01 «调整为3s，5s»; was 4 s / 6 s). */
export declare const CAROUSEL_TIMING: SlideshowTiming;
export declare function useSlideshow(count: number, timing: SlideshowTiming): {
    active: number;
    goTo: (i: number) => void;
    pauseHandlers: {
        onMouseEnter: () => void;
        onMouseLeave: () => void;
        onFocusCapture: () => void;
        onBlurCapture: (event: FocusEvent<HTMLElement>) => void;
    };
    swipeHandlers: {
        onTouchStart: (e: TouchEvent) => void;
        onTouchEnd: (e: TouchEvent) => void;
    };
};
/** The most dots one row holds on a 402 px phone (22 px per dot target + the two 12 px lines); more cards = a counter
 * «‹ 3 / 109 ›» in the same line motif (zhiyi 01-01 采纳 «把轮播小圆点改成计数，让卡片能超过 10 张»). */
export declare const SLIDE_DOTS_MAX = 14;
export declare function SlideDots({ count, active, onSelect, groupLabel, itemLabel, }: {
    count: number;
    active: number;
    onSelect: (i: number) => void;
    groupLabel: string;
    itemLabel: (i: number) => string;
}): import("react").JSX.Element;
