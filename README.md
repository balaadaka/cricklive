# CrickLive

A lightweight cricket scoreboard frontend with a server-side integration for a third-party cricket data provider. The source is a development prototype; it has not been deployed or verified against a live account.

## Features

- Static scoreboard and demo data in `public/index.html`
- Cloudflare Worker proxy that keeps a RapidAPI key server-side
- Live, upcoming and recent match endpoints
- Series-specific standings endpoint and response caching
- Firebase Hosting configuration

## Run locally

Open `public/index.html` in a modern browser to inspect the demo dashboard.

For the optional live integration, install Node.js, obtain your own provider key and run the commands in the [setup guide](README.txt). Configure the key with `wrangler secret put RAPIDAPI_KEY`; never commit a key to Git or add it to the browser source.

The Firebase project ID in `.firebaserc` is a placeholder. Replace it only in your local development copy before deploying. Review current API quotas, pricing, provider terms, and redistribution rights before deployment.

## Status

This is an early-stage project. No user or adoption metrics have been established.

## Contributing

Issues and improvements to accessibility, error handling, API-provider adapters, documentation and tests are useful contributions.

The repository owner should choose an appropriate license before accepting external contributions or distributing the project as open source.
