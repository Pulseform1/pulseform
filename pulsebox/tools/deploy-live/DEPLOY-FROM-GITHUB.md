# The live site now deploys from GitHub (static assets, no 10 MB worker limit)

Since 2026-12-25, box.pulseform.org runs in the normal **static-assets** mode: pages and media are files Cloudflare
serves directly, and the worker only handles `/`, `/api/*` and `/elite/*`. The old embedded build had reached about
9.1 MB of the 10 MB compressed worker limit.

**Please don't deploy with `wrangler deploy -c wrangler.embedded.toml` any more.** It still works, but it switches the
site back to the embedded mode and its size limit.

## How to deploy now
1. Keep using this branch and `build.sh` exactly as before: add games, pins and patches the same way, then commit and push.
2. On the branch `pulsebox-live-deploy`, edit `pulsebox/tools/deploy-live-assets/REQUEST`:
   - `commit=` the commit of this branch to publish (a full or short id; it must be on this branch)
   - `publish=yes` (or `no` to only build and check)
   - `message=` the deploy message
3. Commit and push that change. The GitHub workflow "Publish Pulsebox (box.pulseform.org)" builds that commit with this
   branch's own `build.sh`, converts it with `to-assets.py` (the same pages; media from the same pinned commits; robots,
   sitemap and ads.txt as files; the embedded worker's extra `/api/` routes copied over) and publishes it.
   It uses the repository secret `CLOUDFLARE_API_TOKEN`.
4. Check the run: `gh api "repos/Pulseform1/pulseform/actions/runs?branch=pulsebox-live-deploy&per_page=1"`, then the
   site. Rollback if needed: `npx wrangler rollback <version id> --name pulsebox`.

Build locally the same way: `LIVE=<checkout of this branch> WT=/tmp/x bash <pulsebox-live-deploy>/pulsebox/tools/deploy-live-assets/build-assets.sh`.
