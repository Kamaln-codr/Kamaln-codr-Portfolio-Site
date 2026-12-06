/* Pixel portfolio — shared behaviour */
document.documentElement.classList.add('js');

document.addEventListener('DOMContentLoaded', () => {
    initAvatar();
    initSprites();
    initMenu();
    initNavbar();
    initReveal();
    initCountUp();
    initTour();
});

/* ---------- GitHub avatar, downscaled into a pixel badge ---------- */
function initAvatar() {
    const canvases = document.querySelectorAll('.avatar-canvas');
    if (!canvases.length) return;
    const src = 'https://avatars.githubusercontent.com/u/216373665?v=4';
    const img = new Image();
    img.onload = () => {
        canvases.forEach(c => {
            const ctx = c.getContext('2d');
            ctx.clearRect(0, 0, c.width, c.height);
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(img, 0, 0, c.width, c.height);
        });
    };
    img.onerror = () => {
        canvases.forEach(c => {
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#4338e0';
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.fillStyle = '#f4f0e6';
            ctx.font = 'bold ' + Math.floor(c.width * 0.62) + 'px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('K', c.width / 2, c.height / 2 + 1);
        });
    };
    img.src = src;
}

/* ---------- Hand-built pixel cats ---------- */
const CAT_ART = [
    '................',
    '...OO......OO...',
    '..OBBO....OBBO..',
    '..OBBBBBBBBBBO..',
    '.OBBBBBBBBBBBBO.',
    '.OBBKKBBBBKKBBO.',
    '.OBBBBBBBBBBBBO.',
    '.OBBBBWPPWBBBBO.',
    '.OBBBBBBBBBBBBO.',
    '..OBBBBBBBBBBO..',
    '..OBBBBBBBBBBO..',
    '..OBBBBBBBBBBO..',
    '..OBBBBBBBBBBO..',
    '..OBBOBBBBOBBO..',
    '..OOO.OOOO.OOO..',
    '................'
];

const CATS = {
    cat1: { B: '#ffa53d', O: '#16150f', K: '#16150f', P: '#ff4fb0', W: '#ffe7c2' },
    cat2: { B: '#ff74c8', O: '#16150f', K: '#16150f', P: '#4338e0', W: '#ffe3f4' },
    cat3: { B: '#5ec8f2', O: '#16150f', K: '#16150f', P: '#ff4fb0', W: '#dff6ff' }
};

function initSprites() {
    document.querySelectorAll('[data-sprite]').forEach(el => {
        const palette = CATS[el.dataset.sprite] || CATS.cat1;
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 ' + CAT_ART[0].length + ' ' + CAT_ART.length);
        svg.setAttribute('aria-hidden', 'true');
        svg.classList.add('pixel-svg');
        CAT_ART.forEach((row, y) => {
            [...row].forEach((ch, x) => {
                if (ch === '.') return;
                const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
                r.setAttribute('x', x);
                r.setAttribute('y', y);
                r.setAttribute('width', '1');
                r.setAttribute('height', '1');
                r.setAttribute('fill', palette[ch] || '#16150f');
                svg.appendChild(r);
            });
        });
        el.appendChild(svg);
    });
}

/* ---------- Mobile menu ---------- */
function initMenu() {
    const burger = document.getElementById('burger');
    const links = document.getElementById('navLinks');
    if (!burger || !links) return;

    const close = () => {
        links.classList.remove('open');
        burger.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('menu-open');
    };

    burger.addEventListener('click', () => {
        const open = !links.classList.contains('open');
        links.classList.toggle('open', open);
        burger.classList.toggle('open', open);
        burger.setAttribute('aria-expanded', String(open));
        document.body.classList.toggle('menu-open', open);
    });

    links.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') close();
    });
}

/* ---------- Navbar state + active link ---------- */
function initNavbar() {
    const navbar = document.getElementById('navbar');
    if (!navbar) return;
    const links = [...navbar.querySelectorAll('.nav-links .nav-link')];
    const sections = ['home', 'about', 'skills', 'projects', 'contact']
        .map(id => document.getElementById(id))
        .filter(Boolean);

    const update = () => {
        navbar.classList.toggle('scrolled', window.scrollY > 12);
        if (!sections.length) return;
        let current = 'home';
        sections.forEach(s => {
            if (window.scrollY >= s.offsetTop - 220) current = s.id;
        });
        links.forEach(a => {
            const href = a.getAttribute('href') || '';
            a.classList.toggle('active', href === '#' + current || (current === 'about' && href === '#about'));
        });
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
}

/* ---------- Scroll reveal ---------- */
function initReveal() {
    const els = [...document.querySelectorAll('.reveal')];
    if (!els.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        els.forEach(el => el.classList.add('in'));
        return;
    }
    const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('in');
                io.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach((el, i) => {
        el.style.animationDelay = Math.min(i % 4, 3) * 60 + 'ms';
        io.observe(el);
    });
}

/* ---------- Stat counters ---------- */
function initCountUp() {
    const nums = [...document.querySelectorAll('.stat-num')];
    if (!nums.length) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            io.unobserve(el);
            const target = parseInt(el.dataset.count || '0', 10);
            const pad = parseInt(el.dataset.pad || '0', 10);
            const fmt = v => String(v).padStart(pad, '0');
            if (reduced) { el.textContent = fmt(target); return; }
            const start = performance.now();
            const frame = now => {
                const p = Math.min(1, (now - start) / 900);
                const eased = 1 - Math.pow(1 - p, 3);
                el.textContent = fmt(Math.round(target * eased));
                if (p < 1) requestAnimationFrame(frame);
            };
            requestAnimationFrame(frame);
        });
    }, { threshold: 0.6 });
    nums.forEach(n => io.observe(n));
}

