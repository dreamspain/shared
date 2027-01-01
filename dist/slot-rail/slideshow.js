import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * Slideshow behaviour of the standard slot rail (and tiehoy's Life photos).
 * Autoplay pauses on hover, focus, hidden tab and prefers-reduced-motion; swipe and dots move by hand.
 * Finalized by zhiyi 10-15: «标准的 carousel with indicator dots + autoplay 模式», dots = short line · dot · short line.
 * Styles: .th-rail-track / .th-rail-dots in slot-rail/slot-rail.css.
 * Reuse-census: `git grep -n -E "from \"\./Slideshow\"|components/SlotRail\"" origin/main -- app` -> tiehoy
 * app/components/Slideshow.tsx (moved here unchanged; tiehoy re-exports it) and the sclt.es PageSlots.tsx Preact port
 * (its own slideshow copy, deleted) — this is the move of the existing wheel into the shared package, not a new one.
 */
import { useCallback, useEffect, useRef, useState } from "react";
/** Default pace: ad carousel and Life photos. 3 s a card, 5 s after a hand move (zhiyi 2027-01-01 «调整为3s，5s»; was 4 s / 6 s). */
export const CAROUSEL_TIMING = { firstDelayMs: 3000, delayMs: 3000, afterInteractionMs: 5000 };
export function useSlideshow(count, timing) {
    const [active, setActive] = useState(0);
    const [pauseReasons, setPauseReasons] = useState({ pointer: false, focus: false, hidden: false, reducedMotion: false });
    const timerRef = useRef(undefined);
    const interactedRef = useRef(false);
    const startedRef = useRef(false);
    const touchRef = useRef(null);
    const clear = useCallback(() => {
        if (timerRef.current)
            clearTimeout(timerRef.current);
    }, []);
    useEffect(() => {
        const media = window.matchMedia("(prefers-reduced-motion: reduce)");
        const syncMotion = () => setPauseReasons((current) => ({ ...current, reducedMotion: media.matches }));
        const syncVisibility = () => setPauseReasons((current) => ({ ...current, hidden: document.hidden }));
        syncMotion();
        syncVisibility();
        media.addEventListener("change", syncMotion);
        document.addEventListener("visibilitychange", syncVisibility);
        return () => {
            media.removeEventListener("change", syncMotion);
            document.removeEventListener("visibilitychange", syncVisibility);
        };
    }, []);
    useEffect(() => {
        if (count < 2 || Object.values(pauseReasons).some(Boolean))
            return clear;
        const delay = !startedRef.current ? timing.firstDelayMs : interactedRef.current ? timing.afterInteractionMs : timing.delayMs;
        startedRef.current = true;
        interactedRef.current = false;
        timerRef.current = setTimeout(() => {
            setActive((p) => (p + 1) % count);
        }, delay);
        return clear;
    }, [active, count, clear, pauseReasons, timing.firstDelayMs, timing.delayMs, timing.afterInteractionMs]);
    function goTo(i) {
        interactedRef.current = true;
        setActive(i);
    }
    const pauseHandlers = {
        onMouseEnter: () => setPauseReasons((current) => ({ ...current, pointer: true })),
        onMouseLeave: () => setPauseReasons((current) => ({ ...current, pointer: false })),
        onFocusCapture: () => setPauseReasons((current) => ({ ...current, focus: true })),
        onBlurCapture: (event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
                setPauseReasons((current) => ({ ...current, focus: false }));
            }
        },
    };
    const swipeHandlers = {
        onTouchStart: (e) => {
            touchRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        },
        onTouchEnd: (e) => {
            if (!touchRef.current)
                return;
            const dx = e.changedTouches[0].clientX - touchRef.current.x;
            const dy = e.changedTouches[0].clientY - touchRef.current.y;
            touchRef.current = null;
            if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) {
                goTo(dx < 0 ? (active + 1) % count : (active - 1 + count) % count);
            }
        },
    };
    return { active, goTo, pauseHandlers, swipeHandlers };
}
/** The most dots one row holds on a 402 px phone (22 px per dot target + the two 12 px lines); more cards = a counter
 * «‹ 3 / 109 ›» in the same line motif (zhiyi 01-01 采纳 «把轮播小圆点改成计数，让卡片能超过 10 张»). */
export const SLIDE_DOTS_MAX = 14;
export function SlideDots({ count, active, onSelect, groupLabel, itemLabel, }) {
    if (count > SLIDE_DOTS_MAX) {
        const prev = (active - 1 + count) % count;
        const next = (active + 1) % count;
        return (_jsxs("div", { className: "th-rail-dots th-rail-dots--counter", "aria-label": groupLabel, role: "group", children: [_jsx("span", { className: "th-rail-dots-line", "aria-hidden": "true" }), _jsx("button", { className: "th-rail-step", onClick: () => onSelect(prev), "aria-label": itemLabel(prev), type: "button", children: "\u2039" }), _jsx("span", { className: "th-rail-count", "aria-hidden": "true", children: `${active + 1} / ${count}` }), _jsx("button", { className: "th-rail-step", onClick: () => onSelect(next), "aria-label": itemLabel(next), type: "button", children: "\u203A" }), _jsx("span", { className: "th-rail-dots-line", "aria-hidden": "true" })] }));
    }
    return (_jsxs("div", { className: "th-rail-dots", "aria-label": groupLabel, role: "group", children: [_jsx("span", { className: "th-rail-dots-line", "aria-hidden": "true" }), Array.from({ length: count }, (_, i) => (_jsx("button", { className: `th-rail-dot${i === active ? " th-rail-dot--active" : ""}`, onClick: () => onSelect(i), "aria-label": itemLabel(i), "aria-current": i === active ? "true" : "false", type: "button" }, i))), _jsx("span", { className: "th-rail-dots-line", "aria-hidden": "true" })] }));
}
