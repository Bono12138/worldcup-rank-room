# 赛事榜单情报站 / Tournament Rank Room

> 一个用 React、TypeScript 与 Codex 共建的赛事榜单产品参考实现。

[![CI](https://github.com/Bono12138/worldcup-rank-room/actions/workflows/ci.yml/badge.svg)](https://github.com/Bono12138/worldcup-rank-room/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

这是一个面向活动榜单、竞猜排行和轻量内部数据产品的开源学习版：它展示如何把“看分数”做成一套可读、可解释、可分享的体验，同时把真实数据和公开示例严格分开。

仓库中只有完全虚构的演示姓名、团队、赛程和成绩。没有原始参赛者信息、公司名称、内部链接、密钥、Cookie、接口响应或生产部署配置。

![虚构演示数据的活动总览](docs/images/overview-demo.jpg)

## 适合看什么

- 想做活动排行榜、积分看板、部门对比或“黑马”变化榜的同事。
- 想学习 React + TypeScript 如何组织一套数据驱动的信息产品的人。
- 想了解 Codex 如何参与需求澄清、实现、测试和发布验收的人。
- 想把真实业务数据安全地替换为演示数据、再开源产品结构的人。

## 项目里有什么

- 响应式榜单、排名变化、团队对比、开放赛程和 AI 提问质量展示。
- 基于 Canvas 的个人、黑马、部门和赛事全景分享卡；支持 PNG 保存与榜单链接复制。
- 浏览器侧公开数据清单与敏感字段拦截，防止把不该公开的字段带进页面。
- 面向 GitHub Issues 的反馈流程，以及作者主动授权的联系入口。
- TypeScript 检查、单元测试和生产构建组成的 CI 验证。

<p align="center">
  <img src="docs/images/event-share-demo.jpg" width="420" alt="虚构演示数据生成的赛事全景分享卡" />
</p>

## 它是怎样用 Codex 共建出来的

这不是“把一句需求丢给 AI 然后直接上线”的项目。Bono 负责业务目的、数据公开边界、视觉取舍与最终验收；Codex 作为工程协作者，帮助把每个阶段变成可检查的产物。

1. **先界定边界**：先区分生产数据、公开演示数据和作者主动授权的联系方式；没有安全边界就不进入实现。
2. **再做产品结构**：把总榜、变化、团队、赛程、AI 认可和分享卡拆成可组合的页面与数据模型。
3. **用小步实现**：Codex 协助编写 React/TypeScript、测试、样例数据和文档；每个改动都保留可审查的差异。
4. **验证可见结果**：除类型检查和单测外，也要运行页面、检查交互、截图和移动端布局。
5. **最后才发布**：公开版使用独立历史与虚构数据；生产站不会被公开仓库的提交直接改动。

更完整的协作方法、可复用提示词和安全边界见 [《如何与 Codex 共建这个项目》](docs/CODEX_COLLABORATION.md)。

## 本地运行

```bash
npm ci
npm run validate
npm run dev
```

打开终端输出的本地 Vite 地址即可。`npm run validate` 会依次执行 TypeScript 检查、单元测试和生产构建。

## 数据与隐私边界

`public/data/manifest.json` 是浏览器读取数据的入口。开源学习版的所有页面都指向同一份紧凑、可审阅的 `demo.json`，方便确认每个可见字段都是虚构的；真实业务接入时可以保留同一份数据契约，同时在私有环境拆分成多个可缓存的数据集。

在接入真实数据前，请至少做到：

1. 只下发可公开的展示名和已聚合的团队标签。
2. 把源系统映射、员工标识、原始提交、运行日志、Token 和密钥留在私有环境。
3. 审阅生成后的 JSON，而不只审阅页面。
4. 保留 `src/data/client.ts` 中的浏览器侧敏感字段拦截，并增加你所在组织的规则。
5. 不要将真实内部系统截图放进公开仓库或 Issue。

具体提交边界见 [SECURITY.md](SECURITY.md)。

## 项目结构

```text
src/
  App.tsx                 # 产品界面与交互流程
  data/client.ts          # 基于 manifest 的公开数据加载与安全拦截
  lib/dashboardView.ts    # 展示计算与类型化视图模型
  share/                  # Canvas 分享卡模型与绘制逻辑
public/data/              # 完全虚构、可审阅的演示数据
docs/                     # 协作说明与脱敏演示截图
.github/                  # CI 与中文 Issue 模板
```

## 也许你还会喜欢

如果你也是 Codex 重度用户，可以看看 [Quota Capsule / 额度胶囊](https://github.com/Bono12138/codex-quota-capsule)：一个本地优先的 macOS 桌面小工具，把周额度读数转成“按当前速度能否撑到重置”的可读判断和未来 24 小时建议。

## 作者与联系

本项目由 **Bono**（[`@Bono12138`](https://github.com/Bono12138)）维护。欢迎通过 [GitHub Issues](https://github.com/Bono12138/worldcup-rank-room/issues/new/choose) 交流产品想法、数据可视化、AI 工作流或协作机会。

个人微信二维码由作者主动授权，仅作为联系选项；它不属于演示数据，也不会进入分享卡或行为追踪。

<p align="center">
  <img src="./public/assets/bono-wechat-qr.png" width="180" alt="Bono 的个人微信二维码" />
</p>

## 许可证

本项目采用 [MIT License](LICENSE)。如果它帮到了你，欢迎点个 Star、提交 Issue，或告诉 Bono 你基于它做了什么。
