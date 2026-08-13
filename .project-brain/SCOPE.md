# SCOPE - 项目 012 后台系统

## In Scope For M0

- FastAPI 应用工厂
- 健康检查接口
- 数据库就绪检查接口
- 能力声明接口
- Pydantic settings 配置层
- SQLAlchemy 2 engine/session 基础
- Alembic baseline revision
- SQLite 本地开发数据库边界
- 测试基线
- 第一版前端产品结构设计文档
- README 和第二大脑更新

## Future Product Scope

- 监控任务管理
- 快照接收
- 历史存储
- 差异分析
- 状态展示
- 后续通知
- 与插件端的版本化接口契约

## Out of Scope

- 访问或修改 `D:\work\012`
- 复制插件业务代码
- 项目 014 相关工作
- 后台直接登录淘宝、京东、拼多多等平台
- 后台托管 Cookie、Token、浏览器 Profile 或账号池
- 服务端 Playwright/Selenium 采集
- 服务端模拟用户账号池采集
- 商品页面采集
- 快照接收接口
- 插件任务领取
- 商品图片下载
- 业务数据表
- 差异算法
- 定时任务
- 通知发送
- AI 分析
- React/Vue 前端
- 服务器部署

## Repository Boundary

- 插件端仓库：`D:\work\012`
- 后台系统仓库：`D:\work\012-system`
- 两个仓库是同级独立仓库，不得形成嵌套仓库。
