---
type: project-brain-next
project: "012"
status: "side-panel-user-motion-preserved-awaiting-real-ui-check"
---

# 下一步

## Side Panel 动画 CSS token 作用域修复：自动化通过，等待真实界面确认（2026-08-08）
- 用户真实 Side Panel DevTools 已确认：`prefers-reduced-motion` 未命中，MAIN `transition-property` 存在但 `transition-duration` 为 `0s`，`root/body/card` 上 `--motion-*` 全为空；共同根因为动画变量定义在普通 document 不命中的 `:host`。
- 本轮已把同一组动画 token 同步提供给普通 document 可命中的 `:root` 和原 `:host`，未调整时长、缓动、动画属性或最终布局；隔离 Chromium 普通 document computed style 和中间值验证已通过。
- 用户下一步最短检查：重新加载扩展后在真实 Side Panel DevTools 运行本轮提供的 Console 检查命令，确认 `--motion-*` 非空、MAIN duration 非 `0s`，再观察 MAIN、DETAIL/OTHER 和筛选抽屉三类动画是否恢复连续过程。

## Side Panel 动画时长延长：自动化焦点验证通过，等待真实界面确认（2026-08-08）
- 本轮按用户反馈仅延长现有动画时长：MAIN 900ms、DETAIL/OTHER 820ms、筛选抽屉 1000ms、画廊重排 FLIP 900ms、分组折叠 520ms。
- 焦点验证已覆盖动画时长、连续中间帧、快速反向、reduced-motion 下保留用户触发布局动画和工作台交互回归；真实 Chrome 重新加载后的主观观感确认仍为 `NOT_RUN`。
- 用户下一步最短检查：重新加载扩展后，重点观察筛选抽屉打开/关闭、分类切换后的图片重排、MAIN 手风琴切换、DETAIL/OTHER hover 放大是否比上一版更容易看清中间过程且不显拖沓。

## Side Panel 画廊重排 FLIP 动画修复：自动化通过，等待真实界面确认（2026-08-08）
- 本轮根据用户真实录屏反馈修复了筛选/分类切换时画廊内容重排接近硬切的问题：候选卡片在 `render()` 前后通过稳定 layout key 做 FLIP 位移动画，避免直接跳到最终位置。
- 当前自动化结果为 `102/102 PASS`，Manifest 权限未扩大；真实 Chrome 重新加载后的视觉确认仍为 `NOT_RUN`。
- 用户下一步最短检查：重新加载扩展，在同一类淘宝/天猫商品页扫描后，依次切换筛选条件、切换分类按钮、hover MAIN/DETAIL/OTHER 图片，确认卡片位置变化是否有连续过渡，筛选抽屉是否仍能正常开合。
- 若仍出现卡顿，应优先提供包含点击筛选、切换分类、hover 图片三个动作的短录屏；下一轮只按录屏定位剩余动画问题，不修改分类规则。

## Side Panel 可见动画插值修复：自动化通过，等待真实界面确认（2026-08-08）

M3-B.2D 已完成本地实现和自动化验证：淘宝富文本详情图新增 `richImg + descV8-richtext` 与 `richImg + hlg_list_*` 结构证据，淘宝详情结构内的 `tps` URL 不再单独覆盖完整详情证据；天猫已封板样本保持回归保护。用户已复验此前两个淘宝 `DETAIL` 失败商品，两个商品目前均能正常取得详情图，原先 `DETAIL` 全部落入 `OTHER` 的问题未再出现，当前未发现新的图片分类问题。该状态记录为 `M3-B.2D REAL TAOBAO MANUAL PASS`，边界仅限此前两个失败商品的修复回归。

本轮另根据用户真实界面反馈完成 Side Panel 图片工作台布局与筛选抽屉动画校准：`e4fda31c7ca35344c8bd7da7d4396e66ec9783f0` 版本真实 Chrome 视觉复验为 `MANUAL FAIL`。失败点包括：`MAIN` 固定像素宽度模型导致图片少时右侧留空；内部图片 `scale()` 破坏手风琴面板效果；`DETAIL` 长图被固定高度 `contain` 成细条；卡片外壳和留白仍可见；筛选抽屉没有真实可见地播放约 750ms 过渡。随后 `3df9074fa2b282df56f04ddce9de5602b50cbacc` 版本经用户复验确认最终静态布局正确，但动画过程仍为 `MANUAL FAIL`，表现为三类交互主要呈现起点和终点。

当前实现继续保持 `MAIN` 无框手风琴、`DETAIL`/`OTHER` 无框瀑布流和右侧筛选抽屉最终布局不变，仅修复可见插值过程：公共缓动从过度前冲的 `cubic-bezier(0.22, 1, 0.36, 1)` 调整为 `cubic-bezier(0.25, 0.1, 0.25, 1)`；`MAIN` 的 `flex-grow` 动画为 `700ms`；`DETAIL`/`OTHER` 的 transform 动画为 `600ms`；筛选抽屉保持 `width: 0px -> var(--drawer-width)` 与内部 `translateX/opacity`，并移除重复 mouse hover 监听。当前完整自动化为 `101/101 PASS`，新增隔离 Chrome 动画采样测试 `9/9 PASS`；动画机制记录为 `AUTOMATED PASS`，真实 Chrome 再次视觉复验仍为 `NOT_RUN`。

真实 Chrome 重新加载后的二次视觉确认仍为 `NOT_RUN`。Codex 本轮不得访问真实网站或控制浏览器，也不得把本地自动化结果写成真实界面通过。

## 当前状态

M3-B.2B 淘宝图片分类首次校准已实现并完成本地自动化验证 `76/76 PASS`。真实人工标注报告已被只读核验，61 条记录按安全 URL 精确去重后应为 60 个唯一候选；真实淘宝分类和噪声过滤仍记录为 `MANUAL FAILED`，本轮代码完成后等待原商品页复验。

M1 已于 2026-08-05 按冻结标准关闭。M2 生产代码已实现，本地自动化测试 `18/18` 通过，但 M2 人工复验和真实误判边界仍为 `NOT_RUN`，M2 尚未关闭。

M3-A 基础代码已实现并通过本地自动化回归，但其本地 Fixture、普通商品页、受限页面和真实下载人工验收仍为 `NOT_RUN`，M3-A 尚未关闭。

M3-B 图片采集工作台和淘宝保守适配器代码已实现，本地自动化总计 `40/40` 通过，但新版本 Chrome、Fixture 和真实淘宝商品页人工验证尚未执行，M3-B 尚未关闭。

M3-B.1 已迁移到 Chrome 原生 Side Panel。用户真实 Chrome 人工验收确认原生 Side Panel 打开和网页并排为 `PASS`；第 5 轮后 activeTab 授权入口和真实 Chrome 重新扫描已为 `MANUAL PASS`。当前真实淘宝页扫描结果为 `TAOBAO / 淘宝页面适配 / 主图0 / 详情图0 / 其他44`，因此真实淘宝分类为 `MANUAL FAILED`，真实淘宝噪声过滤为 `MANUAL FAILED`。

M3-B.2A 已实现“全部候选 / 标注模式”和 JSON 标注报告导出；用户已提供并完成真实 JSON 标注导出，状态为 `MANUAL PASS`。M3-B.2B 淘宝首次分类校准已根据该报告的最小 DOM 证据样本实现，但不宣布真实淘宝分类通过。

M3-B.2C 已完成真实 Chrome 人工验收封板：原天猫商品页 `MAIN` 5 张、`DETAIL` 17 张、跨商品推荐保持 `OTHER`；另有 3 个新天猫商品链接的主图和详情图分类均正确，未发现新的误分类。天猫跨商品通用性当前仅记录为 `MANUAL PASS（4个真实商品样本）`，不代表天猫全站所有店铺、版本和页面结构均已覆盖。

M3-B.2D 已根据一份真实淘宝标注报告完成富文本详情图结构校准，并完成此前两个 `DETAIL` 失败商品的用户真实 Chrome 复验；状态为 `IMPLEMENTED / AUTOMATED PASS / REAL TAOBAO MANUAL PASS`。淘宝全站永久通用性仍为 `NOT CLAIMED`，未声称所有淘宝 DOM 结构或全部 `OTHER` 候选已覆盖。

## 下一阶段优先级

