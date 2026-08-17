---
type: project-brain-next
project: "012"
status: "waiting-for-single-real-taobao-url-and-snapshot-retest"
---

# 下一步

```text
NEXT = WAITING_FOR_SINGLE_REAL_TAOBAO_URL_AND_SNAPSHOT_RETEST
```

## 当前下一步

- KNOWN: M6-A 已实现淘宝商品变化引擎，系统可加入/暂停/恢复监控，并在同一商品产生新快照时生成真实变化事件。
- KNOWN: 已用真实本机数据验证“加入监控即基线、相同快照不生成变化”。
- KNOWN: 真实商品发生页面变化后的再次保存尚未复验，`M6_A_REAL_TAOBAO_CHANGE_RETEST = NOT_RUN`。
- KNOWN: `M6_AR_REAL_TAOBAO_CONTEXT_RETEST = FAIL`；用户真实 Chrome 暴露了 URL 变体、页面 readiness、时间显示和状态快照一致性问题。
- KNOWN: M6-A.R1 自动化、迁移和本地系统验证已通过；`M6_AR1_REAL_CHROME_RETEST = NOT_RUN`。

用户下一步只需在真实淘宝商品页完成一次 URL/快照复验：打开短链接和带 `abbucket/skuId` 的同一商品链接，等待商品数据读取，连续保存相同状态两次，等待详情自动刷新，确认最近接收、状态形成时间、无重复业务状态快照和 canonical 复制链接；再切换一次规格，确认只出现上下文变化或可见文本变化，不显示涨跌。

```text
NEXT = WAITING_FOR_SINGLE_REAL_TAOBAO_URL_AND_SNAPSHOT_RETEST
```

## 当前不得执行

- 不进入 Tauri、本机桌面 App、云同步、MySQL、多租户、SaaS、自动采集或其他平台扩展，除非用户另行明确授权。
- 不自动访问真实电商网站，不实现账号池、验证码绕过或平台风控绕过。
- 不删除旧 `D:\work\012-system`。
- 不 push、PR、merge main 或修改 remote。
