---
type: project-brain-next
project: "012"
status: "waiting-for-single-real-taobao-context-retest"
---

# 下一步

```text
NEXT = WAITING_FOR_SINGLE_REAL_TAOBAO_CONTEXT_RETEST
```

## 当前下一步

- KNOWN: M6-A 已实现淘宝商品变化引擎，系统可加入/暂停/恢复监控，并在同一商品产生新快照时生成真实变化事件。
- KNOWN: 已用真实本机数据验证“加入监控即基线、相同快照不生成变化”。
- KNOWN: 真实商品发生页面变化后的再次保存尚未复验，`M6_A_REAL_TAOBAO_CHANGE_RETEST = NOT_RUN`。
- KNOWN: M6-A.R 自动化和本地迁移已通过；真实淘宝同一上下文、切换规格和未知上下文的复验尚未执行，`M6_AR_REAL_TAOBAO_CONTEXT_RETEST = NOT_RUN`。

用户下一步只需在真实淘宝商品发生变化后再次保存同一商品，验证商品详情变化记录和变化中心是否产生真实事件：

```text
NEXT = WAITING_FOR_SINGLE_REAL_TAOBAO_CONTEXT_RETEST
```

## 当前不得执行

- 不进入 Tauri、本机桌面 App、云同步、MySQL、多租户、SaaS、自动采集或其他平台扩展，除非用户另行明确授权。
- 不自动访问真实电商网站，不实现账号池、验证码绕过或平台风控绕过。
- 不删除旧 `D:\work\012-system`。
- 不 push、PR、merge main 或修改 remote。
