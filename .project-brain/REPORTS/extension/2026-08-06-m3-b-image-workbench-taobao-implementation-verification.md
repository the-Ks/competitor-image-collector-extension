---
type: project-brain-report
project: "012"
date: "2026-08-06"
status: "implementation-verification"
---

# M3-B 图片采集工作台与淘宝适配实现验证报告

## 报告状态

M3-B 代码实现和离线自动化验证已完成，但新版本 Chrome、本地 Fixture、受限页面和真实淘宝商品页人工验证尚未执行，因此 M3-B 尚未关闭。M2 和 M3-A 也仍保持开放。

## 验证基线

- 项目：012
- 实现分支：`codex/m3-b-image-workbench-taobao`
- 实现前 HEAD：`a6e4a8506cebb508bc8205675ab7cdbc28742309`
- `origin/main`：`bc5d0efd8232a91a9ca65cfe10277bb40cbf2ceb`，本轮未修改
- Node.js：`v24.15.0`
- Chrome 具体版本：`UNKNOWN`
- Windows 具体版本：`UNKNOWN`
- 本轮未运行浏览器，不访问真实淘宝或其他真实网站，不读取 Cookie、Token、LocalStorage、SessionStorage 或浏览器 Profile。

## PASS：实现和本地自动化验证

### 生产实现

- Popup 主按钮改为按用户手势注入或复用图片工作台，并自动调用工作台扫描；次要按钮改为“打开图片工作台”。
- 工作台使用唯一宿主 `project-012-ecommerce-sidebar-host` 和 `open` Shadow DOM，采用大型双栏布局；左侧按 `MAIN`、`DETAIL`、`OTHER` 分组，右侧提供筛选和低质量候选开关。
- 工作台筛选支持类型、最低宽高、格式、来源域名、选择状态和重置，组合逻辑为 AND；筛选不清除选择，分组选择只作用于当前可见结果。
- `item.taobao.com` 首次打开时根据 URL 立即显示 `TAOBAO`；淘宝适配器只使用明确 DOM 区域证据，分类冲突采用 `MAIN > DETAIL > OTHER`，无证据候选进入 `OTHER`。
- 适配器未命中、拒绝或异常时保留 warning 并回退通用发现；其他平台未新增专属适配器。
- Popup 受限页面错误位于主要操作区的 `role="status"`/`aria-live` 容器；后续成功操作会清理旧错误。
- M1/M2 通用发现、URL 去重、来源保留、尺寸回退、低质量标记、下载命名和 Service Worker 下载消息边界继续复用；没有扩大 Manifest 权限。

### 自动化测试

执行命令：

```text
node --test tests/m2-image-quality.test.js tests/m3-a-foundation.test.js tests/m3-b-image-workbench.test.js
```

结果：`40/40 PASS`，`0` 个失败。

- M2：`18/18 PASS`，原测试未删除、跳过或减少。
- M3-A：`11/11 PASS`，覆盖平台识别、注册/回退、唯一宿主、Shadow DOM 和 Service Worker 消息边界。
- M3-B：`11/11 PASS`，覆盖 Popup 工作台注入入口、首次淘宝平台显示、淘宝 DOM 证据、懒加载值、URL 去重、分类优先级、通用 `OTHER` 回退、AND 筛选、选择保留、分组选择、受限页提示位置、重复注入和部分下载失败结果。
- 测试使用 Node 内置 `node:test`、`assert/strict` 和可控 DOM/Chrome API mock，不产生真实网络请求或下载。

### 离线检查

- `node --check`：`extension/core.js`、`extension/adapters.js`、`extension/taobao-adapter.js`、`extension/sidebar.js`、`extension/popup.js`、`tests/m3-b-image-workbench.test.js` 均通过。
- `manifest.json` JSON 解析：`PASS`。
- Manifest 实际权限：`activeTab`、`scripting`、`downloads`；未新增 `host_permissions`、Cookie、Storage 或其他权限：`PASS`。
- PNG 图标路径存在、原有图标源文件未修改：`PASS`（本轮未改图标）。
- 本地通用 Fixture 和新增 `test-fixtures/taobao-image-fixture.html` 为本地/内联 SVG 素材，不连接外部网站：`PASS`（源文件静态检查）。
- 敏感值形态、远程脚本、上传 API 和页面存储读取检查：`PASS`。
- `git diff --check`：`PASS`。

