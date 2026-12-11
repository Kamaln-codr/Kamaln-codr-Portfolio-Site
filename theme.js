/* Theme preference, applied before paint so the page never flashes. */
(() => {
    const KEY = 'kt-theme';
    const root = document.documentElement;

    const read = () => {
        try {
            const value = localStorage.getItem(KEY);
            return value === 'dark' || value === 'light' ? value : null;
        } catch (error) {
            return null;
        }
    };

    const syncMeta = theme => {
        const tag = document.querySelector('meta[name="theme-color"]');
        if (tag) tag.setAttribute('content', theme === 'dark' ? '#160a18' : '#22031f');
    };

    const syncButton = theme => {
        const button = document.getElementById('themeToggle');
        if (!button) return;
        const dark = theme === 'dark';
        const label = button.querySelector('.theme-label');
        if (label) label.textContent = dark ? 'Light' : 'Dark';
        button.setAttribute('aria-pressed', String(dark));
        button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
        button.title = dark ? 'Switch to light theme' : 'Switch to dark theme';
    };

    const apply = (theme, persist) => {
        root.setAttribute('data-theme', theme);
        if (persist) {
            try {
                localStorage.setItem(KEY, theme);
            } catch (error) {
                /* Storage can be blocked. The theme still changes for this page. */
            }
        }
        syncMeta(theme);
        syncButton(theme);
        document.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
    };

    /* ---------- Pixel theme wipe ----------
       Snapshot both themes, then dissolve the incoming one in through a
       dithered field of pixel cells. Cells flip in a ragged front that starts
       beneath the toggle; coarse noise keeps it blotchy instead of forming
       clean rings, and the real page (not a flat fill) is revealed. */
    const WIPE_MS = 1000;
    const CELL = 20;
    const EMPTY_CLIP = 'polygon(0px 0px, 0px 0px, 0px 0px)';
    /* The live wipe, if any. Clicks during it queue the next ripple instead of
       interrupting this one, so the dissolve only ever moves forward. */
    let activeWipe = null;

    /* The wipe runs on ::view-transition-new(root). Driving it through a custom
       property on <html> invalidates style for the whole page every frame, so
       update a single CSS rule that only matches the transition layer. */
    let clipRule = null;
    const ensureClipRule = () => {
        if (clipRule) return clipRule;
        if (!('adoptedStyleSheets' in document) || typeof CSSStyleSheet !== 'function') {
            return null;
        }
        const sheet = new CSSStyleSheet();
        sheet.replaceSync('::view-transition-new(root) { clip-path: none; }');
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
        clipRule = sheet.cssRules[0];
        return clipRule;
    };

    const setClip = value => {
        const rule = ensureClipRule();
        if (!rule) return false;
        rule.style.clipPath = value;
        return true;
    };

    const buildField = (ox, oy, width, height) => {
        const cols = Math.ceil(width / CELL);
        const rows = Math.ceil(height / CELL);
        const farthest = Math.max(
            Math.hypot(ox, oy),
            Math.hypot(width - ox, oy),
            Math.hypot(ox, height - oy),
            Math.hypot(width - ox, height - oy)
        ) || 1;

        /* Low-resolution noise lattice, interpolated smoothly so revealed
           cells clump into chunky blobs with stragglers out in front. */
        const grain = 4;
        const latCols = Math.ceil(cols / grain) + 2;
        const latRows = Math.ceil(rows / grain) + 2;
        const lattice = new Float32Array(latCols * latRows);
        for (let i = 0; i < lattice.length; i++) lattice[i] = Math.random();

        const sample = (gx, gy) => {
            const gx0 = Math.floor(gx);
            const gy0 = Math.floor(gy);
            const x0 = Math.min(latCols - 1, Math.max(0, gx0));
            const y0 = Math.min(latRows - 1, Math.max(0, gy0));
            const x1 = Math.min(latCols - 1, x0 + 1);
            const y1 = Math.min(latRows - 1, y0 + 1);
            const fx = gx - gx0;
            const fy = gy - gy0;
            const top = lattice[y0 * latCols + x0] * (1 - fx) + lattice[y0 * latCols + x1] * fx;
            const bottom = lattice[y1 * latCols + x0] * (1 - fx) + lattice[y1 * latCols + x1] * fx;
            return top * (1 - fy) + bottom * fy;
        };

        const field = new Float32Array(cols * rows);
        let min = Infinity;
        let max = -Infinity;
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                const distance = Math.hypot(
                    col * CELL + CELL / 2 - ox,
                    row * CELL + CELL / 2 - oy
                ) / farthest;
                const value = distance * 0.62 +
                    sample(col / grain + 0.5, row / grain + 0.5) * 0.27 +
                    Math.random() * 0.15;
                field[row * cols + col] = value;
                if (value < min) min = value;
                if (value > max) max = value;
            }
        }
        const span = max - min || 1;
        for (let i = 0; i < field.length; i++) field[i] = (field[i] - min) / span;
        return { cols, rows, field };
    };

    const wipeClip = (state, progress, width, height) => {
        const { cols, rows, field } = state;
        const rects = [];
        let open = new Map();

        /* Merge equal runs between neighbouring rows into taller rectangles,
           which keeps the clip path tiny and cheap to rasterise per frame. */
        for (let row = 0; row < rows; row++) {
            const next = new Map();
            let col = 0;
            while (col < cols) {
                if (field[row * cols + col] > progress) {
                    col++;
                    continue;
                }
                const start = col;
                while (col < cols && field[row * cols + col] <= progress) col++;
                const key = start + ':' + col;
                const matched = open.get(key);
                if (matched) {
                    matched.h++;
                    next.set(key, matched);
                } else {
                    const rect = { start, end: col, row, h: 1 };
                    rects.push(rect);
                    next.set(key, rect);
                }
            }
            open = next;
        }

        if (!rects.length) return EMPTY_CLIP;
        const parts = [];
        for (let i = 0; i < rects.length; i++) {
            const rect = rects[i];
            const x = rect.start * CELL;
            const y = rect.row * CELL;
            const w = Math.min(rect.end * CELL, width) - x;
            const h = Math.min(rect.h * CELL, height - y);
            if (w > 0 && h > 0) {
                parts.push('M' + x + ' ' + y + 'h' + w + 'v' + h + 'h-' + w + 'Z');
            }
        }
        return parts.length ? 'path("' + parts.join('') + '")' : EMPTY_CLIP;
    };

    const playViewWipe = (next, rect) => {
        if (!ensureClipRule()) return false;

        const ox = rect.left + rect.width / 2;
        const oy = rect.top + rect.height / 2;
        const width = window.innerWidth;
        const height = window.innerHeight;
        const state = buildField(ox, oy, width, height);

        let raf = 0;
        let guard = 0;
        let transition = null;
        let startedAt = 0;
        let duration = WIPE_MS;

        const handle = {
            /* Theme the wipe started from, restored if the ripple is undone. */
            source: root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light',
            /* Theme this wipe is heading to; clicks toggle it. */
            target: next,
            /* Theme queued by a click while this ripple runs, if any. */
            pending: null,
            stopped: false
        };

        const settle = theme => {
            if (handle.stopped) return;
            handle.stopped = true;
            cancelAnimationFrame(raf);
            clearTimeout(guard);
            /* Put the chosen theme behind the snapshot before dropping it, so
               the page never flashes the wrong colours at the end. */
            if (root.getAttribute('data-theme') !== theme) apply(theme, true);
            setClip('none');
            if (activeWipe === handle) activeWipe = null;
            if (transition) {
                try {
                    transition.skipTransition();
                } catch (error) {
                    /* Transition already finished. */
                }
            }

            /* Follow with the ripple queued by clicks during this dissolve. */
            const pending = handle.pending;
            if (pending && pending !== theme) {
                const button = document.getElementById('themeToggle');
                const origin = button ? button.getBoundingClientRect() : rect;
                requestAnimationFrame(() => {
                    if (activeWipe) return;
                    const applied = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
                    if (applied === pending) return;
                    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                        apply(pending, true);
                        return;
                    }
                    if (supportsViewTransition()) {
                        try {
                            if (playViewWipe(pending, origin)) return;
                        } catch (error) {
                            /* Fall through to an instant switch. */
                        }
                        if (activeWipe) activeWipe.abort();
                    }
                    apply(pending, true);
                });
            }
        };

        handle.finish = () => settle(handle.target);
        handle.abort = () => {
            if (handle.stopped) return;
            handle.stopped = true;
            cancelAnimationFrame(raf);
            clearTimeout(guard);
            setClip(EMPTY_CLIP);
            if (activeWipe === handle) activeWipe = null;
            if (transition) {
                try {
                    transition.skipTransition();
                } catch (error) {
                    /* Transition already finished. */
                }
            }
        };

        /* Undo the dissolve: snap back to the theme it started from. The new
           snapshot is clipped away before the transition is dropped, so the
           opposite theme never flashes on screen. */
        handle.cancel = () => {
            if (handle.stopped) return;
            handle.stopped = true;
            cancelAnimationFrame(raf);
            clearTimeout(guard);
            if (root.getAttribute('data-theme') !== handle.source) apply(handle.source, true);
            setClip(EMPTY_CLIP);
            if (activeWipe === handle) activeWipe = null;
            if (transition) {
                try {
                    transition.skipTransition();
                } catch (error) {
                    /* Transition already finished. */
                }
            }
        };

        /* A click during the ripple: if it has barely started, cancel it before
           any pixels show; otherwise queue the next choice and let this ripple
           finish forward first. */
        handle.queue = () => {
            if (handle.stopped) return;
            const progress = startedAt ? Math.min(1, (performance.now() - startedAt) / duration) : 0;
            if (progress < 0.02) {
                handle.cancel();
                return;
            }
            handle.pending = (handle.pending ?? handle.target) === 'dark' ? 'light' : 'dark';
            /* Shorten what is left so the queued ripple starts promptly. */
            if (startedAt) {
                const now = performance.now();
                duration = 300;
                startedAt = now - progress * duration;
            }
        };

        activeWipe = handle;
        setClip(EMPTY_CLIP);
        /* Safety net: if the snapshot capture stalls or the tab sleeps, settle
           on the currently chosen theme instead of leaving a clipped page. */
        guard = setTimeout(handle.finish, WIPE_MS * 2 + 1600);

        try {
            transition = document.startViewTransition(() => {
                /* If the wipe was aborted before capture, leave the theme alone
                   so the next choice wins. */
                if (!handle.stopped) apply(next, true);
            });
        } catch (error) {
            settle(next);
            return false;
        }

        transition.ready.then(() => {
            startedAt = performance.now();
            const frame = () => {
                if (handle.stopped) return;
                const progress = (performance.now() - startedAt) / duration;
                if (progress >= 1) {
                    settle(next);
                    return;
                }
                setClip(wipeClip(state, progress, width, height));
                raf = requestAnimationFrame(frame);
            };
            raf = requestAnimationFrame(frame);
        }).catch(handle.finish);

        transition.finished.finally(handle.finish);
        return true;
    };

    const supportsViewTransition = () => typeof document.startViewTransition === 'function';

    const saved = read();
    const initial = saved || 'light';
    root.setAttribute('data-theme', initial);
    syncMeta(initial);

    document.addEventListener('DOMContentLoaded', () => {
        /* Create the clip rule up front so the first toggle does not pay for
           inserting a stylesheet mid-click. */
        ensureClipRule();
        const button = document.getElementById('themeToggle');
        if (button) {
            const toggleTheme = () => {
                /* While a ripple runs, queue the next choice so each click gets
                   its own forward ripple instead of flashing the other theme. */
                if (activeWipe) {
                    activeWipe.queue();
                    return;
                }

                const applied = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
                const next = applied === 'dark' ? 'light' : 'dark';

                if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                    apply(next, true);
                    return;
                }

                const rect = button.getBoundingClientRect();
                if (supportsViewTransition()) {
                    try {
                        if (playViewWipe(next, rect)) return;
                    } catch (error) {
                        /* Fall through to an instant switch. */
                    }
                    if (activeWipe) activeWipe.abort();
                }

                apply(next, true);
            };

            button.addEventListener('click', toggleTheme);

            /* While a view transition covers the page, hit testing resolves to
               <html> even though the page is pointer-transparent, so a click on
               the toggle never reaches the button. Route clicks inside the
               button's box back to the toggle so people can change theme again
               mid-dissolve. The target check keeps this from firing for normal
               clicks anywhere else on the page. */
            document.addEventListener('click', event => {
                if (event.target instanceof Node && button.contains(event.target)) return;
                if (event.target !== document.documentElement && event.target !== document.body) return;
                const rect = button.getBoundingClientRect();
                if (event.clientX < rect.left - 4 || event.clientX > rect.right + 4) return;
                if (event.clientY < rect.top - 4 || event.clientY > rect.bottom + 4) return;
                event.preventDefault();
                event.stopPropagation();
                toggleTheme();
            }, true);
        }
        syncButton(root.getAttribute('data-theme'));
    });
})();
