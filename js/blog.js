/* ==========================================================================
   blog.js — data/posts.json から記事一覧（BLOGページ / HOMEの制作記録）を描画
   記事本文は blog/ 内の静的HTMLです（blog/_template.html をコピーして作成）。
   ========================================================================== */
(function () {
  'use strict';
  var DP = window.DP, h = DP.h;
  var listEl = document.getElementById('posts-grid'), logEl = document.getElementById('log-list');
  if (!listEl && !logEl) return;

  function href(p) { return DP.ROOT + (p.url || ('blog/' + p.id + '.html')); }

  function postCard(p) {
    return h('article', { class: 'post-card reveal' }, h('a', { class: 'post-card__link', href: href(p), 'aria-label': p.title + ' を読む' }, [
      h('div', { class: 'post-card__media' }, [DP.img(p.thumbnail, p.title + ' のサムネイル'), p.sample ? h('span', { class: 'badge-sample post-card__sample', text: 'SAMPLE' }) : null]),
      h('div', { class: 'post-card__body' }, [
        h('div', { class: 'post-card__meta' }, [h('time', { datetime: p.date, text: DP.formatDate(p.date) })]),
        h('h3', { class: 'post-card__title', text: p.title }),
        h('p', { class: 'post-card__sum', text: p.summary || '' })
      ])
    ]));
  }
  function logItem(p) {
    return h('li', { class: 'log-item reveal' }, h('a', { href: href(p) }, [
      h('time', { class: 'log-item__date', datetime: p.date, text: DP.formatDate(p.date) }),
      h('span', { class: 'log-item__title', text: p.title }),
      p.sample ? h('span', { class: 'badge-sample', text: 'SAMPLE' }) : null
    ]));
  }
  function empty(el) {
    console.info('[blog.js] 記事がありません。data/posts.json に追加すると自動表示されます。');
    el.textContent = '';
    var box = h('div', { class: 'empty-state' }, [h('strong', { text: 'COMING SOON' })]);
    box.insertAdjacentHTML('beforeend', '<span>記事を準備中です。</span>');
    el.appendChild(box);
  }

  DP.fetchJSON('data/posts.json').then(function (posts) {
    posts = (Array.isArray(posts) ? posts : []).slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    if (listEl) { listEl.textContent = ''; if (!posts.length) empty(listEl); else posts.forEach(function (p) { listEl.appendChild(postCard(p)); }); DP.observeReveal(listEl); }
    if (logEl) { logEl.textContent = ''; if (!posts.length) empty(logEl); else posts.slice(0, 4).forEach(function (p) { logEl.appendChild(logItem(p)); }); DP.observeReveal(logEl); }
  }).catch(function (e) {
    console.error('[blog.js]', e);
    var t = listEl || logEl; if (t) empty(t);
  });
})();
