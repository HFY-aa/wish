const crypto = require("crypto");
const { AUDIT_PROMPT, COMPILE_PROMPT, VERIFY_PROMPT, REPAIR_PROMPT } = require("./prompts");
const { generateJson } = require("./model");
const { normalizeAudit, normalizeResult, normalizeVerification, normalizeAnswers } = require("./schema");
const { auditWithRules, finalizeWithRules } = require("./heuristics");
const { buildWishHarness } = require("./harness");
const { seal, open } = require("./token");

function requestId() {
  return `wl_${Date.now().toString(36)}_${crypto.randomBytes(4).toString("hex")}`;
}

function aiEnabled() {
  return process.env.AI_ENABLED !== "false";
}

async function auditWish(originalWish) {
  const id = requestId();
  let audit;
  let engineMode = "rules";
  let usage = null;
  if (aiEnabled()) {
    try {
      const generated = await generateJson(AUDIT_PROMPT, { originalWish }, 0.2);
      audit = normalizeAudit(generated.value);
      usage = generated.usage;
      engineMode = "ai";
    } catch (error) {
      if (process.env.ALLOW_RULE_FALLBACK === "false") throw error;
    }
  }
  if (!audit) audit = auditWithRules(originalWish);
  const continuationToken = seal({ kind: "audit", requestId: id, originalWish, audit }, 30);
  return { ...audit, requestId: id, continuationToken, engineMode, usage };
}

async function finalizeWish(continuationToken, rawAnswers) {
  const state = open(continuationToken);
  if (state.kind !== "audit") throw new Error("无效的审愿会话");
  const answers = normalizeAnswers(rawAnswers, state.audit.questions);
  const harness = buildWishHarness(state.originalWish, state.audit, answers);
  let result;
  let verificationStatus = "passed";
  let engineMode = "rules";
  let usage = null;

  if (aiEnabled()) {
    try {
      const compiled = await generateJson(COMPILE_PROMPT, {
        harness
      }, 0.55);
      result = normalizeResult(compiled.value);
      usage = compiled.usage;
      engineMode = "ai";

      const checked = await generateJson(VERIFY_PROMPT, {
        harness,
        candidatePrayer: result.finalPrayer
      }, 0.1);
      const verification = normalizeVerification(checked.value);
      if (verification.status === "revise" && verification.failures.length) {
        const repaired = await generateJson(REPAIR_PROMPT, {
          harness,
          candidatePrayer: result.finalPrayer,
          failures: verification.failures
        }, 0.35);
        result = normalizeResult(repaired.value);
        verificationStatus = "repaired";
      }
    } catch (error) {
      if (process.env.ALLOW_RULE_FALLBACK === "false") throw error;
      result = null;
    }
  }
  if (!result) {
    result = finalizeWithRules(state.originalWish, state.audit, answers);
    verificationStatus = "needs_judgment";
  }
  const resultToken = seal({ kind: "result", requestId: state.requestId, result }, 30);
  return { ...result, requestId: state.requestId, verificationStatus, resultToken, engineMode, usage };
}

module.exports = { auditWish, finalizeWish };
