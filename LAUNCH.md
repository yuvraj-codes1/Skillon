# Skillon production checklist

Deploy the whole Skillon-Vercel project. The build command is node build.cjs and the Output Directory is dist. Clear old Vercel dashboard overrides that publish public directly. The public folder is source material. Keep api and lib alongside it. No npm install is needed for the site. Do not upload API keys, Redis tokens or a TLS private key into public.

Check that [daily discovery](DISCOVERY.md) runs on the default branch and that the website can load the public data branch.

## 1. Configure the domain and operator

Set these environment variables for Production in Vercel, then redeploy. Use the same final HTTPS origin for OAuth, canonicals and Search Console. Redirect alternate hosts to it in Vercel Domains. Review all redirects against the old site and add any real legacy paths to vercel.json.

- SITE_URL — public HTTPS origin without a trailing slash, for example https://your-domain.example. Defaults to VERCEL_PROJECT_PRODUCTION_URL if available.
- SITE_OPERATOR — actual legal name of the business or individual responsible for data. Displayed publicly.
- PRIVACY_EMAIL — public, monitored email for the privacy and grievance contact.

Until the operator, contact email and HTTPS origin are available the build requests no indexing. Previews are also marked noindex. This does not make a preview confidential. Use deployment protection for private previews. Check the page source in production after redeploying.

## 2. Enable services

- Keep GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, CRON_SECRET, UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN as described in README.md. GITHUB_REPO_TOKEN is optional. Limit access to secrets and rotate exposed credentials.
- Open /contact and confirm Contact us opens a draft addressed to PRIVACY_EMAIL. Test Copy email for webmail users. No email API key or sending domain is required.
- Set GOOGLE_SITE_VERIFICATION to only the content value of a Google Search Console URL-prefix verification tag, or use DNS verification for a Domain property. Verify ownership, then submit /sitemap.xml. Inspect the home page and a few category URLs, including mobile render, and request indexing. Do not submit preview URLs.
- Optional GA4 uses GA_MEASUREMENT_ID, for example G- followed by the real measurement ID. Leave it empty for no analytics. Disable enhanced measurement, form interactions, advertising signals and user-provided data collection in the property. Set the retention period and document it. Test that there are no Google requests before accepting, after declining, or after withdrawing and reloading. Analytics is excluded from /contact.
- Confirm production login, logout, ratings, scheduled updates, the helper and all deployment settings with real accounts. The site has been tested locally using simulated external services.

## 3. Privacy operations before launch

Have an India-qualified privacy professional review lib/notices.cjs and actual practices under the DPDP Act and Rules, including commencement dates, language access and any additional regions you serve. The notices are drafts for the operator to adopt or change. Check the contact role and address, service providers, data storage regions, retention, transfers, use by minors and consent records. Adult declarations alone do not implement verified parental consent. If offering accounts or analytics to children, resolve applicable child-data requirements first.

Assign someone to monitor requests, verify identity proportionately, process withdrawals, access, corrections, deletion and nominations, and record the outcome. The published operating targets are responses within 30 days, grievances within 90 days, and mailbox deletion within 90 days of closure subject to legal needs. Change these before launch if they do not reflect your actual process. Browser clearing does not delete server records. Maintain a server deletion process for votes and derived counts, follows, sessions, stacks, provider records and backups. Review Redis and hosting logs, access controls, disaster recovery and breach notification procedures. Test provider and mailbox deletion schedules. There is no automatic legal compliance certification.

## 4. Transport and performance

Vercel negotiates incoming TLS. Its managed edge offers X25519MLKEM768 for supporting clients. ECDSA P-384 is a certificate public-key curve and is separately managed. Site code cannot select the certificate on Vercel. After deployment run node check-tls.cjs https://your-real-domain using Node 24 or later with OpenSSL 3.5 or later. The script validates normal TLS and tries a hybrid-only connection. Exit 2 means at least one certificate did not have a P-384 public key. Exit 1 indicates a failed connection or unsupported local probe. Inspect the live browser certificate and key exchange as well. Proxies and different clients can see different certificates. Ask Vercel Support about your domain's rollout if it still uses RSA, or confirm another TLS termination option if P-384 is mandatory before launch. Never publish a private key.

Test representative pages in PageSpeed Insights and monitor Search Console Core Web Vitals. Static home and policy pages are generated at build time. Category pages use server rendering and CDN caching. Their featured resources use the bundled snapshot and link to the live catalog. Renew that snapshot when the selection becomes stale. Analytics and search verification require external setup. Search ranking and lag-free performance cannot be guaranteed.

## 5. Image checklist

1. Server rendering for /categories/:slug and a prerendered home page.
2–7. robots.txt, sitemap.xml, unique titles, meta descriptions, single H1s and canonical links.
8–13. Social cards, custom 404, HTTP 301 aliases, descriptive or decorative alt handling, WebP artwork and lazy loading for below-fold imagery.
14–16. Organization and WebSite JSON-LD, on-page and structured breadcrumbs, internal topic links.
17–20. Optional consent-based GA4, Search Console verification, privacy and DPDP notices, support and grievance email links.

Official references
- https://vercel.com/blog/vercels-response-to-the-nsa-guidance-on-post-quantum-cryptography
- https://developers.google.com/search/docs/fundamentals/seo-starter-guide
- https://developers.google.com/search/docs/monitor-debug/search-console-start
- https://www.indiacode.nic.in/bitstream/123456789/22037/1/a2023-22.pdf
- https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf
