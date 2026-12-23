/* Applies published content to the static portfolio pages before paint. */
(() => {
    'use strict';

    const DATA = window.KT_SITE;
    if (!DATA || typeof DATA !== 'object') return;

    const getPath = path => path.split('.').reduce((value, key) => (
        value === null || value === undefined ? undefined : value[key]
    ), DATA);

    const SVG_NS = 'http://www.w3.org/2000/svg';
    const RICH_RE = /\{\{([^{}]+)\}\}|\{([^{}]+)\}|\[\[([^\[\]]+)\]\]|\[([^\[\]]+)\]|\*\*([^*]+)\*\*|\n/g;

    function clear(node) {
        while (node.firstChild) node.removeChild(node.firstChild);
    }

    function make(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function appendRich(target, value) {
        const text = String(value === null || value === undefined ? '' : value);
        clear(target);
        let last = 0;
        let match;
        RICH_RE.lastIndex = 0;
        while ((match = RICH_RE.exec(text)) !== null) {
            if (match.index > last) target.append(document.createTextNode(text.slice(last, match.index)));
            if (match[0] === '\n') {
                target.append(document.createElement('br'));
            } else if (match[1] !== undefined) {
                target.append(make('span', 'hl-pink', match[1]));
            } else if (match[2] !== undefined) {
                target.append(make('span', 'hl', match[2]));
            } else if (match[3] !== undefined) {
                target.append(make('span', '', match[3]));
            } else if (match[4] !== undefined) {
                target.append(make('mark', '', match[4]));
            } else if (match[5] !== undefined) {
                target.append(make('strong', '', match[5]));
            }
            last = match.index + match[0].length;
        }
        if (last < text.length) target.append(document.createTextNode(text.slice(last)));
    }

    function setMeta(selector, value) {
        if (typeof value !== 'string') return;
        const tag = document.querySelector(selector);
        if (tag) tag.setAttribute('content', value);
    }

    function setAttr(selector, attr, value) {
        if (typeof value !== 'string') return;
        const tag = document.querySelector(selector);
        if (tag) tag.setAttribute(attr, value);
    }

    function externalAttrs(link, href) {
        if (/^https?:\/\//i.test(String(href || ''))) {
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
        }
    }

    function svgRect(svg, x, y, width, height, fill) {
        const rect = document.createElementNS(SVG_NS, 'rect');
        rect.setAttribute('x', String(x));
        rect.setAttribute('y', String(y));
        rect.setAttribute('width', String(width));
        rect.setAttribute('height', String(height));
        rect.style.fill = fill;
        svg.append(rect);
    }

    const ART_SHAPES = {
        heart: {
            fill: 'var(--pink)',
            rects: [
                [4, 3, 2, 1], [10, 3, 2, 1],
                [3, 4, 3, 1], [10, 4, 3, 1],
                [2, 5, 12, 3], [3, 8, 10, 2],
                [4, 10, 8, 1], [5, 11, 6, 1],
                [6, 12, 4, 1], [7, 13, 2, 1]
            ],
            accent: [[4, 5, 2, 1, 'var(--solid-cream)']]
        },
        library: {
            fill: 'var(--solid-ink)',
            rects: [
                [3, 3, 10, 2], [2, 6, 12, 2], [4, 9, 8, 2], [5, 12, 6, 1]
            ],
            accent: [[3, 3, 10, 2, 'var(--pink)']]
        },
        terminal: {
            fill: 'var(--solid-cream)',
            rects: [
                [2, 3, 12, 1], [2, 12, 12, 1], [2, 3, 1, 10], [13, 3, 1, 10],
                [3, 3, 10, 2]
            ],
            accent: [
                [3, 3, 10, 2, 'var(--pink)'],
                [4, 6, 1, 1, 'var(--pink)'], [5, 7, 1, 1, 'var(--pink)'], [4, 8, 1, 1, 'var(--pink)'],
                [7, 9, 3, 1, 'var(--pink)'], [11, 6, 1, 3, 'var(--pink)']
            ]
        },
        chart: {
            fill: 'var(--solid-ink)',
            rects: [
                [3, 9, 2, 4], [7, 6, 2, 7], [11, 4, 2, 9]
            ],
            accent: [[12, 2, 2, 2, 'var(--blue)']]
        },
        code: {
            fill: 'var(--solid-cream)',
            rects: [
                [5, 4, 1, 1], [4, 5, 1, 1], [3, 6, 1, 1], [2, 7, 1, 2], [3, 9, 1, 1], [4, 10, 1, 1], [5, 11, 1, 1],
                [10, 4, 1, 1], [11, 5, 1, 1], [12, 6, 1, 1], [13, 7, 1, 2], [12, 9, 1, 1], [11, 10, 1, 1], [10, 11, 1, 1]
            ],
            accent: [
                [8, 4, 1, 2, 'var(--pink)'], [7, 6, 1, 2, 'var(--pink)'], [7, 8, 1, 2, 'var(--pink)'], [6, 10, 1, 2, 'var(--pink)']
            ]
        }
    };

    function makeArt(kind) {
        const shape = ART_SHAPES[kind] || ART_SHAPES.code;
        const svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('viewBox', '0 0 16 16');
        svg.setAttribute('shape-rendering', 'crispEdges');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        shape.rects.forEach(([x, y, w, h]) => svgRect(svg, x, y, w, h, shape.fill));
        (shape.accent || []).forEach(([x, y, w, h, fill]) => svgRect(svg, x, y, w, h, fill));
        return svg;
    }

    function appendArt(container, project) {
        if (project.image) {
            const img = document.createElement('img');
            img.className = 'art-img';
            img.src = String(project.image).replace(/^\/+/, '');
            img.alt = '';
            img.loading = 'lazy';
            img.decoding = 'async';
            container.append(img);
            return;
        }
        container.append(makeArt(project.art));
    }

    const PROJECT_COLOR_VARS = {
        blue: '--blue',
        mint: '--mint',
        pink: '--pink',
        yellow: '--yellow',
        orange: '--orange',
        ink: '--solid-ink',
        cream: '--cream'
    };

    function projectVar(color) {
        return 'var(' + (PROJECT_COLOR_VARS[color] || '--blue') + ')';
    }

    function applyProjectColors(node, project) {
        const tone = projectVar(project.color);
        node.style.setProperty('--tab-color', tone);
        node.style.setProperty('--art-bg', tone);
        const fg = project.color === 'ink'
            ? 'var(--solid-cream)'
            : project.color === 'cream' ? 'var(--ink)' : 'var(--on-accent)';
        node.style.setProperty('--tab-fg', fg);
    }

    /* ---------- Meta ---------- */
    function applyMeta(page) {
        const meta = DATA.meta || {};
        const isProjects = page === 'projects';
        const title = isProjects ? meta.projectsTitle : meta.homeTitle;
        const description = isProjects ? meta.projectsDescription : meta.homeDescription;
        const keywords = isProjects ? meta.projectsKeywords : meta.homeKeywords;
        const ogTitle = isProjects ? meta.projectsOgTitle : meta.homeOgTitle;
        const ogDescription = isProjects ? meta.projectsOgDescription : meta.homeOgDescription;
        if (title) document.title = title;
        setMeta('meta[name="description"]', description);
        setMeta('meta[name="keywords"]', keywords);
        setMeta('meta[name="author"]', meta.author);
        setMeta('meta[property="og:title"]', ogTitle);
        setMeta('meta[property="og:description"]', ogDescription);
        setMeta('meta[property="og:site_name"]', meta.siteName);
        setMeta('meta[name="twitter:title"]', ogTitle);
        setMeta('meta[name="twitter:description"]', ogDescription);

        const images = DATA.images || {};
        if (images.favicon) {
            let icon = document.querySelector('link[rel="icon"]');
            if (!icon) {
                icon = document.createElement('link');
                icon.rel = 'icon';
                document.head.append(icon);
            }
            icon.setAttribute('href', String(images.favicon));
            if (images.faviconType) icon.setAttribute('type', images.faviconType);
        }
    }

    /* ---------- Static text hooks ---------- */
    function applyTextHooks() {
        document.querySelectorAll('[data-edit]').forEach(node => {
            const value = getPath(node.getAttribute('data-edit'));
            if (typeof value === 'string') appendRich(node, value);
        });
        document.querySelectorAll('[data-edit-href]').forEach(node => {
            const value = getPath(node.getAttribute('data-edit-href'));
            if (typeof value === 'string') node.setAttribute('href', value);
        });

        const nav = DATA.nav || {};
        setAttr('a.brand', 'aria-label', nav.brandAria);
        setAttr('#burger', 'aria-label', nav.menuLabel);
        if (typeof nav.githubUrl === 'string') {
            document.querySelectorAll('.nav-link-github, .nav-github, .gh-profile').forEach(link => {
                link.setAttribute('href', nav.githubUrl);
            });
        }
    }

    /* ---------- Dynamic lists ---------- */
    function applyStats() {
        const wrap = document.getElementById('stats');
        const stats = DATA.hero && DATA.hero.stats;
        if (!wrap || !Array.isArray(stats)) return;
        clear(wrap);
        stats.forEach(item => {
            const row = make('div', 'stat');
            const pad = Number(item.pad) || 0;
            const value = String(item.value);
            const num = make('span', 'stat-num', value.padStart(pad, '0'));
            num.dataset.count = String(parseInt(value, 10) || 0);
            if (pad) num.dataset.pad = String(pad);
            row.append(num, make('span', 'stat-label', item.label), make('span', 'stat-note', item.note || ''));
            wrap.append(row);
        });
    }

    function applyFacts() {
        const wrap = document.querySelector('.facts');
        const facts = DATA.about && DATA.about.facts;
        if (!wrap || !Array.isArray(facts)) return;
        clear(wrap);
        facts.forEach(item => {
            const row = make('div', 'fact');
            row.append(make('span', '', item.label), make('strong', '', item.value));
            wrap.append(row);
        });
    }

    function applyButtons(selector, buttons, big) {
        const wrap = document.querySelector(selector);
        if (!wrap || !Array.isArray(buttons)) return;
        clear(wrap);
        buttons.forEach(item => {
            const link = make('a', 'btn btn-' + item.style + (big ? ' btn-big' : ''), item.label);
            link.href = item.href;
            externalAttrs(link, item.href);
            wrap.append(link);
        });
    }

    function applySkills() {
        const grid = document.querySelector('.skills-grid');
        const skills = DATA.skills || {};
        if (grid && Array.isArray(skills.items)) {
            clear(grid);
            skills.items.forEach(item => {
                const tile = make('div', 'skill-tile reveal');
                tile.append(
                    make('span', 'skill-check', '✓'),
                    make('span', 'skill-name', item.name),
                    make('span', 'skill-cat', item.category || '')
                );
                grid.append(tile);
            });
        }
        if (typeof skills.marquee === 'string') {
            const ticker = skills.marquee + ' ✦ ' + skills.marquee + ' ✦\u00a0';
            document.querySelectorAll('.marquee-track span').forEach(span => {
                span.textContent = ticker;
            });
        }
    }

    function buildFeatured(project) {
        const projects = DATA.projects || {};
        const article = make('article', 'featured reveal');
        const art = make('div', 'featured-art');
        art.style.setProperty('--art-bg', projectVar(project.color));
        appendArt(art, project);

        const body = make('div', 'featured-body');
        body.append(make('span', 'tag', project.tag), make('h3', '', project.name));
        const desc = make('p');
        appendRich(desc, project.desc || project.descShort || '');
        body.append(desc);

        const tech = make('div', 'tech-row');
        (project.tech || []).forEach(name => tech.append(make('span', '', name)));
        body.append(tech);

        const actions = make('div', 'featured-actions');
        if (project.status === 'live' && project.link) {
            const link = make('a', 'btn btn-blue', project.linkLabel);
            link.href = project.link;
            externalAttrs(link, project.link);
            actions.append(link);
        } else {
            const disabled = make('span', 'btn btn-disabled', project.devLabel);
            disabled.setAttribute('aria-disabled', 'true');
            actions.append(disabled);
        }
        if (projects.homeFeaturedSeeAllLabel) {
            const seeAll = make('a', 'link-arrow', projects.homeFeaturedSeeAllLabel);
            seeAll.href = projects.homeFeaturedSeeAllHref || 'projects.html';
            actions.append(seeAll);
        }
        body.append(actions);
        article.append(art, body);
        return article;
    }

    function buildMini(project) {
        const link = make('a', 'mini reveal');
        link.href = project.link || 'projects.html';
        externalAttrs(link, link.href);

        const art = make('span', 'mini-art');
        art.style.setProperty('--art-bg', projectVar(project.color));
        appendArt(art, project);

        const info = make('span', 'mini-info');
        const actionLabel = project.status === 'live' && project.link ? project.linkLabel : project.devLabel;
        info.append(
            make('span', 'mini-tag', project.tag),
            make('strong', '', project.shortName || project.name),
            make('span', 'mini-link', actionLabel)
        );
        link.append(art, info);
        return link;
    }

    function applyHomeProjects() {
        const miniWrap = document.querySelector('.mini-projects');
        const projects = DATA.projects || {};
        if (!miniWrap || !Array.isArray(projects.items)) return;
        const parent = miniWrap.parentNode;
        parent.querySelectorAll('.featured').forEach(node => node.remove());
        const featured = projects.items.filter(item => item.featured);
        const minis = projects.items.filter(item => item.showOnHome && !item.featured);
        featured.forEach(item => parent.insertBefore(buildFeatured(item), miniWrap));
        clear(miniWrap);
        minis.forEach(item => miniWrap.append(buildMini(item)));
        miniWrap.hidden = minis.length === 0;
    }

    function buildTab(project) {
        const article = make('article', 'project-tab reveal');
        applyProjectColors(article, project);

        const top = make('div', 'pt-top');
        const art = make('div', 'pt-art');
        art.style.setProperty('--art-bg', projectVar(project.color));
        appendArt(art, project);

        const info = make('div', 'pt-info');
        info.append(make('span', 'pt-tag', project.tag), make('h2', '', project.name));
        const desc = make('p');
        appendRich(desc, project.descShort || project.desc || '');
        info.append(desc);

        const tech = make('div', 'pt-tech');
        (project.tech || []).forEach(name => tech.append(make('span', '', name)));
        info.append(tech);
        top.append(art, info);
        article.append(top);

        if (project.status === 'live' && project.link) {
            const link = make('a', 'pt-btn');
            link.href = project.link;
            externalAttrs(link, project.link);
            link.append(
                document.createTextNode(project.linkLabel),
                make('span', 'sr-only', ': ' + (project.shortName || project.name) + ' on GitHub')
            );
            article.append(link);
        } else {
            const disabled = make('span', 'pt-btn pt-btn-disabled', project.devLabel);
            disabled.setAttribute('aria-disabled', 'true');
            article.append(disabled);
        }
        return article;
    }

    function applyProjectsPage() {
        const tabs = document.querySelector('.project-tabs');
        const projects = DATA.projects || {};
        if (tabs && Array.isArray(projects.items)) {
            clear(tabs);
            projects.items.forEach(item => tabs.append(buildTab(item)));
        }
        const metaRow = document.querySelector('.page-meta');
        if (metaRow && Array.isArray(projects.pageMeta)) {
            clear(metaRow);
            projects.pageMeta.forEach(text => metaRow.append(make('span', '', text)));
        }
    }

    const WHAT_COLOR_VARS = {
        pink: '--pink', blue: '--blue', mint: '--mint', yellow: '--yellow', orange: '--orange'
    };

    function applyWhat() {
        const grid = document.querySelector('.what-grid');
        const cards = DATA.what && DATA.what.cards;
        if (!grid || !Array.isArray(cards)) return;
        clear(grid);
        cards.forEach(card => {
            const article = make('article', 'what-card reveal');
            const num = make('span', 'what-num', card.num);
            num.style.setProperty('--num-bg', 'var(' + (WHAT_COLOR_VARS[card.color] || '--pink') + ')');
            num.style.setProperty('--num-fg', 'var(--on-accent)');
            article.append(num, make('h3', '', card.title));
            const text = make('p');
            appendRich(text, card.text);
            article.append(text);
            grid.append(article);
        });
    }

    function run() {
        if (!document.body) return;
        const page = document.body.getAttribute('data-page') === 'projects' ? 'projects' : 'home';
        applyMeta(page);
        applyTextHooks();
        if (page === 'home') {
            applyStats();
            applyFacts();
            applyButtons('.about-actions', DATA.about && DATA.about.buttons, false);
            applySkills();
            applyHomeProjects();
            applyWhat();
            applyButtons('.contact-actions', DATA.contact && DATA.contact.buttons, true);
        } else {
            applyProjectsPage();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', run, { once: true });
    } else {
        run();
    }
})();
