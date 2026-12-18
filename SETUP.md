# Skillon web frontend

Deploy the public main branch to the frontend project. Use node build.cjs with dist as the output folder. The primary domain belongs to a separate Vercel project that serves the API and forwards site requests to this frontend. Keep deployment protection on non-production builds. Only enter public settings from [README.md](README.md) on the frontend.

## Owner setup

See [automatic discovery](DISCOVERY.md) for scheduled catalog updates. Frontend deployments work independently of daily scans. A standalone copy supports local search, Studio, and public downloads. Login, ratings, follows, shared stacks and the supplemental Redis feed require the private backend. Use the primary domain to test the integrated site.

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
