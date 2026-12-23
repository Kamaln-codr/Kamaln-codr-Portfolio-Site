/* Pixel portfolio - shared behaviour */
document.documentElement.classList.add('js');

/* ---------- Text helpers ---------- */
const LOCALE = 'en-IN';

function pluralWord(count, one, many) {
    return count === 1 ? one : many;
}

function upperLabel(value) {
    return value.toLocaleUpperCase(LOCALE);
}

/* Wrap digits in a span so the date tooltip can draw numbers in the body font. */
function numberParts(value) {
    const fragment = document.createDocumentFragment();
    value.split(/(\d+)/).forEach(part => {
        if (!part) return;
        if (/^\d+$/.test(part)) {
            const num = document.createElement('span');
            num.className = 'gh-tip-num';
            num.textContent = part;
            fragment.append(num);
        } else {
            fragment.append(document.createTextNode(part));
        }
    });
    return fragment;
}

document.addEventListener('DOMContentLoaded', () => {
    initAvatar();
    initContributions();
    initSprites();
    initMenu();
    initNavbar();
    initFooterContact();
    initReveal();
    initCountUp();
    initTour();
});

/* ---------- Local avatar, downscaled into a pixel badge ---------- */
/* Replace avatar.png with a new square image to update the portrait. */
function initAvatar() {
    const canvases = document.querySelectorAll('.avatar-canvas');
    if (!canvases.length) return;
    const src = (window.KT_SITE && window.KT_SITE.images && window.KT_SITE.images.avatar) || 'avatar.png';
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
        canvases.forEach(c => {
            const ctx = c.getContext('2d');
            ctx.clearRect(0, 0, c.width, c.height);
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, c.width, c.height);
        });
    };
    img.onerror = () => {
        const css = getComputedStyle(document.documentElement);
        const badgeBg = css.getPropertyValue('--solid-ink').trim() || '#22031f';
        const badgeFg = css.getPropertyValue('--pink').trim() || '#fffc31';
        canvases.forEach(c => {
            const ctx = c.getContext('2d');
            ctx.fillStyle = badgeBg;
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.fillStyle = badgeFg;
            ctx.font = 'bold ' + Math.floor(c.width * 0.62) + 'px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('K', c.width / 2, c.height / 2 + 1);
        });
    };
    img.src = src;
}

/* ---------- GitHub contribution activity ---------- */
/* Offline fallback captured 2026-12-06. Live counts load on top of this so the
   card always shows the month that is current when the page is opened. */
const GITHUB_USER = 'Kamaln-codr';
const GITHUB_MONTH_API = 'https://github-contributions-api.jogruber.de/v4/' +
    GITHUB_USER + '?y=last';
const GITHUB_ACTIVITY = {
    days: {
        '2025-12-29': [1, 1],
        '2026-01-06': [1, 1],
        '2026-01-09': [1, 1],
        '2026-06-17': [2, 2],
        '2026-07-10': [5, 4],
        '2026-08-18': [4, 3],
        '2026-09-06': [1, 1],
        '2026-10-15': [1, 1],
        '2026-11-27': [3, 2],
        '2026-11-29': [4, 3],
        '2026-12-05': [4, 3],
        '2026-12-06': [7, 4]
    }
};

const contributionState = {
    today: new Date(),
    days: {},
    months: [],
    selectedYear: 0,
    selectedMonth: 0,
    mode: 'blocks'
};

function contributionPad2(value) {
    return String(value).padStart(2, '0');
}

function contributionMonthKey(year, month) {
    return year + '-' + contributionPad2(month + 1);
}

function contributionMonthName(year, month) {
    const date = new Date(year, month, 1);
    return upperLabel(date.toLocaleDateString(LOCALE, {
        month: 'long'
    }) + ' ' + year);
}

function contributionShortName(year, month) {
    const date = new Date(year, month, 1);
    return upperLabel(date.toLocaleDateString(LOCALE, {
        month: 'short'
    }).replace(/\.$/, '') + ' ' + year);
}

function contributionDateLabel(year, month, day) {
    return new Date(year, month, day).toLocaleDateString(LOCALE, {
        month: 'short', day: 'numeric', year: 'numeric'
    });
}

function contributionWeekdayLabels() {
    return ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
}

