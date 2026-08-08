// 本地预览使用浏览器规则；部署到 Vercel 后自动连接同域 /api。
// 模型密钥只能配置在 Vercel Environment Variables 中，不能写进此文件。
const wishLintHostname = window.location.hostname || "";
const wishLintLocalHost = !wishLintHostname
  || ["localhost", "127.0.0.1", "::1"].includes(wishLintHostname)
  || /^127\./.test(wishLintHostname)
  || /^192\.168\./.test(wishLintHostname)
  || /^10\./.test(wishLintHostname)
  || /^172\.(1[6-9]|2\d|3[01])\./.test(wishLintHostname);
window.WISHLINT_CONFIG = Object.freeze({
  apiBaseUrl: wishLintLocalHost ? "" : "/api",
  timeoutMs: 55000,
  credentials: "include",
  fallbackToLocal: true,
  remoteArchive: false,
  endpoints: Object.freeze({
    audit: "/v1/wishes/audit",
    finalize: "/v1/wishes/finalize",
    confirm: "/v1/wishes/confirm",
    list: "/v1/wishes",
    delete: "/v1/wishes/{id}"
  })
});
