# SCOPE - 项目 012 后台系统

## In Scope For M4-C.1

- 只读核对插件仓库 `D:\work\012` 的冻结淘宝可见商品合同。
- FastAPI 本机连接器健康检查与淘宝商品快照接收。
- Pydantic 严格合同校验：未知字段拒绝、大小限制、时区时间、淘宝商品 ID、canonical URL、selector contract、敏感内容递归拒绝。
- SQLAlchemy `products` 与不可变 `product_snapshots` 本地 SQLite 存储。
- Alembic migration `20260814_0002`。
- 服务端 canonical JSON 和 SHA-256 幂等规则。
- 商品列表、商品详情和快照历史查询 API。
- 前端 `/products` 与数字 `/products/:id` 读取本机系统 API。
- 保留 `demo-*` 商品详情路由作为既有 UI/趋势回归演示。
- 后端、前端、迁移、lint、build、audit 和本机临时闭环验证。

## Preserved M0/M1 Scope

- FastAPI app factory、健康检查、就绪检查和能力声明。
- React / TypeScript / Vite frontend under `frontend/`。
- M1/M1-UI-R 系列 Mock UI、Silk、ScrollStack、趋势图和演示登录回归路由。
- README 和第二大脑更新。

## In Scope For M4-C.3A

- 新增商品级本机图片库 `product_images`，使用 `product_id + sha256` 去重。
- 图片二进制保存到项目配置解析的本机目录 `data/product-images`，文件名来自服务端 SHA-256。
- 后台提供单图 multipart 上传合同：`POST /api/v1/local-connector/taobao/products/{taobao_product_id}/images`。
- 后台提供商品图片列表和 content 读取接口，不接受任意文件路径参数。
- 支持 JPEG、PNG、WebP；拒绝空文件、超限文件、SVG/HTML、伪造 MIME 和签名不匹配。
- `source_url` 仅作为 HTTPS 元数据保存，服务端不主动请求或下载外部 URL。
- 商品列表展示本机封面图，商品详情展示分类图片库和本机预览。
- 生产 UI 移除硬编码业务 Mock；未实现模块显示等待真实数据或空状态。
- 新增受控 demo 业务数据清理脚本，保留真实商品 `1055488863462`。

## Out of Scope

- 修改 `D:\work\012`
- 复制插件业务代码
- 项目 014 相关工作
- 后台直接登录淘宝、天猫、京东等平台
- 拼多多采集、监控、适配、契约、接口或占位能力
- 后台托管 Cookie、Token、浏览器 Profile、请求头或账号池
- 服务端 Playwright/Selenium 采集
- 商品页面采集
- 真实店铺采集
- 插件任务领取
- 服务端外部图片抓取或外链下载
- 插件端图片选择、图片上传和自动同步
- 正式店铺快照契约
- 店铺目录业务表
- 差异算法
- 定时任务
- 通知发送
- AI 分析
- 正式后台管理能力
- 服务器部署
- 插件手动同步、自动同步、扩展 Origin、配对机制或 Native Messaging
- 天猫后端集成
- 京东后端集成

## Repository Boundary

- 插件端仓库：`D:\work\012`
- 后台系统仓库：`D:\work\012-system`
- 两个仓库是同级独立仓库，不得形成嵌套仓库。