function contributionEntry(days, year, month, day) {
    const entry = days[contributionMonthKey(year, month) + '-' + contributionPad2(day)];
    return {
        count: entry ? Math.max(0, Number(entry[0]) || 0) : 0,
        level: entry ? Math.min(4, Math.max(0, Number(entry[1]) || 0)) : 0
    };
}

function contributionMonthSummary(days, year, month) {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    let total = 0;
    let activeDays = 0;
    let maxCount = 0;

    for (let day = 1; day <= daysInMonth; day++) {
        const count = contributionEntry(days, year, month, day).count;
        total += count;
        if (count > 0) activeDays += 1;
        if (count > maxCount) maxCount = count;
    }

    return { daysInMonth, total, activeDays, maxCount: Math.max(1, maxCount) };
}

function buildContributionBlocks(days, year, month, summary) {
    const fragment = document.createDocumentFragment();
    const weekdays = document.createElement('div');
    weekdays.className = 'gh-weekdays';
    weekdays.setAttribute('aria-hidden', 'true');
    contributionWeekdayLabels().forEach(name => {
        const dayName = document.createElement('span');
        dayName.textContent = name;
        weekdays.append(dayName);
    });

    const grid = document.createElement('div');
    grid.className = 'gh-month-grid';
    grid.setAttribute('aria-hidden', 'true');
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;

    for (let day = 1; day <= summary.daysInMonth; day++) {
        const entry = contributionEntry(days, year, month, day);
        const dateLabel = contributionDateLabel(year, month, day);
        const cell = document.createElement('span');
        cell.className = 'gh-day gh-l' + entry.level;
        cell.setAttribute('aria-hidden', 'true');
        cell.title = entry.count === 0
            ? 'No contributions on ' + dateLabel
            : entry.count + ' ' +
                pluralWord(entry.count, 'contribution', 'contributions') +
                ' on ' + dateLabel;
        if (day === 1 && firstWeekday > 0) {
            cell.style.gridColumnStart = String(firstWeekday + 1);
        }

        const number = document.createElement('span');
        number.className = 'gh-day-num';
        number.textContent = String(day);
        cell.append(number);
        grid.append(cell);
    }

    fragment.append(weekdays, grid);
    return fragment;
}

