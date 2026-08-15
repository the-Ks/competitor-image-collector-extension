# NEXT - 项目 012 后台系统

## Next Recommended Step

`NEXT = M4-C.2_TAOBAO_PLUGIN_LOCAL_SEND`

下一步保持为 `M4-C.2_TAOBAO_PLUGIN_LOCAL_SEND`。M4-C.1R2 本轮只完成后台前端宽屏空间利用与响应式布局收口，没有实现插件发送链路，也没有进入 M4-C.2。

## Allowed Next Check

- 可以验证 `GET /api/v1/local-connector/health`。
- 可以验证 `POST /api/v1/local-connector/taobao/products`。
- 可以验证 `GET /api/v1/products`、详情和快照历史。
- 可以验证前端 `/products` 与数字 `/products/:id` 是否展示本机 API 数据。
- 可以继续使用 `demo-*` 商品详情路由验证原 M1 趋势 UI 回归。
- 可以在用户明确授权后，另开阶段从插件端实现手动本机发送最小闭环。

## Still Not Started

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
- 图片传输
- 天猫后端集成
- 京东后端集成
- 拼多多采集或监控支持

## Boundary

- 不修改 `D:\work\012`。
- 不访问真实淘宝、天猫、京东或浏览器资料。
- 不保存 Cookie、Token、浏览器 Profile、请求头或账号池。
- 不进入 M4-C.2；扩展 Origin、配对机制和手动发送仍未实现。
- M4-C.2 未在本轮启动；未获用户明确授权时，不修改插件端 `D:\work\012`。
