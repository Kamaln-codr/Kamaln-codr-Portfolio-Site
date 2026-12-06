/* Theme preference, applied before paint so the page never flashes. */
(() => {
    const KEY = 'kt-theme';
    const root = document.documentElement;
    const darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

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

    const saved = read();
    const initial = saved || (darkQuery && darkQuery.matches ? 'dark' : 'light');
    root.setAttribute('data-theme', initial);
    syncMeta(initial);

    document.addEventListener('DOMContentLoaded', () => {
        const button = document.getElementById('themeToggle');
        if (button) {
            button.addEventListener('click', () => {
                const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
                apply(next, true);
            });
        }
        syncButton(root.getAttribute('data-theme'));

        if (!darkQuery) return;
        const followSystem = event => {
            if (read()) return;
            apply(event.matches ? 'dark' : 'light', false);
        };
        if (darkQuery.addEventListener) darkQuery.addEventListener('change', followSystem);
        else if (darkQuery.addListener) darkQuery.addListener(followSystem);
    });
})();
