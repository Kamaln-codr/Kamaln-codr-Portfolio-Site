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
        if (!tag) return;
        const meta = window.KT_SITE && window.KT_SITE.theme && window.KT_SITE.theme.meta;
        const fallback = theme === 'dark' ? '#160a18' : '#22031f';
        const color = meta && typeof meta[theme] === 'string' ? meta[theme] : fallback;
        tag.setAttribute('content', color);
    };

    const syncSwitch = theme => {
        const input = document.getElementById('themeToggle');
        if (!input) return;
        const dark = theme === 'dark';
        input.checked = dark;
        input.setAttribute('aria-checked', String(dark));
        const text = dark ? 'Switch to light theme' : 'Switch to dark theme';
        input.setAttribute('aria-label', text);
        const wrapper = input.closest('.theme-switch');
        if (wrapper) wrapper.title = text;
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
        syncSwitch(theme);
        document.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
    };

    const saved = read();
    const initial = saved || 'light';
    root.setAttribute('data-theme', initial);
    syncMeta(initial);

    document.addEventListener('DOMContentLoaded', () => {
        const input = document.getElementById('themeToggle');
        if (!input) return;
        syncSwitch(root.getAttribute('data-theme'));
        input.addEventListener('change', () => {
            apply(input.checked ? 'dark' : 'light', true);
        });
    });
})();