function buildContributionLine(days, year, month, summary) {
    const wrap = document.createElement('div');
    wrap.className = 'gh-line-wrap';

    const plot = document.createElement('div');
    plot.className = 'gh-line-plot';
    plot.setAttribute('aria-hidden', 'true');

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'gh-line-svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('focusable', 'false');

    const totalDays = summary.daysInMonth;
    const topPad = 10;
    const bottomPad = 6;
    const scaleMax = Math.max(4, summary.maxCount);
    const entries = [];

    for (let day = 1; day <= totalDays; day++) {
        entries.push(contributionEntry(days, year, month, day));
    }

    const xAt = index => ((index + 0.5) / totalDays) * 100;
    const yAt = value => topPad +
        (1 - Math.min(value, scaleMax) / scaleMax) * (100 - topPad - bottomPad);
    const points = entries.map((entry, index) =>
        xAt(index).toFixed(2) + ',' + yAt(entry.count).toFixed(2)).join(' ');

    [topPad, 100 - bottomPad].forEach(y => {
        const grid = document.createElementNS(svgNS, 'line');
        grid.setAttribute('x1', '0');
        grid.setAttribute('y1', String(y));
        grid.setAttribute('x2', '100');
        grid.setAttribute('y2', String(y));
        grid.setAttribute('class', 'gh-line-grid');
        svg.append(grid);
    });

    const area = document.createElementNS(svgNS, 'polygon');
    area.setAttribute('points', '0,100 ' + points + ' 100,100');
    area.setAttribute('class', 'gh-line-area');
    svg.append(area);

    const line = document.createElementNS(svgNS, 'polyline');
    line.setAttribute('points', points);
    line.setAttribute('class', 'gh-line-stroke');
    svg.append(line);

    plot.append(svg);

    const dots = entries.map((entry, index) => {
        const dot = document.createElement('span');
        dot.className = 'gh-point' + (entry.count > 0 ? ' is-active' : '');
        dot.style.left = xAt(index) + '%';
        dot.style.top = yAt(entry.count) + '%';
        plot.append(dot);
        return dot;
    });

    const tooltip = document.createElement('div');
    tooltip.className = 'gh-tip';
    tooltip.hidden = true;
    const tipDate = document.createElement('span');
    tipDate.className = 'gh-tip-date';
    const tipCount = document.createElement('span');
    tipCount.className = 'gh-tip-count';
    tooltip.append(tipDate, tipCount);
    plot.append(tooltip);

    let hovered = -1;

    function hideTooltip() {
        if (hovered >= 0) dots[hovered].classList.remove('is-hover');
        hovered = -1;
        tooltip.hidden = true;
    }

    function showTooltip(index) {
        if (index === hovered) return;
        if (hovered >= 0) dots[hovered].classList.remove('is-hover');
        hovered = index;

        const entry = entries[index];
        const date = new Date(year, month, index + 1);
        tipDate.textContent = '';
        tipDate.append(numberParts(upperLabel(date.toLocaleDateString(LOCALE, {
            weekday: 'long', month: 'short', day: 'numeric', year: 'numeric'
        }))));
        tipCount.textContent = entry.count + ' ' +
            pluralWord(entry.count, 'contribution', 'contributions');

        dots[index].classList.add('is-hover');
        tooltip.hidden = false;

        const rect = plot.getBoundingClientRect();
        const x = (rect.width * xAt(index)) / 100;
        const y = (rect.height * yAt(entry.count)) / 100;
        const width = tooltip.offsetWidth;
        const edge = 4;

        tooltip.style.left = Math.min(Math.max(x, width / 2 + edge),
            Math.max(width / 2 + edge, rect.width - width / 2 - edge)) + 'px';

        if (y < 58) {
            tooltip.classList.add('is-below');
            tooltip.style.top = (y + 10) + 'px';
        } else {
            tooltip.classList.remove('is-below');
            tooltip.style.top = (y - 10) + 'px';
        }
    }

    function indexAt(clientX) {
        const rect = plot.getBoundingClientRect();
        if (!rect.width) return 0;
        const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
        return Math.min(totalDays - 1, Math.floor(ratio * totalDays));
    }

    plot.addEventListener('pointermove', event => {
        showTooltip(indexAt(event.clientX));
    });
    plot.addEventListener('pointerdown', event => {
        showTooltip(indexAt(event.clientX));
    });
    plot.addEventListener('pointerleave', hideTooltip);

    const axis = document.createElement('div');
    axis.className = 'gh-line-axis';
    axis.setAttribute('aria-hidden', 'true');
    [1, Math.ceil(totalDays / 2), totalDays].forEach(day => {
        const label = document.createElement('span');
        label.textContent = String(day);
        axis.append(label);
    });

    wrap.append(plot, axis);
    const fragment = document.createDocumentFragment();
    fragment.append(wrap);
    return fragment;
}

function closeContributionMenu() {
    const menu = document.getElementById('ghMonthMenu');
    const button = document.getElementById('ghMonthBtn');
    if (menu) menu.hidden = true;
    if (button) button.setAttribute('aria-expanded', 'false');
}

function positionContributionMenu() {
    const menu = document.getElementById('ghMonthMenu');
    const chart = document.getElementById('ghChart');
    const card = chart ? chart.closest('.github-card') : null;
    if (!menu || menu.hidden || !card) return;

    const row = menu.parentElement;
    const cardRect = card.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    const below = Math.floor(cardRect.bottom - rowRect.bottom - 12);
    const above = Math.floor(rowRect.top - cardRect.top - 12);
    const openAbove = below < 150 && above > below;
    const space = Math.max(0, Math.min(224, openAbove ? above : below));

    menu.classList.toggle('is-above', openAbove);
    menu.style.maxHeight = space + 'px';
    menu.style.maxWidth = Math.max(140, Math.floor(cardRect.width - 48)) + 'px';
}

