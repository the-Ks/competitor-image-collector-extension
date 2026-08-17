---
type: project-brain-frozen
project: "012"
status: "m6-ar1-taobao-url-time-snapshot-frozen-boundaries"
---

# 冻结边界

## M5 后当前冻结项

- `D:\work\012` 是唯一 canonical repository。
- `extension/` 和 `system/` 同仓库协作，但模块边界继续保留。
- 根 `.project-brain/` 是唯一活动第二大脑。
- `system/.project-brain` 不得恢复为活动规划源。
- 本机 API 固定为 `127.0.0.1:18012`。
- `taobao-visible-product.v1` 冻结。
- `taobao-selector-contract.v1` 冻结。
- 商品与图片接收合同冻结。
- multipart 图片字段冻结。
- SQLite 快照幂等规则冻结。
- 图片 SHA-256 去重规则冻结。
- M6-A 商品变化事件只基于冻结的本机商品快照、图片上传结果和监控状态生成；不得为好看或演示写入假变化。
- `taobao-visible-product.v1` 当前不含库存、上下架可靠字段，也不提交完整图片清单；因此库存/上下架和图片删除不得被推断为变化。
- 变化事件不得展示或保存 raw JSON、完整 payload、DOM、XPath、完整动态 class、本机绝对图片路径、Cookie、Token、Storage、Profile 或浏览器指纹。
- 快照比较上下文合同为 `taobao-snapshot-context.v1`；只允许页面明确处于选中状态的可见规格名称和值，无法可靠确认时必须是 `UNKNOWN`。
- 上下文签名只使用平台、商品 ID、payload/schema/source/selector 版本、上下文状态和排序后的规范化选项对；不得写入 DOM、HTML、XPath、动态 class、账号身份或浏览器指纹。
- 淘宝商品身份只使用 `item.taobao.com/item.htm` 和有效 `id`；query 顺序及跟踪参数不进入 canonical identity 或语义状态 hash，稳定链接固定为 `https://item.taobao.com/item.htm?id={product_id}`。JD identity 不随本轮改写。
- `skuId` 和选中规格只属于比较上下文，不属于商品身份；无法可靠确认时保持 UNKNOWN，不得由 URL 跟踪参数猜测。
- 上下文一致才允许比较当前价、原价、优惠和销量；上下文不同只记录 `CONTEXT_CHANGED`，上下文未知的敏感文本变化只记录 `VISIBLE_TEXT_CHANGED`，不得解释为涨跌。
- 旧快照迁移为 `UNKNOWN`，不得根据历史价格或页面内容回填猜测上下文，也不得为历史数据补造变化事件。
- `payload_sha256` 保留原始接收审计；`semantic_sha256` 只用于业务状态幂等和历史合并，排除采集/接收时间、raw tracking URL、传输元数据和字段序列化顺序。
- `last_received_at` 表示最近一次相同业务状态接收；`status_formed_at` 表示状态版本首次形成；API 输出带 `Z` 的 UTC，前端按浏览器本地时区显示，不能对 legacy naive UTC 二次加偏移。
- 商品详情可见时允许约 5 秒本机 API 刷新；hidden 时停止，focus/visible 和手动刷新可立即读取；不得新增 WebSocket、SSE、持久化缓存或全页 MutationObserver。
- 插件不得上传 Cookie、Token、Storage、Profile、完整 DOM、XPath、完整动态 class 或浏览器指纹。
- 淘宝真实闭环已经通过的行为不得在后续阶段无授权改写。
- 拼多多不属于当前网页采集范围。

## 本机数据冻结原则

- 本机数据库使用 SQLite。
- 本机图片保存到文件系统，不保存为 SQLite BLOB。
- `system/data/`、本机图片和备份必须保持 Git ignored。
- 删除或归档旧 `D:\work\012-system` 必须另行授权。

## 未来路线冻结为“规划而非实现”

- 桌面 App 方向采用 `Tauri + 当前 React 前端 + 本机 FastAPI/SQLite 服务`。
- 云端数据库规划使用 MySQL。
- 云端图片规划使用对象存储，不把图片二进制塞进 MySQL。
- 普通用户共享数据库和业务表，以 `tenant_id` / `user_id` 隔离。
- 企业客户才考虑独立数据库或独立服务器。
- 云同步采用增量同步加凌晨完整对账，不是只在凌晨同步一次。

## SUPERSEDED：旧边界

- 旧文档中“012 永远不包含后端 / 只做插件前端”的边界已被 M5 项目合并决策取代。
- 历史报告不改写；当前范围以 `SCOPE.md`、`FROZEN.md`、`DECISIONS.md` 和 `ROADMAP.md` 为准。
