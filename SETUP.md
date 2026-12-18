# Skillon for Vercel

This folder is the complete deployable project. Import the folder containing vercel.json, api, lib and public. Uploading public alone omits login, community features and schedules. No desktop model, pairing code, user installation history, OAuth secret or database token is included.

## Owner setup

Follow [Automatic discovery](DISCOVERY.md) to enable the free public GitHub Actions crawler. Its persistent archive runs independently of the four Redis-backed Vercel jobs below.

1. Import this folder into Vercel using Other as the framework preset. Keep the included vercel.json. The output directory is dist. Keep the configured node build.cjs build command. No npm install is required. See LAUNCH.md for the production domain, operator, privacy, email and Google settings. Alternatively run npx vercel --prod from this directory. Use a production domain you control.
2. Create an Upstash Redis database using the Vercel Marketplace integration or Upstash console. Add UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN to Vercel Environment Variables. KV_REST_API_URL and KV_REST_API_TOKEN are also supported. Use the read/write REST token. Do not use a read-only token.
3. Under GitHub Settings → Developer settings → OAuth Apps, configure the app for your production domain. Homepage URL is https://YOUR-DOMAIN and Authorization callback URL is https://YOUR-DOMAIN/api/community?action=callback. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in Vercel. Skillon defaults to the existing public client ID Ov23lig9XDtJDT9D0r52. The client secret belongs only in Vercel. This web login uses OAuth authorization code flow with PKCE and an HTTP-only session cookie. No device flow setting is needed.
4. Generate a private CRON_SECRET with node -e "console.log(require('crypto').randomBytes(32).toString('hex'))" and set it in Vercel. A server-only GITHUB_REPO_TOKEN with public repository read access is recommended for larger API quotas. No write access is needed. Without a token, requests run more slowly and may be rate limited.
5. Redeploy to Production after changing environment variables. Confirm the four /api/refresh jobs appear under Cron Jobs. They run daily in separate windows at 01, 06, 11 and 16 UTC. Each covers a quarter of the 67 category searches, rotating between two topics on alternate days. Use Run in Vercel to initialize each job early. Inspect function logs for failures. The next successful scan updates previously cached results. A failed request leaves the last successful batch available.
6. Open /api/feed to check the number of recently scanned categories. Test sign-in and rating in one browser and verify the average in another. Use the same production domain throughout. Preview URLs have separate cookies and are unsuitable for testing OAuth without a matching app configuration.

Public discovery combines a shipped snapshot with the latest two topic batches for each category, deduplicating by GitHub ID and repository name. A visible directory checks for a new version every minute. Manual searches and new discoveries in the browser stay in that browser. Saved lists, preferences and unsigned ratings are private to the browser. Signed ratings, public stacks and follows use Redis. Visitors can see the username and contents of published stacks.

## Visitors

Browser matching uses precomputed BGE-small-en-v1.5 embeddings and local term matching to approximate the meaning of a query. It needs no paid AI API or hosted inference server. Newly discovered entries also participate in catalog keyword matching. Browser matching is lighter than the full native models. Public GitHub search sends selected keywords and may be disabled in Studio. Local files are analyzed without running them.

For one-click installs, click Connect PC and download the helper. Extract the ZIP, install Node.js 22 or newer, and run Start.cmd or node bridge.cjs. Enter your exact trusted HTTPS site origin, paste the code back into the site and allow local network access. Keep the window open. Pair again on page reload. After pairing, choose PC, Claude Code, Codex, Gemini CLI or Agent Skills. Review instructions and scripts before installing. A web page cannot silently access a visitor's hidden agent folders. Download ZIP saves the skill folder directly in your browser without pairing. My stacks can also bundle multiple skills. Downloads are limited to 180 files and 30 MB. View skill → Download SKILL.md only saves just the instructions. The helper is intended for desktop browsers allowing loopback requests. Mobile or managed browsers can block pairing.

The helper offers tracked package installs, stack installation, compatibility checks, updates and rollback. It binds to 127.0.0.1:4329 and accepts requests only from the selected site with the temporary key. Pair only with your trusted deployment. Disconnect and close the helper to revoke access.

Optional full AI on Windows x64 uses Enable-Qwen.cmd in the helper folder. It installs locked npm packages and downloads about 1.15 GB of verified BGE and Qwen model files. Restart the helper and reconnect. Query encoding and deeper Qwen analysis then run on that PC. If unavailable, browser matching remains available.

## Operating limits

There are no per-query AI fees. GitHub, Vercel and Redis service quotas, plan eligibility and possible usage charges still apply. The owner must configure production services. Keep secrets outside the repository. The public feed and community APIs are designed for modest traffic. Monitor Redis usage and set Vercel rate limits before a large launch.

Model sources
- https://huggingface.co/CompendiumLabs/bge-small-en-v1.5-gguf
- https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF

Deployment references
- https://vercel.com/docs/cron-jobs/manage-cron-jobs
- https://upstash.com/docs/redis/features/restapi
- https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps
