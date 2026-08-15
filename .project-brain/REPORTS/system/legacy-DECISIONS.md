---
type: project-brain-legacy-system-report
project: "012"
source: "012-system"
status: "m5-migrated"
---

# DECISIONS - 项目 012 后台系统

## DEC-001 - 独立后台仓库

- Date: 2026-08-13
- Status: Accepted

项目 012 后台系统使用独立仓库 `D:\work\012-system`，与插件端仓库 `D:\work\012` 完全分离。

## DEC-002 - 初始化阶段不开发业务功能

- Date: 2026-08-13
- Status: Accepted

当前阶段为 INITIALIZED_ONLY。初始化只创建仓库、基础规则和第二大脑，不创建 FastAPI、数据库、接口、页面、任务、插件对接、通知、AI 分析或部署内容。

## DEC-003 - 后台不持有电商账号登录材料

- Date: 2026-08-13
- Status: Accepted

后台不直接登录淘宝、京东、拼多多等平台，不托管 Cookie、Token、浏览器 Profile 或账号池。插件在用户已登录的浏览器环境中读取页面，后台未来只接收符合版本化接口契约的数据。

## DEC-004 - M0 技术基线

- Date: 2026-08-13
- Status: Accepted

M0 使用 Python 3.12+、FastAPI、Uvicorn、Pydantic v2、pydantic-settings、SQLAlchemy 2、Alembic、pytest、FastAPI TestClient/httpx 和 SQLite 本地开发数据库。依赖由 `pyproject.toml` 管理，并使用项目内 `.venv`。

## DEC-005 - SQLite 只作为本地开发边界

- Date: 2026-08-13
- Status: Accepted

M0 默认 `DATABASE_URL=sqlite:///./data/012-system.db`，仅用于本地开发。PostgreSQL 是未来部署候选，但本轮不启用。

## DEC-006 - M0 Alembic baseline 不创建业务表

- Date: 2026-08-13
- Status: Accepted

M0 只创建 Alembic 工程基线 revision，不创建商品表、监控目标表、快照表、图片表、变化记录表、采集任务表、用户表或通知表。

## DEC-007 - UI V1 只记录设计方向

- Date: 2026-08-13
- Status: Accepted

第一版前端结构已经确认并写入 `docs/UI_V1_CONCEPT.md`。本轮不开发正式前端页面，不保存效果图文件，不声称前端已经实现。

## DEC-008 - M1 UI 使用独立 React/Vite 演示壳

- Date: 2026-08-13
- Status: Accepted

M1 在 `frontend/` 中使用 React、TypeScript、Vite、React Router、Vitest、React Testing Library、ESLint、普通 CSS 和 `lucide-react` 建立独立前端演示壳。前端默认监听 `127.0.0.1:18013`。

## DEC-009 - UI 展示模型不是正式快照契约

- Date: 2026-08-13
- Status: Accepted

M1 的 `UiDemoProduct`、`UiDemoChange`、`UiDemoTask`、`UiDemoCollector`、`UiDemoNotification` 仅用于页面展示和模拟交互，不代表未来插件载荷、快照接收契约或后端响应模型。

## DEC-010 - M1 前端不改变后端能力声明

- Date: 2026-08-13
- Status: Accepted

M1 是独立 UI 演示壳，尚未集成为正式后台能力。因此 `GET /api/v1/capabilities` 中的 `admin_ui` 继续保持 `false`。

## DEC-011 - 店铺监控进入模拟 UI 方向但不冻结契约

- Date: 2026-08-13
- Status: Accepted

M1-UI.1 保留店铺监控能力方向，并在前端加入店铺监控列表、店铺详情、扫描完整性、疑似下架、确认下架、缺货、补货和待确认变化展示。真实采集仍由插件端负责；店铺列表扫描与商品详情检查是两条不同能力；单次目录缺失不得确认下架；扫描不完整不得生成新增、上下架、缺货或补货结论；缺货和补货受地区、SKU 和账号口径影响。`UiDemoStore*` 类型只用于模拟 UI，不属于正式接口契约。

## DEC-012 - M1-UI-R1 客户可读性优先于装饰图表

- Date: 2026-08-13
- Status: Accepted

M1-UI-R1 将店铺监控、商品监控和变化中心重构为客户可读的演示壳。店铺对比使用较昨日、较前3日平均、较前7日平均；不完整、验证码、风控或没有可靠结论的日期不进入平均值，数据不足时显示不足。搜索独立常驻，筛选默认折叠，状态说明移出主展示区。变化中心只展示业务变化，系统判断状态和用户处理状态分离。行内趋势图必须绑定具体商品或店铺、单一核心指标、日期、纵轴、单位、精确数据点和近3/7/30天范围。

