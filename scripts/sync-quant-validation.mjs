#!/usr/bin/env node
// Regenerate the bilingual robustness block on project-quant-trading.html from
// trading_strategy/results/robustness.json. Zero dependencies.
// Usage: node scripts/sync-quant-validation.mjs [path-to-robustness.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const reportPath = path.resolve(process.argv[2] || path.join(ROOT, '..', 'trading_strategy', 'results', 'robustness.json'));
const pagePath = path.join(ROOT, 'project-quant-trading.html');
const r = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
const f = r.fixed_strategies;
const wf = r.walk_forward;
const fees = r.cost_sensitivity.fees_bps;

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pct = (x, digits = 2, signed = true) => `${signed && x > 0 ? '+' : ''}${(x * 100).toFixed(digits)}%`;
const num = (x, digits = 2) => x.toFixed(digits);
const cls = x => x < 0 ? 'negative' : x > 0 ? 'highlight' : '';
const cell = (text, klass = '') => `<td${klass ? ` class="${klass}"` : ''}>${text}</td>`;

function table(headers, rows, caption) {
  return [
    '<div class="table-wrapper">', '<table class="perf-table">', `<caption>${caption}</caption>`,
    `<thead><tr>${headers.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead>`, '<tbody>',
    ...rows.map(row => `<tr>${row.map((value, i) => i === 0 ? `<td><strong>${value.text}</strong></td>` : cell(value.text, value.cls || '')).join('')}</tr>`),
    '</tbody>', '</table>', '</div>',
  ].join('\n');
}

const benchmark = r.benchmark_buy_and_hold;
const bestFixed = f.TMA_10_30_90;
const equalWeight = r.equal_weight_10;
const diffPP = Math.abs((bestFixed.cumulative_return - benchmark.cumulative_return) * 100).toFixed(2);
const betterReturn = bestFixed.cumulative_return > benchmark.cumulative_return;
const betterSharpe = bestFixed.sharpe_ratio > benchmark.sharpe_ratio;
const lowerVol = bestFixed.annualized_volatility < benchmark.annualized_volatility;
const shallowerDD = Math.abs(bestFixed.max_drawdown) < Math.abs(benchmark.max_drawdown);
const oldSnapshotNoteCn = '这份优势并不是永久属性：同一套代码在上一份截至 2026-10-16 的快照里，TMA 的累积收益与 Sharpe 反而都略低于买入持有；随后 45 个交易日就让对比反转。';
const oldSnapshotNoteEn = 'That edge is not a permanent property: in the previous snapshot through 2026-10-16, TMA\'s cumulative return and Sharpe were both slightly below buy-and-hold; the next 45 trading sessions reversed the comparison.';

