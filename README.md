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

## Data: what is real and what is demo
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
