# dsh-key-balance

嵌入 [DeepSeek Harness](https://github.com/deepseek-ai)（DSH）消息输入区的 DeepSeek API 余额指示器。

指示器位于输入框控制行、**发送**按钮左侧，显示当前 DSH 配置文件中 DeepSeek API 密钥的剩余额度，例如 `余额: $12.45`。它每分钟、切回标签页时以及点击时刷新。悬停或聚焦会展开明细：总额、赠送余额、充值余额、最近一次成功更新时间以及资金是否可用。

![输入区中的余额指示器](assets/screenshot-composer.png)

![明细浮层](assets/screenshot-tooltip.png)

*仓库：[github.com/LabrotWOW/dsh-key-balance](https://github.com/LabrotWOW/dsh-key-balance)。*

## 功能

- **内联显示，而不是独立面板。** 通过公开插槽 `conversation.input.right` 注册，只使用 DSH 主题变量，因此会跟随亮色/暗色主题、字体与间距。不会遮挡发送、附件按钮或输入框。
- **只查询官方余额。** 使用 `Authorization: Bearer <密钥>` 调用 `GET https://api.deepseek.com/user/balance`；过程中不涉及 AI 模型，因此查询余额不消耗 token。
- **密钥不离开 Host。** 每次请求时通过 DSH 的 `credentials` 服务解析，绝不发送到浏览器、不写入日志、不复制、不落盘。客户端只收到数字、货币代码、可用状态和时间戳。
- **状态真实。** 加载中、余额不足、密钥被拒、未配置密钥、不支持的服务商、限流、超时和网络错误都有各自的文案。刷新失败时保留最后一次成功值；从未成功过则显示 `余额: —`，绝不虚构为零。
- **本地化。** 英文、俄文和简体中文界面文案跟随 DSH 界面语言。
- **不做无谓请求。** 启动时一次、之后每分钟一次；输入字符或发送消息不会触发请求。手动刷新最快每 3 秒一次，并发请求合并，10 秒缓存可吸收标签页切换。

## 安装

直接从 GitHub 安装（推荐，无需 npm 账号或发布到 registry）：

```sh
dsh plugin add github:LabrotWOW/dsh-key-balance
```

如果之后发布到 npm：

```sh
dsh plugin add dsh-key-balance
```

然后刷新 DSH 窗口。只要官方服务商配置了 DeepSeek API 密钥，指示器就会出现在输入区。

开发时可以从本地目录安装 bundle：

```text
plugin_manager action=install_bundle target="<该目录的绝对路径>"
```

临时停用：

```text
plugin_manager action=set_plugin target=dsh-key-balance enabled=false
```

## 要求

- DSH `0.2.2-rc.5` 或同属 `0.2.x` 的更新版本（见 `engines.dsh`）。
- 当前模型服务商必须是官方 **DeepSeek API** 路由（`deepseek-official`），基础 URL 位于 `https://api.deepseek.com`。
- 已配置 API 密钥，通常是 DSH 凭据中的 `DEEPSEEK_API_KEY`。若服务商使用其他变量名，插件会自动跟随。

## 配置

无需配置。插件读取当前服务商配置及对应的凭据引用，没有设置项，也不需要重新输入密钥。这是有意为之：密钥始终留在 DSH 原本保存它的地方。

## 状态

| 情况 | 指示器 |
| --- | --- |
| 首次加载 | `余额: …` + 小型加载指示器 |
| 成功 | `余额: $5.22`（按货币显示符号） |
| 余额不足或 `is_available: false` | 警告色，浮层中显示低余额说明 |
| 密钥被拒（401/403） | `余额: 无访问权限` + 说明 |
| 未配置密钥 | `余额: 未配置` |
| 第三方服务商或代理 | `余额: 不支持` |
| 网络错误或超时 | `余额: —`；最后一次成功值保留并变暗 |
| 限流（429） | `余额: 请求受限` |
| 空响应或格式错误 | `余额: 错误` |

提示浮层按指示器矩形定位，并提升到浏览器顶层（Popover API），因此停靠输入区不会裁剪或遮挡它；不支持该 API 时退化为锚定在指示器旁的固定浮层。

## 安全与隐私

- 余额请求在 DSH Host 进程内执行。插件不会在客户端拿到原始密钥，也不会把它发送到除 `https://api.deepseek.com/user/balance` 之外的任何地址。
- 只有在官方 `deepseek-official` 路由且基础 URL 的 origin 严格为 `https://api.deepseek.com` 时才发起请求。其他服务商和代理一律显示为不支持，直到其提供方明确加入支持；插件不会猜测或探测。
- 错误信息经过清理：不会记录或返回密钥片段、请求头或原始响应体。
- 没有遥测、分析、远程配置或自动更新通道。唯一的网络目标是官方 DeepSeek 余额端点。
- 客户端通过 DSH 私有且已认证的连接通道与 Host 通信；通道只接受 `balance` 端点及可选的 `force` 标志。

完整威胁模型与漏洞报告方式见 [SECURITY.md](SECURITY.md)。

## 工作原理

```text
客户端（web）                                     Host（DSH）
conversation.input.right
  └─ BalanceIndicator ── RPC "balance" ──▶ queryBalance()
       （60 秒定时器、点击）                   ├─ settings.describe() → 服务商 + base URL + apiKeyEnv
                                              ├─ credentials.resolve(apiKeyEnv)
                                              ├─ GET https://api.deepseek.com/user/balance
                                              └─ { 货币, 总额, 赠送, 充值, 可用性, 时间 }
```

- `index.js` —— Host 部分：服务商校验、密钥解析、超时、缓存、请求合并以及连接服务上的 RPC 处理。
- `client.js` —— Client 部分：插槽注册、指示器、浮层与刷新生命周期。
- `locale/*.json` 与 `detail/DETAIL*.md` —— 插件管理器的英/俄/中元数据。

## 兼容性与限制

- 仅支持官方 DeepSeek API 密钥路由。DSH 账户（OAuth）与第三方服务商有意不查询，因为它们没有该端点。
- 按 DeepSeek 账户 API 文档使用 `Authorization: Bearer` 调用；模型对话使用 `x-api-key`。
- 布局依赖公开的输入区插槽。若 DSH 未来改版，可能需要更新插槽；插件不使用 DOM 选择器或布局 hack。
- `USD`、`CNY`、`EUR` 显示货币符号，其他货币显示 ISO 代码。

## 开发

需要 Node.js 22+（无运行时依赖）。

```sh
node --check index.js
node --check client.js
node scripts/host-test.mjs     # Host 状态、缓存、密钥不泄露
node scripts/client-test.mjs   # 状态表、货币、插槽与样式注册
npm test                       # 除真实请求外的全部检查
npm pack --dry-run             # 检查发布包内容
```

`scripts/host-test.mjs` 与 `scripts/client-test.mjs` 无依赖，可用 `npm test` 在本地运行。npm 发布包只包含 `files` 中列出的运行时文件。

## 许可证

MIT © dsh-key-balance contributors。见 [LICENSE](LICENSE)。
