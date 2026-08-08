---
type: project-brain-report
project: "012"
milestone: "M3-B Side Panel workbench interaction redesign"
status: "implemented-automated-pass-manual-not-run"
date: "2026-08-08"
---

# Side Panel 图片工作台交互改版实现与自动验证

## KNOWN：任务边界

- 本轮只修改 Side Panel 图片工作台的展示和交互：顶部残留视觉元素、筛选抽屉、`MAIN`/`DETAIL` 展示画廊和统一动效。
- 本轮未修改 `extension/taobao-adapter.js`、`extension/tmall-adapter.js`、图片发现规则、`MAIN`/`DETAIL`/`OTHER` 分类规则、排序、去重、下载协议或 Manifest 权限。
- 本轮未访问真实淘宝/天猫或其他真实网站，未控制 Chrome，未执行真实下载，未读取 Cookie、Token、LocalStorage、SessionStorage 或浏览器 Profile。

## KNOWN：顶部残留元素来源

- 用户指出的顶部目标先记录为“无响应视觉残留”，不是已证实的开关或 checkbox。
- 真实代码来源位于 `extension/sidebar.js`：旧网页覆盖式工作台仍创建 `.resize-handle` 宽度调整按钮和 `.handle` 收起/展开按钮；原生 Side Panel 模式此前主要依赖 CSS 隐藏这些控件。
- 同一区域的顶部通知 `.notice` 也依赖 `hidden` 属性隐藏；本轮明确保留 `.notice[hidden], .notice-close[hidden] { display: none; }`，避免空通知胶囊残留。
- 第一提交已使原生 Side Panel 模式只挂载 `panel`，不再创建 `.resize-handle` 或 `.handle`，并限制相关事件监听只在非原生网页覆盖模式注册。

## KNOWN：筛选抽屉

- `图片结果` 工具栏新增唯一入口 `.filter-toggle`，文本为“筛选”或“筛选（N）”。
- 抽屉 DOM 为 `aside.filter-panel#project012-filter-drawer`，具有 `aria-label="筛选条件"`；按钮具有 `aria-controls` 和随状态更新的 `aria-expanded`。
- 状态模型新增 `state.filterDrawerOpen`，默认 `false`。
- 布局方式：`.workspace` 默认使用 `grid-template-columns: minmax(0, 1fr) 0px`，筛选区关闭时不占布局宽度；打开时切到 `minmax(0, 1fr) minmax(240px, 280px)`，结果区与抽屉共同参与布局，抽屉不覆盖图片。
- 关闭抽屉不会重置筛选值；`Esc` 或“关闭”按钮会关闭抽屉并把焦点返回“筛选”按钮。
- 只有“重置筛选”恢复默认筛选值；本轮将“包含低质量图片”纳入重置，恢复默认隐藏低质量候选。
- `包含低质量图片` 控件保留在抽屉内，继续切换 `state.showSuspicious`，不是标注模式或导出报告入口。

## KNOWN：手风琴画廊

- 普通模式中 `MAIN` 分组改为横向手风琴容器 `.main-accordion`：
  - 1 张主图使用 `is-single`。
  - 2 至 3 张主图使用 `is-few`。
  - 4 张及以上使用 `is-many`，hover/focus 当前卡片时平滑扩大为主导图，其余卡片收窄但不消失。
- 普通模式中 `DETAIL` 分组改为纵向手风琴容器 `.detail-accordion`：
  - 折叠态显示压缩预览。
  - hover/focus 当前详情图时增加当前卡片高度，图片回到 `object-fit: contain`，超长图在当前图片区域内滚动查看。
- `OTHER` 分组、全部候选/标注模式和标注报告导出继续沿用既有业务规则。
- 手风琴 hover/focus 只添加临时 UI class，不改变候选分类、排序、选中状态或下载结果。

## KNOWN：动效语义边界

- CSS motion token 统一为 `--motion-fast`、`--motion-base`、`--motion-drawer`、`--motion-ease`、`--motion-pop`。
- 普通按钮点击使用短暂 `button-pop` 回弹；适用入口包括重新扫描、筛选、重置筛选、模式切换、导出、选择和保存按钮。
- 错误晃动只用于 `statusType === "error"` 的顶部通知；普通成功和 warning 不触发晃动。
- 成功粒子只用于重要成功反馈：
  - 重新扫描成功并取得候选图片。
  - 保存图片完全成功且成功数量大于 0。
- 成功粒子是少量一次性 DOM 节点，动画结束或 fallback 时间到达后立即移除，不拦截鼠标，不无限循环。
- `prefers-reduced-motion: reduce` 下不产生成功粒子，错误晃动关闭，手风琴大幅动效降级；必要的状态变化仍保留。

## 自动化验证

- 原始任务起始基线：`cda2d8984aba91ea3d162f31310b61c18f2a0601`，修改前报告为 `85/85 PASS`。
- 第一提交后继续点：`e4b184dbb2f60abefc182d16ee54b0d30d7b0679`，工作区 clean，完整测试为 `86/86 PASS`。
- 第二阶段新增测试数量：4。
- 相关测试：`node --test tests\m3-b-1-workbench-ux-classification.test.js` -> `35/35 PASS`。
- 当前完整测试：`node --test tests\*.js` -> `90/90 PASS`。
- 覆盖项包括：抽屉默认关闭和 ARIA、关闭不重置筛选、重置恢复默认、非默认筛选计数提示、MAIN 横向手风琴、DETAIL 纵向手风琴、hover/focus 不改分类或选中、成功粒子清理、错误晃动边界、reduced-motion 降级、顶部残留控件不再创建。

## Manifest 与安全边界

- Manifest 权限保持：`activeTab`、`scripting`、`downloads`、`sidePanel`。
- `host_permissions`：无。
- `optional_host_permissions`：无。
- 未新增远程脚本、CDN、动画库、网络请求、遥测、后端、数据库、云端上传、AI 或商品监控。

## 真实人工验收状态

- 新筛选抽屉、手风琴画廊、动效和顶部残留清理后的真实 Chrome 界面重新加载确认：`NOT_RUN`。
- M3-B.2D 淘宝富文本详情分类既有人工复验继续保持：`MANUAL PASS`，边界仍仅为此前两个 `DETAIL` 失败商品的修复回归通过。
- 淘宝全站永久通用性：`NOT CLAIMED`。
- 本报告不声明新布局、动效或所有真实商品页面均已人工通过。
