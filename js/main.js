/* ==========================================================================
   main.js — サイト共通設定・ユーティリティ・共通UI
   ★ GitHub / メール / X のリンクや ABOUT・CONTACT の文章は、管理画面(admin/)の「SITE」タブで編集します
     （保存先: data/site.json）。リンクが空のままなら、自動的に非表示（または「準備中」表示）になります。
   ========================================================================== */
(function () {
  'use strict';

  var SITE = {
    name: 'DIGITAL PLAYGROUND',
    github: '', email: '', x: ''   // data/site.json の値で上書きされます
  };

  var body = document.body;
  var ROOT = body.getAttribute('data-root') || '';   // ページ位置に応じた相対ルート（'' or '../'）
  document.documentElement.classList.add('js');

  /* ---------- helpers ---------- */
  function h(tag, attrs, children) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else el.setAttribute(k, v === true ? '' : v);
    });
    [].concat(children || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return el;
  }
  function asset(path) { return !path ? '' : (/^(https?:)?\/\//.test(path) ? path : ROOT + path.replace(/^\//, '')); }
  function external(a) { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener noreferrer'); return a; }
  function isSafeUrl(u) { return /^(https?:\/\/|mailto:)/i.test(u) || (u && !/^[a-z][a-z0-9+.-]*:/i.test(u)); }  // javascript: 等を排除
  function formatDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[1] + '.' + m[2] + '.' + m[3] : '';
  }
  function fetchJSON(path) {
    return fetch(ROOT + path, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(path + ' の読み込みに失敗しました (' + r.status + ')');
      return r.json();
    });
  }
  /* 画像が無い/壊れている場合は placeholder.svg に差し替え（レイアウトが崩れない） */
  function img(src, alt, opts) {
    opts = opts || {};
    var el = h('img', { src: asset(src) || asset('assets/images/placeholder.svg'), alt: alt || '', loading: opts.eager ? 'eager' : 'lazy', decoding: 'async', width: opts.w || 1200, height: opts.h || 675 });
    el.addEventListener('error', function onerr() {
      el.removeEventListener('error', onerr); el.src = asset('assets/images/placeholder.svg');
    });
    return el;
  }

  /* ---------- フェードイン ---------- */
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: .12, rootMargin: '0px 0px -40px 0px' }) : null;
  function observeReveal(scope) {
    (scope || document).querySelectorAll('.reveal:not(.is-in)').forEach(function (el, i) {
      if (!io) { el.classList.add('is-in'); return; }
      el.style.transitionDelay = Math.min(i % 6, 5) * 60 + 'ms';
      io.observe(el);
    });
  }

  /* ---------- SITE設定をリンクへ反映 ---------- */
  function applySiteLinks(scope) {
    (scope || document).querySelectorAll('[data-site-link]').forEach(function (a) {
      var key = a.getAttribute('data-site-link'), val = SITE[key];
      var ok = !!val && isSafeUrl(val);
      if (key === 'email' && ok) val = /^mailto:/i.test(val) ? val : 'mailto:' + val;
      if (ok) { a.setAttribute('href', val); if (key !== 'email') external(a); a.removeAttribute('hidden'); a.classList.remove('is-unset'); }
      else if (a.hasAttribute('data-site-soft')) { a.classList.add('is-unset'); a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); }
      else a.setAttribute('hidden', '');
    });
  }

  /* ---------- トップへ戻る ---------- */
  function initToTop() {
    var btn = h('button', { class: 'to-top', type: 'button', 'aria-label': 'ページの先頭へ戻る' });
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    document.body.appendChild(btn);
    var ticking = false;
    function update() { btn.classList.toggle('is-visible', window.scrollY > 480); ticking = false; }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    btn.addEventListener('click', function () {
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
    update();
  }

  /* data/site.json を読み込み、SITE に反映。読めなくてもサイトは動作する */
  var siteData = {};
  var siteReady = fetchJSON('data/site.json').then(function (j) {
    siteData = (j && typeof j === 'object') ? j : {};
    ['github', 'email', 'x'].forEach(function (k) { if (typeof siteData[k] === 'string') SITE[k] = siteData[k].trim(); });
    return siteData;
  }).catch(function () { return siteData; });

  window.DP = { siteReady: siteReady,  SITE: SITE, ROOT: ROOT, h: h, asset: asset, img: img, external: external, isSafeUrl: isSafeUrl, formatDate: formatDate, fetchJSON: fetchJSON, observeReveal: observeReveal, applySiteLinks: applySiteLinks, initToTop: initToTop };
})();
