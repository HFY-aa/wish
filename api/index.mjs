import crypto from "node:crypto";
import pipeline from "../cloudfunctions/wish-engine/pipeline.js";
import privacy from "../cloudfunctions/wish-engine/privacy.js";

const { auditWish, finalizeWish } = pipeline;
const { assertSafeLength, createError } = privacy;

function json(status, payload) {
  return Response.json(payload, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer"
    }
  });
}

function routeOf(request) {
  const url = new URL(request.url);
  if (url.searchParams.get("route")) return url.searchParams.get("route");
  if (url.pathname.endsWith("/audit")) return "audit";
  if (url.pathname.endsWith("/finalize")) return "finalize";
  if (url.pathname.endsWith("/confirm")) return "confirm";
  if (url.pathname.endsWith("/health")) return "health";
  if (/\/wishes\/[^/]+$/.test(url.pathname)) return "delete";
  if (url.pathname.endsWith("/wishes")) return "list";
  return "unknown";
}

function requireServerConfig() {
  const missing = [];
  if (!process.env.WISHLINT_TOKEN_SECRET) missing.push("WISHLINT_TOKEN_SECRET");
  if (!process.env.AI_API_KEY && !process.env.OPENAI_API_KEY) missing.push("AI_API_KEY");
  if (missing.length) throw createError("SERVER_NOT_CONFIGURED", `Vercel 环境变量尚未配置：${missing.join("、")}`, 503);
  process.env.AI_PROVIDER = process.env.AI_PROVIDER || "openai-compatible";
}

async function bodyOf(request) {
  try {
    return await request.json();
  } catch (_error) {
    return {};
  }
}

export default {
  async fetch(request) {
    const requestId = request.headers.get("x-vercel-id") || `vercel_${crypto.randomBytes(6).toString("hex")}`;
    const route = routeOf(request);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: { Allow: "GET, POST, DELETE, OPTIONS" } });
    }

    try {
      if (route === "health") {
        return json(200, {
          ok: true,
          data: {
            service: "wishlint-vercel-api",
            configured: Boolean(process.env.WISHLINT_TOKEN_SECRET && (process.env.AI_API_KEY || process.env.OPENAI_API_KEY)),
            model: process.env.AI_MODEL || null,
            apiMode: process.env.AI_API_MODE || "responses"
          }
        });
      }

      if (route === "audit") {
        if (request.method !== "POST") throw createError("METHOD_NOT_ALLOWED", "该接口只接受 POST 请求。", 405);
        requireServerConfig();
        const body = await bodyOf(request);
        return json(200, { ok: true, data: await auditWish(assertSafeLength(body.text)) });
      }

      if (route === "finalize") {
        if (request.method !== "POST") throw createError("METHOD_NOT_ALLOWED", "该接口只接受 POST 请求。", 405);
        requireServerConfig();
        const body = await bodyOf(request);
        const continuationToken = String(body.continuationToken || "");
        if (!continuationToken) throw createError("TOKEN_REQUIRED", "本次审愿已失效，请重新开始。", 400);
        const answers = Array.isArray(body.answers) ? body.answers : [];
        return json(200, { ok: true, data: await finalizeWish(continuationToken, answers) });
      }

      if (["confirm", "list", "delete"].includes(route)) {
        throw createError("REMOTE_ARCHIVE_DISABLED", "Vercel 版本默认使用浏览器私密档案。", 501);
      }

      throw createError("NOT_FOUND", "接口不存在。", 404);
    } catch (error) {
      const status = Number(error.status || (error.code === "TOKEN_INVALID" ? 401 : 500));
      console.error(JSON.stringify({ requestId, route, status, code: error.code || "INTERNAL_ERROR" }));
      return json(status, {
        ok: false,
        error: {
          code: error.code || "INTERNAL_ERROR",
          message: status >= 500 && error.code !== "SERVER_NOT_CONFIGURED" ? "服务暂时不可用，请稍后再试。" : error.message,
          requestId
        }
      });
    }
  }
};