## DEC-013 - 拼多多正式排除

- Date: 2026-08-13
- Status: Accepted

本项目最终不支持拼多多商品采集和监控。当前方案依赖浏览器插件访问可用的网页商品页面，拼多多不进入本项目支持范围。前端演示数据、平台筛选项、Dashboard 汇总、变化中心和测试夹具只保留淘宝、天猫和京东；不得新增拼多多适配、契约、接口或占位能力。
## DEC-014 - M1-UI-R2 暗色客户展示体验仍保持 Mock-only

- Date: 2026-08-13
- Status: Accepted

M1-UI-R2 将前端演示壳重构为暗色电商情报看板，统一侧边栏、顶部操作、弹窗、筛选层、表格和图表视觉层级。每个路由只保留一个视觉主标题，详情页提供返回对应列表的入口，店铺汇总卡必须展示统计范围和 Mock 商品下钻，数据总览趋势图表示全部监控商品的每日业务变化事件数。该阶段仍不接入真实插件、真实电商页面或真实后端业务 API。

## DEC-015 - 平台展示销量不是真实成交量

- Date: 2026-08-13
- Status: Accepted

商品详情可以展示平台页面当前展示的销量值和相邻有效快照之间的销量增量，但只能命名为“平台展示销量”和“销量增量”。平台展示销量不等于真实销量、真实成交量或订单量；累计展示销量不能直接用于日均对比；缺失采集、口径变化、平台修正、展示销量重置或模糊值不得当作 0、负销量或精确成交量。相关 `UiDemo*` 字段不是正式 payload、快照字段或后端响应模型。

## DEC-016 - 数据总览删除全部商品混合趋势

- Date: 2026-08-13
- Status: Accepted

M1-UI-R2.1 删除数据总览中的全部商品混合趋势图。原因是商品、店铺、类目和事件口径不同，混合趋势无法说明具体商品或店铺发生了什么，事件数量变化也可能来自监控范围变化而不是业务异常。数据总览改为 `今日重点变化` 和 `需要关注`；趋势图必须属于具体店铺或具体商品。

## DEC-017 - 变化中心单商品趋势使用主图加摘要

- Date: 2026-08-13
- Status: Accepted

M1-UI-R2.1 将变化中心单商品展开面板改为左侧主趋势图、右侧关键指标摘要。展开区域不重复完整商品名，单序列价格图不显示单项图例、长轴说明或整行教学提示。单商品价格图允许非零 Y 轴范围，但必须保持单位、稳定刻度、合理边距和精确 tooltip。

## DEC-018 - M1-UI-R3 纯黑白交互壳仍保持 Mock-only

- Date: 2026-08-14
- Status: Accepted

M1-UI-R3 将前端演示壳改为纯黑、灰、白视觉系统，并加入演示登录、演示账户、编辑式菜单、Dashboard 卡片浮层详情、共享徽章居中规范、已浏览模块导航和全站 Motion Token。演示会话只存在 React 内存中，不写 Cookie、LocalStorage 或 SessionStorage，不引入 Token/JWT/Refresh Token，不新增真实认证 API、用户表、账户表、权限表或数据库迁移。该阶段仍不接入真实插件、真实电商页面或真实后端业务 API，拼多多继续排除，`admin_ui=false` 继续保持。

## DEC-019 - M1-UI-R3 Scroll Stack 视觉与导航修正仍保持 Mock-only

- Date: 2026-08-14
- Status: Accepted

M1-UI-R3 Scroll Stack refinement 将桌面菜单从抽屉改为常驻编辑式侧栏，将 `SectionTrail` 从顶部横向标签栏改为右侧 Scroll Stack 卡片层叠导航，并将全局视觉从过暗纯黑调试面板改为明亮、圆润、丝绸光影质感的黑白灰现代界面。该修正只改变前端演示壳、CSS 视觉系统、可访问导航契约和测试，不改变 Mock 数据、后端能力、真实认证、插件对接、正式接口契约或 `admin_ui=false`。

## DEC-020 - R3.1R 使用真实主内容 ScrollStack 和本地 Silk 背景

- Date: 2026-08-14
- Status: Accepted