1. 用户重新加载扩展，在 Side Panel 中确认：顶部无灰色残留控件；默认只显示“筛选”按钮；点击后右侧筛选抽屉从右侧连续推入并同步压缩图片结果区；`MAIN` 为无框手风琴画廊，整行铺满、第一张默认展开，hover/focus 其他主图时只在本行内平滑切换且不使用内部图片 scale；`DETAIL` 和 `OTHER` 为无框紧凑瀑布流，长图按自然比例展示，不再被固定高度压成细条；DETAIL/OTHER hover/focus 时当前图片浮层连续放大且不推动相邻图片；快速打开/关闭筛选抽屉时从当前进度反向，不跳到端点；`MAIN`、`DETAIL` 默认展开，`OTHER` 默认折叠，三组折叠/展开有连续动画；保存按钮不被遮挡。
2. 该 UI 真实界面确认当前为 `NOT_RUN`；确认前不得记录为人工通过。
3. M3-B.2D 分类代码暂不继续修改；如后续淘宝商品出现新 DOM 结构或误判，按独立标注校准任务处理。
4. 进入下一阶段前，先依据当前路线图确认下一个未完成里程碑；不得在本轮自动扩展到新平台、云端上传、评论、AI、监控或后端。
5. 用户单独授权前，不关闭 M2、M3-A、M3-B 或 M3-B.1。

## 当前仍为 UNKNOWN

- 正式项目名称。
- 不同版本真实淘宝 DOM 与现有保守选择器的长期稳定性。
- 淘宝 M3-B.2D 富文本详情校准在更多跨商品页面的长期准确率；当前只记录此前两个失败商品修复回归通过。
- 动画 CSS token 作用域修复后的 Side Panel 筛选抽屉连续推入、MAIN 无框手风琴、DETAIL/OTHER 无框瀑布流、分组折叠动效和顶部残留清理在真实 Chrome 重新加载后的视觉显示。
- 其他平台的首期接入顺序和专属分类规则。
- 旧 Popup 资产与原生 Side Panel 的长期状态共享方式；当前 Side Panel 页面已成为工作台入口，旧 Popup 不再是工具栏默认入口。
- 插件端 HTTP 客户端是否实现、接口契约、鉴权方式和交互方式。

## M3-B.1 人工验收状态：FAILED / NOT_RUN

- Chrome 原生 Side Panel 的打开和网页并排已为 `MANUAL PASS`；activeTab 授权入口和真实 Chrome 重新扫描已为 `MANUAL PASS`。
- 真实淘宝主图、详情图、Logo、推荐和广告分类准确性记录为 `MANUAL FAILED`；不得以本地 Fixture 或 Node 测试替代真实页面证据。
- 真实淘宝噪声过滤记录为 `MANUAL FAILED`。
- M3-B.2A 标注模式在真实 Chrome 中的逐项标注和 JSON 导出已为 `MANUAL PASS`；本轮首次分类校准重新复验仍为 `NOT_RUN`。
- MAIN/DETAIL/OTHER 六方向拖拽、卡片聚焦后的选择/预览、分类/筛选/选择/下载状态保留。
- Side Panel 顶部通知、空闲通知隐藏、错误关闭、扫描通信失败后的 busy 结束和受限页面错误可见性。
- 单张、批量、部分失败、全部失败和状态未确认的真实下载反馈。

## 当前仍为 NOT_RUN

- 可见动画插值修复后的 Side Panel 筛选抽屉连续推入、MAIN 无框手风琴、DETAIL/OTHER 无框瀑布流、分组折叠动效和顶部残留清理真实界面重新加载确认。
- 淘宝跨商品长期通用性；如后续抽测出现新 DOM 结构或误判，需独立标注校准。
- 本地 Fixture、淘宝真实页和除 M3-B.2C 已验 4 个天猫样本外的其他商品页人工交互。
- 单张、批量、部分失败和状态未确认的真实下载表现。
- 动态懒加载、其他网站兼容性、跨域 iframe、CSP、防盗链和大量图片页面性能。
- Chrome 具体版本、Windows 具体版本、多文件下载提示和“下载前询问保存位置”设置。
- M2 的 Popup/真实商品页人工复验与 M3-A 的原有人工验收项目。

## 范围约束

- 不进入后端、数据库、服务端存储/分析、AI 服务、服务器部署或运维。
- 不实现云端上传、评论下载、AI 评论分析、页面整改建议或商品监控。
- 不实现淘宝之外的平台专属适配器，不访问真实电商页面，不操作用户浏览器，不读取敏感登录信息。
- 不再扩大 Manifest 权限；当前权限仅为 `activeTab`、`scripting`、`downloads`、`sidePanel`，不读取或上传 Cookie、Token、LocalStorage、SessionStorage 或浏览器 Profile。
