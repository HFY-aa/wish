const http = require("http");

const port = 4180;
const wishes = [];

function send(response, status, body, origin = "http://127.0.0.1:4173") {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS"
  });
  response.end(JSON.stringify(body));
}

http.createServer((request, response) => {
  const origin = request.headers.origin || "http://127.0.0.1:4173";
  if (request.method === "OPTIONS") return send(response, 204, {}, origin);
  let raw = "";
  request.on("data", (chunk) => { raw += chunk; });
  request.on("end", () => {
    const body = raw ? JSON.parse(raw) : {};
    if (request.method === "POST" && request.url === "/v1/wishes/audit") {
      return send(response, 200, { ok: true, data: {
        category: "wealth",
        intentSummary: "这是由模拟 API 返回的真实财富意图。",
        riskItems: [{ axis: "path", label: "路", level: "high", reason: "需要限定财富来源。" }],
        adjustmentScenarios: ["数字增加了，但实际生活没有改善。"],
        questions: [{ id: "q1", axis: "cost", prompt: "哪些代价不能接受？", options: ["健康与安全", "自由与关系"], allowCustom: true }],
        continuationToken: "mock-continuation",
        engineMode: "ai"
      } }, origin);
    }
    if (request.method === "POST" && request.url === "/v1/wishes/finalize") {
      return send(response, 200, { ok: true, data: {
        finalPrayer: "这是由模拟 API 生成并复核的自然祈愿文；愿财富通过合法正当的方式到来，不以健康、安全、自由与重要关系为代价。",
        lockedSafeguards: ["API生成", "合法来源", "健康安全"],
        residualRisks: ["现实结果仍需本人判断。"],
        verificationStatus: "passed",
        resultToken: "mock-result",
        engineMode: "ai"
      } }, origin);
    }
    if (request.method === "POST" && request.url === "/v1/wishes/confirm") {
      const wish = { id: `mock_${Date.now()}`, finalPrayer: body.finalPrayer, lockedSafeguards: ["API生成"], residualRisks: [], createdAt: new Date().toISOString() };
      wishes.unshift(wish);
      return send(response, 200, { ok: true, data: wish }, origin);
    }
    if (request.method === "GET" && request.url === "/v1/wishes") return send(response, 200, { ok: true, data: wishes }, origin);
    if (request.method === "DELETE" && request.url.startsWith("/v1/wishes/")) {
      const id = decodeURIComponent(request.url.split("/").pop());
      const index = wishes.findIndex((wish) => wish.id === id);
      if (index >= 0) wishes.splice(index, 1);
      return send(response, 200, { ok: true, data: { deleted: true } }, origin);
    }
    return send(response, 404, { ok: false, error: { code: "NOT_FOUND", message: "Not found" } }, origin);
  });
}).listen(port, "127.0.0.1", () => console.log(`Mock WishLint API: http://127.0.0.1:${port}`));
