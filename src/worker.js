import { parseModuleInfo, parseProfiles, parseRoom, LDM_BASE } from "./parser.js";

const CACHE_TTL_SECONDS = 60;

export default {
  async fetch(request, env, ctx) {
    try {
      return await handleRequest(request, env, ctx);
    } catch (error) {
      return jsonResponse(
        {
          error: "request_failed",
          message: error.message,
        },
        error.status ?? 500
      );
    }
  },
};

async function handleRequest(request, env, ctx) {
  const url = new URL(request.url);

  if (!url.pathname.startsWith("/api/")) {
    if (env.ASSETS) {
      if (url.pathname === "/scene") {
        const rewrittenUrl = new URL(request.url);
        rewrittenUrl.pathname = "/";
        const rewritten = new Request(rewrittenUrl, request);
        return env.ASSETS.fetch(rewritten);
      }
      return env.ASSETS.fetch(request);
    }
    if (url.pathname === "/") return fallbackAssetResponse();
    return new Response("Not found", { status: 404 });
  }

  const moduleMatch = url.pathname.match(/^\/api\/module\/(\d+)$/);
  if (moduleMatch) {
    const moduleId = moduleMatch[1];
    const html = await fetchText(`${LDM_BASE}/ModuleInfo.aspx?module=${moduleId}`, ctx);
    return jsonResponse(parseModuleInfo(html, moduleId));
  }

  const profilesMatch = url.pathname.match(/^\/api\/module\/(\d+)\/profiles$/);
  if (profilesMatch) {
    const moduleId = profilesMatch[1];
    const html = await fetchText(`${LDM_BASE}/PlayerProfiles.aspx?module=${moduleId}`, ctx);
    return jsonResponse(parseProfiles(html, moduleId));
  }

  const roomMatch = url.pathname.match(/^\/api\/module\/(\d+)\/room\/(\d+)$/);
  if (roomMatch) {
    const [, moduleId, roomId] = roomMatch;
    const html = await fetchText(`${LDM_BASE}/Session.aspx?module=${moduleId}&room=${roomId}`, ctx);
    return jsonResponse(parseRoom(html, moduleId, roomId));
  }

  if (url.pathname === "/api/image") {
    const imageUrl = url.searchParams.get("url");
    if (!imageUrl) return jsonResponse({ error: "missing_url" }, 400);
    return proxyImage(imageUrl);
  }

  return new Response("Not found", { status: 404 });
}

async function fetchText(url, ctx) {
  const cache = caches.default;
  const cacheKey = new Request(url, {
    headers: { Accept: "text/html" },
  });
  const cached = await cache.match(cacheKey);
  if (cached) return cached.text();

  const response = await fetch(url, {
    headers: {
      "User-Agent": "ttrpg-forum-table prototype (+public l.dm.am parser)",
      Accept: "text/html,application/xhtml+xml",
    },
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    throw new Error(`Upstream returned ${response.status} for ${url}`);
  }

  const text = await response.text();
  const cachedResponse = new Response(text, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": `public, max-age=${CACHE_TTL_SECONDS}`,
    },
  });
  ctx.waitUntil(cache.put(cacheKey, cachedResponse.clone()));
  return text;
}

async function proxyImage(imageUrl) {
  const parsed = new URL(imageUrl);
  if (!["http:", "https:"].includes(parsed.protocol)) {
    return jsonResponse({ error: "unsupported_protocol" }, 400);
  }

  const response = await fetch(parsed.toString(), {
    headers: { "User-Agent": "ttrpg-forum-table image proxy" },
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    return jsonResponse({ error: "image_fetch_failed", status: response.status }, 502);
  }

  const contentType = response.headers.get("Content-Type") ?? "application/octet-stream";
  if (!contentType.startsWith("image/")) {
    return jsonResponse({ error: "not_an_image", contentType }, 400);
  }

  return new Response(response.body, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": `public, max-age=${CACHE_TTL_SECONDS}`,
      "Access-Control-Allow-Origin": "*",
    },
  });
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

function fallbackAssetResponse() {
  return new Response(`<!doctype html>
<html lang="ru">
<head><meta charset="utf-8"><title>TTRPG Forum Table</title></head>
<body><main><h1>TTRPG Forum Table</h1><p>Static assets are not configured for this Worker.</p></main></body>
</html>`, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}
