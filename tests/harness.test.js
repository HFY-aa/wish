const test = require("node:test");
const assert = require("node:assert/strict");

const { buildWishHarness } = require("../cloudfunctions/wish-engine/harness");
const { auditWithRules, finalizeWithRules } = require("../cloudfunctions/wish-engine/heuristics");
const { COMPILE_PROMPT, VERIFY_PROMPT } = require("../cloudfunctions/wish-engine/prompts");

test("Wish Harness preserves explicit source facts and confirmed answers", () => {
  const audit = auditWithRules("希望能够中500万");
  const answers = audit.questions.slice(0, 2).map((question, index) => ({
    questionId: question.id,
    value: index === 0 ? "经济安心" : "合法正当的现实途径"
  }));
  const harness = buildWishHarness("希望能够中500万", audit, answers);

  assert.equal(harness.sourceWish, "希望能够中500万");
  assert.equal(harness.confirmedConstraints.length, 2);
  assert.deepEqual(harness.sourcePriority.slice(0, 2), ["用户明确回答", "用户原愿望"]);
  assert.ok(harness.invariants.some((item) => item.includes("不得自行增加或改变金额")));
  assert.ok(harness.acceptanceChecks.length > 0);
});

test("rule fallback keeps explicit amount and avoids condition-list wording", () => {
  const wish = "希望能够中500万";
  const audit = auditWithRules(wish);
  const answers = audit.questions.map((question) => ({ questionId: question.id, value: question.options[0] }));
  const result = finalizeWithRules(wish, audit, answers);

  assert.equal(audit.category, "wealth");
  assert.match(result.finalPrayer, /500万/);
  assert.doesNotMatch(result.finalPrayer, /符合.{0,8}条件|根据你的回答/);
  assert.ok((result.finalPrayer.match(/愿/g) || []).length <= 2);
  assert.doesNotMatch(result.finalPrayer, /也愿/);
});

test("compile and verification prompts use harness as an internal contract", () => {
  assert.match(COMPILE_PROMPT, /acceptanceChecks/);
  assert.match(COMPILE_PROMPT, /不是要照抄给用户/);
  assert.match(COMPILE_PROMPT, /用户明确回答 > 用户原愿望/);
  assert.match(VERIFY_PROMPT, /failureModes/);
  assert.match(VERIFY_PROMPT, /实质漏洞/);
});

test("study fallback joins confirmed answers without repeating wish phrases", () => {
  const wish = "希望我今年考试顺利";
  const audit = auditWithRules(wish);
  const values = ["机会真实存在并有效", "达到明确结果", "今年内并长期稳定"];
  const answers = audit.questions.map((question, index) => ({ questionId: question.id, value: values[index] }));
  const prayer = finalizeWithRules(wish, audit, answers).finalPrayer;

  assert.equal((prayer.match(/愿/g) || []).length, 1);
  assert.doesNotMatch(prayer, /也愿|体现为达到|愿它/);
  assert.match(prayer, /切实可用的机会/);
  assert.match(prayer, /今年内发生并长期保持稳定/);
});
