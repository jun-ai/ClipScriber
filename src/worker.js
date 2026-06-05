import { PAGES } from './pages.js';
import { renderPage, renderSitemap, renderRobots } from './render.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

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

    // Page routes — everything else is a page
    return new Response(renderPage(path), {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  },
};
