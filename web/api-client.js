(function attachWishLintApi(root) {
  "use strict";

  function createClient(config = {}, fetchImpl = root.fetch && root.fetch.bind(root)) {
    const baseUrl = String(config.apiBaseUrl || "").trim().replace(/\/$/, "");
    const endpoints = {
      audit: "/v1/wishes/audit",
      finalize: "/v1/wishes/finalize",
      confirm: "/v1/wishes/confirm",
      list: "/v1/wishes",
      delete: "/v1/wishes/{id}",
      ...(config.endpoints || {})
    };

    function isConfigured() {
      return Boolean(baseUrl);
    }

    async function request(endpoint, options = {}) {
      if (!isConfigured()) throw new ApiError("API_NOT_CONFIGURED", "API 地址尚未配置。", 0);
      if (!fetchImpl) throw new ApiError("FETCH_UNAVAILABLE", "当前浏览器不支持网络请求。", 0);

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), Number(config.timeoutMs || 25000));
      try {
        const response = await fetchImpl(`${baseUrl}${endpoint}`, {
          method: options.method || "GET",
          credentials: config.credentials || "include",
          headers: { "Content-Type": "application/json", Accept: "application/json", ...(config.headers || {}) },
          body: options.body === undefined ? undefined : JSON.stringify(options.body),
          signal: controller.signal
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok || payload?.ok === false) {
          const code = payload?.error?.code || payload?.code || `HTTP_${response.status}`;
          const message = payload?.error?.message || payload?.message || `API 请求失败（${response.status}）`;
          throw new ApiError(code, message, response.status);
        }
        return payload && payload.ok === true && "data" in payload ? payload.data : payload;
      } catch (error) {
        if (error.name === "AbortError") throw new ApiError("REQUEST_TIMEOUT", "API 响应超时，请稍后重试。", 408);
        if (error instanceof ApiError) throw error;
        throw new ApiError("NETWORK_ERROR", "暂时无法连接审愿 API。", 0, error);
      } finally {
        clearTimeout(timer);
      }
    }

    return Object.freeze({
      isConfigured,
      auditWish: (text) => request(endpoints.audit, { method: "POST", body: { text } }),
      finalizeWish: (continuationToken, answers) => request(endpoints.finalize, { method: "POST", body: { continuationToken, answers } }),
      confirmWish: (resultToken, finalPrayer) => request(endpoints.confirm, { method: "POST", body: { resultToken, finalPrayer } }),
      listWishes: () => request(endpoints.list),
      deleteWish: (id) => request(endpoints.delete.replace("{id}", encodeURIComponent(id)), { method: "DELETE" })
    });
  }

  class ApiError extends Error {
    constructor(code, message, status = 0, cause) {
      super(message, { cause });
      this.name = "ApiError";
      this.code = code;
      this.status = status;
    }
  }

  root.WishLintApiFactory = { createClient, ApiError };
  root.WishLintAPI = createClient(root.WISHLINT_CONFIG || {});
  if (typeof module !== "undefined" && module.exports) module.exports = { createClient, ApiError };
})(typeof window !== "undefined" ? window : globalThis);