function buildContributionMenu() {
    const menu = document.getElementById('ghMonthMenu');
    if (!menu) return;

    const state = contributionState;
    menu.textContent = '';
    menu.setAttribute('aria-label', 'Contribution months');

    state.months.forEach(({ year, month }) => {
        const summary = contributionMonthSummary(state.days, year, month);
        const selected = year === state.selectedYear && month === state.selectedMonth;
        const option = document.createElement('button');
        option.type = 'button';
        option.className = 'gh-month-option';
        if (selected) option.setAttribute('aria-current', 'true');

        const name = document.createElement('span');
        name.className = 'gh-month-option-name';
        const label = contributionShortName(year, month);
        const split = label.lastIndexOf(' ');
        name.append(document.createTextNode(label.slice(0, split + 1)));
        const yearLabel = document.createElement('span');
        yearLabel.className = 'gh-month-option-year';
        yearLabel.textContent = label.slice(split + 1);
        name.append(yearLabel);

        const count = document.createElement('span');
        count.className = 'gh-month-option-count';
        count.textContent = String(summary.total);

        const hidden = document.createElement('span');
        hidden.className = 'sr-only';
        hidden.textContent = ' ' +
            pluralWord(summary.total, 'contribution', 'contributions');
        count.append(hidden);

        option.append(name, count);
        option.addEventListener('click', () => {
            state.selectedYear = year;
            state.selectedMonth = month;
            closeContributionMenu();
            renderContributionCard();
            const button = document.getElementById('ghMonthBtn');
            if (button) button.focus();
        });
        menu.append(option);
    });
}

function renderContributionCard() {
    const chart = document.getElementById('ghChart');
    if (!chart) return;

    const state = contributionState;
    const year = state.selectedYear;
    const month = state.selectedMonth;
    const summary = contributionMonthSummary(state.days, year, month);
    const monthTitle = contributionMonthName(year, month);
    const isCurrent = year === state.today.getFullYear() &&
        month === state.today.getMonth();
    const totalEl = document.getElementById('ghTotal');
    const totalLabel = document.getElementById('ghTotalLabel');
    const activeEl = document.getElementById('ghActiveDays');
    const monthEl = document.getElementById('ghMonth');
    const modeBtn = document.getElementById('ghMode');

    if (totalEl) totalEl.textContent = String(summary.total);
    if (totalLabel) {
        totalLabel.textContent = isCurrent
            ? 'contributions this month'
            : 'contributions in ' + contributionShortName(year, month);
    }
    if (activeEl) activeEl.textContent = String(summary.activeDays);
    const activeLabel = document.getElementById('ghActiveLabel');
    if (activeLabel) {
        activeLabel.textContent = pluralWord(summary.activeDays, 'active day', 'active days');
    }
    if (monthEl) monthEl.textContent = monthTitle;

    const modeName = state.mode === 'graph' ? 'line graph' : 'block chart';
    chart.setAttribute('aria-label',
        'GitHub contribution activity (' + modeName + ') for ' + monthTitle + ': ' +
        summary.total + ' ' +
        pluralWord(summary.total, 'contribution', 'contributions') +
        ' across ' + summary.activeDays + ' ' +
        pluralWord(summary.activeDays, 'active day', 'active days') + '.');

    chart.textContent = '';
    chart.append(state.mode === 'graph'
        ? buildContributionLine(state.days, year, month, summary)
        : buildContributionBlocks(state.days, year, month, summary));

    if (modeBtn) {
        modeBtn.textContent = state.mode === 'blocks' ? 'GRAPH' : 'BLOCKS';
        modeBtn.setAttribute('aria-label',
            state.mode === 'blocks'
                ? 'GRAPH: switch to line graph view'
                : 'BLOCKS: switch to block chart view');
        modeBtn.title = state.mode === 'blocks'
            ? 'Switch to line graph view'
            : 'Switch to block chart view';
    }
}

