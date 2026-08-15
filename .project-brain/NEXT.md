---
type: project-brain-next
project: "012"
status: "waiting-for-unified-repository-real-retest"
---

# 下一步

```text
NEXT = WAITING_FOR_UNIFIED_REPOSITORY_REAL_RETEST
```

## 用户下一步真实复验

1. 从 `D:\work\012` 启动统一系统：

   ```powershell
   .\scripts\start-local.ps1
   ```

2. 重新加载 `D:\work\012\extension` 插件。
3. 打开一个已验证淘宝商品页。
4. 等待自动识别、商品数据和图片素材出现。
5. 点击“保存商品与图片”。
6. 打开系统商品列表、商品详情和图库，确认商品、快照和图片可见。
7. 确认本轮没有 `UNKNOWN`、图片素材 `0` 或“当前页面不支持”的回归。

真实复验通过后，下一阶段才允许进入：

```text
NEXT = M5_LOCAL_DESKTOP_APPLICATION_FOUNDATION
```

## 当前不得执行

- 不进入 M5_LOCAL_DESKTOP_APPLICATION_FOUNDATION。
- 不实现 Tauri、云同步、MySQL、多租户、SaaS、自动同步或其他平台扩展。
- 不删除旧 `D:\work\012-system`。
- 不 push、PR、merge main 或修改 remote。
