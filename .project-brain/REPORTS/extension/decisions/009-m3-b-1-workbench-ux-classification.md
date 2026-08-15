---
type: project-brain-decision
project: "012"
id: "DEC-009"
status: "accepted"
date: "2026-08-06"
---

# DEC-009：M3-B.1 真实商品分类与图片工作台交互修正

## 决策状态

本记录冻结 M3-B.1 的实现边界和验收口径。代码和 Node 离线自动化验证已完成；新版 Chrome、Fixture 页面实际交互、真实淘宝/天猫页面分类和真实下载仍为 `NOT_RUN`，因此 M3-B.1 尚未关闭。M2、M3-A、M3-B 也继续保持开放。

## KNOWN：平台适配范围和分类原则

- 淘宝适配器继续只处理 `item.taobao.com`。
- 新增天猫适配器，但适用范围严格限制为 `detail.tmall.com`；其他天猫子域名和仿冒域名不命中该适配器。
- 淘宝和天猫适配器都使用 `adapterId`、`supportedPlatform`、`canHandle(context)`、`discover(context)` 接口，并通过共享结构化证据辅助模块复用读取和分类流程。
- `MAIN` 只能来自商品主图/gallery 的明确 DOM 区域证据；`DETAIL` 只能来自商品详情描述的明确 DOM 区域证据。尺寸、长宽比和页面位置不能单独产生分类。
- 无法证明属于主图或详情图的候选进入 `OTHER`；适配器拒绝、未命中或异常时回退通用发现，保留 warning，并将候选归入 `OTHER`。
- Logo、导航/功能图标、头像、推荐、广告和明显装饰图只进行低质量标记，默认隐藏但可通过“包含低质量图片”找回，不永久删除。

## KNOWN：工作台和 Popup 交互

- 工作台固定右侧停靠，默认宽度约为视口的 48%，受最小/最大宽度限制；左边缘拖动手柄调整宽度，不支持整块自由拖动。小屏幕接近全屏，宽度只在当前实例生命周期内保留。
- 继续使用普通 DOM 唯一宿主和 `open` Shadow DOM；重复注入和重新扫描复用同一实例，不重复创建工作台或 Shadow Root。
- 工作台使用暗色半透明界面，图片保持原色和不透明；`MAIN`、`DETAIL`、`OTHER` 三组使用原比例瀑布流，图片失败显示占位，不使用 `object-fit: cover`。
- `OTHER` 候选可以拖入 `MAIN` 或 `DETAIL`，并提供“移入主图/移入详情图”键盘等价操作。人工分类写入 `classificationSource: "MANUAL"`，优先级为 `MANUAL > ADAPTER > GENERIC`，不改变 URL、来源或选择状态。
- 底部白色状态栏取消；工作台顶部中央只保留一个可替换的浮动通知层，扫描/下载持续状态、成功、警告和失败使用不同状态，错误可关闭并设置合适的 `role`、`aria-live`、`aria-atomic`。
- 选择数量只进入按钮文案 `保存选中图片（N）`，不重复弹出“已选择 N 张”通知。
- Popup 扫描成功只等待工作台返回“已接收启动任务”确认；确认后清理旧状态并关闭 Popup，不等待完整扫描结束。注入失败或受限页面不关闭，错误仍显示在 Popup 主要操作区。

## KNOWN：安全和兼容边界

- Manifest 权限保持 `activeTab`、`scripting`、`downloads`，不新增 `storage`、`host_permissions`、`cookies`、`webRequest` 或全局 `tabs` 权限。
- 不实现淘宝/天猫之外的平台专属适配器；其他平台继续使用通用兜底。
- 不读取或上传 Cookie、Token、LocalStorage、SessionStorage、密码、浏览器 Profile 或登录信息，不实现上传、后端、评论、AI、商品监控或定时任务。

## INFERRED：实现边界

- 本地淘宝和天猫 Fixture 可以证明当前选择器、证据优先级、去重和回退逻辑；不能证明真实平台页面版本的分类完整率。
- 当前噪声低质量标记依赖候选来源的 DOM 上下文、语义属性、来源类型和 M2 尺寸信号；它是可恢复的质量提示，不是“图片价值”结论。
- 工作台仍为当前页面内存状态；人工分类和宽度不要求跨浏览器重启持久化。

## UNKNOWN / NOT_RUN

- 真实 `item.taobao.com` 和 `detail.tmall.com` 当前 DOM 是否持续匹配现有证据选择器：`UNKNOWN`，新版真实页面准确性为 `NOT_RUN`。
- 新版右侧停靠、调宽、暗色界面、瀑布流长图、拖拽纠错、顶部通知、Popup 自动关闭和真实下载反馈的 Chrome 人工表现：`NOT_RUN`。
- 动态懒加载完整率、跨域 iframe、closed Shadow DOM、CSP、防盗链、大量图片性能和其他平台兼容性：`NOT_RUN`。