function benchmarkCard(lang) {
  if (lang === 'cn') {
    let verdict;
    if (betterReturn && betterSharpe) verdict = `在这个数据快照里，它同时取得了更高收益、更高 Sharpe${lowerVol && shallowerDD ? '，而且波动与回撤都更小' : ''}。${oldSnapshotNoteCn}`;
    else if (!betterReturn && !betterSharpe) verdict = `在这个数据快照里，它的收益与风险调整后表现都没有超过简单持有${lowerVol || shallowerDD ? '，换来的是更低的波动或更浅的回撤' : ''}。${oldSnapshotNoteCn}`;
    else verdict = `在这个数据快照里，它的收益与风险调整后表现并非全面领先。${oldSnapshotNoteCn}`;
    return `<div class="card"><h3>基准：与简单买入持有正面对照</h3><p>全样本固定 TMA (10/30/90) 累积 ${pct(bestFixed.cumulative_return)}，比 AUFI.WI 买入持有的 ${pct(benchmark.cumulative_return)} ${betterReturn ? '高' : '低'} ${diffPP} 个百分点；Sharpe ${num(bestFixed.sharpe_ratio)}，${betterSharpe ? '高于' : '低于'}买入持有的 ${num(benchmark.sharpe_ratio)}。年化波动 ${pct(bestFixed.annualized_volatility, 2, false)} 对 ${pct(benchmark.annualized_volatility, 2, false)}，最大回撤 ${pct(bestFixed.max_drawdown)} 对 ${pct(benchmark.max_drawdown)}。${verdict}</p></div>`;
  }
  let verdict;
  if (betterReturn && betterSharpe) verdict = `In this snapshot it delivered both a higher return and a higher Sharpe${lowerVol && shallowerDD ? ', with lower volatility and a shallower drawdown as well' : ''}. ${oldSnapshotNoteEn}`;
  else if (!betterReturn && !betterSharpe) verdict = `In this snapshot neither its return nor its risk-adjusted return beat simple holding${lowerVol || shallowerDD ? '; what it bought was lower volatility or a shallower drawdown' : ''}. ${oldSnapshotNoteEn}`;
  else verdict = `In this snapshot its return and risk-adjusted return did not both lead. ${oldSnapshotNoteEn}`;
  return `<div class="card"><h3>Benchmark: head-to-head with buy-and-hold</h3><p>Fixed TMA (10/30/90) compounded ${pct(bestFixed.cumulative_return)}, ${betterReturn ? 'above' : 'below'} the ${pct(benchmark.cumulative_return)} of buying and holding AUFI.WI by ${diffPP} percentage points. Its Sharpe was ${num(bestFixed.sharpe_ratio)}, ${betterSharpe ? 'above' : 'below'} buy-and-hold's ${num(benchmark.sharpe_ratio)}. Annualized volatility was ${pct(bestFixed.annualized_volatility, 2, false)} versus ${pct(benchmark.annualized_volatility, 2, false)}, and maximum drawdown ${pct(bestFixed.max_drawdown)} versus ${pct(benchmark.max_drawdown)}. ${verdict}</p></div>`;
}

const feesSorted = [...fees].sort((a, b) => a - b);
const feeKey = v => String(Number.isInteger(v) ? parseInt(v, 10) : v);
const highFee = feesSorted[feesSorted.length - 1];
const costOf = name => r.cost_sensitivity.cumulative_return_by_strategy[name];
const firstNegative = name => feesSorted.map(fee => ({ fee, value: costOf(name)[feeKey(fee)] })).find(x => x.value < 0) || null;
const tma10High = costOf('TMA_10_30_90')[feeKey(highFee)];
const tma5High = costOf('TMA_5_20_60')[feeKey(highFee)];
const ewmaShortNeg = firstNegative('EWMA_30');
const macdNeg = firstNegative('MACD_12_26_9');
const ewmaLongNeg = firstNegative('EWMA_LONG_ONLY_30');
const negCn = (name, label) => { const n = firstNegative(name); return n ? `${label} 在 ${n.fee} bps 已转负（${pct(n.value)}）` : `${label} 到最高 ${highFee} bps 仍为正（${pct(costOf(name)[feeKey(highFee)])}）`; };
const negEn = (name, label) => { const n = firstNegative(name); return n ? `${label} already turns negative at ${n.fee} bps (${pct(n.value)})` : `${label} stays positive even at ${highFee} bps (${pct(costOf(name)[feeKey(highFee)])})`; };

const zeroLosers = Object.keys(f).filter(name => costOf(name)[feeKey(0)] < 0).map(name => esc(f[name].display_name));
const zeroLoserCn = zeroLosers.length ? `；${zeroLosers.join('、')} 甚至在 0 bps 已经为负` : '';
const zeroLoserEn = zeroLosers.length ? `; ${zeroLosers.join(', ')} ${zeroLosers.length > 1 ? 'were' : 'was'} already negative even at 0 bps` : '';

