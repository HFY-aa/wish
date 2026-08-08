const test = require("node:test");
const assert = require("node:assert/strict");

let handlerPromise;

function handler() {
  handlerPromise ||= import("../api/index.mjs").then((module) => module.default);
  return handlerPromise;
}

function setTestEnvironment() {
  process.env.WISHLINT_TOKEN_SECRET = "wishlint-vercel-test-secret-at-least-32-characters";
  process.env.AI_API_KEY = "test-key-never-sent";
  process.env.AI_ENABLED = "false";
}

test("Vercel health endpoint does not expose secrets", async () => {
  setTestEnvironment();
  const response = await (await handler()).fetch(new Request("https://example.vercel.app/api/index?route=health"));
  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.ok, true);
  assert.equal(payload.data.configured, true);
  assert.equal(JSON.stringify(payload).includes("test-key-never-sent"), false);
});

test("Vercel audit and finalize routes complete with rule fallback", async () => {
  setTestEnvironment();
  const api = await handler();
  const auditResponse = await api.fetch(new Request("https://example.vercel.app/api/index?route=audit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: "希望能够中500万" })
  }));
  const auditPayload = await auditResponse.json();
  assert.equal(auditResponse.status, 200);
  assert.ok(auditPayload.data.continuationToken);
  assert.ok(auditPayload.data.questions.length <= 3);

  const answers = auditPayload.data.questions.map((question) => ({ questionId: question.id, value: question.options[0] }));
  const finalResponse = await api.fetch(new Request("https://example.vercel.app/api/index?route=finalize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ continuationToken: auditPayload.data.continuationToken, answers })
  }));
  const finalPayload = await finalResponse.json();
  assert.equal(finalResponse.status, 200);
  assert.match(finalPayload.data.finalPrayer, /500万/);
});

test("Vercel remote archive stays disabled by default", async () => {
  setTestEnvironment();
  const response = await (await handler()).fetch(new Request("https://example.vercel.app/api/index?route=list"));
  const payload = await response.json();
  assert.equal(response.status, 501);
  assert.equal(payload.error.code, "REMOTE_ARCHIVE_DISABLED");
});
