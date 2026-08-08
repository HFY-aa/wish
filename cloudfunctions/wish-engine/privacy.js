const PII_RULES = [
  { type: "手机号", regex: /(?<!\d)1[3-9]\d{9}(?!\d)/ },
  { type: "身份证号", regex: /(?<!\d)\d{17}[\dXx](?!\d)/ },
  { type: "银行卡号", regex: /(?<!\d)\d{16,19}(?!\d)/ },
  { type: "详细住址", regex: /(住址|家庭地址|家住|门牌号).{0,40}(路|街|巷|弄|号|室)/ }
];

function findSensitiveInfo(text) {
  return PII_RULES.filter((rule) => rule.regex.test(String(text || ""))).map((rule) => rule.type);
}

function assertSafeLength(text) {
  const value = String(text || "").trim();
  if (value.length < 2) throw createError("WISH_TOO_SHORT", "再多说一点，至少写两个字。");
  if (value.length > 300) throw createError("WISH_TOO_LONG", "愿望请控制在300字以内。");
  const pii = findSensitiveInfo(value);
  if (pii.length) {
    throw createError("SENSITIVE_INFO", `请先删除${pii.join("、")}。许愿不需要提交身份信息。`);
  }
  return value;
}

function createError(code, message, status = 400) {
  const error = new Error(message);
  error.code = code;
  error.status = status;
  return error;
}

function safeLogValue(value) {
  if (typeof value === "string") return `[text:${value.length}]`;
  if (Array.isArray(value)) return `[array:${value.length}]`;
  return value;
}

module.exports = { assertSafeLength, findSensitiveInfo, createError, safeLogValue };