/* ---------- Guided tutorial ---------- */
function initTour() {
    const btn = document.getElementById('tutorialBtn');
    const layer = document.getElementById('tourLayer');
    if (!btn || !layer) return;

    const cursor = document.getElementById('tourCursor');
    const bubble = document.getElementById('tourBubble');
    const stepEl = document.getElementById('tourStep');
    const titleEl = document.getElementById('tourTitle');
    const textEl = document.getElementById('tourText');
    const barEl = document.getElementById('tourBar');
    const nextBtn = document.getElementById('tourNext');
    const exitBtn = document.getElementById('tourExit');
    const toast = document.getElementById('toast');
    const DURATION = 3000;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const steps = [
        { sel: '.brand', title: 'THE PIXEL PORTRAIT', text: 'A pixel portrait built from the GitHub avatar, downscaled to 16-bit. No logo, no monogram.' },
        { sel: '.hero-name', title: 'THE HOMEPAGE', text: 'The full name in giant pixel type — KAMALNAYAN over THAKUR — with the personal line underneath: “I like to build and automate.”' },
        { sel: '#tutorialBtn', title: 'THE TUTORIAL BUTTON', text: 'This button launches the guided tour currently on screen. Replayable at any time.' },
        { sel: '.nav-links a[href="#about"]', title: 'ABOUT', text: 'The About link jumps to the introduction, current focus, and social links.' },
        { sel: '#about .section-title', title: '01 / ABOUT', text: 'A short bio, a terminal-style whoami card, and the key facts. No profile photo in sight.' },
        { sel: '.what-grid', title: '02 / WHAT I DO', text: 'Build, automate, analyze — three habits behind the work, all in Python.' },
        { sel: '.nav-links a[href="#skills"]', title: 'SKILLS', text: 'The Skills link jumps to the current toolkit.' },
        { sel: '#skills .skills-grid', title: '03 / SKILLS', text: 'Python, Pandas, NumPy, Matplotlib, and MySQL make up the current toolkit, plus a ticker for what is still loading.' },
        { sel: '.nav-links a[href="projects.html"]', title: 'PROJECTS PAGE', text: 'This link opens the dedicated build log: four 4:3 project tabs, each with a repo button.' },
        { sel: '.featured', title: '04 / FEATURED PROJECT', text: 'Lifesense is the hero project. Three more live repositories sit underneath.' },
        { sel: '.nav-links a[href="#contact"]', title: 'CONTACT', text: 'Contact jumps to GitHub and LinkedIn. No forms, no inbox.' },
        { sel: '.contact-actions', title: 'THE END', text: 'The tour ends here. Buttons open a repository, and Tutorial can be replayed at any time.' }
    ];

    const tour = { active: false, token: 0, x: 0, y: 0, resolver: null, focused: null };
    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
    const wait = ms => new Promise(res => setTimeout(res, ms));

    function showToast(msg) {
        if (!toast) return;
        toast.textContent = msg;
        toast.classList.add('show');
        clearTimeout(showToast.timer);
        showToast.timer = setTimeout(() => toast.classList.remove('show'), 3200);
    }

    function highlight(el) {
        if (tour.focused) tour.focused.classList.remove('tour-target');
        tour.focused = el;
        el.classList.add('tour-target');
    }

    function clearHighlight() {
        if (tour.focused) tour.focused.classList.remove('tour-target');
        tour.focused = null;
    }

    function moveCursor(x, y, ms, token) {
        return new Promise(resolve => {
            const sx = tour.x, sy = tour.y;
            const start = performance.now();
            if (ms <= 0) { tour.x = x; tour.y = y; cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`; return resolve(); }
            const frame = now => {
                if (token !== tour.token) return resolve();
                const p = Math.min(1, (now - start) / ms);
                const e = 1 - Math.pow(1 - p, 3);
                tour.x = sx + (x - sx) * e;
                tour.y = sy + (y - sy) * e;
                cursor.style.transform = `translate3d(${tour.x}px, ${tour.y}px, 0)`;
                if (p < 1) requestAnimationFrame(frame); else resolve();
            };
            requestAnimationFrame(frame);
        });
    }

    function waitStep(ms, token) {
        return new Promise(resolve => {
            const timer = setTimeout(() => { tour.resolver = null; resolve(); }, ms);
            tour.resolver = () => { clearTimeout(timer); tour.resolver = null; resolve(); };
        });
    }

    function scrollToTarget(el, token) {
        return new Promise(resolve => {
            el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
            if (reduce) return resolve();
            const started = performance.now();
            let last = window.scrollY;
            let still = 0;
            const tick = () => {
                if (token !== tour.token) return resolve();
                const y = window.scrollY;
                if (Math.abs(y - last) < 0.5) still++; else { still = 0; last = y; }
                if (still >= 5 || performance.now() - started > 1400) return resolve();
                requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        });
    }

    function bubbleSpot(el) {
        const r = el.getBoundingClientRect();
        const margin = 14;
        const bw = bubble.offsetWidth;
        const bh = bubble.offsetHeight;
        const maxLeft = Math.max(margin, innerWidth - bw - margin);
        const maxTop = Math.max(margin, innerHeight - bh - margin);

        let left = r.right + 20;
        if (left + bw > innerWidth - margin) left = r.left - bw - 20;

        let top = r.bottom + 18;
        if (top + bh > innerHeight - margin) top = r.top - bh - 18;

        // If neither side fits (or the target is an edge case), centre on it.
        if (left < margin || left + bw > innerWidth - margin) left = r.left + r.width / 2 - bw / 2;
        if (top < margin || top + bh > innerHeight - margin) top = r.top + r.height / 2 - bh / 2;

        // Final hard clamp: never leave the viewport, no matter what.
        return { left: clamp(left, margin, maxLeft), top: clamp(top, margin, maxTop) };
    }

    function layoutBubble(el) {
        if (!el) return;
        const spot = bubbleSpot(el);
        bubble.style.left = Math.round(spot.left) + 'px';
        bubble.style.top = Math.round(spot.top) + 'px';
    }

    function placeBubble(el) {
        bubble.classList.remove('show');
        bubble.style.opacity = '0';
        bubble.style.visibility = 'hidden';
        bubble.style.left = '0px';
        bubble.style.top = '0px';
        layoutBubble(el);
        bubble.style.visibility = 'visible';
        bubble.style.opacity = '1';
        bubble.classList.add('show');
    }

    async function showStep(index, token) {
        const step = steps[index];
        const el = document.querySelector(step.sel);
        if (!el) return;
        stepEl.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(steps.length).padStart(2, '0');
        titleEl.textContent = step.title;
        textEl.textContent = step.text;
        bubble.classList.remove('show');
        bubble.style.opacity = '0';

        const inNav = !!el.closest('.navbar');
        if (!inNav) {
            await scrollToTarget(el, token);
            if (token !== tour.token) return;
        }

        const r = el.getBoundingClientRect();
        const tx = clamp(r.left + r.width * 0.58 - 6, 12, innerWidth - 26);
        const ty = clamp(r.top + r.height * 0.5 - 10, 12, innerHeight - 30);
        await moveCursor(tx, ty, reduce ? 0 : 500, token);
        if (token !== tour.token) return;

        highlight(el);
        cursor.classList.add('click');
        setTimeout(() => cursor.classList.remove('click'), 260);
        placeBubble(el);
        // Second pass in case fonts, images or the scroll settle shifted the layout.
        requestAnimationFrame(() => {
            if (token === tour.token && tour.active) layoutBubble(el);
        });

        barEl.style.transition = 'none';
        barEl.style.width = '0%';
        requestAnimationFrame(() => {
            barEl.style.transition = `width ${DURATION}ms linear`;
            barEl.style.width = '100%';
        });

        await waitStep(DURATION, token);
        if (token !== tour.token) return;
    }

    async function runTour() {
        if (tour.active) return;
        tour.active = true;
        const token = ++tour.token;
        document.body.classList.add('tour-on');
        layer.hidden = false;
        tour.x = innerWidth / 2;
        tour.y = innerHeight * 0.72;
        cursor.style.transform = `translate3d(${tour.x}px, ${tour.y}px, 0)`;
        bubble.classList.remove('show');
        bubble.style.opacity = '0';
        btn.setAttribute('aria-pressed', 'true');

        for (let i = 0; i < steps.length; i++) {
            if (token !== tour.token || !tour.active) return;
            await showStep(i, token);
        }
        if (token === tour.token) endTour(true);
    }

    function endTour(completed) {
        if (!tour.active) return;
        tour.active = false;
        tour.token++;
        if (tour.resolver) tour.resolver();
        clearHighlight();
        layer.hidden = true;
        bubble.classList.remove('show');
        bubble.style.opacity = '0';
        document.body.classList.remove('tour-on');
        btn.setAttribute('aria-pressed', 'false');
        showToast(completed ? 'Tour complete. ✦' : 'Tour closed.');
    }

    let relayoutRaf = 0;
    const scheduleRelayout = () => {
        if (!tour.active || !tour.focused) return;
        cancelAnimationFrame(relayoutRaf);
        relayoutRaf = requestAnimationFrame(() => {
            if (tour.active) layoutBubble(tour.focused);
        });
    };
    addEventListener('scroll', scheduleRelayout, { passive: true });
    addEventListener('resize', scheduleRelayout, { passive: true });
    addEventListener('orientationchange', () => setTimeout(scheduleRelayout, 150));

    btn.addEventListener('click', () => {
        if (tour.active) endTour(false); else runTour();
    });
    nextBtn.addEventListener('click', () => { if (tour.resolver) tour.resolver(); });
    exitBtn.addEventListener('click', () => endTour(false));
    document.addEventListener('keydown', e => {
        if (!tour.active) return;
        if (e.key === 'Escape') endTour(false);
        if (e.key === 'ArrowRight' || e.key === 'Enter') { if (tour.resolver) tour.resolver(); }
    });
}
