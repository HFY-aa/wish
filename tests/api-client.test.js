const test = require("node:test");
const assert = require("node:assert/strict");
const { createClient, ApiError } = require("../web/api-client.js");

test("API 地址留空时保持未配置状态", async () => {
  const client = createClient({}, async () => { throw new Error("不应发起请求"); });
  assert.equal(client.isConfigured(), false);
  await assert.rejects(() => client.auditWish("希望顺利"), (error) => error instanceof ApiError && error.code === "API_NOT_CONFIGURED");
});

test("审愿接口发送约定请求并解包统一响应", async () => {
  let request;
  const client = createClient({ apiBaseUrl: "https://api.example.com/", endpoints: { audit: "/audit" } }, async (url, options) => {
    request = { url, options };
    return { ok: true, status: 200, json: async () => ({ ok: true, data: { intentSummary: "真实意图" } }) };
  });
  const result = await client.auditWish("希望顺利");
  assert.equal(client.isConfigured(), true);
  assert.equal(request.url, "https://api.example.com/audit");
  assert.equal(request.options.method, "POST");
  assert.deepEqual(JSON.parse(request.options.body), { text: "希望顺利" });
  assert.equal(result.intentSummary, "真实意图");
});

test("API 业务错误保留服务端错误码和用户提示", async () => {
  const client = createClient({ apiBaseUrl: "https://api.example.com" }, async () => ({
    ok: false,
    status: 400,
    json: async () => ({ ok: false, error: { code: "SENSITIVE_INFO", message: "请删除手机号" } })
  }));
  await assert.rejects(() => client.auditWish("文本"), (error) => error.code === "SENSITIVE_INFO" && error.message === "请删除手机号" && error.status === 400);
});
