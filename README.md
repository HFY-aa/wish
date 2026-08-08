# WishLint 防调剂许愿引擎

原生微信小程序 + CloudBase 云函数实现的意图澄清工具。它用“人、意、事、时、质、路、价、权”八个维度审计愿望，追问最多三题，再生成由用户亲自确认的自然祈愿文。

## 网页原型

网页版本位于 `web/`，已包含可替换的 API 客户端。本地访问时使用浏览器规则引擎；部署到 Vercel 后自动连接同域 `/api`。私密档案默认只保存在浏览器 localStorage，不上传到 Vercel。启动：

```powershell
npm run web
```

然后访问 `http://127.0.0.1:4173`。网页包含祈愿输入、最多三问、自然祈愿文、随风飘动的祈福牌、复制和私密本地档案，并适配桌面与手机屏幕。

请求与响应格式见 `docs/WEB_API.md`。模型厂商 API Key 不应写进网页，需由服务端保存和调用。

## 部署到 Vercel

项目已经包含 `vercel.json` 和 `api/index.mjs`。Vercel 会把 `web/` 作为静态站点，把 `/api` 目录作为 Node.js Function。

1. 将本目录推送到 GitHub，并在 Vercel 中导入仓库；Framework Preset 选择 `Other`。
2. Root Directory 保持仓库根目录。`vercel.json` 已将 Output Directory 设置为 `web`，不需要填写 Build Command。
3. 在 Vercel → Project Settings → Environment Variables 中添加：
   - `AI_BASE_URL`：OpenAI 兼容服务地址，例如 `https://xiaoni-ai.top/v1`
   - `AI_API_KEY`：第三方服务密钥
   - `AI_PROVIDER`：填 `openai-compatible`
   - `AI_MODEL`：例如 `gpt-5.5`
   - `AI_API_MODE`：服务兼容 OpenAI Responses 时填 `responses`；只兼容 Chat Completions 时填 `chat-completions`
   - `WISHLINT_TOKEN_SECRET`：至少32位随机字符串，用于加密30分钟续接令牌
   - 可选 `ALLOW_RULE_FALLBACK=true`
4. 重新部署。访问 `/api/health`，当 `configured` 为 `true` 时表示服务端配置完成。

也可以在项目根目录执行：

```powershell
npx vercel
npx vercel --prod
```

`.env.example` 只提供变量名称，真实 API Key 不得提交到 Git。若环境变量尚未配置，网页会自动回退到本地规则，基础体验仍然可用。

## 本地预览

1. 用微信开发者工具导入本目录。
2. 当前 `miniprogram/config.ts` 使用占位环境 ID，因此会自动进入本地规则演示模式。
3. 可直接体验输入、审愿、追问、封愿、私密本地档案和本地分享卡。

## 接入 CloudBase

1. 注册小程序并创建微信侧 CloudBase 环境。
2. 将 `miniprogram/config.ts` 的 `cloudEnv` 替换为真实环境 ID。
3. 在 CloudBase 控制台创建 `wishes`、`share_snapshots`、`usage_daily`、`ai_audit` 四个集合。
   将四个集合的客户端权限设为“所有用户不可读写”，数据统一由校验 `OPENID` 的云函数访问。
4. 启用 CloudBase AI 的 `hy3` 模型，将 `cloudbaserc.json` 的环境 ID 替换后部署 `wish-engine` 云函数。
5. 在云函数环境变量中设置强随机值 `WISHLINT_TOKEN_SECRET`；正式环境将 `WECHAT_CONTENT_SAFETY` 保持为 `true`。
6. 正式发布前完成微信 AI 服务类目、隐私保护指引、用户协议、生成内容标识和相关资质审核。

云函数默认配置：`AI_PROVIDER=cloudbase`、`AI_MODEL=hy3`。模型不可用时会降级到可测试的规则引擎；若生产环境不允许降级，将 `ALLOW_RULE_FALLBACK=false`。

## 测试

安装开发依赖后运行类型检查与核心测试：

```powershell
npm install
npm run typecheck
npm test
```

评测语料位于 `tests/evals/anti-adjustment-cases.json`，包含20组、每组4个变体，共80例。网络段子只作为规格漏洞测试语料，不代表真实因果关系。

## 隐私设计

- 审愿阶段不持久化原始愿望和回答。
- 30分钟加密续接令牌承接追问；用户确认后仅保存最终祈愿文和锁定标签。
- 不收集昵称、头像、手机号、身份证、银行卡或详细住址。
- 分享快照30天过期，删除愿望时关联分享自动撤销。
- AI 审计日志不记录愿望正文。
