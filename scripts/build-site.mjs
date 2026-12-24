// Combines the hub and the twelve live games into one folder, `site/`, for
// Cloudflare Pages:
//
//   npm run site
//
// It only copies builds that already exist. The games' data is generated from
// the original discs and lives on one machine, so this can't run in CI.
import { cpSync, existsSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const HUB = dirname(dirname(fileURLToPath(import.meta.url)));
const PORTS = dirname(HUB);
const SITE = join(HUB, "site");

// `media` is what the page plays through <video> or <audio>, and so needs the
// range requests of cloudflare/_worker.js. Sounds that go through WebAudio are
// fetched whole and don't.
const GAMES = [
  { slug: "de-spannende-stedentocht", repo: "RedCatSpannendeStedentocht", media: ["data/video/*"] },
  { slug: "de-razende-rekenrace", repo: "RedCatRazendeRekenrace", media: ["data/films/*", "data/audio/*"] },
  { slug: "de-woeste-woordenbrij", repo: "RedCatWoesteWoordenbrij", media: ["data/films/*"] },
  { slug: "het-levende-kleurboek", repo: "RedCatLevendeKleurboek", media: ["data/films/*"] },
  { slug: "de-toffe-tijdreis", repo: "RedCatToffeTijdreis", media: ["data/films/*"] },
  { slug: "het-machtige-monumenten-mysterie", repo: "RedCatMachtigeMonumentenMysterie", media: ["data/films/*"] },
  { slug: "de-europese-stedentocht", repo: "RedCatEuropeseStedentocht", media: ["data/films/*"] },
  { slug: "de-brutale-bankroof", repo: "RedCatBrutaleBankroof", media: ["data/films/*"] },
  { slug: "de-duistere-dierendiefstal", repo: "RedCatDuistereDierendiefstal", media: ["data/films/*"] },
  { slug: "de-snelle-sommenrace", repo: "RedCatSnelleSommenrace", media: ["data/films/*"] },
  { slug: "de-reusachtige-letterraket", repo: "RedCatReusachtigeLetterraket", media: ["data/films/*"] },
  { slug: "de-knallende-komeet", repo: "RedCatKnallendeKomeet", media: ["data/audio/*"] },
];

const MAX_FILE = 25 * 1024 * 1024; // Pages' limit per file
const MAX_FILES = 20_000; // Pages' limit per site, free plan

const files = (dir) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name !== ".DS_Store")
    .map((e) => join(e.parentPath, e.name));

function fail(message) {
  console.error(`REFUSING TO BUILD: ${message}`);
  process.exit(1);
}

/** A build that is missing, or older than its source, must not go online. */
function checkBuild(name, root, dist, sources) {
  const page = join(dist, "index.html");
  if (!existsSync(page)) fail(`${name} has no build; run \`npm run build\` in ${root}`);
  const built = statSync(page).mtimeMs;
  for (const source of sources.map((s) => join(root, s)).filter(existsSync)) {
    const list = statSync(source).isDirectory() ? files(source) : [source];
    const newer = list.find((f) => statSync(f).mtimeMs > built);
    if (newer) fail(`${relative(PORTS, newer)} is newer than the build; run \`npm run build\` in ${root}`);
  }
}

checkBuild("the hub", HUB, join(HUB, "dist"), ["src", "public", "index.html"]);
for (const { repo } of GAMES) {
  const web = join(PORTS, repo, "web");
  if (!existsSync(join(web, "public/data"))) fail(`${repo}/web/public/data is missing`);
  checkBuild(repo, web, join(web, "dist"), ["src", "public", "index.html"]);
}

rmSync(SITE, { recursive: true, force: true });
const copy = (from, to) =>
  cpSync(from, to, { recursive: true, filter: (f) => !f.endsWith(".DS_Store") });
copy(join(HUB, "dist"), SITE);
for (const { slug, repo } of GAMES) copy(join(PORTS, repo, "web/dist"), join(SITE, slug));
copy(join(HUB, "cloudflare"), SITE);

writeFileSync(
  join(SITE, "_routes.json"),
  JSON.stringify(
    { version: 1, include: GAMES.flatMap((g) => g.media.map((m) => `/${g.slug}/${m}`)), exclude: [] },
    null,
    2,
  ) + "\n",
);

// The cache rules. No two may set Cache-Control for
// one file: Pages would join the values with a comma.
const cache = (path, seconds, more = "") =>
  `${path}\n  Cache-Control: public, max-age=${seconds}${more}\n`;
const YEAR = [31536000, ", immutable"]; // Vite fingerprints everything in assets/
const WEEK = [604800];
const DAY = [86400];
writeFileSync(
  join(SITE, "_headers"),
  [
    "/*\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n" +
      "  Referrer-Policy: strict-origin-when-cross-origin\n",
    // Search engines should only find the real address.
    "https://:project.pages.dev/*\n  X-Robots-Tag: noindex\n",
    cache("/assets/*", ...YEAR),
    ...GAMES.flatMap(({ slug }) => [
      cache(`/${slug}/assets/*`, ...YEAR),
      ...(slug === "de-knallende-komeet"
        ? [cache(`/${slug}/data/audio/*`, ...WEEK), cache(`/${slug}/data/vtt/*`, ...DAY)]
        : [cache(`/${slug}/data/*`, ...WEEK)]),
    ]),
  ].join("\n"),
);

const all = files(SITE);
const big = all.filter((f) => statSync(f).size > MAX_FILE);
if (big.length) fail(`over 25 MiB: ${big.map((f) => relative(SITE, f)).join(", ")}`);
if (all.length > MAX_FILES) fail(`${all.length} files; Pages takes ${MAX_FILES}`);
const mb = all.reduce((sum, f) => sum + statSync(f).size, 0) / 1024 / 1024;
console.log(`site/ is ready: ${GAMES.length} games, ${all.length} files, ${mb.toFixed(0)} MB`);
