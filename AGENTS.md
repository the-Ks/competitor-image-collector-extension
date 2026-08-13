# AGENTS.md - 项目 012 后台系统

## 项目身份

- 项目暂定名：项目 012 后台系统 / 012-system
- 当前阶段：M1_UI_CLIENT_VISUALIZATION_REWORK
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

M1_UI_CLIENT_VISUALIZATION_REWORK 已允许建立：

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

## 当前禁止开发内容

M1_UI_CLIENT_VISUALIZATION_REWORK 阶段不得实现：

- 商品页面采集
- 真实店铺采集
- 快照接收接口
- 插件任务领取
- 商品图片下载
- 业务数据表
- 正式商品快照契约
- 正式店铺快照契约
- 差异算法
- 定时任务
- 通知发送
- AI 分析
- 真实 API 接入
- 正式后台管理能力
- 服务器部署
- 拼多多采集、监控、适配、契约、接口或占位能力

## 工作规则

- 先读 `.project-brain/CURRENT.md`、`.project-brain/SCOPE.md`、`.project-brain/FROZEN.md`、`.project-brain/NEXT.md`。
- 涉及项目定位、边界或阶段变化时，必须同步更新第二大脑。
- 区分 KNOWN、INFERRED、UNKNOWN，不得把推测写成事实。
- 真实改动代码或文档，不用表面化的 if 嵌套掩盖问题。
- 有更好的工程方案或发现逻辑漏洞时，直接指出并给出理由。
- 开发前检查 Git 状态，保护已有未提交改动。
