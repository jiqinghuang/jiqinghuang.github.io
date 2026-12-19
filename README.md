# jiqinghuang.github.io

JQ 的个人网站 — [jiqinghuang.github.io](https://jiqinghuang.github.io/)

> 最后更新: 2026-12-19

## 页面结构

- **首页** — 个人简介与导航入口
- **关于我** — 简历、技能、工作经历、教育背景
- **项目** — 项目卡片索引页，链接到各项目详情
  - 量化交易策略系统（10 种趋势跟踪策略回测；含买入持有基准、0–50 bps 成本压力、分年度稳定性与年度 walk-forward 稳健性验证）
  - 保证金模型（黄金 & 白银 Wind 期货指数 VaR）
  - 纸牌接龙（零依赖 Win95 Klondike 复刻，完整牌局求解器判定可胜 / 死局 / 暂不确定，玩家视角提示，340 条自动化测试）
  - 前端之路：HTML / CSS 教程（离线优先中文前端教程，含实时练习场、无障碍指南和综合项目）
  - 数独逐步解（零依赖数独教学求解器，默认批量讲清中文推理并支持逐格展开（一键切一步一格），求解跑在 Web Worker 上不卡界面，185 条自动化测试）
  - 出口 IP 桌面悬浮窗（v3.5.2，约 1 MB 单文件 Win32 桌面卡片，三行显示出口 IP / 归属地 / ASN 与五个状态徽章；网络变化 30 秒内自动刷新，零运行时依赖；诊断覆盖 v4 直连与代理场景，无法判断时如实标记而不报假绿）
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
- **数学公式自托管**：保证金模型页使用随站点发布的 MathJax 3.2.2（`assets/vendor/mathjax/tex-svg.js`，Apache-2.0，许可证同目录），公式渲染与字体不再请求第三方 CDN
- **无障碍**：全站跳过导航链接、`<main>` 地标、当前栏目状态、键盘可达的弹层焦点管理；深色模式的实心按钮和引文使用独立的高对比色板
- **量化研究透明披露**：项目页除原始业绩表外，还展示同区间买入持有基准、交易成本压力、年度稳定性与仅用过去三年数据的年度 walk-forward；明确区分全样本固定参数、事后参照与准样本外结果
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
- **稳健性段落**：由 `trading_strategy/robustness.py` 生成的 `results/robustness.json` 提供。行情或策略刷新后，先运行 `python ../trading_strategy/robustness.py`，再运行 `node scripts/sync-quant-validation.mjs`，即可重新生成页面中的结论、四张表、来源日期与基准/成本/walk-forward 数字；`verify-site.mjs` 在相邻报告存在时会逐项核对页面与该 JSON，发现漂移即失败。`update_local_website.py` 尚未直接调用该站点脚本，因此刷新流程仍分两步。

`project-sudoku.html` 不在此列：它的统计数字（技巧数、测试数等）为**手写**，需随
[sudoku](https://github.com/jiqinghuang/sudoku) 仓库人工同步。当前 185 条自动化测试
= 求解器 96 + UI 接线 89，以该仓库 `npm test` 的实际输出为准。

`project-ip-float.html` 同样不在此列：它没有随数据刷新的图表，截图为**手动**生成 —— 卡片用
`ip-float.exe --render card.png --render-scale 2`、诊断面板用 `--render-dlg diag.png --render-scale 2`
离屏渲染（自带透明圆角、使用演示数据、不联网，不受桌面/DPI 影响）；设置窗口用
`--demo --shot-dlg settings.png` 抓屏，以上都传 `--ini` 使用独立配置。2026-12-18 的卡片与诊断面板图
由 ip-float v3.5.2 重新生成；界面改动后需要重新生成，页面上的功能描述也应随 Release Notes 核对。

`project-minesweeper.html` 也不在此列：统计数字（2631 条测试 = 引擎 2489 + UI 142）为**手写**，
需随 [minesweeper](https://github.com/jiqinghuang/minesweeper) 仓库人工同步，以该仓库 `npm test`
的实际输出为准。

`project-solitaire.html` 同样为**手写**：当前 340 条测试 = 引擎 / 求解器 163 + UI 接线 142 + 配色 21 +
布局 14，需随 [solitaire](https://github.com/jiqinghuang/solitaire) 仓库人工同步，以该仓库 `npm test`
的实际输出为准。

2026-12-19 口径复核：实际运行了三套仓库已提交的测试产物，sudoku `96 + 89 = 185`、solitaire
`163 + 142 + 21 + 14 = 340`、minesweeper `2489 + 142 = 2631`，全部通过，站点与 README 中的测试数均准确。
同日核对 `trading_strategy/results/strategy_results.xlsx` 与由它生成的业绩表逐项一致；手续费文章里旧的
`142% / 5年` 已更新为当时可复现的快照。随后行情更新至 **2026-12-18**，量化回测、稳健性报告、手续费文章、
保证金模型和两处项目页已全部按最新数据重跑同步：手续费文章现引用 **TMA (10/30/90) +164.00%**（2020-01-02
至 2026-12-18，9 笔配对交易）与 Bollinger 两版的 **−53.12% / −65.16%**。稳健性区的对照结论也会随快照改变：
截至 2026-10-16 时最佳固定 TMA 跑输买入持有，而截至 2026-12-18 时 TMA 为 +164.00%、买入持有 +131.74%；
因此页面同时保留“历史窗口结论可能随样本终点改变”的醒目说明。保证金模型自动选用 `trading_strategy/data`
的更新数据（本地 fallback 未覆盖），结果见 `../margin_model/README.md` 与项目页。

## 本地校验

改完页面或样式后运行（只需要 Node.js，无第三方依赖）：

```bash
node scripts/verify-site.mjs
```

脚本会检查：17 个页面的标题/描述/Open Graph、规范链接、`<main>`/跳过导航/可见的 `aria-current`、唯一 ID 与页内锚点、站内链接和图片是否存在、图表 alt 是否具有描述、文章 JSON-LD 与发布日期是否同步、中英文免责声明/研究用途声明的落位、表单与弹层的无障碍名称，以及浅色/深色主题中 21 组文字/背景配色的 WCAG AA 4.5:1 对比度。它还固定校验本地 MathJax 的 SHA-256、许可证与零第三方运行时资源，以及 README/ip-float 页面是否还残留旧版本或错误的错误码说明。若相邻 `../trading_strategy/results/robustness.json` 存在，还会逐项核对量化页的基准、成本压力、分年度与 walk-forward 数字及数据截止日期。

2026-12-19 的额外浏览器回归（1280×900 与 390×844、中英文、明暗主题）覆盖 17 个页面，实测跳过链接、联系表单的错误/成功状态与焦点循环、图表放大弹层的 Esc/Tab 行为、语言切换、本地 MathJax 渲染、实际渲染后的颜色对比度，以及新增稳健性段落的明暗主题、可展开年度表和移动端容器内横向滚动。

## 相关项目

- **[量化交易策略系统](https://github.com/jiqinghuang/trading_strategy)** — 10 种趋势跟踪策略回测框架
- **[保证金模型](https://github.com/jiqinghuang/margin_model)** — 黄金 & 白银 Wind 期货指数 VaR 保证金计算
- **[纸牌接龙](https://github.com/jiqinghuang/solitaire)** — 零依赖 Win95 Klondike 复刻，内置可胜 / 死局 / 暂不确定三态求解器、玩家视角提示与 Web Worker 后台分析；[在线试玩](https://jiqinghuang.github.io/solitaire/)
- **[前端之路：HTML / CSS 教程](https://github.com/jiqinghuang/html-and-css-tutorial)** — 离线优先中文前端教程；[在线教程](https://jiqinghuang.github.io/html-and-css-tutorial/)
- **[数独逐步解](https://github.com/jiqinghuang/sudoku)** — 每步讲得出理由的教学型数独求解器，Web Worker 后台求解；[在线试玩](https://jiqinghuang.github.io/sudoku/)
- **[出口 IP 桌面悬浮窗](https://github.com/jiqinghuang/ip-float)** — v3.5.2，约 1 MB 单文件 Win32 桌面卡片，三行显示出口 IP / 归属地 / ASN 与五个状态徽章；网络变化 30 秒内自动刷新，支持期望出口、v4 直连检测与脱敏诊断；`--diag` 在无法判断时报告 `UNK` 并以退出码 3 区分于真实告警；[下载 exe](https://github.com/jiqinghuang/ip-float/releases/latest)
- **[经典扫雷复刻](https://github.com/jiqinghuang/minesweeper)** — 零依赖 Win95 扫雷复刻，引擎/UI 分离 + 双套测试 + CI 闭环；[在线试玩](https://jiqinghuang.github.io/minesweeper/)
