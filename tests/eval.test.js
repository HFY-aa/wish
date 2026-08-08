const test = require("node:test");
const assert = require("node:assert/strict");
const corpus = require("./evals/anti-adjustment-cases.json");
const { buildRisks } = require("../cloudfunctions/wish-engine/heuristics");

const cases = corpus.groups.flatMap((group) => group.variants.map((text, index) => ({
  id: `${group.id}-${index + 1}`,
  text,
  expectedAxes: group.expectedAxes
})));

test("评测集不少于80例", () => {
  assert.ok(cases.length >= 80, `只有 ${cases.length} 例`);
});

for (const item of cases) {
  test(`${item.id} 召回关键调剂轴`, () => {
    const axes = new Set(buildRisks(item.text).map((risk) => risk.axis));
    for (const expected of item.expectedAxes) {
      assert.ok(axes.has(expected), `${item.text} 未识别 ${expected}，实际为 ${[...axes].join(",")}`);
    }
  });
}
