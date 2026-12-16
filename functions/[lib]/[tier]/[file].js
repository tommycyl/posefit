// Same-origin fallback for medium/high-res reference WebP images (/c/m/*.webp, /p/i/*.webp, etc.).
// Static files in dist/ (such as local custom-poses/) are tried first via ctx.next();
// missing paths are fetched from upstream with edge caching so dist/ stays tiny for Pages.

const LIBS = new Set(['p', 'c', 'a', 'r', 'e', 'y', 's', 'l', 't', 'f']);
const TIERS = new Set(['m', 'i']);
const FILE_RE = /^[\w.%-]+\.webp$/;
const UPSTREAM = 'https://posewear.pages.dev';

export async function onRequest(ctx) {
  const { request, params } = ctx;
  if (request.method !== 'GET' && request.method !== 'HEAD') return ctx.next();

  const lib = String(params.lib || '');
  const tier = String(params.tier || '');
  const file = String(params.file || '');
  if (!LIBS.has(lib) || !TIERS.has(tier) || !FILE_RE.test(file)) return ctx.next();

  const local = await ctx.next();
  if (local.status !== 404) return local;

  const target = `${UPSTREAM}/${lib}/${tier}/${file}`;
  try {
    const res = await fetch(target, {
      method: request.method,
      cf: { cacheEverything: true, cacheTtl: 31536000 },
    });
    if (!res.ok) return local;

    const ct = res.headers.get('content-type') || 'image/webp';
    const headers = new Headers();
    headers.set('content-type', ct);
    headers.set('cache-control', 'public, max-age=31536000, immutable');
    headers.set('x-content-type-options', 'nosniff');
    return new Response(request.method === 'HEAD' ? null : res.body, {
      status: res.status,
      headers,
    });
  } catch {
    return local;
  }
}
