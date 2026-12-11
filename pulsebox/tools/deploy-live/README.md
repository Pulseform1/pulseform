# Deploying box.pulseform.org (read before any deploy)

The live site is NOT deployed from the branch head. It runs in embedded-worker mode (`wrangler.embedded.toml`),
built from commit `aaed9ca` plus the patches here and a fixed list of games taken from pushed commits.
That keeps unreleased work off the site: the education games (`learn-*.html`, `games/learn.html` and the hub's
"Educational games" band) are on the branch but must stay off the site until the owner says otherwise.

    bash pulsebox/tools/deploy-live/build.sh      # builds /tmp/pulsebox-deploy-wt/pulsebox/worker.js
    cd /tmp/pulsebox-deploy-wt/pulsebox && CLOUDFLARE_API_TOKEN=proxy-injected npx --yes wrangler deploy -c wrangler.embedded.toml --message "..."

The script, run unchanged, rebuilds exactly the worker that is live (checked byte for byte on 2026-11-29).
The home page layout is tidied by `hub-tidy.py` (applied by build.sh).

To ship a change:
1. Commit and push it on the branch first: media is served from GitHub (jsDelivr pinned to a commit, raw GitHub
   as the fallback), so it must be pushed.
2. In `build.sh`, take that game's files from the pushed commit in "games on top", add or replace its hub entry
   (`*-entry.txt`), and pin its media in `PIN` plus the `?v=` cache-bust.
3. Build, then diff `FILES`, `MEDIA` and `GAME_IDS` in the new worker.js against the previous one. Only the
   intended pages should change. Learn pages must never appear.
4. Deploy only when the owner explicitly says "deploy" or "push it" for that change. Then fetch the live page
   and check it matches.

Game pages are served `no-cache`, so players always get the newest page.

Durable Object migrations on the live site: v1 to v9 (through Arrowwood), then v11 (Delivery Disaster's
`DeliveryRoom`, added by build.sh to the worktree's wrangler.toml). Stillwater's v10 is NOT live. Wrangler only
applies migrations listed after the last applied tag, so when Stillwater ships, give it a new tag after v11
(for example v12) on the live build instead of v10, or it will be skipped.
Delivery Disaster's media is pinned to its commit (`DDI` in build.sh), so that commit must be pushed before a deploy.

## Ads (Google AdSense, publisher ca-pub-2569224535552636)

- `ads.conf` + `hub-ads.py` (run by build.sh): with the publisher ID, the hub gets the `google-adsense-account` meta tag and
  `/ads.txt`; add a Display ad unit ID as `slot=` and the hub also gets two child-directed banners (data-tag-for-age-treatment
  = 1) among its game rows. Games never get ads.
- AdSense reviews the root domain, pulseform.org, which is a different Worker (`pulseform`, the Pulseform music site, not
  built from this repo). On 2026-12-11 its live script was downloaded, the same meta tag added to its three pages and an
  `/ads.txt` entry added to its FILES table (nothing else changed, checked file by file), and it was re-uploaded with
  `PUT .../workers/scripts/pulseform/content` (keeps its settings). Anyone re-deploying that Worker from elsewhere must
  keep the tag and ads.txt, or AdSense loses the site.