function costCard(lang) {
  if (lang === 'cn') {
    const tma = tma10High >= 0 ? `TMA (10/30/90) 到最高 ${highFee} bps 仍有 ${pct(tma10High)}，TMA (5/20/60) 同期 ${pct(tma5High)}` : `TMA (10/30/90) 到 ${highFee} bps 已降至 ${pct(tma10High)}`;
    return `<div class="card"><h3>成本：低换手与高换手的分水岭</h3><p>仓位不变、只提高单边费率：${tma}。反过来，${negCn('MACD_12_26_9', 'MACD')}，${negCn('EWMA_30', 'EWMA Long-Short')}；${negCn('EWMA_LONG_ONLY_30', 'EWMA Long-Only')}。低换手趋势跟踪对费率明显更有韧性${zeroLoserCn}。</p></div>`;
  }
  const tma = tma10High >= 0 ? `TMA (10/30/90) still returned ${pct(tma10High)} at the highest tested fee of ${highFee} bps, with TMA (5/20/60) at ${pct(tma5High)}` : `TMA (10/30/90) fell to ${pct(tma10High)} at ${highFee} bps`;
  return `<div class="card"><h3>Costs: the divide between low and high turnover</h3><p>With positions unchanged and only the per-side fee raised, ${tma}. At the other end, ${negEn('MACD_12_26_9', 'MACD')}, ${negEn('EWMA_30', 'EWMA Long-Short')}, and ${negEn('EWMA_LONG_ONLY_30', 'EWMA Long-Only')}. Low-turnover trend following is visibly more resilient to fees${zeroLoserEn}.</p></div>`;
}

const firstFold = wf.folds[0];
const laterNames = [...new Set(wf.folds.slice(1).map(x => x.selected_display))];
const wfCumBetter = wf.overall.cumulative_return > wf.benchmark_buy_and_hold_same_window.cumulative_return;
const wfSharpeBetter = wf.overall.sharpe_ratio > wf.benchmark_buy_and_hold_same_window.sharpe_ratio;
const hindsight = wf.fixed_strategies_same_window.TMA_10_30_90;
function selectionCard(lang) {
  if (lang === 'cn') {
    const lead = wfCumBetter && wfSharpeBetter ? '在这个最新窗口里，这套规则同时跑赢了同期买入持有的收益与 Sharpe' : wfCumBetter || wfSharpeBetter ? '在这个最新窗口里，这套规则只在收益或 Sharpe 其中一项领先同期买入持有' : '在这个最新窗口里，这套规则没有跑赢同期买入持有';
    return `<div class="card"><h3>选择风险：过去的赢家不保证下一年</h3><p>只用过去三年 Sharpe 选策略，${firstFold.test_year} 年选中了此前表现最好的 ${esc(firstFold.selected_display)}，当年却录得 ${pct(firstFold.realized_return)}；后续年份选中了 ${esc(laterNames.join(' / '))}。整个可评估区间累积 ${pct(wf.overall.cumulative_return)}、Sharpe ${num(wf.overall.sharpe_ratio)}，同期买入持有为 ${pct(wf.benchmark_buy_and_hold_same_window.cumulative_return)}、${num(wf.benchmark_buy_and_hold_same_window.sharpe_ratio)}。${lead}，但首年选错、且事后固定 TMA (10/30/90) 同期高达 ${pct(hindsight.cumulative_return)}，说明追赢家并不是稳定获得最高收益的捷径。</p></div>`;
  }
  const lead = wfCumBetter && wfSharpeBetter ? 'In this latest window the rule beat same-window buy-and-hold on both return and Sharpe' : wfCumBetter || wfSharpeBetter ? 'In this latest window the rule led buy-and-hold on only one of return and Sharpe' : 'In this latest window the rule did not beat buy-and-hold';
  return `<div class="card"><h3>Selection risk: last year's winner need not win next year</h3><p>Selecting on trailing three-year Sharpe alone picked ${esc(firstFold.selected_display)} for ${firstFold.test_year} after its strong earlier record; it then returned ${pct(firstFold.realized_return)} that year. Later years selected ${esc(laterNames.join(' / '))}. Across the evaluable window the rule compounded ${pct(wf.overall.cumulative_return)} with Sharpe ${num(wf.overall.sharpe_ratio)}, versus buy-and-hold's ${pct(wf.benchmark_buy_and_hold_same_window.cumulative_return)} and ${num(wf.benchmark_buy_and_hold_same_window.sharpe_ratio)}. ${lead}, but the first-year miss and the hindsight fixed TMA (10/30/90) at ${pct(hindsight.cumulative_return)} show that chasing trailing winners is not a reliable route to the top return.</p></div>`;
}

