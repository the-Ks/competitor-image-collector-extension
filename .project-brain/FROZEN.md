---
type: project-brain-frozen
project: "012"
status: "m6-a-change-engine-frozen-boundaries"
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
