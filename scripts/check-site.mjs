// Holds a served site against `site/` as it was put together here:
//
//   npm run check                          # the real one
//   npm run check http://localhost:8788/   # a trial, see the README
//
// Every file there and as large as here, a missing file a 404, films in parts,
// the headers, and for each game its link on the hub and its share picture.
// It doesn't play: that is what the ports' own checks are for. Give a new
// upload a minute; in its first seconds a new file can still be a 404.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const SITE = join(dirname(dirname(fileURLToPath(import.meta.url))), "site");
const base = process.argv[2] ?? "https://redcat.robertspier.nl/";
let failed = 0;
const step = (ok, text) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${text}`);
  if (!ok) failed++;
};
const plain = { headers: { "Accept-Encoding": "identity" }, redirect: "manual" };

const all = readdirSync(SITE, { recursive: true })
  .map((f) => join(SITE, f))
  .filter((f) => statSync(f).isFile() && !f.endsWith(".DS_Store"));
// Pages keeps these to itself, and serves a page under its folder's name.
const kept = new Set(["_headers", "_routes.json", "_worker.js", "404.html"]);
const paths = all.map((f) => relative(SITE, f)).filter((f) => !kept.has(f));

const wrong = [];
const queue = [...paths];
await Promise.all(Array.from({ length: 48 }, async () => {
  for (let f = queue.pop(); f; f = queue.pop()) {
    const url = base + f.replace(/(^|\/)index\.html$/, "$1").split("/").map(encodeURIComponent).join("/");
    const want = statSync(join(SITE, f)).size;
    let got = "nothing";
    for (let tries = 0; tries < 3 && got !== want; tries++) {
      const r = await fetch(url, { method: "HEAD", ...plain }).catch(() => null);
      if (!r) continue;
      got = r.ok ? Number(r.headers.get("content-length") ?? -1) : r.status;
      // a text is sent packed, and then without its length
      if (got === -1) got = await fetch(url, plain).then((g) => g.arrayBuffer()).then((b) => b.byteLength, () => "nothing");
    }
    if (got !== want) wrong.push(`${f}: ${got} for ${want}`);
  }
}));
step(!wrong.length, `${paths.length} files, each as large as here${wrong.length ? `; not ${wrong.length}: ${wrong.slice(0, 5).join(", ")}` : ""}`);

const hub = await (await fetch(base)).text();
const script = /assets\/[^"]+\.js/.exec(hub)?.[0];
const links = await (await fetch(base + script)).text();
const slugs = readdirSync(SITE, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== "assets").map((d) => d.name);
const rules = readFileSync(join(SITE, "_headers"), "utf8").split("\n").filter((l) => l.startsWith("/"));
const { include } = JSON.parse(readFileSync(join(SITE, "_routes.json"), "utf8"));
await Promise.all(slugs.map(async (slug) => {
  const bad = [];
  const page = await fetch(`${base}${slug}/`);
  const html = await page.text();
  if (!page.ok || page.headers.get("x-frame-options") !== "DENY") bad.push(`the page: ${page.status}, ${page.headers.get("x-frame-options")}`);
  if (/noindex/.test(html)) bad.push("search engines are told to stay away");
  if (!links.includes(`/${slug}/`)) bad.push("no link on the hub");
  const own = /og:url" content="([^"]+)"/.exec(html)?.[1];
  if (own !== `https://redcat.robertspier.nl/${slug}/`) bad.push(`og:url ${own}`);
  const card = /og:image" content="([^"]+)"/.exec(html)?.[1];
  const picture = card && await fetch(base + new URL(card).pathname.slice(1), { method: "HEAD" });
  if (!picture?.ok || !/image\/jpeg/.test(picture.headers.get("content-type") ?? "")) bad.push(`share picture ${card}`);
  const none = await fetch(`${base}${slug}/data/none.webp`);
  if (none.status !== 404) bad.push(`a missing file is a ${none.status}`);
  const code = /assets\/[^"]+\.js/.exec(html)?.[0];
  const age = async (f) => (await fetch(base + f, { method: "HEAD" })).headers.get("cache-control") ?? "";
  if (!/31536000/.test(await age(`${slug}/${code}`))) bad.push("its script isn't kept a year");
  const mine = paths.filter((f) => f.startsWith(`${slug}/data/`));
  // the first file under a rule for this game's data (Komeet has them for its sound and texts only)
  const rule = rules.find((r) => r.startsWith(`/${slug}/data/`))?.slice(1, -1);
  const lasting = mine.find((f) => rule && f.startsWith(rule));
  if (!lasting || !/604800|86400/.test(await age(lasting))) bad.push(`${lasting ?? "its data"} isn't kept`);
  for (const route of include.filter((r) => r.startsWith(`/${slug}/`))) {
    const film = mine.find((f) => `/${f}`.startsWith(route.slice(0, -1)));
    const part = film && await fetch(base + film, { headers: { Range: "bytes=1000-1999" } });
    if (part?.status !== 206 || (await part.arrayBuffer()).byteLength !== 1000) bad.push(`no part of ${film ?? route}`);
  }
  step(!bad.length, `${slug}${bad.length ? `: ${bad.join("; ")}` : ""}`);
}));
process.exit(failed ? 1 : 0);
