/* ==========================================================================
   navigation.js — ヘッダー / フッターの共通描画とスマホメニュー
   ナビ項目を変更する場合は NAV 配列だけを編集します。
   ========================================================================== */
(function () {
  'use strict';
  var DP = window.DP, h = DP.h, ROOT = DP.ROOT;
  var page = document.body.getAttribute('data-page') || '';

  var NAV = [
    { id: 'home',         label: 'HOME',         href: 'index.html' },
    { id: 'products',     label: 'PRODUCTS',     href: 'pages/products.html' },
    { id: 'blog',         label: 'BLOG',         href: 'pages/blog.html' },
    { id: 'about',        label: 'ABOUT',        href: 'pages/about.html' },
    { id: 'contact',      label: 'CONTACT',      href: 'pages/contact.html' }
  ];

  var MARK = '<svg class="logo__mark" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#38BDF8"/><stop offset="1" stop-color="#A78BFA"/></linearGradient></defs><rect width="64" height="64" rx="14" fill="#1E293B"/><path d="M18 14h15a18 18 0 0 1 0 36H18z" fill="none" stroke="url(#lg)" stroke-width="6" stroke-linejoin="round"/><circle cx="46" cy="18" r="4" fill="#A78BFA"/></svg>';

  function logo() {
    var a = h('a', { class: 'logo', href: ROOT + 'index.html', 'aria-label': 'DIGITAL PLAYGROUND ホームへ' });
    a.innerHTML = MARK + '<span class="logo__text">DIGITAL <span>PLAYGROUND</span></span>';
    return a;
  }

  function renderHeader() {
    var mount = document.getElementById('site-header'); if (!mount) return;
    var ul = h('ul', null, NAV.map(function (n) {
      var a = h('a', { href: ROOT + n.href, text: n.label });
      var current = n.id === page || (page === 'work' && n.id === 'products');
      if (current) a.setAttribute('aria-current', 'page');
      return h('li', null, a);
    }));
    var nav = h('nav', { class: 'global-nav', id: 'global-nav', 'aria-label': 'メインナビゲーション' }, ul);
    var toggle = h('button', { class: 'menu-toggle', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'global-nav', 'aria-label': 'メニューを開く' }, [h('span'), h('span'), h('span')]);

    mount.className = 'site-header';
    mount.appendChild(h('div', { class: 'container site-header__inner' }, [logo(), toggle, nav]));

    function set(open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    }
    toggle.addEventListener('click', function () { set(!nav.classList.contains('is-open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 980) set(false); });
  }

  function renderFooter() {
    var mount = document.getElementById('site-footer'); if (!mount) return;
    mount.className = 'site-footer';
    var site = DP.SITE;
    var col1 = h('div', null, [logo(), h('p', { class: 'footer-lead', text: '想像したものを、デジタル作品として形にする場所。ゲーム・Webアプリ・実験作品を個人で制作しています。' })]);
    var col2 = h('div', null, [h('p', { class: 'footer-title', text: 'SITE MAP' }), h('ul', { class: 'footer-list' }, NAV.map(function (n) { return h('li', null, h('a', { href: ROOT + n.href, text: n.label })); }))]);
    var col3 = h('div', null, [h('p', { class: 'footer-title', text: 'LINKS' }), h('ul', { class: 'footer-list' }, [
      h('li', null, h('a', { href: '#', 'data-site-link': 'github', text: 'GitHub', hidden: true })),
      h('li', null, h('a', { href: '#', 'data-site-link': 'x', text: 'X (Twitter)', hidden: true })),
      h('li', null, h('a', { href: ROOT + 'pages/contact.html', text: 'Contact' }))
    ])]);
    var bottom = h('div', { class: 'footer-bottom' }, [
      h('span', { text: '© ' + new Date().getFullYear() + ' ' + site.name }),
      h('span', { text: 'Built with HTML / CSS / JavaScript' })
    ]);
    mount.appendChild(h('div', { class: 'container' }, [h('div', { class: 'footer-grid' }, [col1, col2, col3]), bottom]));
  }

  renderHeader(); renderFooter();
  DP.initToTop(); DP.observeReveal();
  DP.siteReady.then(function () { DP.applySiteLinks(); });
})();
