# redcat-hub

The front door of the RedCat browser-port project: one page listing the twelve
Davilex RedCat titles (1996–2000), linking to the ports. Each
port lives in its own repo; this one publishes them all together with the hub.

All twelve are live: **De Razende Rekenrace**, **De Spannende Stedentocht**,
**De Woeste Woordenbrij**, **Het Levende Kleurboek**, **De Toffe Tijdreis**,
**Het Machtige Monumenten Mysterie**, **De Europese Stedentocht**,
**De Brutale Bankroof**, **De Duistere Dierendiefstal**, **De Snelle Sommenrace**,
**De Reusachtige Letterraket** and **De Knallende Komeet**.

This is also the **public issue tracker for all the ports** — the port repos
themselves stay private (they hold the reverse-engineering work), so bugs,
fidelity reports ("anders dan het origineel") and ideas all land here, via
the issue forms under `.github/ISSUE_TEMPLATE/`.

## Stack

Vite + React + TypeScript. The title list is a single data array in
[`src/App.tsx`](src/App.tsx) — bringing a port online is filling in its `url`.
Baloo 2 is self-hosted via `@fontsource`; the favicon is RedCat's ship from
the game's own sprites, shared with the Stedentocht port.

## Develop

```bash
npm install
npm run dev
```

## Deploy

One Cloudflare Pages project, `redcat-hub`, holds the hub and every live game as
a folder:

```bash
npm run build   # the hub
npm run site    # hub + games into site/
npx wrangler pages deploy site --project-name redcat-hub --branch main
npm run check   # a minute later: every file, the headers, the links
```

`npm run site` copies each game's own `web/dist`, so build a changed game in its
repo first; it stops if a build is missing or older than its source. A new game
is one line in [`scripts/build-site.mjs`](scripts/build-site.mjs), its `url` and
the count in `src/App.tsx`, the description and structured data in `index.html`,
its `og-<slug>.jpg` in `public/`, the dropdowns in `.github/ISSUE_TEMPLATE/` and
the list above.

Try a new game here first, from another folder (it leaves a `.wrangler/` where it
stands): `npx wrangler pages dev <this folder>/site --port 8788`, and then
`npm run check http://localhost:8788/` and the game's own browser checks. A
missing file is a 404 there, where Vite answers with the page. One thing it
doesn't show: a Mac takes `Naam.webp` for `naam.webp`, and Cloudflare doesn't.

An upload is always the whole site, every game as it is built on this machine at
that moment. A push publishes nothing: the project isn't connected to Git. To go
back, pick an earlier deployment in Cloudflare's dashboard.

This has to run on a machine that has the game data. That is generated from the
original discs and never committed, so CI can't build it.

[`cloudflare/_worker.js`](cloudflare/_worker.js) answers range requests, which
Pages doesn't. Without it, films and CD tracks can't be skipped through and
iPhones may not play them.

All game content © Davilex. This project is a technical reconstruction for
preservation's sake.
