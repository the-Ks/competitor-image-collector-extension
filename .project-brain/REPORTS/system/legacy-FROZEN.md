---
type: project-brain-legacy-system-report
project: "012"
source: "012-system"
status: "m5-migrated"
---

# FROZEN - 项目 012 后台系统

## Frozen Architecture Boundaries

- 插件负责在用户已登录的浏览器环境中读取电商页面。
- 后台不直接登录淘宝、天猫、京东等平台。
- 拼多多正式排除在本项目采集和监控支持范围之外。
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
- 客户可读性优先于装饰性图表。
- 图表必须绑定具体商品或店铺及单一指标，不得用无坐标、无单位、无精确数据的装饰线条替代。

## Frozen M4-C.1 Boundaries

- M4-C.1 只建设本机系统端的淘宝可见商品快照接收、存储、查询和后台展示基础。
- 本机接收固定为 `127.0.0.1:18012`，不得绑定 `0.0.0.0`、局域网或公网。
- M4-C.1 只接受 `taobao-visible-product.v1`、`TAOBAO`、`VISIBLE_PAGE` 和 `taobao-selector-contract.v1`。
- M4-C.1 不接入插件真实发送，不实现手动同步、自动同步、扩展 Origin、配对机制或 Native Messaging。
- M4-C.1 不访问真实淘宝，不读取浏览器资料，不保存 Cookie、Token、浏览器 Profile、请求头或账号池。
- M4-C.1 不传输图片，不做差异分析、通知、AI 分析、桌面 App 或服务器部署。

## Frozen M4-C.3A Boundaries

- M4-C.3A 只在后台系统端建立商品级本机图片库、单图接收合同、本机读取接口、前端封面/图库展示和 demo 业务数据清理。
- 图片上传必须绑定已存在的淘宝商品，不隐式创建残缺商品。
- 图片文件名由服务端根据实际文件 SHA-256 生成，禁止使用客户端文件名作为存储路径。
- `source_url` 只作为 HTTPS 元数据记录；后台不得根据任意 URL 抓取、下载或代理外部图片。
- 本轮不修改 `D:\work\012` 插件，不实现插件图片选择、插件真实上传、自动同步、图片变化检测、图片删除/编辑、云端存储或 Tauri/App 打包。
- `M4_C3A_REAL_PLUGIN_IMAGE_UPLOAD = NOT_RUN`，不得把匿名本机验证冒充为真实插件上传。

## Frozen M4-C.3AR Boundaries

- M4-C.3AR 只修改后台系统仓库内的商品列表前端交互、商品主图浅色主题、受控测试数据清理脚本、测试和第二大脑记录。
- 商品主色只从本机系统已保存图片通过前端同源 Canvas 提取，不请求淘宝、天猫、京东或其他外部图片。
- 主色只用于低饱和浅色视觉辅助，不进入数据库字段，不改变 API 合同，不代表业务状态语义。
- 测试数据清理必须由显式脚本手动 dry-run/apply 执行，不进入系统启动流程，不按普通 `ANON` 或主观标题判断批量删除。
- M4-C.3AR 不修改插件端仓库，不修改图片上传合同、`taobao-visible-product.v1`、multipart 字段、`127.0.0.1:18012` 或 Vite `/api` proxy。
- REPOSITORY_MERGE = NOT_STARTED，仓库合并必须等待用户另行授权。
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
