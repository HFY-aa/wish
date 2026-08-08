# WishLint 网页 API 契约

网页只调用你自己的 WishLint 服务端。模型厂商密钥必须保存在服务端环境变量中，不能写进 `web/config.js`。

## 配置

编辑 `web/config.js`：

```js
window.WISHLINT_CONFIG = {
  apiBaseUrl: "https://your-api.example.com",
  timeoutMs: 25000,
  credentials: "include",
  fallbackToLocal: true,
  endpoints: {
    audit: "/v1/wishes/audit",
    finalize: "/v1/wishes/finalize",
    confirm: "/v1/wishes/confirm",
    list: "/v1/wishes",
    delete: "/v1/wishes/{id}"
  }
};
```

`apiBaseUrl` 目前故意留空。留空时使用浏览器本地规则引擎和 localStorage；填入后优先调用 API。网络错误或服务端 5xx 时，`fallbackToLocal: true` 会允许本地降级；内容安全等 4xx 错误不会被绕过。

## 通用响应

推荐所有接口返回：

```json
{ "ok": true, "data": {} }
```

错误返回：

```json
{ "ok": false, "error": { "code": "SOME_CODE", "message": "给用户看的简短提示" } }
```

客户端也兼容直接返回业务 JSON。服务端应配置仅允许网页正式域名的 CORS，并使用 HttpOnly Cookie 或其他服务端会话完成身份认证。

## 1. 审愿

`POST /v1/wishes/audit`

请求：

```json
{ "text": "希望我今年暴富" }
```

响应 `data`：

```json
{
  "intentSummary": "希望获得来源正当并能改善生活的财富与安全感。",
  "category": "wealth",
  "riskItems": [
    { "axis": "path", "label": "路", "level": "high", "reason": "收入来源尚未限定。" }
  ],
  "adjustmentScenarios": ["钱确实来了，却来自无法接受的代价。"],
  "questions": [
    { "id": "q1", "axis": "cost", "prompt": "哪些代价不能接受？", "options": ["伤害健康与安全", "违法或严重损失"], "allowCustom": true }
  ],
  "continuationToken": "server-encrypted-token",
  "engineMode": "ai"
}
```

`riskItems` 最多 5 项；`adjustmentScenarios` 和 `questions` 最多 3 项。`axis` 只能是 `person`、`intent`、`outcome`、`time`、`quality`、`path`、`cost`、`agency`。

## 2. 生成并验证

`POST /v1/wishes/finalize`

请求：

```json
{
  "continuationToken": "server-encrypted-token",
  "answers": [
    { "questionId": "q1", "value": "健康、安全、自由都不能牺牲" }
  ]
}
```

响应 `data`：

```json
{
  "finalPrayer": "愿我在合适的时间里，通过合法、正当且不伤害自己和他人的方式……",
  "lockedSafeguards": ["本人受益", "真实收入", "合法来源", "健康安全"],
  "residualRisks": ["现实仍有不可控因素，仍需本人判断。"],
  "verificationStatus": "passed",
  "resultToken": "server-result-token",
  "engineMode": "ai"
}
```

## 3. 用户确认保存

`POST /v1/wishes/confirm`

```json
{ "resultToken": "server-result-token", "finalPrayer": "用户最终确认的祈愿文" }
```

响应为保存后的愿望：

```json
{
  "id": "wish_123",
  "finalPrayer": "用户最终确认的祈愿文",
  "lockedSafeguards": ["本人受益", "健康安全"],
  "residualRisks": ["现实仍有不可控因素。"],
  "createdAt": "2026-08-02T08:00:00.000Z"
}
```

## 4. 私密档案

- `GET /v1/wishes`：返回当前用户的愿望数组。
- `DELETE /v1/wishes/{id}`：删除当前用户拥有的愿望，返回 `{ "deleted": true }`。

服务端必须根据会话中的用户身份校验所有权，不能接受浏览器自行传入的用户 ID。
