# dukeislam.org

Modern web app for DukeIslam — every halal food option on Duke's campus plus a live
calendar of Muslim Life events. Built with Next.js, Tailwind CSS v4 and shadcn/ui, in
Duke's brand type (EB Garamond, Open Sans) and blues. Mobile-first, works great on desktop.

## How data flows

This app is a frontend over the direct NetNutrition pipeline in the repo root.
The scheduled refresh uses HTTP requests and HTML-fragment parsing; it does not
open a browser or click through the site.

| Data | Source | Freshness |
|------|--------|-----------|
| Halal menus | `outputs/halal_menus.txt`, fetched at runtime from `raw.githubusercontent.com` | cron-job.org dispatches GitHub Actions three times daily; pages revalidate every 30 min (ISR) |
| Events | DukeGroups ICS feed, fetched at runtime | Pages revalidate every 30 min (ISR) |
| Nutrition facts | `data/nutrition.json`, bundled at build | Static snapshot from `outputs/restaurants/*.json` |
| Prayer times | AlAdhan API (`calendarByAddress`, ISNA method, Shafi Asr) for 2080 Duke University Road | Cached 12h |

## Prayer times

- The home page shows today's five prayer times (plus sunrise) with the next athan
  highlighted. Calculation: ISNA method with Shafi Asr (`method=2&school=0`).
- `/prayers.ics` is a public calendar feed: a 5-minute event at each athan for the
  current and next month. Subscribe via `webcal://dukeislam.org/prayers.ics` (the
  "Add to calendar" button on the home page) and it auto-refreshes — the feed
  regenerates every 12 hours and calendar apps re-poll it periodically
  (`X-PUBLISHED-TTL: PT12H`).

Because menus and events are fetched at runtime with ISR, the site stays fresh
**without** needing a redeploy when the scraper commits new data.

### Refreshing nutrition data

After refreshing the direct catalog from the repo root, regenerate the bundled
snapshot and commit it:

```bash
./refresh_catalog.sh
```

## Local development

```bash
npm install
npm run dev
```

Menus are often empty over breaks, and some live feeds may not load from a
laptop, so `npm run dev` falls back to real past data from this repo: the
Dec 14, 2026 halal menu (`data/dev/sample-halal-menus.txt`) and real Muslim Life
events moved to the coming weeks (`data/dev/sample-events.json`). A yellow
"Local preview" note shows whenever sample data is on screen.

- `SAMPLE_DATA=1 npm run dev` always uses the samples, even when live data loads.
- `SAMPLE_DATA=0 npm run dev` never uses them.
- Production builds never use them (unless `SAMPLE_DATA=1` is set on purpose).

## Deploying to Vercel

1. Import `Naimy441/Naimy441.github.io` in Vercel (Add New → Project).
2. Set **Root Directory** to `dukeislam`. Framework preset: Next.js. No env vars needed.
3. Add the `dukeislam.org` domain under Project → Settings → Domains and point your
   DNS at Vercel (A record `76.76.21.21` or the CNAME Vercel shows you).

Vercel then auto-deploys on every push to `main`.

### GitHub Actions refresh

The workflow is dispatched by cron-job.org three times daily. It runs the direct
NetNutrition client, commits the derived menu/PDF/nutrition artifacts, and keeps
GitHub Pages serving `docs/` as before.

Those bot commits will also trigger Vercel deploys. That's harmless, but unnecessary
(data is fetched at runtime). To skip them, in Vercel go to Project → Settings → Git →
**Ignored Build Step** and choose "Only build Production if there are changes to the
Root Directory" — scrape commits never touch `dukeislam/`, so they won't rebuild.
