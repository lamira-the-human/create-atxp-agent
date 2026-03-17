/**
 * {{PROJECT_NAME}} — ATXP-powered Cloudflare Worker agent
 *
 * Deploy: npx wrangler deploy
 * Set secret: npx wrangler secret put ATXP_CONNECTION
 *
 * Docs: https://docs.atxp.ai
 */

async function callAtxpTool(tool, params, connection) {
  const res = await fetch('https://api.atxp.ai/v1/tool', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${connection}`,
    },
    body: JSON.stringify({ tool, params }),
  });
  if (!res.ok) throw new Error(`ATXP error: ${res.status}`);
  return res.json();
}

export default {
  async fetch(request, env) {
    if (!env.ATXP_CONNECTION) {
      return new Response('ATXP_CONNECTION secret not set. Run: npx wrangler secret put ATXP_CONNECTION', {
        status: 500,
      });
    }

    const url = new URL(request.url);

    // POST /search?q=query
    if (url.pathname === '/search' && request.method === 'GET') {
      const query = url.searchParams.get('q');
      if (!query) return new Response('Missing ?q= parameter', { status: 400 });

      const result = await callAtxpTool('web_search', { query }, env.ATXP_CONNECTION);
      return Response.json(result);
    }

    // Health check
    if (url.pathname === '/health') {
      return new Response('ok');
    }

    return new Response(
      `{{PROJECT_NAME}} agent is running.\n\nEndpoints:\n  GET /search?q=<query>\n  GET /health`,
    );
  },
};
