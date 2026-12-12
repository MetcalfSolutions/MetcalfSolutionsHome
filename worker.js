export default {
  async fetch(request, env) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return env.ASSETS.fetch(request);
    }

    const url = new URL(request.url);
    const accept = (request.headers.get("accept") || "").toLowerCase();
    const wantsMarkdown =
      accept.includes("text/markdown") &&
      (!accept.includes("text/html") ||
        accept.indexOf("text/markdown") < accept.indexOf("text/html"));

    if (!wantsMarkdown) {
      const response = await env.ASSETS.fetch(request);
      const res = new Response(response.body, response);
      const vary = res.headers.get("vary");
      if (!vary) {
        res.headers.set("Vary", "Accept");
      } else if (!vary.toLowerCase().includes("accept")) {
        res.headers.set("Vary", `${vary}, Accept`);
      }
      return res;
    }

    let targetPath = null;
    if (url.pathname === "/" || url.pathname === "/index.html") {
      targetPath = "/llms.txt";
    } else if (
      url.pathname === "/satori" ||
      url.pathname === "/satori/" ||
      url.pathname === "/satori/index.html"
    ) {
      targetPath = "/satori/llms.txt";
    }

    if (!targetPath) {
      return env.ASSETS.fetch(request);
    }

    const assetUrl = new URL(targetPath, url.origin);
    const assetResp = await env.ASSETS.fetch(
      new Request(assetUrl.toString(), { method: request.method })
    );
    if (!assetResp.ok) {
      return env.ASSETS.fetch(request);
    }

    const headers = new Headers(assetResp.headers);
    headers.set("Content-Type", "text/markdown; charset=utf-8");
    headers.set("Vary", "Accept");
    if (targetPath === "/satori/llms.txt") {
      headers.set(
        "Link",
        '</.well-known/api-catalog>; rel="api-catalog", </.well-known/agent-skills/index.json>; rel="agent-skills", </satori/llms.txt>; rel="service-doc", </satori/sitemap.xml>; rel="describedby", <https://www.apache.org/licenses/LICENSE-2.0>; rel="license", </satori/>; rel="alternate"; type="text/markdown"'
      );
    } else {
      headers.set(
        "Link",
        '</.well-known/api-catalog>; rel="api-catalog", </.well-known/agent-skills/index.json>; rel="agent-skills", </llms.txt>; rel="service-doc", </sitemap.xml>; rel="describedby"'
      );
    }

    return new Response(request.method === "HEAD" ? null : assetResp.body, {
      status: 200,
      headers,
    });
  },
};
