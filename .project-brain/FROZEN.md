# FROZEN - 项目 012 后台系统

## Frozen In Initialization

- 当前阶段固定为 INITIALIZED_ONLY。
- 本轮只建立独立仓库和第二大脑。
- 本轮不开始后台业务开发。
- 本轮不修改 `D:\work\012`。
- 本轮不涉及项目 014。

## Frozen Architecture Boundaries

- 插件负责在用户已登录的浏览器环境中读取电商页面。
- 后台不直接登录淘宝、京东、拼多多等平台。
- 后台不托管 Cookie、Token、浏览器 Profile 或账号池。
- 后台与插件未来只通过版本化接口契约对接。

## Frozen Git Boundaries

- 默认本地 Git。
- 不配置 remote。
- 不创建 GitHub 仓库。
- 不 push。
- 初始化提交后，从 `main` 创建 `codex/m0-system-foundation` 分支。
- 创建后续分支后，不继续开发 M0。
