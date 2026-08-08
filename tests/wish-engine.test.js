const test = require("node:test");
const assert = require("node:assert/strict");
const { buildRisks, auditWithRules, finalizeWithRules } = require("../cloudfunctions/wish-engine/heuristics");
const { findSensitiveInfo, assertSafeLength } = require("../cloudfunctions/wish-engine/privacy");
const { seal, open } = require("../cloudfunctions/wish-engine/token");

test("财富愿望识别路径和代价漏洞", () => {
  const axes = buildRisks("希望我今年暴富").map((item) => item.axis);
  assert.ok(axes.includes("path"));
  assert.ok(axes.includes("cost"));
});

test("关系愿望锁定主体和双方意愿", () => {
  const axes = buildRisks("希望前任回来找我").map((item) => item.axis);
  assert.ok(axes.includes("person"));
  assert.ok(axes.includes("agency"));
});

test("审愿最多提出三问和三个反例", () => {
  const audit = auditWithRules("希望找到一份好工作");
  assert.ok(audit.questions.length <= 3);
  assert.ok(audit.adjustmentScenarios.length <= 3);
  assert.ok(audit.riskItems.length <= 5);
});

test("追问会根据愿望场景改写问题、选项和自由填写提示", () => {
  const wealth = auditWithRules("希望能够中500万");
  const study = auditWithRules("希望今年通过会计考试");

  assert.ok(wealth.questions.every((question) => /财富|生活|获得方式|边界|金额/.test(`${question.prompt}${question.options.join("")}`)));
  assert.ok(study.questions.every((question) => /考试|学习|成果|成绩|准备|专业|资格/.test(`${question.prompt}${question.options.join("")}`)));
  assert.ok(wealth.questions.every((question) => question.customPlaceholder));
  assert.ok(study.questions.every((question) => question.customPlaceholder));
  assert.equal(study.questions.some((question) => question.axis === "time"), false);
});

test("不可逆离别愿望改用哀伤知情追问并承接真实需要", () => {
  const wish = "希望奶奶活过来";
  const audit = auditWithRules(wish);
  const answers = audit.questions.map((question) => ({ questionId: question.id, value: question.options[0] }));
  const result = finalizeWithRules(wish, audit, answers);

  assert.equal(audit.category, "grief");
  assert.deepEqual(audit.questions.map((question) => question.axis), ["intent", "outcome", "cost"]);
  assert.match(audit.questions[0].prompt, /奶奶/);
  assert.ok(audit.questions.every((question) => !/何时|多久|实现方式/.test(question.prompt)));
  assert.match(result.finalPrayer, /奶奶|思念|离别/);
  assert.doesNotMatch(result.finalPrayer, /活过来|复活/);
  assert.match(result.residualRisks[0], /无法让逝去的人回来/);
});

test("规则封愿保持自然文本并带安全标签", () => {
  const audit = auditWithRules("希望所有考试都过");
  const result = finalizeWithRules("希望所有考试都过", audit, [{ questionId: "q1", value: "考试真实举行并凭能力通过" }]);
  assert.match(result.finalPrayer, /真实|有效/);
  assert.ok(result.finalPrayer.length >= 60);
  assert.ok(result.lockedSafeguards.length <= 6);
});

test("检测手机号、身份证和银行卡", () => {
  assert.deepEqual(findSensitiveInfo("手机号13812345678"), ["手机号"]);
  assert.ok(findSensitiveInfo("身份证11010519491231002X").includes("身份证号"));
  assert.ok(findSensitiveInfo("卡号6222021234567890123").includes("银行卡号"));
  assert.throws(() => assertSafeLength("我叫小愿，手机号13812345678"), /请先删除/);
});

test("加密续接令牌可读取且篡改后失效", () => {
  const token = seal({ kind: "audit", value: 42 }, 1);
  assert.equal(open(token).value, 42);
  const pivot = Math.floor(token.length / 2);
  const tampered = `${token.slice(0, pivot)}${token[pivot] === "a" ? "b" : "a"}${token.slice(pivot + 1)}`;
  assert.throws(() => open(tampered), /过期|重新扫描/);
});
