---
type: project-brain-next
project: "012"
status: "waiting-for-single-real-taobao-full-source-url-retest"
---

# 下一步

```text
NEXT = WAITING_FOR_SINGLE_REAL_TAOBAO_FULL_SOURCE_URL_RETEST
```

## 当前下一步

- KNOWN: M6-A 已实现淘宝商品变化引擎，系统可加入/暂停/恢复监控，并在同一商品产生新快照时生成真实变化事件。
- KNOWN: 已用真实本机数据验证“加入监控即基线、相同快照不生成变化”。
- KNOWN: 真实商品发生页面变化后的再次保存尚未复验，`M6_A_REAL_TAOBAO_CHANGE_RETEST = NOT_RUN`。
- KNOWN: `M6_AR_REAL_TAOBAO_CONTEXT_RETEST = FAIL`；用户真实 Chrome 暴露了 URL 变体、页面 readiness、时间显示和状态快照一致性问题。
- KNOWN: M6-A.R1 自动化、迁移和本地系统验证已通过；`M6_AR1_REAL_CHROME_RETEST = NOT_RUN`。
- KNOWN: M6-A.R2 自动化、迁移、数据计数保护和本地详情链接验证已通过；`M6_AR2_REAL_CHROME_RETEST = NOT_RUN`。
- KNOWN: `M6_AR2_LAST_SUCCESSFUL_PAGE_URL = EXACT_BROWSER_URL`，`M6_AR2_INCOMPLETE_PAGE_OVERWRITE = BLOCKED`，`DEFAULT_IMAGE_IMPORT_SCOPE = ALL_PRODUCT_IMAGES`。

用户下一步只需在真实 Chrome 完成一次收口复验：打开一个完整淘宝商品链接并等待读取成功，确认默认导入全部商品图片；手动保存后在系统详情复制并打开同一条完整 raw URL；再用同商品 query/hash 变体保存一次，确认只更新最近成功来源和接收时间，不新增语义快照/变化事件；最后打开缺少参数或评价的简化链接，确认显示“当前淘宝页面信息不完整，请从系统打开上次成功采集链接”、旧成功链接不变且不保存覆盖。

```text
NEXT = WAITING_FOR_SINGLE_REAL_TAOBAO_FULL_SOURCE_URL_RETEST
```

## 当前不得执行

- 不进入 Tauri、本机桌面 App、云同步、MySQL、多租户、SaaS、自动采集或其他平台扩展，除非用户另行明确授权。
- 不自动访问真实电商网站，不实现账号池、验证码绕过或平台风控绕过。
- 不删除旧 `D:\work\012-system`。
- 不 push、PR、merge main 或修改 remote。