## 候选模型：M3-B 实际字段

工作台实际消费的候选字段为：

| 字段 | 含义 |
| --- | --- |
| `absoluteUrl` | 解析后的绝对图片地址，也是去重和选择主键 |
| `rawValue` | 页面中发现的原始值 |
| `sourceType` | 通用发现来源类型 |
| `tagName` / `attributeName` | 首次发现的标签和属性 |
| `alt` / `title` / `ariaLabel` | 页面可见或无障碍语义元数据 |
| `naturalWidth` / `naturalHeight` | 图片原生尺寸 |
| `renderedWidth` / `renderedHeight` | 页面渲染尺寸 |
| `width` / `height` | 按原生优先、渲染回退得到的有效尺寸 |
| `format` | 从候选 URL 推导的格式，无法可靠判断时为 `UNKNOWN` |
| `hostname` | 候选 URL 的来源域名 |
| `occurrenceCount` | 相同绝对 URL 的出现次数 |
| `sources` | 同一候选的不同发现来源证据 |
| `previewSupported` / `downloadPossible` | 预览和下载能力的协议级提示 |
| `suspicious` / `suspiciousReasons` | M2 低质量标记及具体原因 |
| `qualityStatus` | 当前质量状态，`LOW_QUALITY` 或 `STANDARD` |
| `category` | `MAIN`、`DETAIL` 或 `OTHER` |
| `classificationSource` | `generic-discovery`、`generic-fallback`、`taobao-dom-evidence` 等内部来源 |
| `adapterId` | 产生分类的适配器编号；通用回退为 `null` |
| `scope` | 页面或开放 Shadow DOM 等发现范围 |

与 M1 采集候选结构相比，本轮新增/规范化了有效宽高、格式、域名、质量状态和平台分类元数据；该结构仍是 M1/M3-B 的插件端候选模型，不等于已经冻结的后端快照接口或服务端数据契约。

## INFERRED：证据边界

- 本地淘宝 Fixture 能证明保守选择器、懒加载属性、URL 去重、`MAIN`/`DETAIL`/`OTHER` 和冲突优先级的离线逻辑；不能证明真实淘宝当前 DOM 或其他版本页面的分类完整率。
- `#J_ImgBooth`、`#J_UlThumb`、`#description` 和 `#detail` 是当前实现使用的结构证据入口；其在真实淘宝不同页面中的持续适用性仍需人工确认。
- 工作台和 Popup 仍是独立的页面内存状态，下载通过 Service Worker 消息边界完成；长期跨入口状态共享尚未冻结。

## NOT_RUN：等待用户人工验证

- 在 Chrome 中重新加载新版本扩展并确认 Popup 点击“扫描当前页面”自动打开工作台。
- 本地 `test-fixtures/generic-image-fixture.html` 和 `test-fixtures/taobao-image-fixture.html` 的实际 Chrome 扫描、分组、低质量开关、筛选、选择、收起/展开和重复注入。
- `item.taobao.com` 真实商品页首次平台显示、主图/详情图/推荐图/Logo 分类准确性和无法分类结果。
- 单张、三张批量、部分失败和状态未确认的真实下载反馈。
- `chrome://extensions/` 等受限页面错误是否无需滚动即可看到。
- 动态懒加载完整率、其他网站兼容性、跨域 iframe、CSP、防盗链、大量图片性能、Chrome/Windows 具体版本。
- M2 和 M3-A 原有人工验收项目。

## 非目标与安全边界

- 未实现淘宝之外的平台适配器、HTTP/云端上传、后端、数据库、评论、AI、商品监控或定时任务。
- 未读取或上传 Cookie、Token、LocalStorage、SessionStorage、浏览器 Profile 或登录信息。
- 未创建真实网络请求，未运行浏览器，未修改或合并 `main`，未创建 PR。

## 当前结论

M3-B 本地实现与自动化验证为 `PASS`，M3-B 整体状态为开放；必须等待用户控制的 Chrome、Fixture 和真实淘宝商品页人工验证，不得据此宣布 M2、M3-A 或 M3-B 关闭。