右侧“已浏览模块”伪导航不等同于用户要求的 Scroll Stack。R3.1R 删除旧 `SectionTrail` 和右侧伪导航，改为让数据总览、店铺详情和商品详情的原始业务 section 自身参与 sticky 层叠；变化中心的单条变化记录不参与页面级层叠。ReactBits Silk 以本地 Shader 组件集成，使用 `three` 和 `@react-three/fiber`，不通过远程 CDN、远程图片或 shadcn 工程初始化。该阶段仍保持 Mock-only，`admin_ui=false` 继续保持。
## DEC-021 - R3.2 Silk、商品主色与 ScrollStack 几何仍保持 Mock-only

- Date: 2026-08-14
- Status: Accepted

M1-UI-R3.2 将 ReactBits Silk 背景调整为更可见的灰白丝绸参数，并将登录页遮罩改为轻量透明表面；全站仍只使用一个 fixed Silk Canvas，路由切换不重复创建。商品主色只来自 `UiDemoProduct.visual.dominantColor` 或安全本地/同源 Canvas 提取 fallback，用于轻量视觉识别，不承载状态语义，也不代表正式商品图片字段、插件 payload、后端响应模型或数据库字段。店铺详情 01-08 作为同一 ScrollStack 容器的直接同级业务模块，起点由 topbar 和固定 gap 计算，并使用透明动态 runway 保证末尾模块完整进入层叠。

## DEC-022 - R3.2R1 Silk 登录前后双模式仍保持 Mock-only

- Date: 2026-08-14
- Status: Accepted

M1-UI-R3.2R1 将同一个 fixed Silk Canvas 拆分为 `login` 与 `app` 两种展示模式。登录页使用清晰、无 CSS blur、低遮罩且较 R3.2 更慢的 Silk；登录后后台只在 `.silk-canvas-layer` 应用柔化 blur 和更低速度，前景 AppShell、主内容、ScrollStack、图表、卡片、登录表单与品牌文字保持清晰。路由切换只更新 mode 和 shader 目标参数，uniforms 逐帧平滑插值，不重新挂载 Canvas。该阶段仍保持 Mock-only，`admin_ui=false` 继续保持，不代表真实认证、后台管理能力、正式接口契约或商品图片处理服务。

## DEC-023 - M4-C.1 只建设淘宝本机接收、存储和展示基础

- Date: 2026-08-14
- Status: Accepted

M4-C.1 授权后台系统根据插件冻结合同 `taobao-visible-product.v1` 建设本机 `127.0.0.1:18012` 接收、严格校验、SQLite 存储、幂等快照、查询 API 和前端商品列表/详情展示。后台仍不直接登录淘宝、天猫、京东等平台，不保存 Cookie、Token、浏览器 Profile、请求头或账号池，不接入插件真实发送，不实现扩展 Origin、配对机制、手动同步、自动同步、桌面 App、Native Messaging、图片传输、差异分析、通知或 AI 分析。M4-C.2 前不得修改插件端仓库或建立插件到后台的真实请求。

## DEC-024 - M4-C.3A 商品图片库只接收本机上传文件

- Date: 2026-08-15
- Status: Accepted

M4-C.3A 在后台系统端建立商品级本地图片库：图片必须通过 loopback multipart 接口逐张上传，绑定已存在的淘宝商品，并由服务端基于实际文件计算 SHA-256、校验签名和保存到配置解析的本机目录。`source_url` 仅作为 HTTPS 来源元数据保存，服务端不抓取外部图片、不代理远程 URL、不保存本机绝对路径到响应。该阶段不修改插件端仓库，不实现插件图片选择、真实插件上传、自动同步、图片变化检测、图片编辑/删除或云端存储；真实插件图片上传留给 `M4-C.3B_TAOBAO_SELECTED_IMAGE_UPLOAD`。
## DEC-025 - M4-C.3AR 商品列表使用卡片交互与本机图片浅色主题

- Date: 2026-08-15
- Status: Accepted

M4-C.3AR 将生产商品列表从表格改为响应式卡片。系统内部详情入口由整张卡片承担，使用覆盖层链接并支持鼠标、Enter 和 Space；淘宝原页保留为独立外链，不嵌套 `<a>`，不显示完整原始 URL。商品视觉主题只从本机已保存封面图通过前端小尺寸 Canvas 提取，转换为低饱和浅色背景/边框/标签变量；无封面、损坏图或透明图使用蓝紫 fallback。清理脚本只删除固定测试 ID 和明确 demo/fixture 标记，不按普通 `ANON` 或主观标题判断删除真实商品。仓库合并仍未开始。
