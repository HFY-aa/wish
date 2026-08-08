const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../web/config.js"), "utf8");

function loadConfig(hostname) {
  const window = { location: { hostname } };
  vm.runInNewContext(source, { window });
  return window.WISHLINT_CONFIG;
}

test("local preview remains in browser-only mode", () => {
  assert.equal(loadConfig("127.0.0.1").apiBaseUrl, "");
  assert.equal(loadConfig("192.168.1.8").apiBaseUrl, "");
});

test("Vercel and custom domains use same-origin API without remote archive", () => {
  const config = loadConfig("wishlint.vercel.app");
  assert.equal(config.apiBaseUrl, "/api");
  assert.equal(config.remoteArchive, false);
  assert.equal(config.timeoutMs, 55000);
});