function summaryTable(lang) {
  const headers = lang === 'cn' ? ['组合', '累积收益', '年化收益', '年化波动', 'Sharpe', '最大回撤'] : ['Portfolio', 'Cum. Return', 'Ann. Return', 'Ann. Vol.', 'Sharpe', 'Max DD'];
  const rowsCfg = [
    [lang === 'cn' ? 'AUFI.WI 买入持有（含首次入场费）' : 'AUFI.WI buy-and-hold (one entry cost)', benchmark],
    [lang === 'cn' ? 'TMA (10/30/90)（全样本第一）' : 'TMA (10/30/90) (best in full sample)', bestFixed],
    [lang === 'cn' ? '10 策略等权（每日再平衡）' : 'Equal-weight 10 (daily rebalance)', equalWeight],
  ];
  const rows = rowsCfg.map(([label, m]) => [{ text: label }, { text: pct(m.cumulative_return), cls: cls(m.cumulative_return) }, { text: pct(m.annualized_return), cls: cls(m.annualized_return) }, { text: pct(m.annualized_volatility, 2, false) }, { text: num(m.sharpe_ratio) }, { text: pct(m.max_drawdown), cls: 'negative' }]);
  const cap = lang === 'cn' ? `同区间参照（单边 ${r.fixed_fee_bps} bps）：买入持有只在首次入场扣费；等权组合每日再平衡，是事后静态分散参照，不是可交易产品。` : `Same-window references at ${r.fixed_fee_bps} bps per side: buy-and-hold pays one entry cost; equal weight is an ex-post static diversification reference, not a tradable product.`;
  return table(headers, rows, cap);
}

function costTable(lang) {
  const headers = [lang === 'cn' ? '策略' : 'Strategy', ...fees.map(v => `${Number.isInteger(v) ? parseInt(v, 10) : v}\u2009bps`)];
  const rows = Object.keys(f).map(name => [{ text: esc(f[name].display_name) }, ...fees.map(fee => { const value = r.cost_sensitivity.cumulative_return_by_strategy[name][feeKey(fee)]; return { text: pct(value), cls: cls(value) }; })]);
  const cap = lang === 'cn' ? `保持全部信号与仓位不变，只改变单边费率。表中为各情景的累积收益；${r.fixed_fee_bps} bps 列即公开回测口径。` : `Signals and positions stay fixed; only the per-side fee changes. Cells are cumulative returns; the ${r.fixed_fee_bps} bps column is the published convention.`;
  return table(headers, rows, cap);
}

function wfFolds(lang) {
  const headers = lang === 'cn' ? ['测试年', '训练期（仅用此前数据）', '期初选中', '训练期 Sharpe', '当年组合收益', '当年最大回撤'] : ['Test year', 'Training window (past data only)', 'Selected', 'Training Sharpe', 'Realized return', 'Realized max DD'];
  const rows = wf.folds.map(x => [{ text: x.test_year }, { text: lang === 'cn' ? `${x.training_start} 至 ${x.training_end}` : `${x.training_start} to ${x.training_end}`, }, { text: esc(x.selected_display) }, { text: num(x.training_score) }, { text: pct(x.realized_return), cls: cls(x.realized_return) }, { text: pct(x.realized_max_drawdown), cls: 'negative' }]);
  const cap = lang === 'cn'
    ? `每年首个交易日，以之前 ${r.methodology.walk_forward_training_years} 个日历年的净收益 Sharpe 在同样的 ${Object.keys(f).length} 个公开候选中选一个，随后跟随其仓位一年；换手按组合实际仓位扣费。最后一年为截至 ${wf.last_test_date} 的部分年度。`
    : `On the first trading day of each year, pick the best net-return Sharpe among the same ${Object.keys(f).length} public candidates over the prior ${r.methodology.walk_forward_training_years} calendar years, then follow its positions for a year; turnover is charged against the portfolio's actual position. The final year is partial, through ${wf.last_test_date}.`;
  return table(headers, rows, cap);
}