async function initContributions() {
    const chart = document.getElementById('ghChart');
    if (!chart || chart.dataset.initialized === 'true') return;
    chart.dataset.initialized = 'true';

    const state = contributionState;
    state.today = new Date();
    state.days = Object.assign({}, GITHUB_ACTIVITY.days);
    state.selectedYear = state.today.getFullYear();
    state.selectedMonth = state.today.getMonth();
    /* Fresh visits always start in block chart mode; the mode is not persisted. */
    state.mode = 'blocks';
    state.months = [];

    for (let index = 0; index < 12; index++) {
        const date = new Date(state.today.getFullYear(), state.today.getMonth() - index, 1);
        state.months.push({ year: date.getFullYear(), month: date.getMonth() });
    }

    const modeBtn = document.getElementById('ghMode');
    if (modeBtn) {
        modeBtn.addEventListener('click', () => {
            state.mode = state.mode === 'blocks' ? 'graph' : 'blocks';
            renderContributionCard();
        });
    }

    const monthBtn = document.getElementById('ghMonthBtn');
    const menu = document.getElementById('ghMonthMenu');
    if (monthBtn && menu) {
        monthBtn.addEventListener('click', () => {
            if (menu.hidden) {
                buildContributionMenu();
                menu.hidden = false;
                monthBtn.setAttribute('aria-expanded', 'true');
                positionContributionMenu();
                const selected = menu.querySelector('[aria-current="true"]');
                if (selected) selected.focus();
            } else {
                closeContributionMenu();
            }
        });

        window.addEventListener('resize', () => {
            if (!menu.hidden) positionContributionMenu();
        });

        document.addEventListener('click', event => {
            if (menu.hidden) return;
            if (menu.contains(event.target) || monthBtn.contains(event.target)) return;
            closeContributionMenu();
        });

        document.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || menu.hidden) return;
            closeContributionMenu();
            monthBtn.focus();
        });
    }

    renderContributionCard();

    try {
        const response = await fetch(GITHUB_MONTH_API, {
            headers: { Accept: 'application/json' }
        });
        if (!response.ok) return;

        const data = await response.json();
        if (!data || !Array.isArray(data.contributions)) return;

        data.contributions.forEach(item => {
            if (!item || typeof item.date !== 'string') return;
            if (!/^\d{4}-\d{2}-\d{2}$/.test(item.date)) return;
            state.days[item.date] = [
                Math.max(0, Number(item.count) || 0),
                Math.min(4, Math.max(0, Number(item.level) || 0))
            ];
        });
        renderContributionCard();
    } catch (error) {
        /* Offline or blocked request: keep the embedded snapshot. */
    }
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
    cat1: { B: 'var(--pink)', O: 'var(--solid-ink)', K: 'var(--solid-ink)', P: 'var(--blue)', W: 'var(--solid-cream)' },
    cat2: { B: 'var(--mint)', O: 'var(--solid-ink)', K: 'var(--solid-ink)', P: 'var(--pink)', W: 'var(--solid-cream)' },
    cat3: { B: 'var(--blue)', O: 'var(--solid-ink)', K: 'var(--solid-ink)', P: 'var(--pink)', W: 'var(--solid-cream)' }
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
                r.style.fill = palette[ch] || 'var(--solid-ink)';
                svg.appendChild(r);
            });
        });
        el.appendChild(svg);

        el.addEventListener('click', () => petCat(el));
        el.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                petCat(el);
            }
        });
    });

    addEventListener('scroll', () => {
        if (catBubble) catBubble.classList.remove('show');
    }, { passive: true });
}

/* ---------- Petting a cat ---------- */
let catBubble = null;
let catBubbleTimer = 0;

function petCat(el) {
    if (!catBubble) {
        catBubble = document.createElement('div');
        catBubble.className = 'cat-bubble';
        catBubble.setAttribute('aria-hidden', 'true');
        document.body.appendChild(catBubble);
    }

    const lines = ['MEOW!', 'MROW!', 'PRRR...', 'MEOW MEOW!'];
    catBubble.textContent = lines[Math.floor(Math.random() * lines.length)];
    catBubble.classList.remove('show', 'below');

    const r = el.getBoundingClientRect();
    const bw = catBubble.offsetWidth;
    const bh = catBubble.offsetHeight;
    let left = r.left + r.width / 2 - bw / 2;
    let top = r.top - bh - 12;
    let below = false;
    if (top < 8) {
        top = r.bottom + 12;
        below = true;
    }
    left = Math.max(8, Math.min(innerWidth - bw - 8, left));
    top = Math.max(8, Math.min(innerHeight - bh - 8, top));
    catBubble.style.left = Math.round(left) + 'px';
    catBubble.style.top = Math.round(top) + 'px';
    catBubble.classList.toggle('below', below);
    catBubble.classList.add('show');

    clearTimeout(catBubbleTimer);
    catBubbleTimer = setTimeout(() => catBubble.classList.remove('show'), 1400);

    el.classList.remove('is-petting');
    void el.offsetWidth;
    el.classList.add('is-petting');
    clearTimeout(el.petTimer);
    el.petTimer = setTimeout(() => el.classList.remove('is-petting'), 1000);
}

