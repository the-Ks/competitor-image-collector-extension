---
type: project-brain-legacy-system-report
project: "012"
source: "012-system"
status: "m5-migrated"
---

# M4-C.3A - 本地商品图片库、图片接收合同与演示数据清理

## Scope

- 本轮只修改 `D:\work\012-system` 后台系统端、前端展示、测试、维护脚本、文档和验证证据。
- 未修改 `D:\work\012` 插件端，未访问或修改 `D:\work\014`。
- 未实现插件图片选择、插件真实上传、自动同步、图片变化检测、图片编辑/删除、云端存储、外部图片抓取或 Tauri/App 打包。

## Backend Contract

- 新增 `product_images` 表和 SQLAlchemy 模型，`product_id + sha256` 唯一。
- 新增 Alembic migration：`20260815_0003_product_images.py`。
- 图片保存根目录由配置 `product_image_storage_dir` 解析，默认 `data/product-images`。
- 文件路径格式：`taobao/{taobao_product_id}/{sha256}.{ext}`。
- 上传接口：`POST /api/v1/local-connector/taobao/products/{taobao_product_id}/images`。
- 上传字段：`file`、`category=main|sku|detail|other`、`sort_order`、可选 HTTPS-only `source_url`。
- 读取接口：`GET /api/v1/products/{product_id}/images` 与 `GET /api/v1/products/{product_id}/images/{image_id}/content`。
- 同一商品重复上传同一图片返回既有记录并标记 `created=false`；同一图片内容可属于不同商品。
- `source_url` 仅记录元数据，服务端不主动请求或下载该 URL。

## Frontend

- 商品列表显示本机封面图，加载失败时回退占位图，不直接加载淘宝远程 URL。
- 商品详情新增“商品图片库”，按 `主图 / SKU / 详情图 / 其他` 分类展示缩略图。
- 分类为空时不显示空模块；无图片时显示“暂无商品图片，请在插件中选择图片并保存到本机系统”。
- 大图预览不新增依赖，支持点击打开和 Esc 关闭。
- 店铺、变化、任务、通知等生产页面不再注入硬编码业务 Mock，未实现模块显示等待真实数据或空状态。

## Cleanup

- 新增 `scripts/cleanup_demo_business_data.py --dry-run|--apply`。
- dry-run 输出候选表、主键、外部 ID、删除原因和数量。
- apply 前创建 SQLite 备份，使用事务删除明确 demo 标记记录。
- 保留真实插件导入商品 `1055488863462`。
- 本轮备份路径：`data/backups/demo-business-data-cleanup-20260815-122857/012-system.db`。
- 最终运行库验证：仅保留商品 `1055488863462`；`12345678901` 和 `ANON_LOCAL_RECEIVER_SAMPLE` demo 业务记录已清理。

## Verification Flags

- M4_C3A_PRODUCT_IMAGE_MODEL = PASS
- M4_C3A_LOCAL_BINARY_STORAGE = PASS
- M4_C3A_SINGLE_IMAGE_UPLOAD_CONTRACT = PASS
- M4_C3A_SERVER_SHA256_DEDUPLICATION = PASS
- M4_C3A_PRODUCT_COVER = PASS
- M4_C3A_PRODUCT_GALLERY = PASS
- M4_C3A_DEMO_DATA_DRY_RUN = PASS
- M4_C3A_DEMO_DATA_CLEANUP = PASS
- M4_C3A_REAL_PRODUCT_PRESERVED = PASS
- M4_C3A_PRODUCTION_MOCK_REMOVAL = PASS
- M4_C3A_REAL_PLUGIN_IMAGE_UPLOAD = NOT_RUN

## Automated Validation

- `.venv\Scripts\python.exe -m pytest -q` = PASS, 31 passed, 1 warning.
- `.venv\Scripts\python.exe -m compileall src tests` = PASS.
- `.venv\Scripts\python.exe -m alembic upgrade head` = PASS.
- `npm run lint` = PASS.
- `npm run test:run` = PASS, 24 passed.
- `npm run build` = PASS, Vite large chunk warning only.
- `npm audit --omit=dev` = PASS, 0 vulnerabilities.

## Live UI Evidence

- `docs/previews/m4-c3a-api-upload-verification.json`
- `docs/previews/m4-c3a-local-image-library-verification.json`
- `docs/previews/m4-c3a-products-cover.png`
- `docs/previews/m4-c3a-product-gallery.png`

Live validation covered `/products`, `/products/3`, `/stores`, `/changes`, and `/products` at 390px. Results: local cover image visible, detail gallery rendered 3 cards, all 3 local images decoded, preview modal opened and closed via Esc, console errors empty, external request list empty, page/sidebar horizontal overflow checks passed.

## M4-C.3B Contract Example

```http
POST /api/v1/local-connector/taobao/products/{taobao_product_id}/images
Content-Type: multipart/form-data

file=<binary image>
category=main|sku|detail|other
sort_order=1
source_url=https://img.alicdn.com/imgextra/...
```

```json
{
  "status": "accepted",
  "image": {
    "id": 1,
    "product_id": 3,
    "category": "main",
    "sort_order": 1,
    "source_url": "https://img.alicdn.com/imgextra/anon-local-source.jpg",
    "sha256": "766150cf40fcda91221a5a7bb8feab4cb57f566a7112887507fae9105abf4790",
    "mime_type": "image/png",
    "file_size": 88,
    "width": 1,
    "height": 1,
    "first_snapshot_id": 3,
    "content_url": "/api/v1/products/3/images/1/content",
    "created_at": "2026-08-15T04:19:54.684012",
    "updated_at": "2026-08-15T04:19:54.684012",
    "created": true
  }
}
```

重复上传同一商品同一图片返回相同 image record，且 `created=false`。

## Next

- NEXT = M4-C.3B_TAOBAO_SELECTED_IMAGE_UPLOAD
- 本轮未提前实现插件端图片选择或真实上传。
