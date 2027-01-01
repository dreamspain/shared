/**
 * Standard slot rail (tiehoy.com + sclt.es): component, slideshow and time formatters. Styles: slot-rail/slot-rail.css.
 * Reuse-census: `git grep -n -E "from \"\./Slideshow\"|components/SlotRail\"" origin/main -- app` -> the entry of the
 * moved tiehoy SlotRail / Slideshow wheel; app/lib/slots.ts (slot parsing per site) stays with each site.
 */
export { SlotRail, formatDetectedAt, formatDetectedDay, formatDetectedClock, resetPageViewForTests } from "./SlotRail.js";
export type { AdSlot, AdSlotCard, SlotRailSite } from "./SlotRail.js";
export { CAROUSEL_TIMING, SLIDE_DOTS_MAX, SlideDots, useSlideshow } from "./slideshow.js";
export type { SlideshowTiming } from "./slideshow.js";
