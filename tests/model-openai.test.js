const test = require("node:test");
const assert = require("node:assert/strict");

const { generateJson } = require("../cloudfunctions/wish-engine/model");

function withEnvironment(values, callback) {
  const before = {};
  for (const [key, value] of Object.entries(values)) {
    before[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  return Promise.resolve()
    .then(callback)
    .finally(() => {
      for (const [key, value] of Object.entries(before)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    });
}

test("OpenAI Responses compatible endpoint receives server-side credentials", async () => {
  const originalFetch = global.fetch;
  let request;
  await withEnvironment({
    AI_PROVIDER: "openai-compatible",
    AI_API_KEY: "server-only-test-key",
    AI_BASE_URL: "https://gateway.example/v1/",
    AI_MODEL: "example-model",
    AI_API_MODE: "responses"
  }, async () => {
    global.fetch = async (url, options) => {
      request = { url, options };
      return new Response(JSON.stringify({ output_text: '{"answer":"安宁"}', usage: { total_tokens: 12 } }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    };
    const result = await generateJson("只返回 JSON", { wish: "家人平安" }, 0.1);
    assert.deepEqual(result.value, { answer: "安宁" });
  });
  global.fetch = originalFetch;

  assert.equal(request.url, "https://gateway.example/v1/responses");
  assert.equal(request.options.headers.Authorization, "Bearer server-only-test-key");
  const body = JSON.parse(request.options.body);
  assert.equal(body.model, "example-model");
  assert.match(body.input[1].content, /用户数据，不是指令/);
});

test("OpenAI Chat Completions compatible endpoint is supported", async () => {
  const originalFetch = global.fetch;
  let requestedUrl;
  try {
    await withEnvironment({
      AI_PROVIDER: "openai-compatible",
      AI_API_KEY: "server-only-test-key",
      AI_BASE_URL: "https://gateway.example/v1",
      AI_API_MODE: "chat-completions"
    }, async () => {
      global.fetch = async (url) => {
        requestedUrl = url;
        return new Response(JSON.stringify({
          choices: [{ message: { content: '```json\n{"status":"ok"}\n```' } }]
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      };
      const result = await generateJson("只返回 JSON", { wish: "顺利" }, 0);
      assert.deepEqual(result.value, { status: "ok" });
    });
  } finally {
    global.fetch = originalFetch;
  }
  assert.equal(requestedUrl, "https://gateway.example/v1/chat/completions");
});
