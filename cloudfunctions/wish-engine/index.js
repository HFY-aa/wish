const { assertSafeLength, createError } = require("./privacy");
const { checkContent } = require("./safety");
const { auditWish, finalizeWish } = require("./pipeline");
const { open } = require("./token");
const repository = require("./repository");

exports.main = async (event = {}) => {
  const startedAt = Date.now();
  const action = String(event.action || "");
  let openid = "anonymous";
  let requestId = event.requestId || "";
  let engineMode = "none";
  try {
    const wxContext = repository.context();
    openid = wxContext.OPENID || "anonymous";
    let data;
    if (action === "audit") {
      const text = assertSafeLength(event.text);
      await repository.consumeDailyQuota(openid);
      await checkContent(text, openid, 2);
      data = await auditWish(text);
      requestId = data.requestId;
      engineMode = data.engineMode;
    } else if (action === "finalize") {
      if (!event.continuationToken) throw createError("TOKEN_REQUIRED", "缺少审愿会话，请重新扫描。");
      data = await finalizeWish(event.continuationToken, event.answers);
      requestId = data.requestId;
      engineMode = data.engineMode;
      await checkContent(data.finalPrayer, openid, 2);
    } else if (action === "confirm") {
      const tokenData = open(event.resultToken);
      if (tokenData.kind !== "result") throw createError("TOKEN_INVALID", "封愿结果已失效，请重新生成。");
      const finalPrayer = assertSafeLength(event.finalPrayer);
      await checkContent(finalPrayer, openid, 2);
      const result = tokenData.result;
      data = await repository.saveWish(openid, {
        finalPrayer,
        lockedSafeguards: result.lockedSafeguards || [],
        residualRisks: result.residualRisks || []
      });
    } else if (action === "list") {
      data = await repository.listWishes(openid);
    } else if (action === "delete") {
      data = await repository.deleteWish(openid, String(event.wishId || ""));
    } else if (action === "createShare") {
      data = await repository.createShare(openid, String(event.wishId || ""));
    } else if (action === "getShare") {
      data = await repository.getShare(String(event.token || ""));
    } else {
      throw createError("ACTION_UNKNOWN", "未知操作。");
    }
    await repository.writeAuditLog({ requestId, openid, action, engineMode, latencyMs: Date.now() - startedAt, success: true });
    return { ok: true, data };
  } catch (error) {
    await repository.writeAuditLog({ requestId, openid, action, engineMode, latencyMs: Date.now() - startedAt, success: false, errorCode: error.code || "INTERNAL" });
    return {
      ok: false,
      error: {
        code: error.code || "INTERNAL",
        message: error.status && error.status < 500 ? error.message : "调剂大师暂时离席，请稍后重试。"
      }
    };
  }
};
