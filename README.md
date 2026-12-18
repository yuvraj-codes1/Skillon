# Skillon

**Find GitHub repositories and AI agent skills for the project you want to build.**

Skillon helps you turn a project idea into a shortlist of tools. Describe your idea in Studio, inspect the recommendations, and save the skills and repositories you want to try. The bundled catalog shows **10,862 distinct listings across 67 categories** after grouping repeated skill names. Daily GitHub Actions scans expand the catalog with new repositories and SKILL.md files.

[Enable automatic discovery](DISCOVERY.md) · [Run the tests](DISCOVERY.md#test-locally)

![Skillon project preview](public/share.png)

[Try Studio](#try-studio) · [Run locally](#run-locally) · [Deploy on Vercel](#deploy-on-vercel) · [Contribute](#contribute)

## Try Studio

For example, enter this project brief in Studio.

> I want to build a school library website. Students should be able to search books on their phones. Teachers need to import a spreadsheet and track overdue loans. We already use SQLite.

1. Answer follow-up questions or select a project folder or HTML file for more context.
2. Review the requirements Studio identified. Check why each suggested tool fits and how you could use it.
3. Save promising resources to a stack. Read the source and installation instructions before installing anything.

Studio reads selected files locally without running them. If you enable public GitHub search, selected keywords are sent to GitHub. Leave that option off for confidential projects.

## What you can do

| Feature | How it works |
| --- | --- |
| Explore | Search by keyword, narrow results by category, and compare GitHub stars and community ratings. |
| Match ideas | Browser matching combines precomputed embeddings with keyword search. No paid AI key is required. |
| Download repositories | Click Download ZIP on a repository to save its default branch directly from GitHub without leaving Skillon. The source snapshot excludes Git history and submodule contents. |
| Install skills | Click Download ZIP to save a skill folder directly in the browser. In View skill you can also download SKILL.md alone or pair the desktop helper to install compatible skills for PC, Claude Code, Codex, Gemini CLI or Agent Skills. |
| Share discoveries | Sign in with GitHub to rate resources, publish stacks and follow other users. |
| Discover more | Browse emerging topics, compare quality scores, find hidden gems and track measured star gains over 1, 7 or 30 days. |
| Keep the catalog fresh | GitHub Actions updates a public data branch daily. The site reads the latest archive and falls back to its bundled snapshot. |

### Optional desktop helper

Choose **Connect PC** on a trusted deployment, extract the helper ZIP and run **Start.cmd** on Windows or `node bridge.cjs` with Node.js 22 or newer. Enter the exact HTTPS origin of your deployment, then paste the temporary pairing code into Skillon. Keep the helper open while installing. Close it to end access.

The helper supports updates and rollback. On Windows x64, you can also run `Enable-Qwen.cmd` for deeper local analysis. The optional model download is about 1.15 GB. See [desktop setup and limitations](SETUP.md#visitors).

## Run locally

Download and extract the source or clone the repository. Open a terminal in the directory containing `vercel.json`. With Node.js 22 or newer installed, build the site with no package installation step.

```sh
node build.cjs
```

The build writes the site to `dist/`. A preview without production settings disables search indexing. To run the site with its API routes locally, use the Vercel CLI and follow its project setup prompts.

```sh
npx vercel dev
```

Open the URL printed by the CLI. GitHub login, shared community data and scheduled refreshes require service configuration.

## Deploy on Vercel

For an existing Vercel site, open **Project Settings → Git** and connect the GitHub repository. Set the production branch to main. Verify a push by comparing the commit shown in Vercel Deployments with the latest commit on GitHub. Keep skillon-data separate for discovery snapshots.

1. Import the GitHub repository into Vercel. Select **Other** as the framework preset and use the directory containing `vercel.json` as the project root.
2. Keep the build command `node build.cjs` and output directory `dist`.
3. Configure the variables below in Vercel. Use your own OAuth app and keep all secrets out of Git and the public folder.
4. Deploy, verify the contact email and sign-in flow, and check the feed at `/api/feed`. Confirm the four scheduled jobs in Vercel.

| Purpose | Environment variables |
| --- | --- |
| Public site and email contact | `SITE_URL`, `SITE_OPERATOR`, `PRIVACY_EMAIL` |
| Optional data source override | `DISCOVERY_REPO` set to `owner/repository` |
| GitHub sign-in | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` |
| Upstash Redis for community data and the feed | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` |
| Scheduled updates | `CRON_SECRET` |
| Optional higher GitHub API quota | `GITHUB_REPO_TOKEN` |
| Optional analytics and search verification | `GA_MEASUREMENT_ID`, `GOOGLE_SITE_VERIFICATION` |

Set the OAuth callback to `https://your-domain.example/api/community?action=callback` using your actual domain. The contact page opens the visitor’s email app and offers a copyable address.

Read the [setup guide](SETUP.md) for credentials and service limits. Review the [production checklist](LAUNCH.md) and adapt the privacy and DPDP notices to your practices before launching.

## Project structure

| Path | Contents |
| --- | --- |
| [public/](public/) | Browser UI, Studio, catalog, search vectors and desktop helper archive |
| [api/](api/) | GitHub authentication, community features, category pages and scheduled updates |
| [lib/](lib/) | Shared rendering, feed processing, data storage and notices |
| [build.cjs](build.cjs) | Static page and search metadata generation |
| [vercel.json](vercel.json) | Routes, headers, redirects and schedules |

## Contribute

Found an irrelevant suggestion or duplicate repository? Open an issue with a short, non-sensitive project example, expected result and actual result. Include the repository URLs for duplicates. Keep credentials and private project files out of reports.

For code changes, run `node build.cjs`, test the affected workflow and include reproduction steps or screenshots in your pull request.

## Credits

Skillon uses [Marked](public/marked-license.txt) and [DOMPurify](public/purify-license.txt). Local matching and optional model support use [BGE](https://huggingface.co/CompendiumLabs/bge-small-en-v1.5-gguf) and [Qwen](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF). Linked repositories, skills and models retain their own license terms.
