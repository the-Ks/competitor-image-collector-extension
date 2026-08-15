# NEXT - 项目 012 后台系统

## Next Recommended Step

`NEXT = M4-C.3B_TAOBAO_SELECTED_IMAGE_UPLOAD`

下一步保持为 `M4-C.3B_TAOBAO_SELECTED_IMAGE_UPLOAD`。M4-C.3A 本轮只在后台系统端建立本机商品图片库、单图上传合同、前端封面/图库展示和 demo 业务数据清理，没有修改插件端，也没有实现插件选择图片或真实上传。

## Allowed Next Check

- 可以验证 `GET /api/v1/local-connector/health`。
- 可以验证 `POST /api/v1/local-connector/taobao/products`。
- 可以验证 `GET /api/v1/products`、详情和快照历史。
- 可以验证 `POST /api/v1/local-connector/taobao/products/{taobao_product_id}/images` 单张图片上传合同。
- 可以验证 `GET /api/v1/products/{product_id}/images` 和图片 content 读取。
- 可以验证前端 `/products` 与数字 `/products/:id` 是否展示本机 API 数据。
- 可以在用户明确授权后，另开阶段从插件端实现选中图片并逐张上传到后台的最小闭环。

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
- 插件图片选择和真实上传
- 天猫后端集成
- 京东后端集成
- 拼多多采集或监控支持

## Boundary

- 不修改 `D:\work\012`。
- 不访问真实淘宝、天猫、京东或浏览器资料。
- 不保存 Cookie、Token、浏览器 Profile、请求头或账号池。
- 不进入插件实现；扩展 Origin、配对机制、图片选择和真实上传仍未在本仓库实现。
- M4-C.3B 未在本轮启动；未获用户明确授权时，不修改插件端 `D:\work\012`。
