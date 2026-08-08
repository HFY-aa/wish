const crypto = require("crypto");

function key() {
  const secret = process.env.WISHLINT_TOKEN_SECRET || "wishlint-local-development-secret-change-me";
  return crypto.createHash("sha256").update(secret).digest();
}

function seal(payload, ttlMinutes = 30) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + ttlMinutes * 60_000 }), "utf8");
  const encrypted = Buffer.concat([cipher.update(body), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

function open(token) {
  try {
    const buffer = Buffer.from(String(token || ""), "base64url");
    const iv = buffer.subarray(0, 12);
    const tag = buffer.subarray(12, 28);
    const encrypted = buffer.subarray(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", key(), iv);
    decipher.setAuthTag(tag);
    const payload = JSON.parse(Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8"));
    if (!payload.exp || payload.exp < Date.now()) throw new Error("expired");
    return payload;
  } catch (_error) {
    const error = new Error("本次审愿已过期，请重新扫描。");
    error.code = "TOKEN_INVALID";
    error.status = 401;
    throw error;
  }
}

function randomToken(bytes = 24) {
  return crypto.randomBytes(bytes).toString("base64url");
}

function hashToken(value) {
  return crypto.createHash("sha256").update(String(value)).digest("hex");
}

module.exports = { seal, open, randomToken, hashToken };
