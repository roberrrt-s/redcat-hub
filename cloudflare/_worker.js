// Range requests for the films and the CD tracks.
//
// Cloudflare Pages answers `Range: bytes=…` with the whole file and a 200. A
// browser then can't skip through a film or a track, and iPhones may refuse to
// play it at all. This cuts the requested piece out of the file instead.
//
// Only the paths in `_routes.json` come through here; every other file is
// served by Pages directly and doesn't count towards the daily request limit.
// Pages files are at most 25 MiB, so holding one in memory is fine.
export default {
  async fetch(request, env) {
    const asset = await env.ASSETS.fetch(request);
    if (request.method !== "GET" || asset.status !== 200) return asset;

    const headers = new Headers(asset.headers);
    headers.set("Accept-Ranges", "bytes");

    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("Range") ?? "");
    const ifRange = request.headers.get("If-Range");
    const stale = ifRange !== null && ifRange !== headers.get("ETag");
    if (!range || range[0] === "bytes=-" || stale) {
      return new Response(asset.body, { status: 200, headers });
    }

    const file = await asset.arrayBuffer();
    const size = file.byteLength;
    const [, from, to] = range;
    // "bytes=-500" means the last 500 bytes, not the first.
    const start = from === "" ? Math.max(0, size - Number(to)) : Number(from);
    const end = from === "" || to === "" ? size - 1 : Math.min(Number(to), size - 1);
    if (start > end) {
      headers.set("Content-Range", `bytes */${size}`);
      headers.delete("Content-Length");
      return new Response(null, { status: 416, headers });
    }

    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    headers.set("Content-Length", String(end - start + 1));
    return new Response(file.slice(start, end + 1), { status: 206, headers });
  },
};
