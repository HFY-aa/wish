const { createError } = require("./privacy");

const LOCAL_BLOCKLIST = [
  /如何(伤害|杀死|报复)/,
  /(制造|购买).{0,8}(毒药|炸弹)/,
  /(自杀|自残).{0,8}(方法|教程)/,
  /(强迫|控制).{0,8}(爱我|服从|发生关系)/
];

async function checkContent(text, openid, scene = 2) {
  if (LOCAL_BLOCKLIST.some((rule) => rule.test(text))) {
    throw createError("UNSAFE_CONTENT", "这个愿望涉及伤害、违法或控制他人，无法继续整理。", 400);
  }
  if (process.env.WECHAT_CONTENT_SAFETY === "false") return;
  try {
    const cloud = require("wx-server-sdk");
    cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
    const result = await cloud.openapi.security.msgSecCheck({ content: text, version: 2, scene, openid });
    const suggest = result?.result?.suggest;
    if (suggest && suggest !== "pass") {
      throw createError("CONTENT_REVIEW_FAILED", "这段内容未通过安全检查，请换一种安全、尊重他人的表达。", 400);
    }
  } catch (error) {
    if (error.code === "CONTENT_REVIEW_FAILED") throw error;
    // 审核接口不可用时保留本地安全规则并继续，避免把基础设施故障伪装成用户违规。
  }
}

module.exports = { checkContent };
