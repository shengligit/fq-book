# 贡献与维护约定

## 收录标准

优先收录同时满足以下条件的资源：

- 官方来源明确，或开源仓库可核查；
- 仍在维护，或虽低频维护但稳定、风险可控；
- 对个人用户有实际用途，不靠堆数量；
- 链接干净，不带返佣、邀请或跟踪参数；
- 简介准确简洁，不使用营销文案；
- 免费额度、地区限制和许可证限制写清楚。

不收录来路不明的免费节点、共享订阅、账号交易、虚拟卡、接码、指纹浏览器推广和以返佣为目的的服务导航。

## 修改资源

资源数据统一维护在 `data/resources.json`。每条资源至少包含：

- `id`、`name`、`url`
- `category`、`subcategory`
- `summary`、`tags`
- `type`、`pricing`、`status`
- `lastVerified`、`source`
- 可选 `repository`、`reviewRequired`、`notes`

状态只能使用：`active`、`low_frequency`、`unmaintained_usable`、`confirmed_broken`、`unverified`。

修改后运行：

```bash
npm run validate
npm run build
```

## 巡检与删除

每周巡检只生成报告和 Issue，不自动删除。删除、降级或归档需要人工复核证据。403、429、超时、登录墙和地区限制不能直接判定失效；200 也要检查最终域名和内容身份。

上游更新只做差异报告，人工选择性吸收，不自动合并。
