/* ==========================================================================
   site.js — data/site.json の文章を ABOUT / CONTACT / HOME に差し込む
   HTML側の目印:
     data-site-text="about.lead"        … 1つの文章を表示
     data-site-paras="about.profile"    … 空行で段落分けして表示
     data-site-list="about.technologies" data-item-class="tech-item" … 箇条書き
     data-site-section                  … 中身がすべて空なら、このブロックごと非表示
   JSONに項目が無い場合は、HTMLに書いてある文章（初期表示）をそのまま使います。
   ========================================================================== */
(function () {
  'use strict';
  var DP = window.DP, h = DP.h;
  function get(o, path) { return path.split('.').reduce(function (a, k) { return a && a[k] !== undefined ? a[k] : undefined; }, o); }
  function paras(t) { return String(t || '').replace(/\r\n?/g, '\n').split(/\n{2,}/).map(function (s) { return s.trim(); }).filter(Boolean); }
  function lines(v) { return (Array.isArray(v) ? v : []).map(function (s) { return String(s).trim(); }).filter(Boolean); }

  DP.siteReady.then(function (site) {
    document.querySelectorAll('[data-site-text]').forEach(function (el) {
      var v = get(site, el.getAttribute('data-site-text')); if (v === undefined) return;
      v = String(v).trim(); el.textContent = v; el.hidden = !v;
    });
    document.querySelectorAll('[data-site-paras]').forEach(function (el) {
      var v = get(site, el.getAttribute('data-site-paras')); if (v === undefined) return;
      var ps = paras(v); el.textContent = '';
      ps.forEach(function (p) {
        var node = h('p'); p.split('\n').forEach(function (line, i) { if (i) node.appendChild(h('br')); node.appendChild(document.createTextNode(line)); });
        el.appendChild(node);
      });
      el.hidden = !ps.length;
    });
    document.querySelectorAll('[data-site-list]').forEach(function (el) {
      var v = get(site, el.getAttribute('data-site-list')); if (v === undefined) return;
      var items = lines(v), cls = el.getAttribute('data-item-class') || ''; el.textContent = '';
      items.forEach(function (t) { el.appendChild(h('li', { class: cls, text: t })); });
      el.hidden = !items.length;
    });
    document.querySelectorAll('[data-site-section]').forEach(function (sec) {
      var parts = sec.querySelectorAll('[data-site-text],[data-site-paras],[data-site-list]');
      sec.hidden = parts.length > 0 && Array.prototype.every.call(parts, function (p) { return p.hidden; });
    });
    DP.applySiteLinks(); DP.observeReveal();
  });
})();