function wfSummary(lang) {
  const methods = [
    [lang === 'cn' ? '年度 walk-forward 选择' : 'Annual walk-forward selection', wf.overall],
    [lang === 'cn' ? '同期 AUFI.WI 买入持有' : 'Same-window AUFI.WI buy-and-hold', wf.benchmark_buy_and_hold_same_window],
    [lang === 'cn' ? '同期 10 策略等权（事后参照）' : 'Same-window equal-weight 10 (ex-post)', wf.equal_weight_10_same_window],
    [lang === 'cn' ? '同期固定 TMA (10/30/90)（事后知道是全样本第一）' : 'Same-window fixed TMA (10/30/90) — hindsight full-sample winner', wf.fixed_strategies_same_window.TMA_10_30_90],
  ];
  const headers = lang === 'cn' ? ['方法', '累积收益', '年化收益', '年化波动', 'Sharpe', '最大回撤'] : ['Method', 'Cum. Return', 'Ann. Return', 'Ann. Vol.', 'Sharpe', 'Max DD'];
  const rows = methods.map(([label, m]) => [{ text: label }, { text: pct(m.cumulative_return), cls: cls(m.cumulative_return) }, { text: pct(m.annualized_return), cls: cls(m.annualized_return) }, { text: pct(m.annualized_volatility, 2, false) }, { text: num(m.sharpe_ratio) }, { text: pct(m.max_drawdown), cls: 'negative' }]);
  const cap = lang === 'cn' ? `整个可评估区间 ${wf.first_test_date} 至 ${wf.last_test_date}；各行均从首个开盘价以空仓计费建仓。固定 TMA 的事后收益不是事前可实现承诺。` : `Evaluable window ${wf.first_test_date} to ${wf.last_test_date}; every row starts flat at the first open and pays entry costs. The fixed-TMA hindsight return was not knowable in advance.`;
  return table(headers, rows, cap);
}

function annualTable(lang) {
  const series = r.calendar_years.series;
  const years = series.BUY_AND_HOLD.years;
  const order = ['BUY_AND_HOLD', 'EQUAL_WEIGHT_10', ...Object.keys(f)];
  const label = name => name === 'BUY_AND_HOLD' ? (lang === 'cn' ? 'AUFI.WI 买入持有' : 'AUFI.WI buy-and-hold') : name === 'EQUAL_WEIGHT_10' ? (lang === 'cn' ? '10 策略等权' : 'Equal-weight 10') : esc(f[name].display_name);
  const headers = [lang === 'cn' ? '策略 / 组合' : 'Strategy / portfolio', ...years.map(y => y === r.as_of.slice(0, 4) && r.calendar_years.last_year_partial ? y + ' YTD' : y)];
  const rows = order.map(name => [{ text: label(name) }, ...years.map(y => { const value = series[name].returns[y]; return { text: pct(value, 1), cls: cls(value) }; })]);
  const cap = lang === 'cn' ? `固定参数、单边 ${r.fixed_fee_bps} bps 的逐年复利收益；按自然年归集开盘到开盘的日收益。最后一年截至数据日 ${r.as_of}，是部分区间。` : `Fixed parameters at ${r.fixed_fee_bps} bps per side, compounded by calendar year from open-to-open daily returns. The final year is a partial YTD period ending on the data snapshot date ${r.as_of}.`;
  return table(headers, rows, cap);
}

