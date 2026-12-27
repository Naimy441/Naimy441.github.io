# dukeislam.org

Modern web app for DukeIslam — every halal food option on Duke's campus plus a live
calendar of Muslim Life events. Built with Next.js, Tailwind CSS v4 and Motion. Mobile-first, works great on desktop.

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

- Today (`/`) draws the sun's real path over Duke (`lib/sun.ts`) with each prayer on it.
  `/prayers` has every day of the month, Jumu'ah, qibla and the calendar feed.
- Calculation: ISNA method (`method=2`). Asr is standard by default; visitors can switch
  to Hanafi, which is remembered in their browser. The calendar feed always uses standard.
- `/prayers.ics` is a public calendar feed: a 5-minute event at each athan for the
  current and next month. Subscribe via `webcal://dukeislam.org/prayers.ics` (the
  "Add to calendar" button on `/prayers`) and it auto-refreshes — the feed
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

To work against a saved menu instead of the live one, set `HALAL_MENU_URL` to any URL
serving a file in the `halal_menus.txt` format (useful over breaks, when little is open).

`public/maplibre-gl-worker.mjs` is a copy of the file in `node_modules/maplibre-gl/dist`.
Copy it again whenever `maplibre-gl` is upgraded, or the map stays blank.

## Campus map

The map is drawn from OpenStreetMap, not from someone else's tiles. When campus changes, run
`node scripts/build-campus-map.mjs`; it rewrites `public/map/` and `data/campus-places.json`.
West Campus is turned so the Chapel is up (`WEST_BEARING` in `lib/map-view.ts`; the home card's copy is
`TURN` in the script). Restaurants come from `src/duke_maps_client.py`, which writes
`data/campus-dining-venues.json`; keep the two the same. Colors live in `lib/map-style.ts`, prayer spaces and Google Maps listings in `lib/places.ts`.

The 12:30 Jumu'ah at the Center for Muslim Life isn't on DukeGroups, so `lib/events.ts` adds it
during the terms in `lib/terms.ts`. **Add the new dates there each year** or it stops showing.

## Pages

| Route | What it does |
|-------|--------------|
| `/` | Next prayer and sun path, what's open now, what's coming up |
| `/prayers` | Month table, Jumu'ah, qibla compass, Asr choice, calendar feed |
| `/food` | Halal dishes by spot, search, filters, saved dishes, nutrition |
| `/food/map` | Our own campus map: halal food, prayer spaces, walking directions |
| `/events` | Weekly events and the month calendar |

"Now", "open" and "today" are worked out in the browser, because pages are cached for up to
30 minutes. Themes (auto, follow the sun, light, dark) and saved dishes stay in the browser.
`public/sw.js` keeps the last copy of each page for offline use, in production only.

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
