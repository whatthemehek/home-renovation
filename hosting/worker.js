const encoder = new TextEncoder();

export default {
  async fetch(request, env) {
    const authorization = request.headers.get("Authorization") || "";
    let allowed = false;
    if (authorization.startsWith("Basic ") && env.LOGIN_DIGESTS) {
      const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(authorization)));
      for (const expected of JSON.parse(env.LOGIN_DIGESTS)) {
        const bytes = Uint8Array.from(atob(expected), char => char.charCodeAt(0));
        if (crypto.subtle.timingSafeEqual(digest, bytes)) allowed = true;
      }
    }
    if (!allowed) {
      return new Response("Sign in to view Niche House.", {
        status: 401,
        headers: {
          "WWW-Authenticate": 'Basic realm="Niche House", charset="UTF-8"',
          "Cache-Control": "private, no-store",
        },
      });
    }
    const assetRequest = new Request(request);
    assetRequest.headers.delete("Authorization");
    const asset = await env.ASSETS.fetch(assetRequest);
    const response = new Response(asset.body, asset);
    response.headers.set("Cache-Control", "private, no-cache");
    response.headers.set("Vary", "Authorization");
    response.headers.set("X-Content-Type-Options", "nosniff");
    return response;
  },
};
