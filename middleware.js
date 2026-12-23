import { next } from '@vercel/functions';
import { SITE_OFFLINE, OFFLINE_TITLE, OFFLINE_MESSAGE } from './content/site-status.js';

const escapeHtml = value => String(value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[ch]));

function maintenancePage() {
    const lines = String(OFFLINE_MESSAGE || '').split(/\r?\n/).map(escapeHtml).join('<br>');
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${escapeHtml(OFFLINE_TITLE || 'Back soon')}</title>
<style>
*{box-sizing:border-box}
html,body{height:100%;margin:0}
body{display:grid;place-items:center;padding:24px;background:#160a18;color:#f2e7ef;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;line-height:1.7}
main{max-width:560px;padding:36px 30px;border:3px solid #f2e7ef;box-shadow:9px 9px 0 #ff514a;background:#160a18}
h1{margin:0 0 16px;font-size:clamp(1.6rem,6vw,2.6rem);line-height:1.15;letter-spacing:.04em;color:#ffe85a;overflow-wrap:anywhere}
p{margin:0;font-size:1rem;color:rgba(242,231,239,.82);overflow-wrap:anywhere}
</style>
</head>
<body>
<main>
<h1>${escapeHtml(OFFLINE_TITLE || 'Back soon')}</h1>
<p>${lines}</p>
</main>
</body>
</html>`;
}

export default function middleware(request) {
    if (!SITE_OFFLINE) return next();
    return new Response(maintenancePage(), {
        status: 503,
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store, max-age=0',
            'Retry-After': '3600',
            'X-Robots-Tag': 'noindex, nofollow'
        }
    });
}

export const config = {
    matcher: ['/', '/index.html', '/projects.html', '/projects']
};
