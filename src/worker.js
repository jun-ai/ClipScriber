import { PAGES } from './pages.js';
import { renderPage, renderSitemap, renderRobots, renderNotFound } from './render.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Canonical redirect: HTTP→HTTPS + www→non-www (P0 SEO defense in depth)
    // CF edge normally handles this, but worker.js is the safety net if CF config breaks.
    const CANONICAL = 'https://clipscriber.com';
    if (url.protocol === 'http:' || url.hostname === 'www.clipscriber.com') {
      return Response.redirect(CANONICAL + path + url.search, 301);
    }

    // CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    }

    // Sitemap
    if (path === '/sitemap.xml') {
      return new Response(renderSitemap(), {
        headers: { 'Content-Type': 'application/xml; charset=utf-8' },
      });
    }

    // Robots (MUST come before the static-asset catch-all — the .txt regex
    // below would otherwise route /robots.txt to env.ASSETS.fetch() → 404,
    // because the file isn't in public/. Bug fixed 2026-06-15 after GSC
    // flagged "page redirects automatically" coverage issues.)
    if (path === '/robots.txt') {
      return new Response(renderRobots(), {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    // Static assets (favicon.ico, og-image.png, INDEXNOW key .txt, etc.) —
    // served from public/ via the [assets] binding declared in wrangler.toml.
    if (path.match(/\.(png|ico|svg|jpg|jpeg|webp|gif|woff2?|txt)$/i)) {
      return env.ASSETS.fetch(request);
    }

    // Health check (for Worker status)
    if (path === '/api/health') {
      return Response.json({ status: 'ok', role: 'page-renderer', backend: 'https://api.clipscriber.com' });
    }

    // IndexNow submit — POST /api/indexnow with optional {urls: [...]}
    // Indexes changed URLs in Bing/Yandex/DuckDuckGo within minutes.
    if (path === '/api/indexnow' && request.method === 'POST') {
      return handleIndexNow(request, env);
    }

    // Known page routes (with trailing-slash normalization)
    // Pages are registered without trailing slashes; if a user or crawler
    // requests `/blog/foo/`, strip the trailing slash before lookup so both
    // variants resolve. Root `/` is preserved as-is.
    const normalizedPath = (path.length > 1 && path.endsWith('/')) ? path.slice(0, -1) : path;
    if (PAGES[normalizedPath]) {
      return new Response(renderPage(normalizedPath, env), {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }

    // Unknown path — real 404 (not a soft 404 returning 200 + homepage).
    // Google will deindex these automatically because (1) status is 404,
    // (2) the page sets noindex, (3) sitemap doesn't list them.
    return new Response(renderNotFound(path), {
      status: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  },
};

// IndexNow handler — POST /api/indexnow { urls: [...] } | { sitemap: true }
// Pushes URLs to api.indexnow.org for instant indexing in Bing/Yandex/DuckDuckGo.
// Key file is served from /<KEY>.txt via the public/ assets directory.
async function handleIndexNow(request, env) {
  const key = env.INDEXNOW_KEY;
  if (!key) {
    return Response.json({ error: 'INDEXNOW_KEY not configured' }, { status: 500 });
  }
  const host = 'clipscriber.com';
  const keyLocation = `https://${host}/${key}.txt`;

  let urls;
  try {
    const body = await request.json();
    if (body.sitemap) {
      // Build URL list from PAGES keys (same source as renderSitemap).
      // Avoids self-fetch timeout (522) when Worker calls its own domain.
      const paths = Object.keys(PAGES);
      urls = paths.map(p => `https://${host}${p === '/' ? '/' : p}`);
    } else if (Array.isArray(body.urls)) {
      urls = body.urls;
    } else if (typeof body.url === 'string') {
      urls = [body.url];
    }
  } catch (e) {
    return Response.json({ error: 'Invalid JSON body. Use { urls: [...] } or { url: "..." } or { sitemap: true }', detail: String(e) }, { status: 400 });
  }

  if (!urls || urls.length === 0) {
    return Response.json({ error: 'No URLs to submit' }, { status: 400 });
  }

  // IndexNow limits each request to 10,000 URLs. Chunk if needed.
  const CHUNK = 10000;
  const results = [];
  for (let i = 0; i < urls.length; i += CHUNK) {
    const batch = urls.slice(i, i + CHUNK);
    const payload = { host, key, keyLocation, urlList: batch };
    const r = await fetch('https://api.indexnow.org/IndexNow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    results.push({ batch: batch.length, status: r.status, ok: r.ok });
  }

  return Response.json({ submitted: urls.length, results });
}
