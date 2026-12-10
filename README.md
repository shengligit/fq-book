# fq-book 精选资源库

从 [hoochanlon/fq-book](https://github.com/hoochanlon/fq-book)《这本书能让你连接互联网》去粗取精而来的结构化资源库。

在线访问：<https://shengligit.github.io/fq-book/>

## 这次重构做了什么

- 保留 DNS、封锁方式、代理、VPN、NAT、证书与排障等耐久原理，并重写为简洁指南。
- 清理旧免费节点、网页代理、Heroku 搭建、SSR/GoAgent 等过期教程在主线中的位置。
- 移除渠道参数、邀请链接和以推广为主的内容。
- 补充仍在维护的现代资源，优先官方来源与开源项目。
- 资源统一进入结构化数据，记录分类、简介、类型、价格、状态和最近核验时间。
- GitHub Actions 每周巡检链接、重定向、仓库归档状态与上游差异，只报告、不自动删除。

## 资源分类

| 分类 | 数量 | 内容 |
| --- | ---: | --- |
| 网络代理与 DNS | 17 | Mihomo、OpenClash、OpenWrt、sing-box、Xray、DNS 工具 |
| 云服务与算力 | 14 | 免费层、静态托管、对象存储、数据库、Notebook |
| 开源软件 | 14 | Windows、Android、Linux 与跨平台工具 |
| AI 与自动化 | 15 | 本地模型、API、客户端、生成与工作流 |
| 隐私与安全 | 14 | 加密、密码、匿名浏览、搜索与安全检测 |
| 影音与阅读 | 12 | 媒体服务器、播放、下载、转码与电子书 |
| 在线工具 | 4 | PDF、绘图与工具箱 |

当前共 **90** 个资源，最近核验：**2026-12-10**。其中 30 个涉及免费额度、模型名单或服务条款，已标记需定期复核。

## 原理指南

- [网络封锁与代理原理](content/guides/network-principles.md)
- [DNS 与隐私边界](content/guides/dns-privacy.md)
- [资源维护规则](content/guides/maintenance.md)

## 维护

```bash
npm run validate
npm run build
npm run check-links
npm run check-upstream
```

资源数据在 `data/resources.json`。新增或修改资源前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)。完整审查过程见 [reports/audit-2026-12-10.md](reports/audit-2026-12-10.md)。

## 来源与归档

- 上游：<https://github.com/hoochanlon/fq-book>
- 原始版本备份分支：`backup/original-2026-12-10`
- 归档说明：[archive/README.md](archive/README.md)
- 署名与许可证说明：[NOTICE.md](NOTICE.md)
