# Claude Code 项目指导

本文件是项目 012 的只读协作入口。当前 canonical repository 是 `D:\work\012`；插件和本机系统已在 M5 进入统一仓库。

## 每次工作前必须读取

@AGENTS.md
@.project-brain/HOME.md
@.project-brain/CURRENT.md
@.project-brain/SCOPE.md
@.project-brain/FROZEN.md
@.project-brain/NEXT.md
@.project-brain/WRITE_POLICY.md

跨模块、路线或产品边界任务还必须读取：

@.project-brain/ROADMAP.md
@.project-brain/DECISIONS.md

## 工作角色与优先级

- 用户当前指令最高优先级。
- 其次参考 FROZEN、CURRENT、SCOPE、ROADMAP、DECISIONS。
- 可以按任务需要读取 `.project-brain/REPORTS/`、插件代码和 `system/` 代码。
- 未获用户明确授权时，不主动修改文件、安装依赖、提交、push、部署或发布。

## 安全与事实边界

- 不读取或输出 Cookie、密码、Token、浏览器 Profile、Storage、完整 DOM、XPath 或敏感客户数据。
- 不确定内容使用 UNKNOWN。
- 推导但尚未确认的内容使用 INFERRED。
- 不得把推测写成事实。
- 发现信息冲突或授权不足时，停止当前动作并请求用户确认。

## 当前边界

- `system/` 是统一仓库内的本机系统模块，不再是独立活动项目。
- `system/.project-brain` 不再维护；所有新事实写入根 `.project-brain`。
- 旧 `D:\work\012-system` 只作为安全副本保留，未获授权不得修改或删除。
