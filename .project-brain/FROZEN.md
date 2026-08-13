# FROZEN - 项目 012 后台系统

## Frozen Architecture Boundaries

- 插件负责在用户已登录的浏览器环境中读取电商页面。
- 后台不直接登录淘宝、京东、拼多多等平台。
- 后台不托管 Cookie、Token、浏览器 Profile 或账号池。
- 后台与插件未来只通过版本化 API 契约对接。
- 后台与插件继续物理隔离。
- 项目 014 与本项目无关。

## Frozen M1-UI Boundaries

- M1 只实现 UI 演示壳。
- M1-UI.1 只实现店铺监控模拟 UI。
- 所有页面使用模拟数据。
- UI 展示类型不是正式快照契约。
- 前端没有调用后端业务 API。
- 前端没有连接插件端。
- 当前不能创建真实监控任务。
- `admin_ui=false` 继续保持。
- 真实数据尚未获得，禁止冻结字段模型。
- 店铺 UI 类型不是正式店铺快照契约。
- 真实店铺采集仍由插件端负责。
- 店铺列表扫描与商品详情检查是两条不同能力。
- 单次目录缺失不得确认下架。
- 扫描不完整不得生成新增、上下架、缺货或补货结论。
- 缺货和补货受地区、SKU 和账号口径影响。
- M1 不创建业务表。
- M1 不实现快照接收。
- M1 不使用 Playwright 或 Selenium。
- M1 不引入 Tailwind、Ant Design、Material UI、大型后台模板、外部 CDN、远程字体或远程图片。

## Frozen Git Boundaries

- 默认本地 Git。
- 不配置 remote。
- 不创建 GitHub 仓库。
- 不 push。
- 不合并 `main`。

## Frozen UI V1 Exclusions

- AI 分析
- 支付
- 套餐
- 复杂角色权限
- 服务端自动登录电商平台
- 服务端 Playwright 采集
- 账号池
- Cookie 托管
- 验证码绕过
- 真实店铺采集
- 正式店铺快照契约
- 店铺目录业务表
