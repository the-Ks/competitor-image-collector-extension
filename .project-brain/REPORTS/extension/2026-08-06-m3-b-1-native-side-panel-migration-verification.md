---
type: project-brain-report
project: "012"
date: "2026-08-06"
status: "implementation-verification"
---

# M3-B.1 第 3 轮原生 Side Panel 迁移与交互实现验证报告

## 报告结论

本轮将工作台入口迁移到 Chrome 原生 Side Panel，移除网页覆盖式工作台入口，并补充图片卡片、预览、拖拽、内容桥通信和状态清理的离线验证。Node 自动化回归为 `57/57 PASS`。真实 Chrome 交互尚未执行，真实淘宝分类仍为 `FAILED/NOT_RUN`；M3-B.1 状态保持 `IMPLEMENTED / MANUAL ACCEPTANCE FAILED`，不能关闭。

## 验证基线

- 项目：012
- 分支：`codex/m3-b-1-workbench-ux-classification`
- 本轮开始 HEAD：`be36566fa935e6ca7c41914c3cc050193c3b6ec8`
- `origin/main`：未修改；本轮不访问真实网站、不运行 Chrome。
- 浏览器：未运行，具体版本 `UNKNOWN`
- 操作系统：Windows，具体版本 `UNKNOWN`
- Node.js：`v24.15.0`
- 本轮未读取或上传 Cookie、Token、LocalStorage、SessionStorage、浏览器 Profile 或登录信息。

## PASS：原生 Side Panel 实现

- Manifest 保持 Manifest V3，实际权限为 `activeTab`、`scripting`、`downloads`、`sidePanel`，无 `host_permissions`。
- 工具栏 action 不再配置 `default_popup`；`side_panel.default_path` 指向 `side-panel.html`。
- Service Worker 配置 `openPanelOnActionClick: true`。
- `side-panel.html` 承载工作台；用户点击“重新扫描”后，`side-panel.js` 按需注入 `content-bridge.js`，通过 `PROJECT_012_SCAN_PAGE` 消息取得当前活动页结果。
- 内容桥注册幂等；扫描通信失败会返回明确错误，工作台 busy 状态结束；标签页 URL 变化会清空旧候选。
- 网页固定覆盖层、网页宿主和网页 Shadow DOM 注入不再作为当前工具栏入口；旧 Popup 文件未删除，但 action 不再指向它。

## PASS：图片卡片、预览和分类交互离线验证

- 默认状态通过 CSS 隐藏卡片操作层和信息层，不为隐藏内容增加卡片顶部高度。
- 图片主体点击、复选框选择和取消选择、持久绿色选中描边/勾选标记、预览按钮事件隔离和焦点恢复通过可控 DOM 测试。
- 预览保持原比例并使用 `object-fit: contain`；加载失败显示明确提示；关闭按钮、Esc 和遮罩关闭通过测试。
- 6px 移动阈值和拖拽结束抑制点击通过测试；MAIN、DETAIL、OTHER 三组覆盖六个方向的双向拖拽，同组/无效投放不重复或误改动候选。
- 拖拽后候选 URL、尺寸、格式、来源域名和选择状态保留，人工分类写入 `classificationSource: "MANUAL"`。
- 初始空闲通知完全隐藏；错误通知可见并在扫描通信失败后保持错误反馈。

## PASS：自动化回归

执行命令：

```text
node --test tests/m2-image-quality.test.js tests/m3-a-foundation.test.js tests/m3-b-image-workbench.test.js tests/m3-b-1-workbench-ux-classification.test.js
```

结果：`57/57 PASS`，`0` 个失败。

- M2：`18/18 PASS`
- M3-A：`11/11 PASS`
- M3-B：`11/11 PASS`
- M3-B.1：`17/17 PASS`

测试使用 Node 内置 `node:test`、`assert/strict` 和可控 DOM/Chrome API mock，不产生真实下载、不访问公网。

## NOT_RUN：人工验收与真实页面边界

- 真实 Chrome 原生 Side Panel 的打开、网页缩小、Chrome 宽度控制、关闭恢复、扫描、拖拽、预览、通知和下载：`NOT_RUN`。
- 本地 Fixture 在真实 Chrome 中的完整交互：`NOT_RUN`。
- 真实 `item.taobao.com` 主图、详情图、Logo、推荐图和广告分类准确性：`FAILED/NOT_RUN`；没有新的真实页面通过证据。
- 真实 `detail.tmall.com` 分类准确性：`UNKNOWN/NOT_RUN`。
- 动态懒加载、跨域 iframe、closed Shadow DOM、CSP、防盗链、大量图片性能和其他网站兼容性：`NOT_RUN`。
- 单张、批量、部分失败、全部失败和状态未确认的真实下载反馈：`NOT_RUN`。

## 当前状态

M3-B.1 本轮代码和离线自动化验证已完成，但人工验收仍失败/未运行，不能宣布 M3-B.1 通过或关闭。下一步只能由用户控制 Chrome 执行人工验收；本轮没有访问真实网站、控制浏览器、修改 `main` 或进入其他平台/上传/后端/监控功能。
