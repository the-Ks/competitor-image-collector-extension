# Project 012 M1 Chrome 人工测试指南

本指南只用于用户在本地 Chrome 中加载和人工验证当前 M1 插件。它不是自动化测试报告，也不代表真实电商网站已验证。

## 前置条件

- 使用桌面版 Google Chrome。
- 不需要安装 npm、Node 包或其他依赖。
- 本阶段不访问真实电商网站，不读取 Cookie、密码、Token 或浏览器 Profile。

## 加载未打包扩展

1. 打开 Chrome，访问 chrome://extensions。
2. 打开右上角“开发者模式”。
3. 点击“加载已解压的扩展程序”。
4. 选择项目目录 D:\work\012\extension。
5. 确认扩展出现且没有 manifest 错误。
6. 将扩展固定到 Chrome 工具栏。

如果使用本地 fixture，打开文件：

D:\work\012\test-fixtures\generic-image-fixture.html

Chrome 可能要求对该扩展启用“允许访问文件网址”；这只影响本地 fixture，不代表扩展申请了长期主机权限。

## 本地 fixture 验收

1. 打开 generic-image-fixture.html。
2. 点击工具栏中的 Project 012 扩展图标。
3. 点击“扫描当前页面”。
4. 确认弹窗显示发现数量、去重后数量和疑似无意义图片数量。
5. 确认列表包含普通图片、srcset、picture/source、懒加载属性、CSS 背景、多个 CSS 背景、伪元素、SVG image、video poster、meta 图片和开放 Shadow DOM 图片。
6. 确认重复绝对 URL 合并，并显示出现次数和来源数量。
7. 关闭“显示疑似无意义图片”，确认疑似候选可以隐藏；重新打开后可以恢复显示。
8. 点击“仅选非疑似”，确认疑似候选没有被选中。
9. 勾选若干候选，点击“保存选中图片”。
10. 确认 Chrome 默认下载目录下出现 competitor-images/YYYY-MM-DD/ 子目录和下载结果。
11. 确认至少包含一个无扩展名候选时，不会被强制命名为 .jpg。

## 权限和安全检查

- Manifest 权限应只有 activeTab、scripting、downloads。
- 扫描只在点击“扫描当前页面”后进行。
- 扩展不应自动滚动、点击网页元素、修改 DOM、自动登录或上传 HTTP 请求。
- 关闭弹窗后不应有常驻内容脚本继续监视页面。

## 暂未执行的真人验证

以下项目必须由用户在真实网页中人工确认，当前状态统一为：

NOT_RUN：等待用户在真实网页中进行人工验证。

- 真实淘宝页面图片数量
- 真实详情图发现效果
- 登录页面兼容性
- 图片真实下载成功率
- 页面风控表现

人工验证完成前，不进入后端、云端上传或商品监控开发。
