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

    // Static assets (favicon.ico, og-image.png, etc.) — served from public/
    // via the [assets] binding declared in wrangler.toml.
    if (path.match(/\.(png|ico|svg|jpg|jpeg|webp|gif|woff2?)$/i)) {
      return env.ASSETS.fetch(request);
    }

    // Robots
    if (path === '/robots.txt') {
      return new Response(renderRobots(), {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    // Health check (for Worker status)
    if (path === '/api/health') {
      return Response.json({ status: 'ok', role: 'page-renderer', backend: 'https://api.clipscriber.com' });
    }

    // Known page routes
    if (PAGES[path]) {
      return new Response(renderPage(path), {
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
