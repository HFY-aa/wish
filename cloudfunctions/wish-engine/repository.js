const { randomToken, hashToken } = require("./token");
const crypto = require("crypto");

let cloud;
let db;

function init() {
  if (db) return;
  cloud = require("wx-server-sdk");
  cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
  db = cloud.database();
}

function context() {
  init();
  return cloud.getWXContext();
}

async function consumeDailyQuota(openid) {
  init();
  const date = new Date().toISOString().slice(0, 10);
  const id = crypto.createHash("sha256").update(`${openid}:${date}`).digest("hex").slice(0, 32);
  const limit = Number(process.env.WISHLINT_DAILY_LIMIT || 10);
  const ref = db.collection("usage_daily").doc(id);
  let count = 0;
  try {
    const current = await ref.get();
    count = Number(current.data?.count || 0);
  } catch (_error) {}
  if (count >= limit) {
    const error = new Error(`今天已经审愿${limit}次，明天再来。`);
    error.code = "DAILY_LIMIT";
    error.status = 429;
    throw error;
  }
  if (count === 0) {
    try {
      await ref.set({ data: { ownerId: openid, date, count: 1, updatedAt: db.serverDate() } });
      return;
    } catch (_error) {}
  }
  await ref.update({ data: { count: db.command.inc(1), updatedAt: db.serverDate() } });
}

async function saveWish(openid, data) {
  init();
  const now = new Date().toISOString();
  const result = await db.collection("wishes").add({
    data: {
      ownerId: openid,
      finalPrayer: data.finalPrayer,
      lockedSafeguards: data.lockedSafeguards,
      residualRisks: data.residualRisks,
      promptVersion: "wishlint-1.0.0",
      modelVersion: process.env.AI_MODEL || "rules",
      createdAt: now,
      updatedAt: now
    }
  });
  return { id: result._id, ...data, createdAt: now, updatedAt: now };
}

async function listWishes(openid) {
  init();
  const result = await db.collection("wishes").where({ ownerId: openid }).orderBy("createdAt", "desc").limit(50).get();
  return (result.data || []).map((item) => ({ ...item, id: item._id, _id: undefined, ownerId: undefined }));
}

async function deleteWish(openid, wishId) {
  init();
  const current = await db.collection("wishes").doc(wishId).get();
  if (!current.data || current.data.ownerId !== openid) throw forbidden();
  const shares = await db.collection("share_snapshots").where({ ownerId: openid, wishId }).get();
  await Promise.all((shares.data || []).map((item) => db.collection("share_snapshots").doc(item._id).update({ data: { revoked: true } })));
  await db.collection("wishes").doc(wishId).remove();
  return { deleted: true };
}

async function createShare(openid, wishId) {
  init();
  const wish = await db.collection("wishes").doc(wishId).get();
  if (!wish.data || wish.data.ownerId !== openid) throw forbidden();
  const token = randomToken();
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  await db.collection("share_snapshots").add({
    data: {
      ownerId: openid,
      wishId,
      tokenHash: hashToken(token),
      finalPrayer: wish.data.finalPrayer,
      createdAt: new Date().toISOString(),
      expiresAt,
      revoked: false
    }
  });
  return { token, expiresAt };
}

async function getShare(token) {
  init();
  const result = await db.collection("share_snapshots").where({ tokenHash: hashToken(token), revoked: false }).limit(1).get();
  const share = result.data?.[0];
  if (!share || new Date(share.expiresAt).getTime() <= Date.now()) {
    const error = new Error("这张愿望卡已过期或被撤销。");
    error.code = "SHARE_NOT_FOUND";
    error.status = 404;
    throw error;
  }
  return { finalPrayer: share.finalPrayer, createdAt: share.createdAt, expiresAt: share.expiresAt };
}

async function writeAuditLog(data) {
  init();
  try {
    await db.collection("ai_audit").add({
      data: {
        requestId: data.requestId,
        ownerHash: crypto.createHash("sha256").update(data.openid).digest("hex").slice(0, 16),
        action: data.action,
        engineMode: data.engineMode,
        latencyMs: data.latencyMs,
        success: data.success,
        errorCode: data.errorCode || "",
        createdAt: new Date().toISOString()
      }
    });
  } catch (_error) {}
}

function forbidden() {
  const error = new Error("没有权限操作这条愿望。");
  error.code = "FORBIDDEN";
  error.status = 403;
  return error;
}

module.exports = { context, consumeDailyQuota, saveWish, listWishes, deleteWish, createShare, getShare, writeAuditLog };
