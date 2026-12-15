# jiqinghuang.github.io

JQ 的个人网站 — [jiqinghuang.github.io](https://jiqinghuang.github.io/)

> 最后更新: 2026-12-15

## 页面结构

- **首页** — 个人简介与导航入口
- **关于我** — 简历、技能、工作经历、教育背景
- **项目** — 项目卡片索引页，链接到各项目详情
  - 量化交易策略系统（10 种趋势跟踪策略回测）
  - 保证金模型（黄金 & 白银 Wind 期货指数 VaR）
  - 纸牌接龙（零依赖 Win95 Klondike 复刻，完整牌局求解器判定可胜 / 死局 / 暂不确定，玩家视角提示，340 条自动化测试）
  - 前端之路：HTML / CSS 教程（离线优先中文前端教程，含实时练习场、无障碍指南和综合项目）
  - 数独逐步解（零依赖数独教学求解器，默认批量讲清中文推理并支持逐格展开（一键切一步一格），求解跑在 Web Worker 上不卡界面，185 条自动化测试）
  - 出口 IP 桌面悬浮窗（v3.4.0，约 1 MB 单文件 Win32 桌面卡片，三行显示出口 IP / 归属地 / ASN 与五个状态徽章；网络变化 30 秒内自动刷新，零运行时依赖）
  - 经典扫雷复刻（零依赖 Win95 扫雷，规则/手势/终局图块对照原版，纯 CSS + 内联 SVG，2631 条自动化测试）
- **投资专栏** — 交易相关文章
  - [你交易，有人在数钱](https://jiqinghuang.github.io/article-trading-fees.html) — 手续费复利反噬与机器学习正则化类比
  - [狼与屠夫](https://jiqinghuang.github.io/article-wolves-butcher.html) — 从《聊斋志异》看交易博弈的两种误判
  - [纹丝不动的艺术](https://jiqinghuang.github.io/article-sitting-still.html) — 大涨大跌中持有不动的好坏论证
  - [从畅销书榜到市值榜：为什么押中特斯拉救不了你](https://jiqinghuang.github.io/article-power-law.html) — 正态与幂律分布下个股押注的结构性错误
  - [当所有人都在卖：股灾的底层原理](https://jiqinghuang.github.io/article-liquidity-crash.html) — 流动性股灾：边际定价、被迫卖家、杠杆与机器交易

## 特色

- **高斯积分解锁门**：联系方式用一道高斯积分题守护，答对才显示邮箱
- **中英双语**：所有页面支持中英文切换
- **响应式 + 终端风格**：JetBrains Mono + 命令提示符风首页
- **自托管字体**：JetBrains Mono woff2（`assets/fonts/`），不依赖 Google Fonts
- **RSS 订阅**：`feed.xml`（投资专栏，5 篇文章）
- **社交分享图**：`assets/og-image.png`（1200×630）
- **文章公共样式**：`css/article.css`

## 技术栈

纯静态站点：HTML5 + CSS3 + Vanilla JS，GitHub Pages 部署。无框架，无构建步骤。

## 数据更新（由本地脚本自动完成）

两个项目页的图表与数字**不手改**，由相邻仓库的同步脚本自动刷新（仅本地文件，不自动推送 Git）：

```bash
# 量化策略页：跑全部策略 → 复制图表 → 更新 project-quant-trading.html
python ../trading_strategy/update_local_website.py

# 保证金模型页：跑模型管道 → 复制图表 → 更新 project-margin-model.html
python ../margin_model/sync_to_website.py
```

- 图表写入 `assets/plots/`，**png 与 webp 成对更新**（页面 `<picture>` 以 webp 优先）
- 页面统计数字、回测表格、`<img>` 宽高由脚本替换，替换失败会报错而不是静默跳过
- 数据源为 Wind 商品期货指数 parquet，由 `trading_strategy/excel_to_parquet.py` 增量更新
- **发布口径**：策略收益为扣除单边 3bps 交易成本的净值（表格 caption 已标注）；
  绩效表 9 列（含年化波动率、Sharpe），统计卡数值由同步脚本自动计算

`project-sudoku.html` 不在此列：它的统计数字（技巧数、测试数等）为**手写**，需随
[sudoku](https://github.com/jiqinghuang/sudoku) 仓库人工同步。当前 185 条自动化测试
= 求解器 96 + UI 接线 89，以该仓库 `npm test` 的实际输出为准。

`project-ip-float.html` 同样不在此列：它没有随数据刷新的图表，截图为**手动**生成 —— 卡片用
`ip-float.exe --render card.png --render-scale 2` 离屏渲染（自带透明圆角，不受桌面/DPI 影响），
设置窗口用 `--demo --shot-dlg settings.png` 抓屏，两次都传 `--ini` 使用独立配置。界面改动后
需要重新生成，页面上的功能描述也应随之核对。

`project-minesweeper.html` 也不在此列：统计数字（2631 条测试 = 引擎 2489 + UI 142）为**手写**，
需随 [minesweeper](https://github.com/jiqinghuang/minesweeper) 仓库人工同步，以该仓库 `npm test`
的实际输出为准。

`project-solitaire.html` 同样为**手写**：当前 340 条测试 = 引擎 / 求解器 163 + UI 接线 142 + 配色 21 +
布局 14，需随 [solitaire](https://github.com/jiqinghuang/solitaire) 仓库人工同步，以该仓库 `npm test`
的实际输出为准。

## 相关项目

- **[量化交易策略系统](https://github.com/jiqinghuang/trading_strategy)** — 10 种趋势跟踪策略回测框架
- **[保证金模型](https://github.com/jiqinghuang/margin_model)** — 黄金 & 白银 Wind 期货指数 VaR 保证金计算
- **[纸牌接龙](https://github.com/jiqinghuang/solitaire)** — 零依赖 Win95 Klondike 复刻，内置可胜 / 死局 / 暂不确定三态求解器、玩家视角提示与 Web Worker 后台分析；[在线试玩](https://jiqinghuang.github.io/solitaire/)
- **[前端之路：HTML / CSS 教程](https://github.com/jiqinghuang/html-and-css-tutorial)** — 离线优先中文前端教程；[在线教程](https://jiqinghuang.github.io/html-and-css-tutorial/)
- **[数独逐步解](https://github.com/jiqinghuang/sudoku)** — 每步讲得出理由的教学型数独求解器，Web Worker 后台求解；[在线试玩](https://jiqinghuang.github.io/sudoku/)
- **[出口 IP 桌面悬浮窗](https://github.com/jiqinghuang/ip-float)** — v3.4.0，约 1 MB 单文件 Win32 桌面卡片，三行显示出口 IP / 归属地 / ASN 与五个状态徽章；网络变化 30 秒内自动刷新，支持期望出口与脱敏诊断；[下载 exe](https://github.com/jiqinghuang/ip-float/releases/latest)
- **[经典扫雷复刻](https://github.com/jiqinghuang/minesweeper)** — 零依赖 Win95 扫雷复刻，引擎/UI 分离 + 双套测试 + CI 闭环；[在线试玩](https://jiqinghuang.github.io/minesweeper/)
