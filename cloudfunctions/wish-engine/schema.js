const VALID_AXES = new Set(["person", "intent", "outcome", "time", "quality", "path", "cost", "agency"]);
const VALID_LEVELS = new Set(["low", "medium", "high"]);

function normalizeAudit(value) {
  if (!value || typeof value.intentSummary !== "string") throw new Error("审愿输出缺少 intentSummary");
  const riskItems = Array.isArray(value.riskItems) ? value.riskItems : [];
  const questions = Array.isArray(value.questions) ? value.questions : [];
  return {
    intentSummary: value.intentSummary.slice(0, 160),
    riskItems: riskItems.filter((item) => VALID_AXES.has(item.axis) && VALID_LEVELS.has(item.level)).slice(0, 5).map((item) => ({
      axis: item.axis,
      label: String(item.label || "").slice(0, 2),
      level: item.level,
      reason: String(item.reason || "").slice(0, 120)
    })),
    adjustmentScenarios: (Array.isArray(value.adjustmentScenarios) ? value.adjustmentScenarios : []).map(String).map((item) => item.slice(0, 120)).slice(0, 3),
    questions: questions.filter((item) => VALID_AXES.has(item.axis)).slice(0, 3).map((item, index) => ({
      id: `q${index + 1}`,
      axis: item.axis,
      prompt: String(item.prompt || "").slice(0, 100),
      options: (Array.isArray(item.options) ? item.options : []).map(String).map((option) => option.slice(0, 40)).slice(0, 4),
      customPlaceholder: String(item.customPlaceholder || "也可以用自己的话写下答案").slice(0, 60),
      allowCustom: item.allowCustom !== false
    }))
  };
}

function normalizeResult(value) {
  if (!value || typeof value.finalPrayer !== "string") throw new Error("封愿输出缺少 finalPrayer");
  const text = value.finalPrayer.trim();
  if (text.length < 20 || text.length > 260) throw new Error("封愿文本长度不合规");
  return {
    finalPrayer: text,
    lockedSafeguards: (Array.isArray(value.lockedSafeguards) ? value.lockedSafeguards : []).map(String).map((item) => item.slice(0, 16)).slice(0, 6),
    residualRisks: (Array.isArray(value.residualRisks) ? value.residualRisks : []).map(String).map((item) => item.slice(0, 100)).slice(0, 3)
  };
}

function normalizeVerification(value) {
  return {
    status: value?.status === "revise" ? "revise" : "passed",
    failures: (Array.isArray(value?.failures) ? value.failures : []).filter((item) => VALID_AXES.has(item.axis)).slice(0, 3).map((item) => ({
      axis: item.axis,
      reason: String(item.reason || "").slice(0, 100),
      repair: String(item.repair || "").slice(0, 100)
    }))
  };
}

function normalizeAnswers(answers, questions) {
  const allowed = new Set((questions || []).map((item) => item.id));
  return (Array.isArray(answers) ? answers : []).filter((item) => allowed.has(item.questionId)).slice(0, 3).map((item) => ({
    questionId: item.questionId,
    value: String(item.value || "").trim().slice(0, 100)
  })).filter((item) => item.value);
}

module.exports = { normalizeAudit, normalizeResult, normalizeVerification, normalizeAnswers };