/* ---------- Footer contact feedback ---------- */
function initFooterContact() {
    const link = document.querySelector('.footer-links a[href="#contact"]');
    const section = document.getElementById('contact');
    if (!link || !section) return;
    link.addEventListener('click', () => {
        // At the very bottom the contact section is already in view, so the
        // browser has nothing left to scroll. Step it up a little so the
        // link visibly responds, then flash the section.
        section.classList.add('footer-jump');
        section.classList.remove('is-spotlit');
        void section.offsetWidth;
        section.classList.add('is-spotlit');
        clearTimeout(initFooterContact.timer);
        initFooterContact.timer = setTimeout(() => {
            section.classList.remove('is-spotlit');
            section.classList.remove('footer-jump');
        }, 1400);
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

    const desktopSteps = [
        { sel: '.brand', title: 'THE PIXEL PORTRAIT', text: 'A pixel portrait built from the GitHub avatar, downscaled to 16-bit. No logo, no monogram.' },
        { sel: '.hero-name', title: 'THE HOMEPAGE', text: 'The full name in giant pixel type: KAMALNAYAN over THAKUR, with the personal line underneath: "I like to build and automate."' },
        { sel: '#tutorialBtn', title: 'THE TUTORIAL BUTTON', text: 'This button launches the guided tour currently on screen. Replayable at any time.' },
        { sel: '.nav-links a[href="#about"]', title: 'ABOUT', text: 'The About link jumps to the introduction, current focus, and social links.' },
        { sel: '#about .section-title', title: '01 / ABOUT', text: 'A short bio, a GitHub contribution graph, and the key facts. No profile photo in sight.' },
        { sel: '.nav-links a[href="#skills"]', title: 'SKILLS', text: 'The Skills link jumps to the current toolkit.' },
        { sel: '#skills .skills-grid', title: '02 / SKILLS', text: 'Python, Pandas, NumPy, Matplotlib, and MySQL make up the current toolkit, plus a ticker for what is still loading.' },
        { sel: '.nav-links a[href="projects.html"]', title: 'PROJECTS PAGE', text: 'This link opens the dedicated build log: four 4:3 project tabs, each with a repo button.' },
        { sel: '.featured', title: '03 / FEATURED PROJECT', text: 'Lifesense is the hero project. Three more live repositories sit underneath.' },
        { sel: '.what-grid', title: '04 / WHAT I DO', text: 'Tools, automation, analysis: three ways the work usually shows up, all in Python.' },
        { sel: '.nav-links a[href="#contact"]', title: 'CONTACT', text: 'Contact jumps to GitHub and LinkedIn. No forms, no inbox.' },
        { sel: '.contact-actions', title: 'THE END', text: 'The tour ends here. Buttons open a repository, and Tutorial can be replayed at any time.' }
    ];

    // Phones fold the nav into a menu button, so the tour points at the
    // controls that are actually on screen instead of hidden nav links.
    const mobileSteps = [
        { sel: '.brand', title: 'THE PIXEL PORTRAIT', text: 'A pixel portrait built from the GitHub avatar, downscaled to 16-bit. No logo, no monogram.' },
        { sel: '.hero-name', title: 'THE HOMEPAGE', text: 'The full name in giant pixel type: KAMALNAYAN over THAKUR, with the personal line underneath: "I like to build and automate."' },
        { sel: '#tutorialBtn', title: 'THE TUTORIAL BUTTON', text: 'This button launches the guided tour currently on screen. Replayable at any time.' },
        { sel: '#burger', title: 'THE MENU BUTTON', text: 'On a phone the navigation folds into this menu button. It opens About, Skills, Projects and Contact.' },
        { sel: '#stats .stat', title: 'BY THE NUMBERS', text: 'Six tools and libraries, five public repositories, and thirty-nine GitHub commits, all kept current.' },
        { sel: '#about .section-title', title: '01 / ABOUT', text: 'A short bio, a GitHub contribution graph, and the key facts. No profile photo in sight.' },
        { sel: '.skills-grid .skill-tile', title: '02 / SKILLS', text: 'Python, Pandas, NumPy, Matplotlib, and MySQL make up the current toolkit, plus a ticker for what is still loading.' },
        { sel: '.featured .featured-art', title: '03 / FEATURED PROJECT', text: 'Lifesense is the hero project. Three more live repositories sit underneath.' },
        { sel: '.mini-projects .mini', title: 'MORE PROJECTS', text: 'Three working repositories: a library system, a CLI task manager, and an expense tracker. Each card opens GitHub.' },
        { sel: '.projects-cta .btn', title: 'THE PROJECTS PAGE', text: 'This button opens the dedicated build log: four 4:3 project tabs, each with a repo button.' },
        { sel: '.what-grid .what-card', title: '04 / WHAT I DO', text: 'Tools, automation, analysis: three ways the work usually shows up, all in Python.' },
        { sel: '.contact-actions', title: 'THE END', text: 'The tour ends here. Buttons open GitHub and LinkedIn, and Tutorial can be replayed at any time.' }
    ];

    const steps = window.matchMedia('(max-width: 900px)').matches ? mobileSteps : desktopSteps;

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
            if (reduce) {
                el.scrollIntoView({ behavior: 'auto', block: 'center' });
                return resolve();
            }
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            // Track the element itself, not the scroll offset: reveal
            // animations keep moving the target after the page has stopped.
            const started = performance.now();
            let last = el.getBoundingClientRect().top;
            let still = 0;
            const tick = () => {
                if (token !== tour.token) return resolve();
                const top = el.getBoundingClientRect().top;
                if (Math.abs(top - last) < 0.5) still++; else { still = 0; last = top; }
                if (still >= 6) return resolve();
                if (performance.now() - started > 2400) {
                    // Smooth scrolling can stall on long pages. Finish instantly.
                    el.scrollIntoView({ behavior: 'auto', block: 'center' });
                    return resolve();
                }
                requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        });
    }

    // On short screens the bubble can be taller than the space above and
    // below a card. Nudge the page so one side has room, keeping the target
    // clear of the fixed header.
    function ensureRoom(el) {
        const margin = 14;
        const bh = bubble.offsetHeight;
        const need = bh + margin + 18;
        const navH = document.querySelector('.navbar') ? document.querySelector('.navbar').offsetHeight : 0;
        const safeTop = navH + margin;
        const r = el.getBoundingClientRect();
        if (innerHeight - r.bottom >= need || r.top >= need) return;
        if (r.height + need + safeTop <= innerHeight) {
            window.scrollBy({ top: r.bottom - (innerHeight - need), behavior: 'auto' });
        } else if (r.height + need + margin <= innerHeight) {
            window.scrollBy({ top: r.top - need, behavior: 'auto' });
        }
    }

    function bubbleSpot(el) {
        const r = el.getBoundingClientRect();
        const margin = 14;
        const bw = bubble.offsetWidth;
        const bh = bubble.offsetHeight;

        // Prefer the side with real room, then hard clamp to the viewport.
        // Centring on the target is a last resort because it hides the feature.
        let left;
        if (innerWidth - r.right >= bw + margin) left = r.right + 20;
        else if (r.left >= bw + margin) left = r.left - bw - 20;
        else left = innerWidth - r.right >= r.left ? innerWidth - bw - margin : margin;

        let top;
        if (innerHeight - r.bottom >= bh + margin) top = r.bottom + 18;
        else if (r.top >= bh + margin) top = r.top - bh - 18;
        else top = innerHeight - r.bottom >= r.top ? innerHeight - bh - margin : margin;

        return {
            left: clamp(left, margin, Math.max(margin, innerWidth - bw - margin)),
            top: clamp(top, margin, Math.max(margin, innerHeight - bh - margin))
        };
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
        tour.step = index;
        stepEl.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(steps.length).padStart(2, '0');
        titleEl.textContent = step.title;
        textEl.textContent = step.text;
        bubble.classList.remove('show');
        bubble.style.opacity = '0';

        const inNav = !!el.closest('.navbar');
        if (!inNav) {
            await scrollToTarget(el, token);
            if (token !== tour.token) return;
            ensureRoom(el);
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
        showToast(completed ? 'Tour complete. \u2726' : 'Tour closed.');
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
