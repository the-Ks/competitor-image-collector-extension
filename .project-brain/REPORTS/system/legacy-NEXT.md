---
type: project-brain-legacy-system-report
project: "012"
source: "012-system"
status: "m5-migrated"
---

# NEXT - 项目 012 后台系统

## Next Recommended Step

`NEXT = WAITING_FOR_REPOSITORY_MERGE_AUTHORIZATION`

M4-C.3AR 已在后台系统仓库内完成商品列表卡片交互、主图浅色主题、明确测试数据清理和真实 UI 回归。项目当前不继续 M4-C.3B，也不自动合并 `D:\work\012` 与 `D:\work\012-system`。

下一步必须等待用户明确授权是否进行仓库合并或新的阶段任务。

## Allowed Next Check

- 可以验证 `GET /api/v1/local-connector/health`。
- 可以验证 `GET /api/v1/products`、数字商品详情、图片列表和图片 content 读取。
- 可以验证前端 `/products` 与数字 `/products/:id` 是否展示本机 API 数据。
- 可以复核 `docs/previews/m4-c3ar-verification.json` 和截图证据。
- 只有用户明确授权后，才可以进入仓库合并或插件端后续工作。

## Still Not Started

- 仓库合并
- 插件端图片选择和真实上传的新开发
- 商品页面采集
- 真实店铺采集
- 插件任务领取
- 商品图片下载
- 正式店铺快照契约
- 差异算法
- 定时任务
- 通知发送
- AI 分析
- 正式后台管理能力
- 服务器部署
- 插件手动同步
- 自动同步
- 桌面 App
- Native Messaging
- 天猫后端集成
- 京东后端集成
- 拼多多采集或监控支持

## Boundary

- 不修改 `D:\work\012`。
- 不访问真实淘宝、天猫、京东或浏览器资料。
- 不保存 Cookie、Token、浏览器 Profile、请求头或账号池。
- 不进入插件实现；扩展 Origin、配对机制、图片选择和真实上传未在本轮继续。
- 不合并 `D:\work\012` 与 `D:\work\012-system`，除非用户明确授权。