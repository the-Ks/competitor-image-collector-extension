---
type: project-brain-decisions
project: "012"
status: "m6-ar-snapshot-context-decisions"
---

# 统一决策

## M5 仓库与第二大脑

1. `D:\work\012` 是唯一 canonical repository。
2. 插件和系统合并仓库，但模块边界继续保留。
3. 根 `.project-brain` 是唯一活动第二大脑。
4. 旧 `D:\work\012-system` 暂时保留为安全副本；删除或归档需要另行授权。
5. 历史 `.project-brain/DECISIONS/` 文件已归档到 `REPORTS/extension/decisions/`，当前活动决策写入本文件。

## 本机存储

6. 本机数据库使用 SQLite，不在本机安装 MySQL。
7. 本机图片保存到文件系统，不保存为 SQLite BLOB。
8. APP 删除不应默认删除用户数据。
9. SQLite、图片、备份、虚拟环境、依赖和缓存不提交到 Git。

## 云端规划

10. 云端数据库规划使用 MySQL。
11. 云端图片使用对象存储，不存入 MySQL。
12. 普通用户共享数据库和业务表，以 `tenant_id` / `user_id` 数据隔离。
13. 企业客户才考虑独立数据库或独立服务器。
14. 云同步采用增量同步加凌晨完整对账，不是只在凌晨同步一次。
15. 任何云端同步都不能上传 Cookie、Token、浏览器 Profile、Storage、完整 DOM 或 XPath。

## 桌面与平台路线

16. 桌面 APP 采用 Tauri 方向。
17. 先完成淘宝整个业务闭环，再扩天猫和京东。
18. 当前不做云端账号系统、多租户、自动上传或 SaaS。
19. 拼多多当前不进入网页采集范围。

## M6-A 商品变化引擎

20. 商品监控加入时以最新快照作为基线，不回放旧快照制造历史变化。
21. 暂停监控期间不生成变化；恢复监控时以恢复时最新快照作为新基线。
22. 快照变化事件只基于冻结合同中的可靠展示字段生成，不推算成交价、不猜测库存或上下架。
23. 图片变化当前只支持 `IMAGE_ADDED`，依据图片上传结果 `created=true`；不从缺失图片推断删除。
24. 变化中心和商品详情变化记录必须使用真实本机 API 数据，不混入 demo/mock 业务变化。
25. M6-A.R 采用独立的 `taobao-snapshot-context.v1` capture context 扩展，旧 payload 可继续接收；插件当前不能可靠确认已选规格时输出 UNKNOWN。
26. M6-A.R 只对 KNOWN 且签名相同的快照生成确定性当前价、原价、优惠和销量变化；签名不同只生成 `CONTEXT_CHANGED`，任一上下文未知且敏感展示文本变化只生成 `VISIBLE_TEXT_CHANGED`。
27. M6-A.R 将标题、参数、评论状态/可见数量和图片新增视为商品级比较；库存、上下架和其他未在合同中可靠表达的字段继续不推断。
