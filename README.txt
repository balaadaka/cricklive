CRICKLIVE — REAL CRICKET API INTEGRATION
========================================

WHAT THIS PACKAGE DOES
- Keeps the existing CrickLive Firebase Hosting website.
- Adds a Cloudflare Worker backend that protects your RapidAPI key.
- Reads live, upcoming and recent matches from Cricbuzz Cricket on RapidAPI.
- Converts provider match records into the website's { matches, standings } format.
- Caches API responses for 60 seconds to reduce RapidAPI usage.
- Provides a separate series-specific points-table endpoint.

IMPORTANT: THIS IS NOT YET CONNECTED TO YOUR ACCOUNTS
You must create your own RapidAPI and Cloudflare accounts, add your own API key
as a Worker secret, and deploy both the Worker and Firebase Hosting site.
No secret or account credentials are included in this ZIP.

PART A — RAPIDAPI KEY
1. Create/sign in to https://rapidapi.com/
2. Open https://rapidapi.com/cricketapilive/api/cricbuzz-cricket/details
3. Subscribe to the Basic ($0) plan if it is still available to your account.
4. Check the exact monthly request quota and usage terms shown in your dashboard.
5. Copy your X-RapidAPI-Key. Never paste it into public/index.html or GitHub.

The documented endpoints used are:
  GET /matches/v1/live
  GET /matches/v1/upcoming
  GET /matches/v1/recent
  GET /stats/v1/series/{seriesId}/points-table

The RapidAPI provider is a third-party listing. It is not an official Cricbuzz
API. Confirm data redistribution/commercial-use rights before public monetization.

PART B — DEPLOY THE SECURE API BACKEND (CLOUDFLARE WORKERS FREE TIER)
Cloudflare Worker is used for the backend so you can keep Firebase Hosting on
its no-cost Spark plan without deploying Firebase Cloud Functions.

1. Install Node.js LTS on your computer: https://nodejs.org/
2. Open a terminal in this project's cloudflare-worker folder.
3. Run:
     npm install
     npx wrangler login
4. Add your RapidAPI key as a secret (terminal prompts for the value):
     npx wrangler secret put RAPIDAPI_KEY
5. Deploy:
     npx wrangler deploy
6. Copy the Worker URL printed by Wrangler, for example:
     https://cricklive-api.<your-account>.workers.dev
7. Test these URLs in a browser:
     https://YOUR-WORKER-URL/api/health
     https://YOUR-WORKER-URL/api/matches

Expected health response includes {"ok":true}.
The matches endpoint returns {"matches": [...], "standings": [], ...}.
If it returns 429, your RapidAPI request quota/rate limit was reached. If it
returns 502, check your RapidAPI subscription/key and inspect provider status.

PART C — CONNECT THE WEBSITE
1. Deploy this project's Firebase Hosting site (Part D).
2. Open the hosted CrickLive website.
3. Expand "Connect a cricket data API".
4. Paste:
     https://YOUR-WORKER-URL/api/matches
5. Click "Save & load".
6. The demo matches should be replaced by provider matches if the API responds.

PART D — FIREBASE HOSTING
1. Install Firebase CLI:
     npm install -g firebase-tools
2. Sign in:
     firebase login
3. Create a Firebase project at https://console.firebase.google.com
4. Edit .firebaserc and replace YOUR-FIREBASE-PROJECT-ID with your real ID.
5. From this project folder run:
     firebase deploy --only hosting
6. Open the URL printed by Firebase.

POINTS TABLES
A global points table does not exist: points tables belong to a particular
series/tournament. The Worker exposes:
  GET https://YOUR-WORKER-URL/api/standings?seriesId=SERIES_ID
The seriesId comes from match data or the provider's series endpoints. The
current dashboard can show standings once the API response includes a
standings array; the basic /api/matches request intentionally leaves it empty
unless you append ?seriesId=SERIES_ID to the configured URL.

COVERAGE NOTES
The provider's live/recent/upcoming endpoints return the matches surfaced by
that provider. The listing documents international, league, domestic and
women's series categories. Actual coverage depends on the provider's feed and
RapidAPI plan. This integration does not promise every match worldwide.

COST / SAFETY
- RapidAPI Basic is advertised at $0 on the listing, but check your current
  quota, rate limits, terms and account-specific plan before use.
- Cloudflare Workers has a free tier subject to its current limits.
- Firebase Hosting is available on Spark within its quotas.
- This design does NOT use Firebase Cloud Functions, because deploying those
  requires Firebase Blaze billing. See Firebase documentation.
- The Worker caches each API URL for 60 seconds. Avoid repeated manual refreshes.
- Public CORS is enabled because this is a public scoreboard. The RapidAPI key
  remains server-side as a Worker secret.
- Do not assume personal/hobby access includes commercial redistribution rights.

TROUBLESHOOTING
401/403: check RapidAPI key and subscription.
429: quota or rate limit reached; wait for reset and reduce requests.
502: provider returned an error or its response changed; inspect Worker logs.
No matches: provider may have no current live/upcoming/recent match records.
Standings empty: supply a valid seriesId with a points table available.