const cn = `
        <div data-lang="cn">
          <p class="robustness-intro">这是对同一批 ${Object.keys(f).length} 个公开策略的独立压力测试，不是新的参数寻优。它只复用原策略与回测引擎，并增加三类问题：和简单持有相比如何？成本更高时还剩多少？只靠过去的赢家来选策略，下一年会怎样？本块随最新数据快照更新，当前行情截至 <time datetime="${r.as_of}">${r.as_of}</time>。</p>
          <div class="card-grid robustness-findings">
            ${benchmarkCard('cn')}
            ${costCard('cn')}
            ${selectionCard('cn')}
          </div>

          <h3 class="robustness-subhead">01 / 同区间参照：全样本排名要放到机会成本里看</h3>
${summaryTable('cn')}

          <h3 class="robustness-subhead">02 / 成本压力：各单边费率下的累积收益</h3>
${costTable('cn')}

          <h3 class="robustness-subhead">03 / 年度 walk-forward：只靠过去三年的净收益 Sharpe 选策略</h3>
${wfFolds('cn')}
${wfSummary('cn')}

          <details class="robustness-details">
            <summary>展开：固定参数的分年度收益与 ${Object.keys(f).length} 策略等权参照（${r.as_of.slice(0, 4)} 为截至 ${r.as_of} 的 YTD 部分年度）</summary>
${annualTable('cn')}
          </details>
          <p class="robustness-foot"><strong>必须一起读的边界：</strong>收益为开盘到开盘、T+1 开盘调仓并已扣设定比例换手成本；Sharpe 无风险利率取 0，波动率按 252 日年化。Wind 黄金指数是价格指数代理，不是可直接持有的期货合约；未建模展期收益、合约乘数、保证金、资金成本、融券费、滑点与市场冲击。年度选择只检验“追过去三年赢家”的规则；候选菜单与参数本来就公开，因此是准样本外，不是未窥探的干净留出集。${r.as_of.slice(0, 4)} 年数据截至 ${r.as_of}。这是一个标的、一个起点、一个终点，短窗口内排名会随样本终点变化；历史模拟不构成投资建议或未来收益保证。</p>
          <p class="robustness-foot">来源：<code>trading_strategy/robustness.py</code> → <code>results/robustness.json</code>（数据快照 ${r.data.start} 至 ${r.as_of}，单边 ${r.fixed_fee_bps} bps 基准口径）。完整分年度、成本情景与逐折训练排名保存在生成物中。</p>
        </div>`;

const en = `
        <div data-lang="en">
          <p class="robustness-intro">This is an independent stress test of the same ${Object.keys(f).length} public strategies, not another parameter search. It reuses the original strategies and backtest engine and asks three additional questions: how do they compare with simply holding the index? How much survives higher trading costs? And what happens if a strategy is chosen using only trailing winners? This block follows the latest data snapshot, currently through <time datetime="${r.as_of}">${r.as_of}</time>.</p>
          <div class="card-grid robustness-findings">
            ${benchmarkCard('en')}
            ${costCard('en')}
            ${selectionCard('en')}
          </div>

          <h3 class="robustness-subhead">01 / Same-window references: judge full-sample rank against opportunity cost</h3>
${summaryTable('en')}

          <h3 class="robustness-subhead">02 / Cost stress: cumulative return at each per-side fee</h3>
${costTable('en')}

          <h3 class="robustness-subhead">03 / Annual walk-forward: pick using trailing three-year Sharpe only</h3>
${wfFolds('en')}
${wfSummary('en')}

          <details class="robustness-details">
            <summary>Expand: fixed-strategy returns by calendar year and the equal-weight ${Object.keys(f).length} reference (${r.as_of.slice(0, 4)} is partial YTD through ${r.as_of})</summary>
${annualTable('en')}
          </details>
          <p class="robustness-foot"><strong>Limits that must be read with the numbers:</strong> returns are open-to-open, positions change at the next open, and the stated proportional turnover cost is already deducted. Sharpe uses a zero risk-free rate; volatility is annualized over 252 trading days. The Wind gold index is a price-index proxy, not a directly holdable futures contract: roll return, contract multiplier, margin, financing, short-borrow fees, slippage and market impact are not modelled. The annual rule tests only &ldquo;follow the trailing three-year winner&rdquo;; because the candidate menu and parameters were already public, this is quasi-out-of-sample, not a pristine holdout. ${r.as_of.slice(0, 4)} data ends on ${r.as_of}. This is one underlying, one start date and one end date; rankings over a short window can change with the sample endpoint. Historical simulations are not investment advice or a guarantee of future returns.</p>
          <p class="robustness-foot">Source: <code>trading_strategy/robustness.py</code> &rarr; <code>results/robustness.json</code> (snapshot ${r.data.start} through ${r.as_of}, base fee ${r.fixed_fee_bps} bps per side). Full annual rows, every cost scenario and each fold's training ranking live in the generated artifacts.</p>
        </div>`;

