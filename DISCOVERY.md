# Automatic discovery

The packaged directory shows **7,785 skill names and 3,077 repositories** before live updates. These counts group repeated skill names across sources. The underlying files keep variants so that saved links and existing installations still work.

## Publish once

1. Extract the ZIP. Put the **contents** of the extracted directory at the root of a public GitHub repository. Include the hidden `.github/workflows/discover.yml`, `.gitignore` and `.vercelignore` files. GitHub Desktop or Git can include hidden files that a browser upload may skip. Check that the workflow appears in the repository.
2. Open **Actions → Discover public skills and projects → Run workflow**. Choose the default branch. If Actions is disabled, enable it for this repository. The workflow requests a temporary GitHub token with contents write permission so it can update the **skillon-data** branch. Organization policies or branch rules that block this write must be resolved by the repository owner.
3. Check the run log and the new branch. A successful run contains `catalog-extra.json` and `state.json`. Leave your project code on the default branch. Never merge the data branch into the code branch.
4. Import the code branch into Vercel. Keep the preset **Other**, build command `node build.cjs` and output folder `dist`. Complete [owner setup](SETUP.md) for the frontend. Login and shared data run on the separate backend project.
5. Vercel Git imports provide the project owner and repository name when [system environment variables](https://vercel.com/docs/environment-variables/system-environment-variables) are exposed. For a manual deployment or missing metadata, set `DISCOVERY_REPO` to the public repository path, such as `yourname/skillon`, then redeploy. This value is public. Do not put a token in it.
6. Open the homepage and click **Sync** after GitHub has cached the new branch. The scan line should say **GitHub Actions**. **Bundled scan** means the packaged snapshot is in use. Check the owner, branch, workflow logs and network access if this persists. The website rechecks the archive approximately every 30 minutes while open.

The schedule requests a run daily at **03:23 UTC (08:53 India time)**. GitHub can delay runs and can [disable inactive schedules](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule). Run manually to recover or test changes. This workflow intentionally skips private repositories. [Standard runners for public repositories](https://docs.github.com/en/actions/concepts/billing-and-usage) are free. The new discovery job requires no paid API, Redis database or personal token. Existing community features and the separate Vercel category feed still use Redis. Hosting, GitHub and storage limits apply.

## How discovery works

- Each scheduled run requests up to 20 search pages across skill queries, core categories and topics learned from previously found projects. It rotates star ranges, dates and page numbers. The topic queue holds up to 12,000 tags. Queue length is not a count of scanned categories.
- The crawler looks inside up to 35 eligible changed repositories per run. It checks regular SKILL.md files, paths, revision hashes and file sizes. It samples descriptions from up to 50 skill files and README availability from up to 24 new projects. Other descriptions may come from the parent repository. No discovered code is executed. Review third-party instructions yourself before installation.
- IDs and normalized names identify repositories. Skill names, paths and matching Git blob hashes identify repeat skills when available. Name-based grouping can combine unrelated skills with the same name. Original entries do not all include hashes. No deduplication strategy detects every modified copy.
- The main category picker uses 67 curated categories. **Find a GitHub topic** adds automatic topic filters when two or more projects share a tag. Type an exact tag to filter. Topic tags do not create new SEO pages.
- **Quality score** uses recent activity (25), stars (25), description length (15), license metadata (10), forks (10) and documentation signals (15). Missing signals earn zero. **Hidden gems** highlights projects with 1–49 stars and scores of at least 45. Scores do not establish safety.
- **Trending** compares observed stars for the same project on calendar days 1, 7 or 30 days apart. The job revisits a sample of up to 120 repositories plus projects found in each search. Skills use the source repository's change. Missing, stale or non-positive changes are omitted. The first run cannot establish a trend.
- **Search GitHub** lets visitors search a phrase or an exact owner/repository. **Load more from GitHub** requests another batch. When the [GitHub search cap](https://docs.github.com/en/rest/search/search) is reached, the client divides the creation window into smaller ranges. Results may overlap and GitHub can return partial results or throttle requests. The browser saves up to 500 recent additions locally. Only scheduled scans publish to the shared archive. Private searches are never used to seed the shared queue.
- A failed workflow leaves the last published branch intact. The archive accumulates metadata and does not automatically remove stale projects. Monitor file sizes and runner logs. Before either data file reaches 90 MB, split or migrate the archive. The crawler stops at this safeguard. Large catalogs also increase browser memory and download time. No fixed catalog size or exhaustive coverage is guaranteed.

## Test locally

Use Node.js 22 or newer in the repository root.

```sh
node --test scripts/discovery.test.cjs
node build.cjs
```

An optional small public scan runs with `node scripts/discover.cjs archive` and no token. It writes to the ignored local archive folder. Never commit secrets, private project files or credentials.
