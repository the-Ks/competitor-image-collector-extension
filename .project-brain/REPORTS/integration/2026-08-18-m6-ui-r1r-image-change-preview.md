---
type: project-brain-integration-report
project: "012"
stage: "M6-UI-R1R"
status: "automated-pass-real-ui-pass"
---

# M6-UI-R1R 新增图片变化可视化

## 结论

```text
M6_UI_R1R_IMAGE_CHANGE_THUMBNAIL = PASS
M6_UI_R1R_INTERNAL_PATH_HIDDEN = PASS
M6_UI_R1R_EXISTING_LIGHTBOX_REUSE = PASS
M6_UI_R1R_IMAGE_ERROR_FALLBACK = PASS
M6_UI_R1R_NON_IMAGE_CHANGE_REGRESSION = PASS
M6_UI_R1R_EXTERNAL_IMAGE_REQUESTS = 0
M6_UI_R1R_REAL_UI_RETEST = PASS
NEXT = M6-B_LOCAL_MONITORING_TASK_SCHEDULING
```

## KNOWN：实现范围

- 本轮只修改 `system/frontend` 的图片变化展示、已有 Modal 的焦点行为、匿名前端测试和本地 UI 证据。
- `IMAGE_ADDED` 事件继续使用现有变化 API 的事件数据，并与当前商品图片列表按严格本机 content path 关联；没有新增后端接口、字段、变化类型或图片上传逻辑。
- 商品详情“变化”标签显示紧凑缩略图、`新增图片`、图片分类和检测时间；变化中心显示缩略图和 `新增图片`，不显示 `/api/.../content` 内部路径文本。
- 缩略图仅接受当前商品、当前事件和精确 `/api/v1/products/{product_id}/images/{image_id}/content` 路径；外部 URL、跨商品路径和无效值直接显示“图片暂不可用”。
- 点击已有商品图片记录时复用原有图片预览 Modal；新增的焦点处理使打开后关闭按钮获得焦点，Escape 关闭并恢复打开前焦点。
- 图片加载错误只转为稳定占位，不重试、不产生外部请求；多个 `IMAGE_ADDED` 事件保持页面顺序，以紧凑列表呈现。

## KNOWN：自动化验证

- `npm run lint`：PASS。
- `npm run test:run`：3 个测试文件、39/39 PASS。
- `npm run build`：PASS。
- `npm audit --omit=dev`：PASS，生产依赖 0 vulnerabilities。
- `scripts/test-all.ps1`：插件 Node 测试 `308/308 PASS`，插件语法 PASS，Manifest 检查 PASS；后端 pytest `68 passed`，compileall PASS，Alembic upgrade head PASS；前端 lint/Vitest/build PASS；第二大脑图谱 PASS；git diff check PASS。
- 未修改后端、数据库、Alembic、插件、Manifest 或本机系统 API 合同；无新增网络请求路径。

## KNOWN：真实本机浏览器验证

- 验证入口为现有本机前端 `http://127.0.0.1:18013`，使用已有本机商品 ID `2` 的变化事件和图片记录；未访问外部电商网站。
- `/products/2` 与 `/changes` 均验证到本机缩略图、内部路径不出现在 `document.body` 文本、页面无横向溢出、console error 为 0、外部图片请求数为 0。
- `/products/2` 在 `1920/1440/1024/390` 视口验证通过；缩略图点击打开既有 `商品图片预览` Modal，关闭按钮获得焦点，Escape 可关闭并恢复焦点。
- 结构化记录：`system/docs/previews/m6-ui-r1r-verification.json`。
- 截图：`system/docs/previews/m6-ui-r1r-image-change-preview.png`、`system/docs/previews/m6-ui-r1r-image-change-lightbox.png`。

## INFERRED

- 将变化事件的内部 content path 转为可验证的本机缩略图，能让“新增图片”与商品详情的现有图片预览形成一致的操作路径，同时不扩大图片请求范围。
- 将图片路径校验集中在独立 utility，并让详情页与变化中心共用 `ImageChangePreview`，可避免两个页面产生不同的安全渲染语义。

## UNKNOWN

- `M6_AR2R_DEFAULT_SCOPE_REAL_RETEST = NOT_RUN` 仍是前一轮扩展下拉框默认范围复验，本轮没有把系统端 UI 验证冒充为扩展复验。
- `M6-B_LOCAL_MONITORING_TASK_SCHEDULING` 尚未实施；仅作为下一阶段，等待用户决定。

## 边界

- 未修改 `D:\work\012-system`；未修改 remote，未 push、PR 或 merge。
- 未修改 FastAPI、Pydantic schema、数据库模型、Alembic、插件、Manifest、图片上传、去重、下载或系统 API。
- 未新增外部图片请求、远程资源、自动重试、后台轮询或 M6-B 功能。