const block = `      <!-- robustness:start (generated by scripts/sync-quant-validation.mjs from trading_strategy/results/robustness.json) -->
      <div class="robustness-block" id="robustness" role="region" aria-labelledby="robustness-title">
        <h2 class="section-title fade-in" id="robustness-title" style="text-align:center"><span data-lang="cn">稳健性验证</span><span data-lang="en">Robustness Checks</span></h2>
        <p class="section-subtitle fade-in" style="text-align:center"><span data-lang="cn">// 和买入持有比、把费用调高、只用过去的数据选策略——结果会随数据与样本终点变化</span><span data-lang="en">// Versus buy-and-hold, higher fees, and choosing with past data only &mdash; answers change with the data and the sample endpoint</span></p>
${cn}
${en}
      </div>
      <!-- robustness:end -->`;
if (cn.includes('undefined') || en.includes('undefined') || block.includes('undefined') || block.includes('NaN')) throw new Error('Invalid generated value');

let html = fs.readFileSync(pagePath, 'utf8');
const startMarkers = ['      <!-- robustness:start', '      <!-- Robustness validation:'];
const hits = startMarkers.map(token => html.indexOf(token)).filter(i => i >= 0);
if (!hits.length) throw new Error('Robustness block start marker not found');
const start = Math.min(...hits);
let end;
if (html.startsWith('      <!-- robustness:start', start)) {
  const endMarker = '      <!-- robustness:end -->';
  const endIdx = html.indexOf(endMarker, start);
  if (endIdx < 0) throw new Error('Robustness block end marker not found');
  end = endIdx + endMarker.length;
} else {
  end = html.indexOf('\n    </div>\n  </section>\n\n  <!-- Gallery -->', start);
  if (end < 0) throw new Error('Could not locate the end of the legacy robustness block');
}
// Also keep the two plain-text as-of dates outside the generated block in sync.
let updated = html.slice(0, start) + block + html.slice(end);
updated = updated.replace(/2020-01-02 至 \d{4}-\d{2}-\d{2} 的日线回测/g, `2020-01-02 至 ${r.as_of} 的日线回测`);
updated = updated.replace(/data from 2020-01-02 through \d{4}-\d{2}-\d{2}/g, `data from 2020-01-02 through ${r.as_of}`);
updated = updated.replace(/规则化回测（数据截至 \d{4}-\d{2}-\d{2}）/g, `规则化回测（数据截至 ${r.as_of}）`);
updated = updated.replace(/historical data through \d{4}-\d{2}-\d{2}/g, `historical data through ${r.as_of}`);
const changed = updated !== html;
if (changed) fs.writeFileSync(pagePath, updated, 'utf8');
console.log(`Synced ${path.relative(ROOT, pagePath)} robustness block from ${reportPath}${changed ? '' : ' (already up to date)'}`);
console.log(`  snapshot ${r.data.start} .. ${r.as_of}; ${Object.keys(f).length} strategies; ${wf.folds.length} walk-forward folds; fees ${fees.join('/')} bps`);
console.log(`  benchmark cum ${pct(benchmark.cumulative_return)} | best fixed TMA10 ${pct(bestFixed.cumulative_return)} | walk-forward ${pct(wf.overall.cumulative_return)}`);
