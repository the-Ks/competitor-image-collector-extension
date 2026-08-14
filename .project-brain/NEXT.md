# NEXT - 项目 012 后台系统

## Next Recommended Step

`NEXT = WAITING_FOR_M4_C1_LOCAL_RECEIVER_REAL_CHECK`

下一步由用户先验证本机接收服务和后台展示：启动 `127.0.0.1:18012` 后，用匿名或用户确认可发送的 `taobao-visible-product.v1` payload 调用本机接收接口，再在 `/products` 查看商品列表与数字商品详情。

## Allowed Next Check

- 可以验证 `GET /api/v1/local-connector/health`。
- 可以验证 `POST /api/v1/local-connector/taobao/products`。
- 可以验证 `GET /api/v1/products`、详情和快照历史。
- 可以验证前端 `/products` 与数字 `/products/:id` 是否展示本机 API 数据。
- 可以继续使用 `demo-*` 商品详情路由验证原 M1 趋势 UI 回归。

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
