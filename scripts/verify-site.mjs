#!/usr/bin/env node
// Zero-dependency guardrails for this hand-maintained static site.
// Run from anywhere: node scripts/verify-site.mjs
// Checks structure, metadata, links/assets, JSON-LD, disclosure placement, and theme contrast.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://jiqinghuang.github.io/';
const errors = [];
let checks = 0;
const check = (cond, msg) => { checks++; if (!cond) errors.push(msg); };
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = rel => fs.existsSync(path.join(ROOT, rel));
const stripQuery = s => s.split('#')[0].split('?')[0];

const pages = fs.readdirSync(ROOT).filter(f => f.endsWith('.html')).sort();
check(pages.length === 17, `Expected 17 local HTML pages, found ${pages.length}`);
const articles = pages.filter(f => f.startsWith('article-'));

// ---------- WCAG colour maths (6-digit hex tokens only) ----------
function luminance(hex) {
  const channels = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
function colourTokens(block) {
  return Object.fromEntries([...block.matchAll(/--([a-z-]+):\s*(#[0-9a-fA-F]{6});/g)].map(m => [m[1], m[2].toLowerCase()]));
}
const css = read('css/style.css').replace(/\r\n?/g, '\n');
const lightBlock = (css.match(/:root \{([\s\S]*?)\n\}/) || [])[1] || '';
const darkBlock = (css.match(/@media \(prefers-color-scheme: dark\) \{\s*:root \{([\s\S]*?)\n  \}/) || [])[1] || '';
const light = colourTokens(lightBlock);
const dark = { ...light, ...colourTokens(darkBlock) };
check(light['accent-bg'] === '#1e3a5f' && dark['bg'] === '#10141a' && dark['accent-bg'] === '#306aa0', 'Could not parse light/dark theme tokens');
const textPairs = [
  ['text', 'bg'], ['text', 'bg-alt'], ['text', 'bg-card'], ['text', 'bg-elevated'],
  ['text-dim', 'bg'], ['text-dim', 'bg-alt'], ['text-dim', 'bg-card'], ['text-dim', 'bg-elevated'],
  ['text-bright', 'bg'], ['text-bright', 'bg-alt'], ['text-bright', 'bg-card'],
  ['green', 'bg'], ['green', 'bg-alt'], ['green', 'bg-card'],
  ['teal', 'bg'], ['teal', 'bg-card'], ['amber', 'bg'], ['amber', 'bg-alt'], ['red', 'bg-card'],
  ['on-accent', 'accent-bg'], ['on-accent', 'accent-bg-hover'],
];
for (const [name, tokens] of Object.entries({ light, dark })) {
  for (const [fg, bg] of textPairs) {
    if (!tokens[fg] || !tokens[bg]) { check(false, `${name}: missing colour token ${fg}/${bg}`); continue; }
    const ratio = contrast(tokens[fg], tokens[bg]);
    check(ratio >= 4.5, `${name}: --${fg} on --${bg} is ${ratio.toFixed(2)}:1 (< 4.5:1)`);
  }
}
// Filled controls and pull-quotes must use the contrast-safe accent pair, never raw --green + white.
for (const file of ['css/style.css', 'css/article.css']) {
  const source = read(file);
  check(!/background:\s*var\(--(?:green|teal)\);\s*\n\s*color:\s*(?:#fff|#ffffff|var\(--on-accent\))/.test(source), `${file}: filled accent still pairs --green/--teal with white text`);
}
check(read('css/style.css').includes('color: var(--on-accent)') && read('css/article.css').includes('background: var(--accent-bg)'), 'Accent surface tokens are wired into shared controls and pull-quotes');

// ---------- Per-page markup, metadata, and references ----------
const localTargets = new Set();
const visibleJsonLd = [];
for (const file of pages) {
  const html = read(file);
  const tag = f => `${file}: ${f}`;
  check(html.startsWith('<!DOCTYPE html>'), tag('missing HTML5 doctype'));
  check(/<html lang="(?:en|zh-CN)"[^>]*data-title-en="[^"]+"[^>]*data-title-cn="[^"]+"/.test(html), tag('missing language/title metadata'));
  for (const [pattern, label] of [
    [/<meta charset="UTF-8">/, 'charset'], [/<meta name="viewport" content="width=device-width, initial-scale=1\.0">/, 'viewport'],
    [/<meta name="description" content="[^"]{20,}">/, 'meta description'], [/<meta name="author" content="Jiqing Huang">/, 'author'],
    [/<link rel="icon" href="favicon\.svg"/, 'favicon'], [/<link rel="alternate" type="application\/rss\+xml"[^>]+href="https:\/\/jiqinghuang\.github\.io\/feed\.xml">/, 'RSS discovery'],
  ]) check(pattern.test(html), tag('missing ' + label));
  const canonical = (html.match(/<link rel="canonical" href="([^"]+)">/) || [])[1];
  check(canonical === SITE + file, tag('canonical should point to the production URL'));
  for (const prop of ['og:type', 'og:site_name', 'og:title', 'og:description', 'og:url', 'og:image']) {
    check(new RegExp(`<meta property="${prop}" content="[^"]+">`).test(html), tag('missing ' + prop));
  }
  check(html.includes(`<meta property="og:url" content="${canonical}">`), tag('og:url differs from canonical'));
  check(/<meta property="og:image" content="https:\/\/jiqinghuang\.github\.io\/assets\/og-image\.png">/.test(html) && exists('assets/og-image.png'), tag('share image mismatch/missing'));
  for (const name of ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']) {
    check(new RegExp(`<meta name="${name}" content="[^"]+">`).test(html), tag('missing ' + name));
  }

  // Landmark and keyboard bypass contract.
  check((html.match(/<main\b/g) || []).length === 1 && (html.match(/<\/main>/g) || []).length === 1, tag('expected exactly one main landmark'));
  check(/<body>\s*<a class="skip-link" href="#main-content">/.test(html), tag('skip link must be the first focusable element'));
  check(html.includes('<main id="main-content" tabindex="-1">'), tag('main needs id/tabindex skip target'));
  const footerAt = html.indexOf('<footer class="footer">');
  check(footerAt > html.indexOf('</main>') && html.indexOf('</main>') > 0, tag('footer must follow closing main'));
  check(html.includes('</footer>'), tag('footer not closed'));
  check(!/<main\b[\s\S]*<main\b/.test(html), tag('nested main'));
  check(html.includes('class="lang-toggle" role="group"') && html.includes('aria-pressed='), tag('language toggle needs group/pressed state'));

  // Current navigation state, including the visible EN link on pages that had only a CN state before.
  const currentTags = [...html.matchAll(/<a\b[^>]*\baria-current="([^"]+)"[^>]*>/g)];
  check(currentTags.every(m => ['page', 'true'].includes(m[1]) && /class="active"/.test(m[0])), tag('aria-current must only mark active links'));
  if (file === '404.html') check(currentTags.length === 0, tag('404 should not mark a current navigation item'));
  else for (const lang of ['cn', 'en']) check(currentTags.some(m => m[0].includes(`data-lang="${lang}"`)), tag(`no visible aria-current nav link for ${lang}`));

  // Unique IDs and every in-page fragment target.
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  check(new Set(ids).size === ids.length, tag('duplicate id(s): ' + ids.filter((id, i) => ids.indexOf(id) !== i).join(', ')));
  for (const m of html.matchAll(/href="#([^"]*)"/g)) check(ids.includes(decodeURIComponent(m[1])), tag(`fragment #${m[1]} has no target`));

  // Local links, media, and runtime scripts.
  for (const m of html.matchAll(/\b(?:href|src)="([^"]*)"/g)) {
    const raw = m[1];
    if (!raw || /^(https?:|mailto:|tel:|#)/i.test(raw)) continue;
    const target = decodeURIComponent(stripQuery(raw));
    check(exists(target), tag(`missing local target ${raw}`));
    if (!raw.startsWith('assets/')) localTargets.add(`${file} -> ${target}`);
  }
  for (const m of html.matchAll(/<source\b[^>]*\bsrcset="([^"]+)"/g)) {
    const src = m[1].split(/\s+/)[0];
    check(exists(src), tag(`missing picture source ${src}`));
  }
  check(!/<(?:script|link)\b[^>]*(?:src|href)="https?:\/\//.test(html.replace(/<link rel="(?:canonical|alternate)"[^>]*>/g, '')), tag('third-party runtime asset reference found'));
  check(html.includes('<script src="js/main.js"></script>'), tag('missing shared main.js'));

  // Image alternatives: meaningful content images must have meaningful text; only the hidden lightbox placeholder may be empty.
  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    const im = m[0];
    const alt = im.match(/\balt="([^"]*)"/);
    const src = im.match(/\bsrc="([^"]*)"/);
    check(!!alt, tag('img without alt'));
    if (!src || !src[1]) { check(im === '<img src="" alt="">', tag('unexpected empty image source')); continue; }
    check((alt ? alt[1] : '').trim().length > 0, tag(`empty alt on ${src[1]}`));
    if (src[1].startsWith('assets/plots/')) check((alt ? alt[1] : '').length >= 80, tag(`${src[1]} needs a descriptive alt, not just a strategy name`));
  }
  for (const m of html.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)) {
    const text = m[1].replace(/<[^>]+>/g, '').trim();
    check(text.length > 0 || /\baria-label="[^"]+"/.test(m[0]), tag('button without accessible name'));
  }

  // Static JSON-LD, its language metadata, and the disclosure blocks.
  const ldBlocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]);
  let graph = [];
  if (ldBlocks.length) {
    try { graph = JSON.parse(ldBlocks.join(''))['@graph'] || []; } catch (e) { check(false, tag('invalid JSON-LD: ' + e.message)); }
  }
  if (file === 'index.html') {
    check(graph.some(n => n['@type'] === 'WebSite') && graph.some(n => n['@type'] === 'Person'), tag('home needs WebSite and Person graph'));
    check(graph.filter(n => n['@type'] === 'Person').every(n => n.sameAs?.includes('https://github.com/jiqinghuang')), tag('Person identity should match public GitHub profile'));
  } else if (articles.includes(file)) {
    check(html.includes('<meta property="og:type" content="article">'), tag('article og:type must be article'));
    const post = graph.find(n => n['@type'] === 'BlogPosting');
    check(!!post, tag('missing BlogPosting graph node'));
    if (post) {
      const titleEn = (html.match(/data-title-en="([^"]+)"/) || [])[1] || '';
      const titleCn = (html.match(/data-title-cn="([^"]+)"/) || [])[1] || '';
      const published = (html.match(/<meta property="article:published_time" content="([^"]+)">/) || [])[1];
      check(titleEn.startsWith(post.headline + ' |') && titleCn.startsWith(post.alternativeHeadline + ' |'), tag('JSON-LD headlines drift from page title metadata'));
      check(post.datePublished === published && /^\d{4}-\d{2}-\d{2}$/.test(published), tag('JSON-LD datePublished differs from article:published_time'));
      check(post.url === canonical && post.mainEntityOfPage?.['@id'] === canonical, tag('JSON-LD URL differs from canonical'));
      check(post.author?.['@id'] === SITE + '#person' && post.publisher?.['@id'] === SITE + '#person', tag('JSON-LD author/publisher reference'));
      check(post.image?.width === 1200 && post.image?.height === 630 && post.image?.url === SITE + 'assets/og-image.png', tag('JSON-LD image metadata'));
      check(Array.isArray(post.inLanguage) && post.inLanguage.includes('en') && post.inLanguage.includes('zh-CN'), tag('JSON-LD inLanguage'));
    }
  } else check(ldBlocks.length === 0, tag('unexpected JSON-LD on this page'));
  if (ldBlocks.length) {
    check(graph.every(n => !('@context' in n)), tag('nested @context inside @graph node'));
    visibleJsonLd.push(file);
  }
  if (articles.includes(file)) {
    check(/<aside class="content-note" role="note"[\s\S]*?data-lang="cn"[\s\S]*?data-lang="en"[\s\S]*?<\/aside>\s*<nav class="article-nav"/.test(html), tag('article needs bilingual disclaimer before navigation'));
  }
  if (file === 'project-quant-trading.html') check(/研究用途声明[\s\S]*?Research-use notice[\s\S]*?<\/aside>/.test(html), tag('quant page needs bilingual research-use notice'));
  if (file === 'project-margin-model.html') check(/模型用途声明[\s\S]*?Model-use notice[\s\S]*?<\/aside>/.test(html), tag('margin page needs bilingual model-use notice'));
  if (file === 'investment.html') check(/<aside class="content-note" role="note"[\s\S]*?免责声明[\s\S]*?Disclaimer:[\s\S]*?<\/aside>/.test(html), tag('journal index needs bilingual disclaimer'));
}

// Cross-repository guard: when the adjacent research checkout and generated report exist,
// every displayed validation figure must still match that report.
const robustnessPath = path.resolve(ROOT, '..', 'trading_strategy', 'results', 'robustness.json');
if (fs.existsSync(robustnessPath)) {
  const rr = JSON.parse(fs.readFileSync(robustnessPath, 'utf8'));
  const quant = read('project-quant-trading.html');
  const pct = (x, digits = 2, signed = true) => `${signed && x > 0 ? '+' : ''}${(x * 100).toFixed(digits)}%`;
  const expected = new Set();
  const addMetric = m => {
    expected.add(pct(m.cumulative_return)); expected.add(pct(m.annualized_return));
    expected.add(pct(m.annualized_volatility, 2, false)); expected.add(m.sharpe_ratio.toFixed(2));
    expected.add(pct(m.max_drawdown));
  };
  [rr.benchmark_buy_and_hold, rr.equal_weight_10, rr.fixed_strategies.TMA_10_30_90, rr.walk_forward.overall,
   rr.walk_forward.benchmark_buy_and_hold_same_window, rr.walk_forward.equal_weight_10_same_window,
   rr.walk_forward.fixed_strategies_same_window.TMA_10_30_90].forEach(addMetric);
  for (const scenario of Object.values(rr.cost_sensitivity.cumulative_return_by_strategy)) for (const value of Object.values(scenario)) expected.add(pct(value));
  for (const fold of rr.walk_forward.folds) { expected.add(fold.training_score.toFixed(2)); expected.add(pct(fold.realized_return)); expected.add(pct(fold.realized_max_drawdown)); }
  const missing = [...expected].filter(s => !quant.includes(s));
  check(quant.includes('id="robustness"') && missing.length === 0, 'project-quant-trading.html validation figures drifted from ../trading_strategy/results/robustness.json: missing ' + missing.join(', '));
  check(/^\d{4}-\d{2}-\d{2}$/.test(rr.data.end) && quant.includes(`数据截至 ${rr.data.end}`) && quant.includes(`through ${rr.data.end}`) && quant.includes(`至 ${rr.data.end} 的日线回测`), 'quant as-of date differs from robustness report');
  check(!/没有展示样本外验证|does not currently report out-of-sample/.test(quant), 'quant disclaimer still claims validation is absent');
  // The trading-fees essay quotes the same reproducible snapshot; keep it from drifting again.
  const essay = read('article-trading-fees.html');
  const tmaNum = (rr.fixed_strategies.TMA_10_30_90.cumulative_return * 100).toFixed(2);
  const boll20 = Math.abs(rr.fixed_strategies['BOLLINGER_20_2'].cumulative_return * 100).toFixed(2);
  const boll15 = Math.abs(rr.fixed_strategies['BOLLINGER_20_1.5'].cumulative_return * 100).toFixed(2);
  check(essay.includes(`2020-01-02 至 ${rr.as_of}`) && (essay.match(new RegExp(`2020-01-02 (?:至|to) ${rr.as_of}`, 'g')) || []).length === 2, 'trading-fees essay snapshot date differs from robustness report / bilingual copies');
  check(essay.includes(`${tmaNum}%`) && essay.includes(`&minus;${boll20}%`) && essay.includes(`&minus;${boll15}%`), 'trading-fees essay backtest figures drifted from robustness report');
}

// ---------- Shared assets ----------
for (const m of css.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) {
  const raw = m[1];
  if (/^(data:|https?:|#)/i.test(raw)) { check(!/^https?:/i.test(raw), `css/style.css: external font/asset ${raw}`); continue; }
  const target = path.posix.normalize(path.posix.join('css', raw));
  check(exists(target), `css/style.css: missing url() asset ${target}`);
}
check(!fs.readdirSync(path.join(ROOT, 'js')).some(f => f !== 'main.js'), 'Unexpected JS files: review them for external requests/CSP impact');
const js = read('js/main.js');
check(!/fetch\(|XMLHttpRequest|WebSocket\(|sendBeacon|import\s*\(/.test(js), 'js/main.js unexpectedly makes a network request');
check(!/\beval\(|new Function\(/.test(js), 'js/main.js should not use dynamic code evaluation');
check(/aria-label="答案 \/ Answer"/.test(js) && /aria-label="提交答案 \/ Submit answer"/.test(js), 'Contact gate controls need accessible names');
check(/role="status"/.test(js) && /aria-invalid/.test(js), 'Contact gate feedback needs a live status region and invalid state');
check(!/cg-hint|aria-describedby="cg-hint"/.test(js) && !/cg-hint/.test(css), 'Contact gate must not ship a hint that gives the answer away');
check(!/jiqing\.huang90|gmail\.com/.test(js), 'Contact address must not be hard-coded as plain text in main.js');
// Execute the shipped pure predicate (not a copy) against a truth table.
const gateBody = (js.match(/\/\/ CONTACT_GATE_CHECK_START[^\n]*\n([\s\S]*?)\n\s*\/\/ CONTACT_GATE_CHECK_END/) || [])[1];
check(!!gateBody, 'Contact gate answer checker block not found in js/main.js');
if (gateBody) {
  const isContactAnswer = new Function(`${gateBody}; return isContactAnswer;`)();
  for (const accepted of ['π', 'pi', 'PI', '\\pi', ' Pi ', '3.14', '3.142', '3.1416', '3.14159', '3.141592653589793', ' 3.14 ', '３．１４', '𝜋'])
    check(isContactAnswer(accepted), `Contact gate should accept ${JSON.stringify(accepted)}`);
  for (const rejected of ['', '   ', '3', '3.1', '3.13', '3.15', '3.14159abc', 'pi2', 'pie', 'p', '22/7', '-3.14', '3.14159...', '3,14159', '√π', 'pi^0.5', '1.77245', 'Infinity', 'NaN'])
    check(!isContactAnswer(rejected), `Contact gate should reject ${JSON.stringify(rejected)}`);
}

// Pinned local MathJax only: no CDN fallback, license travels with binary, hash matches reviewed 3.2.2 bundle.
const mj = path.join('assets', 'vendor', 'mathjax');
check(exists(path.join(mj, 'tex-svg.js')) && exists(path.join(mj, 'LICENSE')), 'Vendored MathJax bundle/license missing');
if (exists(path.join(mj, 'tex-svg.js'))) {
  const digest = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, mj, 'tex-svg.js'))).digest('hex');
  check(digest === 'd4295dc33744836935c1399feece5159577b34c5c8ffb9f1c6324cd82e03a882', 'Vendored MathJax hash changed without re-review');
  const license = read(path.join(mj, 'LICENSE')).replace(/\r/g, '');
  check(license.includes('Apache License') && license.includes('Version 2.0'), 'MathJax license text unexpected');
  const margin = read('project-margin-model.html');
  check(margin.includes('<script src="assets/vendor/mathjax/tex-svg.js" async></script>'), 'Margin page must load the local MathJax bundle');
  check(!margin.includes('cdn.jsdelivr.net') && !margin.includes('需要联网加载 MathJax'), 'Margin page still refers to the retired CDN/network requirement');
}

// ---------- Discovery files and project-page consistency ----------
const sitemap = read('sitemap.xml');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
for (const page of pages.filter(p => p !== '404.html')) check(locs.includes(SITE + page), `sitemap.xml: missing local page ${page}`);
check(!locs.includes(SITE + '404.html'), 'sitemap.xml should not list 404.html');
check((read('robots.txt').match(/^Sitemap: https:\/\/jiqinghuang\.github\.io\/sitemap\.xml$/m) || []).length === 1, 'robots.txt should advertise the sitemap');
const feed = read('feed.xml');
for (const page of articles) check(feed.includes(`<link>${SITE}${page}</link>`), `feed.xml: missing ${page}`);
check((feed.match(/<item>/g) || []).length === articles.length, 'feed.xml item count differs from local article count');
const ip = read('project-ip-float.html');
check(!/v3\.4\.0/.test(ip) && !/v3\.4\.0/.test(read('README.md')), 'README/project page still mention superseded ip-float v3.4.0');
check(/v3\.5\.2/.test(ip) && ip.includes('客户端证书缺少私钥') && ip.includes('UNK') && ip.includes('复制脱敏'), 'ip-float page is missing verified v3.5.x facts');
check(!/证书用途不匹配（常见于代理/.test(ip), 'ip-float still mislabels WinHTTP 12185 as a certificate purpose mismatch');
check(exists('assets/ip-float/diag.png') && exists('assets/ip-float/diag.webp'), 'Updated ip-float diagnostics screenshot pair missing');

if (errors.length) {
  console.error(`FAIL — ${errors.length} problem(s) across ${checks} checks:`);
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}
console.log(`OK — ${checks} static checks passed across ${pages.length} pages.`);
console.log(`  JSON-LD: ${visibleJsonLd.length} pages | articles: ${articles.length} | theme pairs: ${textPairs.length} × light/dark >= 4.5:1`);
console.log(`  MathJax 3.2.2 pinned locally (sha256 d4295dc3…), Apache-2.0 license present; no third-party runtime resources.`);
if (exists('../trading_strategy/results/robustness.json')) console.log('  Quant validation figures match the adjacent generated robustness.json snapshot.');
