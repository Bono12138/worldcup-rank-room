# Tournament Rank Room

> A privacy-first React reference implementation for a tournament prediction leaderboard.

[![CI](https://github.com/Bono12138/worldcup-rank-room/actions/workflows/ci.yml/badge.svg)](https://github.com/Bono12138/worldcup-rank-room/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Tournament Rank Room is a polished, read-only dashboard for showing an event leaderboard, momentum changes, team comparisons, open fixtures, AI-quality recognition, and shareable recap cards. It is intended as a learning reference for activity dashboards and lightweight internal data products.

The checked-in site runs entirely on fictional demo data. It contains no original participant data, organization names, internal URLs, credentials, cookies, APIs, or deployment configuration.

## What it demonstrates

- A responsive React + TypeScript information architecture for leaderboard products.
- A public-data manifest and browser-side forbidden-field guard.
- Leaderboard, momentum, team, fixture, and AI-recognition views.
- Canvas-generated share cards with deterministic PNG download and link-copy fallback.
- A feedback flow designed for GitHub Issues, plus a deliberate author-contact surface.
- Privacy boundaries that separate example data from author-approved contact information.

## Run locally

```bash
npm ci
npm run validate
npm run dev
```

Then open the local Vite URL shown in the terminal. `npm run validate` runs TypeScript checks, unit tests, and a production build.

## Data model and privacy

`public/data/manifest.json` is the browser entry point. For this open-source edition, its datasets intentionally point to one compact `demo.json` fixture so every visible value is easy to audit as fictional. A production implementation can keep the same manifest contract while emitting separate cacheable JSON datasets.

Before adapting this project with real data:

1. Publish only display-safe names and aggregated team labels.
2. Keep source mappings, employee identifiers, raw responses, tokens, and run logs out of Git and out of the browser.
3. Review every field in the generated JSON, not only the UI.
4. Preserve the client-side forbidden-field guard in `src/data/client.ts` and add your own organization-specific checks.

See [SECURITY.md](SECURITY.md) for the contribution boundary.

## Project structure

```text
src/
  App.tsx                 # Product UI and interaction flow
  data/client.ts          # Manifest-based public data loader and safety guard
  lib/dashboardView.ts    # Presentation calculations and typed view models
  share/                  # Canvas rendering and share-card models
public/data/              # Fictional, reviewable demo fixture
.github/                  # CI and issue templates
```

## Author and contact

Built and maintained by **Bono Ackerman** ([`@Bono12138`](https://github.com/Bono12138)). I enjoy turning AI, data, and workflow ideas into practical products that people can actually use and learn from.

- Questions, ideas, and collaboration: [open a GitHub Issue](https://github.com/Bono12138/worldcup-rank-room/issues/new/choose).
- Prefer WeChat? Scan the author-provided QR code below. It is intentionally shown only as a contact option and is never part of the demo data or share cards.

<p align="center">
  <img src="./public/assets/bono-wechat-qr.png" width="180" alt="Bono Ackerman personal WeChat QR code" />
</p>

## License

Released under the [MIT License](LICENSE). If this project helps you, a star, issue, or short note about what you built with it is always appreciated.
