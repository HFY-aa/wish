const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const appSource = fs.readFileSync(path.join(root, "web", "app.js"), "utf8");
const pageSource = fs.readFileSync(path.join(root, "web", "index.html"), "utf8");
const questionPrompts = [...appSource.matchAll(/prompt: "([^"]+)"/g)].map((match) => match[1]);

test("网页不再展示字面假设反例模块", () => {
  assert.equal(pageSource.includes("scenario-panel"), false);
  assert.equal(pageSource.includes("若只照字面"), false);
});

test("追问使用中立正向表达", () => {
  assert.equal(questionPrompts.length, 8);
  for (const prompt of questionPrompts) assert.doesNotMatch(prompt, /擦边|调剂|绝对不能|最不能/);
  assert.ok(questionPrompts.includes("怎样的现实结果才算真的实现？"));
  assert.ok(questionPrompts.includes("在你看重的条件里，哪一项对你最重要？"));
});
