# system 模块工作规则

本目录是项目 012 统一仓库中的本机系统模块。

## 项目身份

- Canonical repository: `D:\work\012`
- 模块路径：`D:\work\012\system`
- 唯一活动第二大脑：`D:\work\012\.project-brain`
- 旧独立仓库 `D:\work\012-system` 只作为安全副本保留，不再作为活动开发入口。

## 必读上下文

从仓库根目录读取：

- `.project-brain/CURRENT.md`
- `.project-brain/SCOPE.md`
- `.project-brain/FROZEN.md`
- `.project-brain/NEXT.md`
- `.project-brain/ROADMAP.md`
- `.project-brain/DECISIONS.md`

本目录内不得重新维护独立 `.project-brain`。

## 模块职责

- FastAPI 本机 API
- SQLite 本机存储
- 商品快照幂等保存
- 本机图片文件库
- React/Vite 本机系统前端
- 商品列表、详情、图库和历史展示

## 禁止事项

- 不直接登录淘宝、天猫、京东等平台。
- 不保存 Cookie、Token、浏览器 Profile、Storage 或账号池。
- 不实现验证码/风控绕过。
- 不新增公网监听、云端上传、自动同步、Tauri、MySQL、多租户或 SaaS，除非用户明确授权。
- 不修改插件合同、selector contract、`taobao-visible-product.v1` 或图片 multipart 合同，除非当前任务明确授权。
- 不删除、覆盖或清理 `system\data`、旧 `D:\work\012-system` 或用户备份。

## 开发规则

- 开始前核验 Git 状态并保护未提交修改。
- 代码改动必须有测试或明确验证。
- 数据库迁移必须通过 Alembic。
- 本机运行数据必须保持 Git ignored。
- 所有长期事实写入根 `.project-brain`。
