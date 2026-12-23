# Security Policy

This repository is the public portfolio site for Kamalnayan Thakur. The public site has no accounts, forms, comments, or user uploads. The editing console for the site is kept in a separate private deployment outside this repository and is not part of this codebase or deployment.

## Reporting a vulnerability

Please use GitHub private vulnerability reporting:

https://github.com/Kamaln-codr/Kamaln-codr-Portfolio-Site/security/advisories/new

If private reporting is unavailable, contact me on GitHub:

https://github.com/Kamaln-codr

Please do not open a public issue for a security report.

## Public site protections

- Strict Content Security Policy with SHA-256 hashes for the inline structured data
- No inline event handlers, `eval`, `innerHTML`, `document.write`, or `javascript:` links
- Self-hosted fonts, avatar, and all site images; the only third-party runtime request is the read-only contribution JSON from `github-contributions-api.jogruber.de`
- External links use `noopener` and `noreferrer`
- Clickjacking, MIME sniffing, referrer, and permissions headers in `vercel.json`
- HTTPS with HSTS on Vercel
- The old site backup is excluded from git and from Vercel deployments
- `middleware.js` only renders a public maintenance page from `content/site-status.js`; it contains no secrets, admin interface, or editing capability

The `vercel.json` headers apply on Vercel. If the site moves to another host, replicate the same headers there.

## Maintenance

If the JSON-LD structured data changes, update both CSP hashes in `index.html` and `projects.html`, and both hashes in the `Content-Security-Policy` header in `vercel.json`.
