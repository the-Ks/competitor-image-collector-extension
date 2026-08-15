# 项目 012 工作规则

## 项目身份

- Canonical repository: `D:\work\012`
- 插件模块：`extension\`、`tests\`
- 本机系统模块：`system\`
- 唯一活动第二大脑：`.project-brain\`
- 旧 `D:\work\012-system` 只作为暂存安全副本，未获授权不得删除、修改、清理或继续作为开发入口。

## 每次任务开始

先读取：

- `.project-brain/CURRENT.md`
- `.project-brain/SCOPE.md`
- `.project-brain/FROZEN.md`
- `.project-brain/NEXT.md`
- `.project-brain/WRITE_POLICY.md`

如任务涉及总路线或跨模块决策，同时读取：

- `.project-brain/ROADMAP.md`
- `.project-brain/DECISIONS.md`

当前用户指令优先于本文件；默认不读取 `.project-brain/ARCHIVE`。

## 工作边界

1. 真实改代码或文档，不用表面化的 `if` 嵌套掩盖问题。
2. 开始前核验路径、Git 分支、HEAD、工作区和 remote；保护已有未提交修改。
3. 不得 reset、stash、clean、丢弃或覆盖用户修改，除非用户明确授权。
4. 不自动 push、PR、merge main、修改 remote、发布或部署。
5. 不得读取、修改、迁移或引入 008 项目的知识、代码、路径或历史事实。
6. 不自动访问真实电商网站；用户正常登录和浏览由用户负责。
7. 插件和系统不得自动登录、绕过验证码、绕过风控、读取 Cookie/Token/Storage/Profile。
8. 不得把密码、Token、Cookie、账号、登录态、完整 DOM、XPath、动态 class 或客户敏感数据写入仓库。
9. 未经授权不得实现云同步、Tauri、MySQL、多租户、自动同步、天猫/JD 扩展或 SaaS 能力。
10. 只有完成并验证一个完整任务后，才判断是否需要更新第二大脑。

## 事实分类

- KNOWN：用户明确确认，或已通过当前项目检查验证的事实。
- INFERRED：根据 KNOWN 推导出的设计理解，但尚未得到用户正式确认。
- UNKNOWN：仍需用户决定、验证或补充的信息。

写入第二大脑时必须保留这三类标签，不得把 INFERRED 提升为 KNOWN。

## 模块规则

- 插件模块继续负责用户浏览器内可见页面读取、图片选择、本地下载和手动推送。
- 系统模块继续负责本机 API、SQLite 持久化、图片文件保存、商品列表/详情/图库展示。
- 两者通过版本化合同协作，不共享 Cookie、Token、Storage、Profile 或浏览器登录态。
- `system\.project-brain` 不再是活动第二大脑；系统模块约束也必须写入根 `.project-brain`。

## 任务结束报告

每次最终报告必须明确说明第二大脑是否更新，并使用以下格式之一：

```text
第二大脑：已更新……
```

或者：

```text
第二大脑：无需更新，原因……
```
