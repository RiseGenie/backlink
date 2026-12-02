# RiseGenie Backlink Monitor

Monitor backlinks, benchmark competitors and surface link-building opportunities. UI branded to match whitelabelgohighlevel.com (blue `#0c61f8` / `#188bf6`, navy gradients, Plus Jakarta Sans, pill buttons, bob / reveal / count-up motion).

```bash
npm install
npm run dev   # http://localhost:3000
```

## Features
- **Dashboard**: KPIs, 12-week growth chart, new/lost links, referring-domain marquee, top opportunities.
- **Backlinks**: filterable table. "Track a backlink" fetches the source page and verifies the link (presence, dofollow/nofollow/sponsored/ugc, anchor). "Check links now" re-verifies every tracked link and flags lost/recovered ones.
- **Competitors**: up to 10 competitors, side-by-side referring domains, DR, dofollow % and link gap.
- **Opportunities**: domains linking to competitors but not you, scored and tagged with an outreach type (guest post, digital PR, directory, resource page, podcast...). CSV export.

## Three data modes (auto-selected)
1. **Live** - DataForSEO keys set (paid, see below).
2. **Free open data** - no keys, no cost (see "Free mode").
3. **Demo** - sample data until either of the above is set up.

## Data: what is real and what is demo (demo mode)
- Links you add manually are **verified live** against the web (SSRF-guarded: private/loopback addresses are blocked).
- The bulk backlink index (your profile, competitor profiles) is **deterministic demo data** from `lib/provider.ts`, because there is no free backlink index. Replace `getProfile()` with a real source (DataForSEO, Ahrefs, Moz, Majestic) that returns `Backlink[]`; nothing else needs to change.

State is stored in `data/db.json` (git-ignored). Single-user, no auth yet.

## Live data with DataForSEO
Set credentials (the **API** login/password from https://app.dataforseo.com/api-access, not your account password) and enable the Backlinks API on your account:

```bash
export DATAFORSEO_LOGIN="you@example.com"
export DATAFORSEO_PASSWORD="your-api-password"
npm run dev
```
The sidebar shows "Live data · DataForSEO" when active, otherwise "Demo data".
- Your profile: `POST /backlinks/backlinks/live` (up to 200 links, highest-authority first).
- Competitors: `POST /backlinks/referring_domains/live` (top 300 domains each) - aggregated, so much cheaper than raw links.
- DataForSEO `rank` (0-1000) is shown as DR (0-100). It is DataForSEO's own authority metric, not Ahrefs DR, so numbers will differ from other tools.
- Link categories are inferred from the domain name (the API doesn't return one), so outreach types are a heuristic.
- Responses are cached in `data/db.json` for 24h to control spend; "Change site / Start monitoring" forces a refresh of your own profile.
- "Check links now" re-fetches each linking page (free) to confirm the link is still there and its dofollow/nofollow status.
- Credentials are read server-side only and never sent to the browser. API pricing is pay-as-you-go; check current rates before large scans.


## Free mode (no keys, no cost)
Built only on open / free sources. Be aware of what it can and cannot do:

| Need | Free source | Detail level |
|---|---|---|
| Your backlinks | CSV export from [Ahrefs Webmaster Tools](https://ahrefs.com/webmaster-tools) (free for sites you verify) or Google Search Console → Links; upload on the Backlinks page | Full: URL, anchor, dofollow, first/last seen |
| Competitor + your referring domains | [Common Crawl web graph](https://commoncrawl.org/web-graphs) (open data) | **Domain-level only**, refreshed ~quarterly |
| Authority score | [Majestic Million](https://majestic.com/reports/majestic-million) (CC BY 3.0, credit: Majestic) | Heuristic 0-100 from global rank; domains outside the top 1M show 0 |
| Verification | The app fetches linking pages itself | Live |

```bash
npm run fetch:majestic                     # ~1M domains, small download
npm run cc:extract -- --release <release> --domains mysite.com,rival1.com,rival2.com
npm run dev
```
- Pick `<release>` from the web-graphs page (e.g. a `cc-main-YYYY-...` name). Run the extract **once with all your domains**; adding a competitor later needs another run, or use "Paste domains" on the Competitors page.
- The extractor streams tens of GB of compressed graph and keeps nothing but the results, so it takes a while and needs a stable connection. Use `--vertices DIR --edges DIR` if you already downloaded the shards.
- Common Crawl samples the web, so counts are lower than commercial indexes and skew to established sites. Treat gaps as leads to check, not exact totals.
- Mode switches automatically once `data/cc-graph.json` or `data/majestic_million.csv` exists.

Alternatives considered: [OpenSEO](https://github.com/every-app/open-seo) is open source but still needs a paid DataForSEO key; Bing Webmaster API link endpoints are free for verified sites but were not integrated because their response format could not be verified here.

### Keeping open data fresh
```bash
npm run cc:refresh
```
Finds the newest Common Crawl graph release, and does nothing if `data/cc-graph.json` is already on it and covers your current site + competitors. The Competitors page shows the release and its age, and warns after 100 days. Common Crawl publishes roughly quarterly, so schedule it monthly (cheap when nothing is new), for example with cron:
```bash
0 3 1 * * cd /path/to/backlink && npm run cc:refresh >> data/refresh.log 2>&1
```
Pasted domain lists for a competitor are replaced when a refresh re-extracts that domain.
