# AGENTS.md - 项目 012 后台系统

## 项目身份

- 项目暂定名：项目 012 后台系统 / 012-system
- 当前阶段：M4_C3A_LOCAL_PRODUCT_IMAGE_LIBRARY
- 本仓库路径：`D:\work\012-system`
- 插件端仓库路径：`D:\work\012`

## 强制边界

- `D:\work\012-system` 与 `D:\work\012` 必须完全独立。
- 只在本仓库内工作，除非用户明确要求只读核验其他目录。
- 不得修改 `D:\work\012`。
- 不得复制插件业务代码。
- 不涉及项目 014。
- 不创建 remote，不 push，不发布，不部署，除非用户明确授权。

## 架构边界

- 后台负责监控任务、快照接收、历史存储、差异分析、状态展示和后续通知。
- 插件负责在用户已登录的浏览器环境中读取电商页面。
- 后台不直接登录淘宝、天猫、京东等平台；拼多多不进入本项目支持范围。
- 后台不托管 Cookie、Token、浏览器 Profile 或账号池。
- 后台与插件未来只通过版本化接口契约对接。

## 当前已允许内容

M1_UI_R3_2_SILK_STACK_ACCENT_CORRECTIONS 已允许建立：

- FastAPI
- SQLite 本地开发数据库边界
- SQLAlchemy 2 engine/session 基础
- Alembic 空业务表 baseline revision
- 健康检查、就绪检查和能力声明接口
- 测试基线
- UI V1 概念文档
- React / TypeScript / Vite 前端演示壳
- 仅使用模拟数据的页面导航、筛选、弹窗和展示交互
- 店铺监控列表与店铺详情的模拟 UI
- 店铺扫描完整性、疑似下架、确认下架、缺货和补货的 UI 语义展示
- 客户可读的数据对比、变化中心、行内趋势展开和本地 Mock 图表展示
- 暗色电商情报看板视觉系统
- 上下文相关顶部操作、页面主标题去重和详情页返回入口
- 店铺今日动态统计范围、涉及店铺数和 Mock 商品下钻
- 数据总览今日重点变化和需要关注摘要
- 数据总览店铺动态 KPI 响应式栅格
- 变化中心单商品趋势主图加指标摘要布局
- sticky topbar 滚动偏移规则
- 商品详情价格、平台展示销量、销量增量、库存、优惠、图片/状态多指标演示
- 平台展示销量与真实成交量的语义隔离
- 明亮、圆润、丝绸光影质感的黑白灰前端演示视觉系统
- 演示登录页、演示账户页和仅内存存在的演示会话
- 后台路由保护与深层链接演示登录返回
- 桌面常驻编辑式侧栏菜单
- 数据总览关键区块 Hover 上浮和 Portal/fixed 浮层详情
- 共享 `Badge` / `StatusBadge` 垂直居中规范
- 原始主内容业务卡片 ScrollStack 层叠展示，不再使用右侧或顶部“已浏览模块”伪导航
- ReactBits Silk 本地 Shader 背景、WebGL fallback、reduced-motion 和页面隐藏暂停
- 店铺每日变化趋势零基线、多曲线图例显隐、扫描不完整断线和状态语义拆分
- 全站 Motion Token、稳定 Tooltip/Popover 浮层原则和 reduced-motion 样式
- Silk 可见性参数、轻量遮罩和单一 fixed Canvas 背景层
- 商品 Mock 主色辅助识别、归一化、内存缓存和中性 fallback
- 店铺详情 01-08 原始业务模块同级 ScrollStack 几何结构
- ScrollStack 动态透明底部 runway、标题点击 hash 回跳和 1024px 页面横向溢出修复
- R3.2 客户演示截图和 live UI 验证记录
- R3.2R1 Silk 登录页清晰模式与登录后柔化降噪模式
- R3.2R1 登录前后同一 Silk Canvas 复用、shader uniform 平滑过渡和前景清晰验证
- R3.2R1 客户演示截图和 live UI 验证记录
- M4-C.1 淘宝本机可见商品快照接收、严格合同校验、SQLite 存储、幂等快照和后台商品展示基础
- M4-C.1 只读核对插件合同 `taobao-visible-product.v1`、`TAOBAO`、`VISIBLE_PAGE` 和 `taobao-selector-contract.v1`
- M4-C.1 本机接收固定在 `127.0.0.1:18012`，不新增 wildcard CORS、局域网监听或公网入口
- M4-C.3A 后台系统端商品级本机图片库、`product_images` 模型和 Alembic migration `20260815_0003`
- M4-C.3A 单张图片 multipart 上传合同、服务端 SHA-256 去重、JPEG/PNG/WebP 签名校验和本机文件保存
- M4-C.3A 商品图片列表/content 读取接口、商品列表本机封面和商品详情分类图库
- M4-C.3A 生产页面 Mock 业务数据移除、demo 业务数据受控清理脚本和本地验证证据

## 当前禁止开发内容

M4_C3A_LOCAL_PRODUCT_IMAGE_LIBRARY 阶段不得实现：

- 真实登录 API
- 用户表、账户表、权限表或数据库迁移
- Token、JWT、Refresh Token 或真实权限认证
- 商品页面采集
- 真实店铺采集
- 插件任务领取
- 服务端外部图片抓取或淘宝图片下载
- 正式店铺快照契约
- 差异算法
- 定时任务
- 通知发送
- AI 分析
- 插件手动同步、自动同步、扩展 Origin、配对机制或 Native Messaging
- 插件端图片选择、插件真实上传、图片自动同步、图片变化检测、图片删除/编辑或云端存储
- 正式后台管理能力
- 服务器部署
- 拼多多采集、监控、适配、契约、接口或占位能力
- 把 R2/R2.1 的销量、图表、布局、图片版本或状态时间线 Mock 字段升级为正式 payload、快照字段或后端响应模型
- 把 R3/R3.1R/R3.2/R3.2R1 的演示登录、账户字段、主内容 ScrollStack、Silk 背景、Silk route presentation、商品主色视觉、浮层详情或 Motion Token 升级为正式后台能力

## 工作规则

- 先读 `.project-brain/CURRENT.md`、`.project-brain/SCOPE.md`、`.project-brain/FROZEN.md`、`.project-brain/NEXT.md`。
- 涉及项目定位、边界或阶段变化时，必须同步更新第二大脑。
- 区分 KNOWN、INFERRED、UNKNOWN，不得把推测写成事实。
- 真实改动代码或文档，不用表面化的 if 嵌套掩盖问题。
- 有更好的工程方案或发现逻辑漏洞时，直接指出并给出理由。
- 开发前检查 Git 状态，保护已有未提交改动。
