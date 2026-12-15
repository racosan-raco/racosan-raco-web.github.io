/* ==========================================================================
   works.js — data/works.json を読み込み、各ページへ作品を自動表示する
   ・PRODUCTS一覧: <body data-page="products">（カテゴリ→ジャンルで絞り込み。?category=games&genre=puzzle で直リンク可）
   ・HOME        : #featured-grid / #latest-grid があれば描画
   ・作品詳細    : <body data-page="work" data-work-id="作品ID">
   ★ ジャンル（絞り込みボタン）や公開ステータスの種類は、下の CONFIG で編集できます。
   ========================================================================== */
(function () {
  'use strict';
  var DP = window.DP, h = DP.h;

  var CONFIG = {
    statuses: {
      published: { label: '公開中' },
      wip:       { label: '制作中' },
      prototype: { label: '試作品' }
    },
    categories: {
      games: { label: 'GAMES', ja: 'ゲーム', page: 'pages/products.html?category=games', genres: {
        education: '教育・学習', simulation: 'シミュレーション', puzzle: 'パズル', programming: 'プログラミング', other: 'その他' } },
      applications: { label: 'APPLICATIONS', ja: 'アプリケーション', page: 'pages/products.html?category=applications', genres: {
        learning: '学習支援', qualification: '資格管理', 'photo-travel': '写真・旅行記録', devtool: 'プログラミング補助', other: 'その他' } },
      experiments: { label: 'EXPERIMENTS', ja: '実験・試作', page: 'pages/products.html?category=experiments', genres: {
        '3d': '3Dゲーム試作', ai: 'AI活用実験', ui: 'UIデザイン試作', minigame: 'JSミニゲーム', programming: 'プログラミング', other: 'その他の技術検証' } }
    }
  };

  DP.WORKS_CONFIG = CONFIG;  // 管理画面(admin/)と共有

  /* YouTube URL → {id, start}。youtu.be / watch?v= / embed / shorts / live に対応。不正なら null */
  function youtubeId(url) {
    try {
      var u = new URL(url), host = u.hostname.replace(/^(www|m)\./, ''), id = '';
      if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
      else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
        if (u.pathname === '/watch') id = u.searchParams.get('v') || '';
        else { var m = /^\/(embed|shorts|live|v)\/([\w-]{11})/.exec(u.pathname); if (m) id = m[2]; }
      }
      if (!/^[\w-]{11}$/.test(id)) return null;
      return { id: id, start: parseInt(u.searchParams.get('t') || u.searchParams.get('start') || '0', 10) || 0 };
    } catch (e) { return null; }
  }
  DP.youtubeId = youtubeId;

  /* ジャンルID → 表示名（カテゴリをまたいで検索。未定義IDはそのまま表示） */
  function genreLabel(cat, id) {
    var c = CONFIG.categories[cat];
    if (c && c.genres[id]) return c.genres[id];
    return id || '';
  }
  function statusOf(s) { return CONFIG.statuses[s] || { label: s || '—' }; }
  function detailHref(w) { return DP.ROOT + (w.detailUrl || ('works/' + w.id + '.html')); }

  /* ---------- 作品カード ---------- */
  function card(w) {
    var st = statusOf(w.status);
    var media = h('div', { class: 'work-card__media' }, [
      DP.img(w.thumbnail, (w.titleJa || w.title) + ' のサムネイル'),
      h('div', { class: 'work-card__flags' }, [
        h('span', { class: 'status status--' + w.status, text: st.label }),
        w.sample ? h('span', { class: 'badge-sample', text: 'SAMPLE' }) : null
      ])
    ]);
    var tech = h('ul', { class: 'work-card__tech', 'aria-label': '使用技術' }, (w.technologies || []).map(function (t) { return h('li', { class: 'chip', text: t }); }));
    var body = h('div', { class: 'work-card__body' }, [
      h('p', { class: 'work-card__en', text: w.title }),
      h('h3', { class: 'work-card__ja', text: w.titleJa || w.title }),
      h('p', { class: 'work-card__desc', text: w.description || '' }),
      h('div', { class: 'work-card__meta' }, [
        h('span', { class: 'chip', text: (CONFIG.categories[w.category] || {}).label || w.category }),
        w.genre ? h('span', { class: 'chip chip--genre', text: genreLabel(w.category, w.genre) }) : null
      ]),
      tech,
      h('span', { class: 'work-card__more', 'aria-hidden': 'true', text: 'VIEW DETAIL' })
    ]);
    var a = h('a', { class: 'work-card__link', href: detailHref(w), 'aria-label': (w.titleJa || w.title) + ' の詳細を見る' }, [media, body]);
    return h('article', { class: 'work-card reveal' }, a);
  }

  function emptyState(title, text) {
    var box = h('div', { class: 'empty-state' }, [h('strong', { text: title })]);
    box.insertAdjacentHTML('beforeend', text);
    return box;
  }
  var EMPTY_HTML = '<span>作品を準備中です。公開までもう少しお待ちください。</span>';

  function render(grid, list, emptyTitle) {
    grid.textContent = ''; grid.setAttribute('data-count', String(list.length));
    if (!list.length) { console.info('[works.js] 作品がありません。data/works.json に作品を追加すると自動表示されます。'); grid.appendChild(emptyState(emptyTitle === 'NO MATCH' ? 'NO MATCH' : 'COMING SOON', emptyTitle === 'NO MATCH' ? '<span>該当する作品がありません。</span>' : EMPTY_HTML)); return; }
    list.forEach(function (w) { grid.appendChild(card(w)); });
    DP.observeReveal(grid);
  }

  function byDateDesc(a, b) { return String(b.createdAt || '').localeCompare(String(a.createdAt || '')); }

  /* ---------- PRODUCTS一覧（カテゴリ → ジャンルで絞り込み） ---------- */
  function initProducts(works) {
    var grid = document.getElementById('works-grid'); if (!grid) return;
    var catBar = document.getElementById('cat-bar'), genreBar = document.getElementById('filter-bar'), genreGroup = document.getElementById('genre-group'), count = document.getElementById('works-count');
    var items = works.slice().sort(byDateDesc);
    var q = new URLSearchParams(location.search);
    var cat = q.get('category') || 'all', genre = q.get('genre') || 'all';
    var catsPresent = Object.keys(CONFIG.categories).filter(function (c) { return items.some(function (w) { return w.category === c; }); });
    if (cat !== 'all' && catsPresent.indexOf(cat) < 0) cat = 'all';

    function inCat(c) { return c === 'all' ? items : items.filter(function (w) { return w.category === c; }); }
    function genresOf(c) {
      if (c === 'all') return [];
      var defined = Object.keys(CONFIG.categories[c].genres), list = inCat(c);
      var present = defined.filter(function (g) { return list.some(function (w) { return w.genre === g; }); });
      list.forEach(function (w) { if (w.genre && present.indexOf(w.genre) < 0 && defined.indexOf(w.genre) < 0) present.push(w.genre); });
      return present;
    }
    function btn(label, n, pressed, onclick, attr) {
      var b = h('button', { type: 'button', class: 'filter-btn', 'aria-pressed': String(pressed), 'data-v': attr }, [label, h('span', { class: 'filter-btn__n', text: String(n) })]);
      b.addEventListener('click', onclick); return b;
    }
    function draw() {
      var list = inCat(cat);
      if (genre !== 'all') list = list.filter(function (w) { return w.genre === genre; });
      render(grid, list, items.length ? 'NO MATCH' : 'NO WORKS YET');
      if (count) count.textContent = list.length + ' WORK' + (list.length === 1 ? '' : 'S');

      if (catBar) {
        catBar.textContent = ''; catBar.parentNode.hidden = items.length < 1;
        catBar.appendChild(btn('ALL', items.length, cat === 'all', function () { cat = 'all'; genre = 'all'; draw(); }, 'all'));
        catsPresent.forEach(function (c) { catBar.appendChild(btn(CONFIG.categories[c].label, inCat(c).length, cat === c, function () { cat = c; genre = 'all'; draw(); }, c)); });
      }
      var gs = genresOf(cat);
      if (genre !== 'all' && gs.indexOf(genre) < 0) genre = 'all';
      if (genreBar) {
        genreBar.textContent = ''; genreGroup.hidden = gs.length < 1;
        if (gs.length) {
          genreBar.appendChild(btn('ALL', inCat(cat).length, genre === 'all', function () { genre = 'all'; draw(); }, 'all'));
          gs.forEach(function (g) { genreBar.appendChild(btn(genreLabel(cat, g), inCat(cat).filter(function (w) { return w.genre === g; }).length, genre === g, function () { genre = g; draw(); }, g)); });
        }
      }
      if (window.history.replaceState) {
        var u = new URL(location.href);
        cat === 'all' ? u.searchParams.delete('category') : u.searchParams.set('category', cat);
        genre === 'all' ? u.searchParams.delete('genre') : u.searchParams.set('genre', genre);
        history.replaceState(null, '', u);
      }
    }
    draw();
  }

  /* ---------- HOME ---------- */
  function initHome(works) {
    var fg = document.getElementById('featured-grid'), lg = document.getElementById('latest-grid');
    if (fg) render(fg, works.filter(function (w) { return w.featured; }).sort(byDateDesc).slice(0, 3), 'COMING SOON');
    if (lg) render(lg, works.slice().sort(byDateDesc).slice(0, 6), 'COMING SOON');
    var n = document.getElementById('stat-works'); if (n) n.textContent = String(works.length).padStart(2, '0');
  }

  /* ---------- 作品詳細 ---------- */
  function section(num, en, ja, content) {
    return h('section', { class: 'detail-block reveal' }, [
      h('div', { class: 'detail-block__head' }, [h('span', { class: 'detail-block__num', text: num }), h('h2', null, [en, h('small', { text: ja })])]),
      content
    ]);
  }
  function list(items, cls) { return h('ul', { class: cls || 'detail-list' }, items.map(function (t) { return h('li', { text: t }); })); }

  function openLightbox(src, alt) {
    var dlg = document.getElementById('lightbox');
    if (!dlg) {
      dlg = h('dialog', { id: 'lightbox', class: 'lightbox', 'aria-label': '画像の拡大表示' }, [
        h('button', { class: 'lightbox__close', type: 'button', 'aria-label': '閉じる', text: '×' }), h('img', { alt: '' })
      ]);
      dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.classList.contains('lightbox__close')) dlg.close(); });
      document.body.appendChild(dlg);
    }
    var im = dlg.querySelector('img'); im.src = src; im.alt = alt || '';
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }

  /* YouTube埋め込み: 最初は作品画像＋再生ボタンだけを表示し、クリックした時に初めて YouTube を読み込む（軽量・プライバシー配慮） */
  function videoBlock(w, yt) {
    var wrap = h('div', { class: 'video' });
    var facade = h('button', { type: 'button', class: 'video__facade', 'aria-label': '動画を再生する' }, [
      DP.img(w.mainImage || w.thumbnail, (w.titleJa || w.title) + ' の動画'), h('span', { class: 'video__play', 'aria-hidden': 'true' })
    ]);
    facade.addEventListener('click', function () {
      var src = 'https://www.youtube-nocookie.com/embed/' + yt.id + '?autoplay=1&rel=0' + (yt.start ? '&start=' + yt.start : '');
      var f = h('iframe', { src: src, title: (w.titleJa || w.title) + ' の動画', allow: 'accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin' });
      wrap.replaceChild(f, facade); f.focus();
    });
    wrap.appendChild(facade);
    var more = h('a', { class: 'video__link', href: 'https://www.youtube.com/watch?v=' + yt.id + (yt.start ? '&t=' + yt.start + 's' : ''), text: 'YouTube で見る ↗' });
    return h('div', null, [wrap, DP.external(more)]);
  }

  function initDetail(works) {
    var root = document.getElementById('work-detail'); if (!root) return;
    var id = document.body.getAttribute('data-work-id') || new URLSearchParams(location.search).get('id');
    var w = works.filter(function (x) { return x.id === id; })[0];
    if (!w) {
      root.textContent = '';
      root.appendChild(emptyState('WORK NOT FOUND', '<span>作品ID「' + String(id || '').replace(/[<>&"]/g, '') + '」が <code>data/works.json</code> に見つかりません。<br><a href="' + DP.ROOT + 'index.html">HOMEへ戻る</a></span>'));
      return;
    }
    var cat = CONFIG.categories[w.category] || CONFIG.categories.games;
    var st = statusOf(w.status);
    document.title = (w.titleJa || w.title) + ' | ' + w.title + ' — DIGITAL PLAYGROUND';
    var md = document.querySelector('meta[name="description"]'); if (md && w.description) md.setAttribute('content', w.description);

    function btn(url, label, cls, icon) {
      if (!url || !DP.isSafeUrl(url)) return null;
      var a = h('a', { class: 'btn ' + cls, href: url, text: label }); return DP.external(a);
    }
    var actions = [btn(w.playUrl, '▶  PLAY / USE', 'btn--primary'), btn(w.githubUrl, 'SOURCE CODE (GitHub)', 'btn--ghost')].filter(Boolean);

    var head = h('header', { class: 'detail-head' }, [
      h('nav', { class: 'breadcrumb', 'aria-label': 'パンくず' }, [
        h('a', { href: DP.ROOT + 'index.html', text: 'HOME' }), h('span', { text: '/' }),
        h('a', { href: DP.ROOT + 'pages/products.html', text: 'PRODUCTS' }), h('span', { text: '/' }), h('span', { 'aria-current': 'page', text: w.title })
      ]),
      h('p', { class: 'detail-head__en', text: w.title }),
      h('h1', { class: 'detail-head__ja', text: w.titleJa || w.title }),
      h('div', { class: 'detail-head__meta' }, [
        h('span', { class: 'status status--' + w.status, text: st.label }),
        w.genre ? h('span', { class: 'chip chip--genre', text: genreLabel(w.category, w.genre) }) : null,
        w.createdAt ? h('span', { class: 'chip', text: DP.formatDate(w.createdAt) }) : null,
        w.sample ? h('span', { class: 'badge-sample', text: 'SAMPLE' }) : null
      ]),
      actions.length ? h('div', { class: 'detail-head__actions' }, actions) : null
    ]);

    var notice = w.sample ? h('p', { class: 'sample-notice', text: 'この作品は表示確認用のサンプルデータです。実在する作品ではありません。data/works.json を編集して、ご自身の作品情報に置き換えてください。' }) : null;
    var hero = h('figure', { class: 'detail-hero' }, [DP.img(w.mainImage || w.thumbnail, (w.titleJa || w.title) + ' のメイン画像', { eager: true })]);

    var blocks = [], n = 0;
    function add(en, ja, content) { n++; blocks.push(section(String(n).padStart(2, '0'), en, ja, content)); }
    var overview = w.overview || w.description;
    if (overview) add('OVERVIEW', '作品概要', h('p', { class: 'detail-text', text: overview }));
    var yt = w.youtubeUrl ? youtubeId(w.youtubeUrl) : null;
    if (yt) add('MOVIE', '動画', videoBlock(w, yt));
    if (w.purpose) add('PURPOSE', '制作目的', h('p', { class: 'detail-text', text: w.purpose }));
    if (w.features && w.features.length) add('FEATURES', '主な機能', list(w.features, 'detail-list detail-list--check'));
    if (w.screenshots && w.screenshots.length) {
      var shots = h('div', { class: 'shot-grid' }, w.screenshots.map(function (s, i) {
        var src = typeof s === 'string' ? s : s.src, cap = typeof s === 'string' ? '' : (s.caption || '');
        var b = h('button', { type: 'button', class: 'shot', 'aria-label': 'スクリーンショット ' + (i + 1) + ' を拡大' }, [DP.img(src, cap || ('スクリーンショット ' + (i + 1)), { w: 1200, h: 675 })]);
        b.addEventListener('click', function () { openLightbox(DP.asset(src), cap); });
        return h('figure', null, [b, cap ? h('figcaption', { text: cap }) : null]);
      }));
      add('SCREENSHOTS', 'スクリーンショット', shots);
    }
    if (w.highlights && w.highlights.length) add('HIGHLIGHTS', '制作上の工夫', list(w.highlights));
    if (w.roadmap && w.roadmap.length) add('ROADMAP', '今後の改善予定', list(w.roadmap, 'detail-list detail-list--arrow'));

    var info = [
      ['CATEGORY', cat.label], ['GENRE', w.genre ? genreLabel(w.category, w.genre) : ''], ['STATUS', st.label], ['RELEASED', DP.formatDate(w.createdAt)]
    ].filter(function (r) { return r[1]; });
    var aside = h('aside', { class: 'detail-aside' }, [
      (w.technologies && w.technologies.length) ? h('div', { class: 'aside-card reveal' }, [h('h2', { class: 'aside-title', text: 'TECHNOLOGIES' }), h('ul', { class: 'work-card__tech' }, w.technologies.map(function (t) { return h('li', { class: 'chip', text: t }); }))]) : null,
      h('div', { class: 'aside-card reveal' }, [h('h2', { class: 'aside-title', text: 'INFORMATION' }), h('dl', { class: 'info-list' }, info.reduce(function (acc, r) { acc.push(h('dt', { text: r[0] }), h('dd', { text: r[1] })); return acc; }, []))]),
      actions.length ? h('div', { class: 'aside-card reveal aside-actions' }, [btn(w.playUrl, '▶  PLAY / USE', 'btn--primary'), btn(w.githubUrl, 'SOURCE CODE', 'btn--ghost')].filter(Boolean)) : null,
      h('a', { class: 'link-more', href: DP.ROOT + 'pages/products.html?category=' + w.category, text: 'BACK TO PRODUCTS' })
    ]);

    root.textContent = '';
    root.appendChild(h('div', { class: 'container' }, [head, notice, hero, h('div', { class: 'detail-layout' }, [h('div', { class: 'detail-main' }, blocks), aside])]));
    DP.observeReveal(root);
    DP.applySiteLinks(root);
  }

  /* ---------- entry ---------- */
  var isProducts = document.body.getAttribute('data-page') === 'products';
  var needs = document.getElementById('works-grid') || document.getElementById('featured-grid') || document.getElementById('latest-grid') || document.getElementById('work-detail');
  if (!needs) return;
  DP.fetchJSON('data/works.json').then(function (works) {
    if (!Array.isArray(works)) throw new Error('works.json は配列である必要があります');
    if (document.body.getAttribute('data-page') === 'work') initDetail(works);
    else if (isProducts) initProducts(works);
    initHome(works);
  }).catch(function (err) {
    console.error('[works.js]', err);
    var target = document.getElementById('works-grid') || document.getElementById('featured-grid') || document.getElementById('work-detail');
    if (target) {
      target.textContent = '';
      var msg = location.protocol === 'file:'
        ? '<span>ブラウザの制限で file:// からは JSON を読み込めません。VS Code の <code>Live Server</code> などローカルサーバー経由で開いてください。</span>'
        : '<span>作品データ (<code>data/works.json</code>) を読み込めませんでした。JSONの書式を確認してください。</span>';
      target.appendChild(emptyState('DATA LOAD ERROR', msg));
    }
  });
})();
