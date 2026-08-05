# 项目 012

这是一个产品方向已确认、实现范围仍待冻结的项目。

- 项目名称：待命名
- 产品方向：电商图片采集与商品变化监控浏览器插件
- 当前状态：基础初始化完成，产品总体方向已确认，详细需求和技术栈尚未冻结
- 技术栈：UNKNOWN
- 使用者与正式目标问题：UNKNOWN（使用情景已确认，正式用户画像和问题定义待补充）
- 下一步：冻结第一版平台、界面、后端契约和实现范围
- 第二大脑入口：[.project-brain/HOME.md](.project-brain/HOME.md)

## M1 通用网页图片发现插件

当前 M1 实现位于 extension/，是一个不依赖构建工具的 Chrome Manifest V3 扩展：

- 用户点击工具栏 popup 中的“扫描当前页面”后，按需读取当前活动页面。
- 通用扫描覆盖 HTML 图片、srcset、picture/source、懒加载属性、CSS 背景、伪元素、SVG image、video poster、meta 图片和开放 Shadow DOM。
- 候选图片由用户手动勾选后，使用 Chrome 默认下载目录下的 competitor-images/YYYY-MM-DD/ 子目录保存。
- 本阶段不包含后端、云端上传、商品价格/库存分析和定时监控。

本地 fixture 和人工测试步骤见 docs/extension-manual-test-guide.md。真实网页验证尚未执行，状态为 NOT_RUN。
