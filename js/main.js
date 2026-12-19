// Tell CSS that JS is available (fade-in takes opacity:0 only under html.js)
document.documentElement.classList.add('js');

// ===== i18n Language Engine =====
const I18N = {
  _safeGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  },
  _safeSet(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* private mode: ignore */ }
  },
  // 把站内 .html 链接改写为携带 ?lang= 并保留 #锚点；不支持/非站内链接返回 null。
  _rewriteHref(raw, lang) {
    if (!raw || !raw.includes('.html')) return null;
    if (/^(https?:|mailto:|tel:|#)/i.test(raw)) return null;
    const hashIdx = raw.indexOf('#');
    const hash = hashIdx >= 0 ? raw.slice(hashIdx) : '';
    const noHash = hashIdx >= 0 ? raw.slice(0, hashIdx) : raw;
    const qIdx = noHash.indexOf('?');
    const base = qIdx >= 0 ? noHash.slice(0, qIdx) : noHash;
    return base + '?lang=' + lang + hash;
  },
  // file:// 下重写站内 .html 链接，携带 ?lang= 并保留 #锚点；http 下靠 localStorage，不碰 URL。
  _carryLang(lang) {
    if (location.protocol !== 'file:') return;
    document.querySelectorAll('a[href]').forEach(a => {
      const next = this._rewriteHref(a.getAttribute('href'), lang);
      if (next === null) return;
      a.setAttribute('href', next);
    });
  },
  init() {
    // file:// 本地预览时 localStorage 按文件隔离无法跨页共享，
    // 改用 URL ?lang= 参数传递语言；http 部署后用 localStorage。
    const isFile = location.protocol === 'file:';
    const urlLang = new URLSearchParams(location.search).get('lang');
    let saved;
    if (urlLang === 'en' || urlLang === 'cn') {
      saved = urlLang;
    } else if (isFile) {
      saved = 'en';
    } else {
      saved = this._safeGet('lang') || 'en';
    }
    this.set(saved, false);
    // Bind toggle buttons (support legacy span + new button, use data-value)
    document.querySelectorAll('.lang-toggle').forEach(btn => {
      btn.querySelectorAll('[data-value]').forEach(opt => {
        opt.addEventListener('click', () => {
          this.set(opt.dataset.value, true);
        });
      });
    });
    // file:// 下初始化时直接写好 href（右键新标签/中键也能带语言）；同时保留 click 兜底。
    if (isFile) {
      this._carryLang(saved);
      document.querySelectorAll('a[href]').forEach(a => {
        a.addEventListener('click', () => {
          const cur = document.body.classList.contains('lang-cn') ? 'cn' : 'en';
          const next = this._rewriteHref(a.getAttribute('href'), cur);
          if (next === null) return;
          a.setAttribute('href', next);
        });
      });
    }
  },

  set(lang, animate) {
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (animate && !reduced) {
      document.body.style.transition = 'opacity 0.2s ease';
      document.body.style.opacity = '0';
      setTimeout(() => {
        this._apply(lang);
        document.body.style.opacity = '1';
        setTimeout(() => { document.body.style.transition = ''; }, 200);
      }, 200);
    } else {
      this._apply(lang);
    }
  },

  _apply(lang) {
    document.body.classList.toggle('lang-cn', lang === 'cn');
    document.documentElement.lang = lang === 'cn' ? 'zh-CN' : 'en';
    // 标签页标题跟随语言；文案存放在 <html data-title-en/cn>
    const pageTitle = document.documentElement.getAttribute('data-title-' + lang);
    if (pageTitle) document.title = pageTitle;
    this._safeSet('lang', lang);
    this._carryLang(lang);
    // Update toggle buttons (support legacy span + new button)
    document.querySelectorAll('.lang-toggle').forEach(btn => {
      btn.querySelectorAll('[data-value]').forEach(opt => {
        const on = opt.dataset.value === lang;
        opt.classList.toggle('active', on);
        if (opt.tagName === 'BUTTON') opt.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    });
  }
};

// main.js 在 </body> 前同步加载：此时 DOM 已就绪，立即应用语言，
// 避免先按静态 <title> 渲染再切换导致的标签页标题/正文闪烁。
if (document.body) {
  I18N.init();
} else {
  document.addEventListener('DOMContentLoaded', () => I18N.init(), { once: true });
}

// ===== DOM Ready =====
document.addEventListener('DOMContentLoaded', () => {
  // Mobile nav toggle
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (toggle && links) {
    if (!toggle.hasAttribute('aria-expanded')) toggle.setAttribute('aria-expanded', 'false');
    if (!toggle.hasAttribute('aria-label')) toggle.setAttribute('aria-label', 'Menu');
    toggle.addEventListener('click', () => {
      const open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        links.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && links.classList.contains('open')) {
        links.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
  }

  // Navbar scroll effect
  const navbar = document.querySelector('.navbar');
  if (navbar) {
    const onScroll = () => navbar.classList.toggle('scrolled', window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Scroll fade-in
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));

  // Lightbox
  const lightbox = document.getElementById('lightbox');
  if (lightbox) {
    const lbImg = lightbox.querySelector('img');
    const lbClose = lightbox.querySelector('.lightbox-close');
    let lastFocus = null;

    // 弹层在未打开时 display:none；补齐对话框语义，Esc 可关闭，Tab 留在弹层内。
    lightbox.setAttribute('role', 'dialog');
    lightbox.setAttribute('aria-modal', 'true');
    if (!lightbox.hasAttribute('aria-label')) lightbox.setAttribute('aria-label', 'Enlarged chart / 放大图表');

    const openLb = (item) => {
      const img = item.querySelector('img');
      if (!img) return;
      lastFocus = document.activeElement;
      // picture/srcset 下取实际显示的源（一般是 webp），不支持时回退 png。
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt;
      lightbox.classList.add('active');
      document.body.style.overflow = 'hidden';
      if (lbClose) lbClose.focus();
    };

    document.querySelectorAll('.gallery-item').forEach(item => {
      // 无需改 HTML：JS 补齐键盘可达性
      if (!item.hasAttribute('tabindex')) item.setAttribute('tabindex', '0');
      if (!item.hasAttribute('role')) item.setAttribute('role', 'button');
      if (!item.hasAttribute('aria-label')) {
        const img = item.querySelector('img');
        item.setAttribute('aria-label', img && img.alt ? '放大查看 / Enlarge: ' + img.alt : '放大查看图表 / Enlarge chart');
      }
      item.addEventListener('click', () => openLb(item));
      item.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLb(item);
        }
      });
    });

    const close = () => {
      lightbox.classList.remove('active');
      document.body.style.overflow = '';
      if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    };

    if (lbClose) lbClose.addEventListener('click', close);
    lightbox.addEventListener('click', e => { if (e.target === lightbox) close(); });
    document.addEventListener('keydown', e => {
      if (!lightbox.classList.contains('active')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'Tab') {
        e.preventDefault();
        if (lbClose) lbClose.focus();
      }
    });
  }

  // Contact gate: squared Gaussian integral modal
  const openBtn = document.getElementById('contact-open');
  if (openBtn) {
    const overlay = document.createElement('div');
    overlay.className = 'cg-overlay';
    overlay.innerHTML = `
      <div class="cg-modal" role="dialog" aria-modal="true" aria-labelledby="cg-title">
        <button class="cg-close" type="button" aria-label="关闭 / Close">&times;</button>
        <div class="cg-body">
          <p class="cg-eyebrow" id="cg-title"><span data-lang="cn">证明你是同行</span><span data-lang="en">Prove you're a peer</span></p>
          <div class="cg-formula">
            <span class="cg-pow">
              <span class="cg-paren">&#40;</span>
              <span class="cg-int">&#8747;<span class="cg-lims"><sub>&minus;&infin;</sub><sup>+&infin;</sup></span></span>
              <span class="cg-e">e<sup>&minus;x&sup2;</sup></span>
              <span class="cg-dx">dx</span>
              <span class="cg-paren">&#41;</span>
              <sup>2</sup>
            </span>
            <span class="cg-eq">=&nbsp;?</span>
          </div>
          <div class="cg-row">
            <input type="text" class="cg-input" placeholder="?" autocomplete="off" aria-label="答案 / Answer" aria-describedby="cg-hint">
            <button type="button" class="cg-go" aria-label="提交答案 / Submit answer">&rarr;</button>
          </div>
          <p class="cg-hint" id="cg-hint"><span data-lang="cn">输入 π 或数值，例如 3.1416</span><span data-lang="en">Type π or a number, e.g. 3.1416</span></p>
          <div class="cg-result" role="status" aria-live="polite" hidden></div>
        </div>
      </div>`;
    document.body.appendChild(overlay);

    const closeBtn = overlay.querySelector('.cg-close');
    const input = overlay.querySelector('.cg-input');
    const go = overlay.querySelector('.cg-go');
    const result = overlay.querySelector('.cg-result');
    const row = overlay.querySelector('.cg-row');
    const formula = overlay.querySelector('.cg-formula');
    const eyebrow = overlay.querySelector('.cg-eyebrow');
    const hint = overlay.querySelector('.cg-hint');

    const open = () => { overlay.classList.add('open'); document.body.style.overflow = 'hidden'; setTimeout(() => input.focus(), 50); };
    const close = () => { overlay.classList.remove('open'); document.body.style.overflow = ''; if (document.contains(openBtn)) openBtn.focus(); };
    openBtn.addEventListener('click', open);
    closeBtn.addEventListener('click', close);
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && overlay.classList.contains('open')) close(); });
    // Trap Tab focus inside the dialog while it is open, including revealed links.
    overlay.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;
      const items = Array.from(overlay.querySelectorAll('a[href], button, input')).filter(el => !el.disabled && !el.hidden && el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || !overlay.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !overlay.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    });
    input.addEventListener('input', () => {
      input.removeAttribute('aria-invalid');
      input.classList.remove('cg-input-err');
      if (result.classList.contains('cg-result-error')) {
        result.hidden = true;
        result.textContent = '';
        result.classList.remove('cg-result-error');
      }
    });

    const normalize = s => s.toLowerCase().replace(/\s+/g, '')
      .replace(/√/g, 'sqrt').replace(/π/g, 'pi')
      .replace(/\*\*/g, '^').replace(/\(1\/2\)/g, '^0.5').replace(/\^\(1\/2\)/g, '^0.5');
    const accept = ['pi', '3.14159', '3.1416'];

    // Build contact links only after a correct answer, from char codes,
    // so the address never appears in HTML source.
    const fromCodes = codes => String.fromCharCode.apply(null, codes);
    const reveal = () => {
      const u = fromCodes([106,105,113,105,110,103,46,104,117,97,110,103,57,48]);
      const d = fromCodes([103,109,97,105,108,46,99,111,109]);
      const gh = fromCodes([104,116,116,112,115,58,47,47,103,105,116,104,117,98,46,99,111,109,47,106,105,113,105,110,103,104,117,97,110,103]);
      const addr = u + '@' + d;
      result.innerHTML = '';
      result.classList.remove('cg-result-error');
      const mail = document.createElement('a');
      mail.href = 'mailto:' + addr;
      mail.textContent = addr;
      const ghLink = document.createElement('a');
      ghLink.href = gh;
      ghLink.target = '_blank';
      ghLink.rel = 'noopener';
      ghLink.textContent = 'GitHub';
      result.appendChild(mail);
      result.appendChild(document.createTextNode(' · '));
      result.appendChild(ghLink);
      return mail;
    };

    const check = () => {
      const v = normalize(input.value);
      // 严格数字：必须是纯数字串，避免 parseFloat('3.14159abc') 误放行。
      const num = /^[0-9]*\.?[0-9]+$/.test(v) ? parseFloat(v) : NaN;
      const ok = accept.includes(v) || (!isNaN(num) && Math.abs(num - Math.PI) < 0.001);
      if (ok) {
        input.removeAttribute('aria-invalid');
        formula.classList.add('cg-solved');
        row.hidden = true;
        eyebrow.hidden = true;
        hint.hidden = true;
        const mail = reveal();
        result.hidden = false;
        // 输入框随验证成功隐藏：把焦点交给刚显示出来的邮箱链接。
        mail.focus();
      } else {
        input.setAttribute('aria-invalid', 'true');
        input.classList.add('cg-input-err');
        input.value = '';
        result.className = 'cg-result cg-result-error';
        result.textContent = '答案不对，再试一次。 / Not quite — try again.';
        result.hidden = false;
        setTimeout(() => input.classList.remove('cg-input-err'), 500);
      }
    };
    go.addEventListener('click', check);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
  }
});
