/* ==========================================================================
   admin.js — 作品・記事の登録/編集/削除をフォームで行う管理画面
   ・File System Access API で、選択したサイトフォルダへ直接書き込みます
     （data/works.json, data/posts.json, works/*.html, blog/*.html, assets/images/**）
   ・サーバーや外部サービスは使いません。公開は GitHub へのコミット＆Pushで行います。
   ========================================================================== */
(function () {
  'use strict';
  var DP = window.DP, h = DP.h, CFG = DP.WORKS_CONFIG;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  var state = { root: null, works: [], posts: [], site: {}, changes: new Map(), log: [], tab: 'works', editing: null, thumb: null, main: null, shots: [], pthumb: null };
  var ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
  /* 使用技術のチェックボタン候補（よく使われるもの）。ABOUTの使用技術・過去作品で使った技術も自動で候補に加わります */
  var TECH_PRESETS = ['JavaScript', 'TypeScript', 'HTML', 'CSS', 'Java', 'Python', 'C#', 'C++', 'PHP', 'React', 'Vue.js', 'Node.js', 'Spring Boot', 'Unity', 'Godot', 'Three.js', 'Canvas', 'WebGL', 'Phaser', 'SQL', 'Firebase', 'Git / GitHub'];
  var PROTECTED = /^assets\/images\/(hero\/|placeholder)/;

  /* ---------- UI helpers ---------- */
  var toastTimer;
  function toast(msg, err) {
    var t = $('#toast'); t.textContent = msg; t.classList.toggle('is-err', !!err); t.classList.add('is-on');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, err ? 6000 : 3200);
  }
  function showView(name) {
    ['list', 'work', 'post', 'site'].forEach(function (v) { $('#view-' + v).hidden = v !== name; });
    window.scrollTo(0, 0);
  }
  function today() { return new Date().toLocaleDateString('sv-SE'); }
  function lines(s) { return (s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function slugify(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50); }

  /* ---------- File system ---------- */
  function split(path) { var p = path.split('/'); return { dirs: p.slice(0, -1), name: p[p.length - 1] }; }
  async function dirFor(path, create) {
    var d = state.root, s = split(path);
    for (var i = 0; i < s.dirs.length; i++) d = await d.getDirectoryHandle(s.dirs[i], { create: !!create });
    return d;
  }
  async function exists(path) {
    try { var d = await dirFor(path, false); await d.getFileHandle(split(path).name); return true; } catch (e) { return false; }
  }
  async function readFile(path) { var d = await dirFor(path, false); return (await d.getFileHandle(split(path).name)).getFile(); }
  async function readText(path) { return (await readFile(path)).text(); }
  function mark(path, type) {
    var prev = state.changes.get(path);
    if (type === 'delete' && prev === 'add') { state.changes.delete(path); }
    else {
      if (type === 'update' && prev === 'add') type = 'add';
      if (type === 'add' && prev === 'delete') type = 'update';
      state.changes.set(path, type);
    }
    renderChanges();
  }
  async function writeFile(path, data) {
    var ex = await exists(path);
    if (ex && typeof data === 'string') { try { if ((await readText(path)) === data) return; } catch (e) { /* 上書き */ } }
    var d = await dirFor(path, true), fh = await d.getFileHandle(split(path).name, { create: true });
    var w = await fh.createWritable(); await w.write(data); await w.close();
    mark(path, ex ? 'update' : 'add');
  }
  async function removeFile(path) {
    if (!(await exists(path))) return;
    var d = await dirFor(path, false); await d.removeEntry(split(path).name); mark(path, 'delete');
  }
  var urlCache = {};
  async function previewUrl(path) {
    if (!path) return '';
    if (/^https?:/.test(path)) return path;
    if (urlCache[path]) return urlCache[path];
    try { return (urlCache[path] = URL.createObjectURL(await readFile(path))); } catch (e) { return ''; }
  }
  async function setImg(img, path) {
    var u = path ? await previewUrl(path) : ''; if (u) { img.src = u; img.hidden = false; } else { img.removeAttribute('src'); img.hidden = true; }
  }

  /* ---------- フォルダ接続 ---------- */
  function idb() {
    return new Promise(function (res, rej) { var r = indexedDB.open('dp-admin', 1); r.onupgradeneeded = function () { r.result.createObjectStore('kv'); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; });
  }
  async function kv(mode, key, val) {
    var db = await idb();
    return new Promise(function (res, rej) {
      var tx = db.transaction('kv', mode === 'get' ? 'readonly' : 'readwrite'), st = tx.objectStore('kv');
      var rq = mode === 'get' ? st.get(key) : st.put(val, key); rq.onsuccess = function () { res(rq.result); }; rq.onerror = function () { rej(rq.error); };
    });
  }
  async function hasPerm(handle, ask) {
    if (!handle.queryPermission) return true;
    var o = { mode: 'readwrite' };
    if ((await handle.queryPermission(o)) === 'granted') return true;
    return ask ? (await handle.requestPermission(o)) === 'granted' : false;
  }
  function gateMsg(m) { $('#gate-msg').textContent = m || ''; }

  async function connect(handle) {
    state.root = handle;
    if (!(await exists('data/works.json'))) {
      state.root = null; gateMsg('このフォルダには data/works.json が見つかりません。index.html と data フォルダがある「サイトのフォルダ」を選んでください。'); return false;
    }
    try {
      state.works = JSON.parse(await readText('data/works.json'));
      state.site = (await exists('data/site.json')) ? JSON.parse(await readText('data/site.json')) : {};
      state.posts = (await exists('data/posts.json')) ? JSON.parse(await readText('data/posts.json')) : [];
      if (!Array.isArray(state.works) || !Array.isArray(state.posts)) throw new Error('配列ではありません');
    } catch (e) { state.root = null; gateMsg('JSONを読み込めませんでした（' + e.message + '）。'); return false; }
    try { await kv('put', 'root', handle); } catch (e) { /* 記憶できなくても動作する */ }
    $('#gate').hidden = true; $('#app').hidden = false;
    var fs = $('#folder-state'); fs.textContent = '接続中: ' + (handle.name || 'フォルダ'); fs.classList.add('is-on');
    $('#btn-folder').textContent = 'フォルダを変更';
    state.changes.clear(); state.log = []; renderChanges();
    switchTab('works'); return true;
  }
  async function pickFolder() {
    if (!window.showDirectoryPicker) { gateMsg('このブラウザは対応していません。Chrome または Edge で開いてください。'); return; }
    try { var hd = await window.showDirectoryPicker({ mode: 'readwrite', id: 'dp-site' }); gateMsg(''); await connect(hd); }
    catch (e) { if (e.name !== 'AbortError') gateMsg('フォルダを開けませんでした: ' + e.message); }
  }

  /* ---------- 画像処理（リサイズ + WebP変換） ---------- */
  async function toWebp(file, opt) {
    var bmp = await createImageBitmap(file), sw = bmp.width, sh = bmp.height, sx = 0, sy = 0, cw = sw, ch = sh;
    if (opt.crop) { var ratio = 16 / 9; if (sw / sh > ratio) { cw = Math.round(sh * ratio); sx = Math.round((sw - cw) / 2); } else { ch = Math.round(sw / ratio); sy = Math.round((sh - ch) / 2); } }
    var ow = Math.min(opt.w, cw), oh = Math.round(ow * ch / cw);
    var c = document.createElement('canvas'); c.width = ow; c.height = oh;
    var g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, sx, sy, cw, ch, 0, 0, ow, oh);
    return new Promise(function (res, rej) { c.toBlob(function (b) { b ? res(b) : rej(new Error('画像の変換に失敗しました')); }, 'image/webp', 0.86); });
  }

  /* ---------- 参照されている画像（孤立画像の掃除用） ---------- */
  function bodyImages(md) { var m = (md || '').match(/!\[[^\]]*\]\((assets\/images\/[^)\s]+)\)/g) || []; return m.map(function (x) { return /\((.*)\)/.exec(x)[1]; }); }
  function imagesOfWork(w) { return [w.thumbnail, w.mainImage].concat((w.screenshots || []).map(function (s) { return typeof s === 'string' ? s : s.src; })).filter(Boolean); }
  function imagesOfPost(p) { return [p.thumbnail].concat(bodyImages(p.body)).filter(Boolean); }
  function usedElsewhere(skipWorkId, skipPostId) {
    var set = {};
    state.works.forEach(function (w) { if (w.id !== skipWorkId) imagesOfWork(w).forEach(function (i) { set[i] = 1; }); });
    state.posts.forEach(function (p) { if (p.id !== skipPostId) imagesOfPost(p).forEach(function (i) { set[i] = 1; }); });
    return set;
  }
  async function cleanupImages(candidates, keep) {
    for (var i = 0; i < candidates.length; i++) {
      var f = candidates[i];
      if (!f || keep[f] || PROTECTED.test(f) || !/^assets\/images\//.test(f) || f.indexOf('..') >= 0) continue;
      await removeFile(f);
    }
  }

  /* ---------- 変更ファイルパネル ---------- */
  function renderChanges() {
    var box = $('#changes'); if (!box) return;
    var items = Array.from(state.changes.entries());
    box.hidden = items.length === 0; if (!items.length) return;
    var label = { add: 'NEW', update: 'EDIT', delete: 'DELETE' };
    var ul = $('#change-list'); ul.textContent = '';
    items.sort(function (a, b) { return a[0].localeCompare(b[0]); }).forEach(function (e) {
      ul.appendChild(h('li', { class: e[1] }, [h('b', { text: label[e[1]] }), h('span', { text: e[0] })]));
    });
    $('#commit-msg').value = state.log.length ? state.log.slice(-3).join(' / ') : 'サイトの内容を更新';
  }

  /* ---------- 一覧 ---------- */
  function switchTab(tab) {
    state.tab = tab;
    $$('.adm-tabs button').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-tab') === tab)); });
    if (tab === 'site') { openSite(); return; }
    showView('list'); renderList();
  }
  function chip(t, c) { return h('span', { class: 'chip' + (c ? ' ' + c : ''), text: t }); }
  function renderList() {
    var ul = $('#item-list'); ul.textContent = '';
    var isW = state.tab === 'works';
    var items = (isW ? state.works : state.posts).slice().sort(function (a, b) { return String(b.createdAt || b.date || '').localeCompare(String(a.createdAt || a.date || '')); });
    $('#list-count').textContent = items.length + (isW ? ' WORKS' : ' POSTS');
    $('#btn-new').textContent = isW ? '＋ 作品を登録' : '＋ 記事を登録';
    if (!items.length) { ul.appendChild(h('li', { class: 'empty-state' }, [h('strong', { text: 'まだ登録がありません' }), isW ? '「作品を登録」から追加できます。' : '「記事を登録」から追加できます。'])); return; }
    items.forEach(function (it) {
      var img = h('img', { class: 'adm-item__img', alt: '' }); setImg(img, it.thumbnail); img.addEventListener('error', function () { img.removeAttribute('src'); });
      var meta = isW
        ? [chip((CFG.categories[it.category] || {}).label || it.category), chip((CFG.statuses[it.status] || {}).label || it.status), it.featured ? chip('おすすめ', 'chip--genre') : null, it.sample ? h('span', { class: 'badge-sample', text: 'SAMPLE' }) : null]
        
        : [chip(DP.formatDate(it.date)), it.sample ? h('span', { class: 'badge-sample', text: 'SAMPLE' }) : null];
      var eb = h('button', { type: 'button', class: 'btn btn--ghost adm-sm', text: '編集' }), db = h('button', { type: 'button', class: 'btn btn--danger adm-sm', text: '削除' });
      eb.addEventListener('click', function () { isW ? openWork(it) : openPost(it); });
      db.addEventListener('click', function () { isW ? deleteWork(it) : deletePost(it); });
      ul.appendChild(h('li', { class: 'adm-item' }, [img, h('div', null, [h('div', { class: 'adm-item__en', text: it.title || it.id }), h('div', { class: 'adm-item__t', text: it.titleJa || it.title || it.id }), h('div', { class: 'adm-item__meta' }, meta)]), h('div', { class: 'adm-item__btns' }, [eb, db])]));
    });
  }

  /* ---------- 作品フォーム ---------- */
  function fillSelect(sel, map, value) { sel.textContent = ''; Object.keys(map).forEach(function (k) { sel.appendChild(h('option', { value: k, text: typeof map[k] === 'string' ? map[k] : map[k].label })); }); if (value !== undefined) sel.value = value; }
  function refreshGenres(keep) {
    var cat = $('#w-category').value, g = CFG.categories[cat].genres, cur = $('#w-genre').value;
    fillSelect($('#w-genre'), g, keep && g[cur] ? cur : Object.keys(g)[0]);
  }
  function renderShots() {
    var ul = $('#w-shot-list'); ul.textContent = '';
    state.shots.forEach(function (s, i) {
      var im = h('img', { alt: '' }); if (s.file) im.src = s.url; else setImg(im, s.src);
      var cap = h('input', { type: 'text', placeholder: 'キャプション（任意）', value: s.caption || '', 'aria-label': 'キャプション' });
      cap.addEventListener('input', function () { s.caption = cap.value; });
      var rm = h('button', { type: 'button', class: 'adm-link', text: '削除' }); rm.addEventListener('click', function () { state.shots.splice(i, 1); renderShots(); });
      ul.appendChild(h('li', null, [im, cap, rm]));
    });
  }
  function bindPick(inputSel, prevSel, clearSel, key) {
    $(inputSel).addEventListener('change', function (e) {
      var f = e.target.files[0]; if (!f) return;
      state[key] = { file: f, url: URL.createObjectURL(f) }; var im = $(prevSel); im.src = state[key].url; im.hidden = false;
    });
    $(clearSel).addEventListener('click', function () { state[key] = null; $(inputSel).value = ''; $(prevSel).hidden = true; });
  }

  /* ---------- 使用技術（チェックボタン） ---------- */
  function techOptions(selected) {
    var seen = {}, out = [];
    [].concat(TECH_PRESETS, (state.site && state.site.about && state.site.about.technologies) || [],
      state.works.reduce(function (a, w) { return a.concat(w.technologies || []); }, []), selected || []).forEach(function (t) {
      t = String(t).trim(); var k = t.toLowerCase(); if (t && !seen[k]) { seen[k] = 1; out.push(t); }
    });
    return out;
  }
  function techChip(name, checked) {
    var cb = h('input', { type: 'checkbox', value: name }); cb.checked = !!checked;
    return h('label', { class: 'tech-opt' }, [cb, h('span', { text: name })]);
  }
  function renderTech(selected) {
    var box = $('#w-tech'), sel = (selected || []).map(function (s) { return String(s).toLowerCase(); }); box.textContent = '';
    techOptions(selected).forEach(function (t) { box.appendChild(techChip(t, sel.indexOf(t.toLowerCase()) >= 0)); });
    $('#w-tech-new').value = '';
  }
  function selectedTech() { return $$('#w-tech input:checked').map(function (i) { return i.value; }); }
  function addTech() {
    var inp = $('#w-tech-new'), name = inp.value.trim().replace(/[,、，]/g, ' '); if (!name) return;
    var found = $$('#w-tech input').filter(function (i) { return i.value.toLowerCase() === name.toLowerCase(); })[0];
    if (found) found.checked = true; else $('#w-tech').appendChild(techChip(name, true));
    inp.value = ''; inp.focus();
  }

  function openWork(w) {
    state.editing = w || null; state.thumb = null; state.main = null; state.shots = [];
    fillSelect($('#w-category'), CFG.categories, w ? w.category : 'games'); refreshGenres(false);
    fillSelect($('#w-status'), CFG.statuses, w ? w.status : 'published');
    if (w) $('#w-genre').value = w.genre;
    $('#work-form-title').textContent = w ? '作品を編集' : '作品を登録';
    $('#work-sample-note').hidden = !(w && w.sample); $('#work-errors').hidden = true;
    var v = w || {};
    $('#w-title').value = v.title || ''; $('#w-titleJa').value = v.titleJa || ''; $('#w-id').value = v.id || ''; $('#w-id').readOnly = !!w; delete $('#w-id').dataset.touched;
    $('#w-createdAt').value = v.createdAt || today(); $('#w-featured').checked = !!v.featured; $('#w-description').value = v.description || '';
    renderTech(v.technologies || []); $('#w-playUrl').value = v.playUrl || ''; $('#w-youtubeUrl').value = v.youtubeUrl || ''; $('#w-githubUrl').value = v.githubUrl || '';
    $('#w-overview').value = v.overview || ''; $('#w-purpose').value = v.purpose || '';
    $('#w-features').value = (v.features || []).join('\n'); $('#w-highlights').value = (v.highlights || []).join('\n'); $('#w-roadmap').value = (v.roadmap || []).join('\n');
    $('#w-thumb').value = ''; $('#w-main').value = ''; $('#w-shots').value = '';
    state.thumb = v.thumbnail ? { src: v.thumbnail } : null; state.main = v.mainImage ? { src: v.mainImage } : null;
    setImg($('#w-thumb-prev'), v.thumbnail); setImg($('#w-main-prev'), v.mainImage);
    state.shots = (v.screenshots || []).map(function (s) { return typeof s === 'string' ? { src: s, caption: '' } : { src: s.src, caption: s.caption || '' }; });
    renderShots(); showView('work');
  }

  function workErrors(v, isNew) {
    var e = [];
    if (!v.title) e.push('英語タイトルを入力してください。'); if (!v.titleJa) e.push('日本語タイトルを入力してください。');
    if (!ID_RE.test(v.id)) e.push('作品IDは半角英小文字・数字・ハイフンで入力してください（例: my-game）。');
    else if (isNew && state.works.some(function (w) { return w.id === v.id; })) e.push('この作品IDはすでに使われています。');
    if (!v.createdAt) e.push('公開日を入力してください。'); if (!v.description) e.push('一覧用の短い説明を入力してください。');
    [['playUrl', 'プレイ・利用URL'], ['githubUrl', 'GitHubURL']].forEach(function (k) { if (v[k[0]] && !/^https?:\/\//i.test(v[k[0]])) e.push(k[1] + 'は http:// または https:// で始めてください。'); });
    if (v.youtubeUrl && !(DP.youtubeId && DP.youtubeId(v.youtubeUrl))) e.push('YouTubeのURLの形式が正しくありません（例: https://www.youtube.com/watch?v=xxxxxxxxxxx または https://youtu.be/xxxxxxxxxxx）。');
    return e;
  }
  function showErrors(sel, errs) {
    var ul = $(sel); ul.textContent = ''; errs.forEach(function (m) { ul.appendChild(h('li', { text: m })); }); ul.hidden = !errs.length;
    if (errs.length) ul.scrollIntoView({ block: 'center' });
  }

  async function saveWork(ev) {
    ev.preventDefault();
    var old = state.editing, isNew = !old;
    var v = {
      id: $('#w-id').value.trim(), title: $('#w-title').value.trim(), titleJa: $('#w-titleJa').value.trim(), category: $('#w-category').value, genre: $('#w-genre').value,
      description: $('#w-description').value.trim(), status: $('#w-status').value, createdAt: $('#w-createdAt').value,
      playUrl: $('#w-playUrl').value.trim(), githubUrl: $('#w-githubUrl').value.trim(), youtubeUrl: $('#w-youtubeUrl').value.trim()
    };
    var errs = workErrors(v, isNew); showErrors('#work-errors', errs); if (errs.length) return;
    var btn = $('#work-save'); btn.disabled = true; btn.textContent = '保存中…';
    try {
      var dir = 'assets/images/' + v.category + '/';
      var thumb = state.thumb ? state.thumb.src : '';
      if (state.thumb && state.thumb.file) { thumb = dir + v.id + '.webp'; await writeFile(thumb, await toWebp(state.thumb.file, { w: 1200, crop: true })); }
      var main = state.main ? state.main.src : '';
      if (state.main && state.main.file) { main = dir + v.id + '-main.webp'; await writeFile(main, await toWebp(state.main.file, { w: 1920, crop: true })); }
      var shots = [];
      for (var i = 0; i < state.shots.length; i++) {
        var s = state.shots[i], src = s.src;
        if (s.file) { src = dir + v.id + '-s' + Date.now().toString(36) + i + '.webp'; await writeFile(src, await toWebp(s.file, { w: 1600, crop: false })); s.src = src; s.file = null; }
        shots.push(s.caption ? { src: src, caption: s.caption } : src);
      }
      var item = {
        id: v.id, title: v.title, titleJa: v.titleJa, category: v.category, genre: v.genre, description: v.description, thumbnail: thumb, status: v.status,
        technologies: selectedTech(),
        createdAt: v.createdAt, playUrl: v.playUrl, githubUrl: v.githubUrl, detailUrl: 'works/' + v.id + '.html', featured: $('#w-featured').checked
      };
      var opt = { youtubeUrl: v.youtubeUrl, overview: $('#w-overview').value.trim(), purpose: $('#w-purpose').value.trim(), features: lines($('#w-features').value), screenshots: shots, highlights: lines($('#w-highlights').value), roadmap: lines($('#w-roadmap').value), mainImage: main };
      Object.keys(opt).forEach(function (k) { var x = opt[k]; if (Array.isArray(x) ? x.length : x) item[k] = x; });
      if (old) Object.keys(old).forEach(function (k) { if (!(k in item) && k !== 'sample' && !(k in opt)) item[k] = old[k]; });

      var tpl = await readText('works/_template.html').catch(function () { throw new Error('works/_template.html が見つかりません。'); });
      await writeFile('works/' + v.id + '.html', tpl.replace(/<!-- 管理画面[\s\S]*?-->\n/, '').replace(/\{\{WORK_ID\}\}/g, v.id).replace(/\{\{CATEGORY\}\}/g, v.category));

      var idx = state.works.findIndex(function (w) { return w.id === v.id; });
      if (idx >= 0) state.works[idx] = item; else state.works.push(item);
      await writeFile('data/works.json', JSON.stringify(state.works, null, 2) + '\n');
      if (old) await cleanupImages(imagesOfWork(old), Object.assign(usedElsewhere(v.id, null), imagesOfWork(item).reduce(function (a, x) { a[x] = 1; return a; }, {})));
      state.log.push((isNew ? '作品を追加: ' : '作品を更新: ') + v.titleJa);
      renderChanges(); toast('保存しました。下の一覧のファイルをコミットしてください。'); switchTab('works'); $('#changes').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) { console.error(e); toast('保存に失敗しました: ' + e.message, true); }
    finally { btn.disabled = false; btn.textContent = '保存する'; }
  }

  async function deleteWork(w) {
    if (!confirm('作品「' + (w.titleJa || w.title) + '」を削除します。\n詳細ページと、他で使われていない画像も削除されます。\n（GitHubにコミットするまで公開サイトには影響しません）\n\nよろしいですか？')) return;
    try {
      state.works = state.works.filter(function (x) { return x.id !== w.id; });
      await writeFile('data/works.json', JSON.stringify(state.works, null, 2) + '\n');
      await removeFile('works/' + w.id + '.html');
      await cleanupImages(imagesOfWork(w), usedElsewhere(w.id, null));
      state.log.push('作品を削除: ' + (w.titleJa || w.title)); renderList(); renderChanges(); toast('削除しました。コミット対象を確認してください。');
    } catch (e) { console.error(e); toast('削除に失敗しました: ' + e.message, true); }
  }

  /* ---------- 記事フォーム ---------- */
  /* 文中のリンク: [文字](URL) ／ <a href="URL">文字</a> ／ URLだけ、の3通りに対応（http/https のみ許可。HTMLタグはこれ以外すべて無効化） */
  function anchor(text, url) { return '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(text) + '</a>'; }
  function inline(s) {
    var tok = [];
    function keep(html) { tok.push(html); return '\u0000' + (tok.length - 1) + '\u0000'; }
    s = s.replace(/<a\s+[^>]*?href=["'](https?:\/\/[^"'\s]+)["'][^>]*>(.*?)<\/a>/gi, function (m, u, t) { return keep(anchor(t.replace(/<[^>]*>/g, ''), u)); });
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/gi, function (m, t, u) { return keep(anchor(t, u)); });
    s = s.replace(/(^|[\s（(])(https?:\/\/[^\s<>"'）)」]+)/gi, function (m, pre, u) { return pre + keep(anchor(u, u)); });
    s = esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    return s.replace(/\u0000(\d+)\u0000/g, function (m, i) { return tok[+i]; });
  }
  function imgSrc(u, prefix) { return /^https?:\/\//i.test(u) ? u : (u.indexOf('..') >= 0 ? '' : prefix + u); }
  function mdToHtml(src, prefix) {
    var L = (src || '').replace(/\r\n?/g, '\n').split('\n'), out = [], i = 0, m;
    function isBlock(l) { return /^(#{1,3}\s|[-*]\s|>|```|!\[)/.test(l); }
    while (i < L.length) {
      var l = L[i];
      if (/^```/.test(l)) { var b = []; i++; while (i < L.length && !/^```/.test(L[i])) b.push(L[i++]); i++; out.push('<pre><code>' + esc(b.join('\n')) + '</code></pre>'); continue; }
      if ((m = /^(#{1,3})\s+(.*)$/.exec(l))) { out.push(m[1].length >= 3 ? '<h3>' + inline(m[2]) + '</h3>' : '<h2>' + inline(m[2]) + '</h2>'); i++; continue; }
      if (/^[-*]\s+/.test(l)) { var li = []; while (i < L.length && /^[-*]\s+/.test(L[i])) li.push('<li>' + inline(L[i++].replace(/^[-*]\s+/, '')) + '</li>'); out.push('<ul>' + li.join('') + '</ul>'); continue; }
      if (/^>/.test(l)) { var q = []; while (i < L.length && /^>/.test(L[i])) q.push(inline(L[i++].replace(/^>\s?/, ''))); out.push('<blockquote>' + q.join('<br>') + '</blockquote>'); continue; }
      if ((m = /^!\[([^\]]*)\]\(([^)\s]+)\)\s*$/.exec(l))) { var sr = imgSrc(m[2], prefix); if (sr) out.push('<figure><img src="' + esc(sr) + '" alt="' + esc(m[1]) + '" loading="lazy">' + (m[1] ? '<figcaption>' + esc(m[1]) + '</figcaption>' : '') + '</figure>'); i++; continue; }
      if (!l.trim()) { i++; continue; }
      var p = []; while (i < L.length && L[i].trim() && !isBlock(L[i])) p.push(inline(L[i++])); if (!p.length) { p.push(inline(L[i++])); }
      out.push('<p>' + p.join('<br>') + '</p>');
    }
    return out.join('\n');
  }

  /* 記事ID = 投稿日(YYYYMMDD)。同日に複数ある場合は -2, -3 … を付ける */
  function nextPostId(date) {
    var base = String(date || today()).replace(/-/g, ''), id = base, n = 2;
    var skip = state.editing ? state.editing.id : null;
    while (state.posts.some(function (p) { return p.id === id && p.id !== skip; })) id = base + '-' + n++;
    return id;
  }
  function autoPostId() { var el = $('#p-id'); if (!el.readOnly && !el.dataset.touched && $('#p-date').value) el.value = nextPostId($('#p-date').value); }

  function openPost(p) {
    state.editing = p || null; state.pthumb = p && p.thumbnail ? { src: p.thumbnail } : null;
    var v = p || {};
    $('#post-form-title').textContent = p ? '記事を編集' : '記事を登録'; $('#post-sample-note').hidden = !(p && p.sample); $('#post-errors').hidden = true;
    $('#p-title').value = v.title || ''; $('#p-id').value = v.id || ''; $('#p-id').readOnly = !!p; delete $('#p-id').dataset.touched; $('#p-date').value = v.date || today(); if (!p) autoPostId();
    $('#p-summary').value = v.summary || ''; $('#p-body').value = v.body || '';
    $('#p-thumb').value = ''; setImg($('#p-thumb-prev'), v.thumbnail); updatePreview(); showView('post');
  }
  function updatePreview() { $('#p-preview').innerHTML = mdToHtml($('#p-body').value, '../'); $$('#p-preview img').forEach(function (im) { var s = im.getAttribute('src'); if (s && s.indexOf('../assets/') === 0) setImg(im, s.slice(3)); }); }

  async function savePost(ev) {
    ev.preventDefault();
    var old = state.editing, isNew = !old;
    var v = { id: $('#p-id').value.trim(), title: $('#p-title').value.trim(), date: $('#p-date').value, summary: $('#p-summary').value.trim(), body: $('#p-body').value.replace(/\r\n?/g, '\n').trim() };
    var errs = [];
    if (!v.title) errs.push('タイトルを入力してください。');
    if (!ID_RE.test(v.id)) errs.push('記事IDは半角英小文字・数字・ハイフンで入力してください（例: my-first-post）。');
    else if (isNew && state.posts.some(function (p) { return p.id === v.id; })) errs.push('この記事IDはすでに使われています。');
    if (!v.date) errs.push('投稿日を入力してください。'); if (!v.summary) errs.push('概要を入力してください。'); if (!v.body) errs.push('本文を入力してください。');
    showErrors('#post-errors', errs); if (errs.length) return;
    var btn = $('#post-save'); btn.disabled = true; btn.textContent = '保存中…';
    try {
      var thumb = state.pthumb ? state.pthumb.src : '';
      if (state.pthumb && state.pthumb.file) { thumb = 'assets/images/blog/' + v.id + '.webp'; await writeFile(thumb, await toWebp(state.pthumb.file, { w: 1200, crop: true })); }
      var item = { id: v.id, title: v.title, date: v.date, thumbnail: thumb, summary: v.summary, url: 'blog/' + v.id + '.html', body: v.body };
      var tpl = await readText('blog/_template.html').catch(function () { throw new Error('blog/_template.html が見つかりません。'); });
      var cover = thumb || 'assets/images/placeholder.svg';
      var html = tpl.replace(/<!-- 管理画面[\s\S]*?-->\n/, '').replace(/\{\{SAMPLE_BADGE\}\}/g, '').replace(/\{\{TITLE\}\}/g, esc(v.title)).replace(/\{\{SUMMARY\}\}/g, esc(v.summary))
        .replace(/\{\{DATE_DOT\}\}/g, esc(v.date.replace(/-/g, '.'))).replace(/\{\{DATE\}\}/g, esc(v.date))  .replace(/\{\{COVER\}\}/g, esc(cover))
        .split('{{BODY}}').join(mdToHtml(v.body, '../').split('\n').map(function (x) { return '        ' + x; }).join('\n'));
      await writeFile('blog/' + v.id + '.html', html);
      var idx = state.posts.findIndex(function (p) { return p.id === v.id; });
      if (idx >= 0) state.posts[idx] = item; else state.posts.push(item);
      await writeFile('data/posts.json', JSON.stringify(state.posts, null, 2) + '\n');
      if (old) { var keep = usedElsewhere(null, v.id); imagesOfPost(item).forEach(function (x) { keep[x] = 1; }); await cleanupImages(imagesOfPost(old), keep); }
      state.log.push((isNew ? '記事を追加: ' : '記事を更新: ') + v.title);
      renderChanges(); toast('保存しました。下の一覧のファイルをコミットしてください。'); switchTab('posts'); $('#changes').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) { console.error(e); toast('保存に失敗しました: ' + e.message, true); }
    finally { btn.disabled = false; btn.textContent = '保存する'; }
  }
  async function deletePost(p) {
    if (!confirm('記事「' + p.title + '」を削除します。\n記事ページと、他で使われていない画像も削除されます。\n（GitHubにコミットするまで公開サイトには影響しません）\n\nよろしいですか？')) return;
    try {
      state.posts = state.posts.filter(function (x) { return x.id !== p.id; });
      await writeFile('data/posts.json', JSON.stringify(state.posts, null, 2) + '\n');
      await removeFile('blog/' + p.id + '.html'); await cleanupImages(imagesOfPost(p), usedElsewhere(null, p.id));
      state.log.push('記事を削除: ' + p.title); renderList(); renderChanges(); toast('削除しました。コミット対象を確認してください。');
    } catch (e) { console.error(e); toast('削除に失敗しました: ' + e.message, true); }
  }
  async function insertBodyImage(file) {
    var id = $('#p-id').value.trim();
    if (!ID_RE.test(id)) { toast('先に「記事ID」を入力してください（画像のファイル名に使います）。', true); return; }
    try {
      var path = 'assets/images/blog/' + id + '-' + Date.now().toString(36) + '.webp';
      await writeFile(path, await toWebp(file, { w: 1600, crop: false }));
      var ta = $('#p-body'), pos = ta.selectionStart, ins = '\n\n![説明文](' + path + ')\n\n';
      ta.value = ta.value.slice(0, pos) + ins + ta.value.slice(ta.selectionEnd); updatePreview(); toast('画像を挿入しました。「説明文」の部分を書き換えてください。');
    } catch (e) { toast('画像の挿入に失敗しました: ' + e.message, true); }
  }

  /* ---------- サイト設定（ABOUT / CONTACT / リンク / HOME） ---------- */
  function g(path) { var v = path.split('.').reduce(function (a, k) { return a && a[k] !== undefined ? a[k] : undefined; }, state.site); return v === undefined ? '' : v; }
  function openSite() {
    $('#site-errors').hidden = true;
    $('#s-email').value = g('email'); $('#s-github').value = g('github'); $('#s-x').value = g('x');
    $('#s-about-lead').value = g('about.lead'); $('#s-about-profile').value = g('about.profile'); $('#s-about-purpose').value = g('about.purpose');
    $('#s-about-tech').value = [].concat(g('about.technologies') || []).join('\n'); $('#s-about-policies').value = [].concat(g('about.policies') || []).join('\n');
    $('#s-home-statement').value = g('home.statement'); $('#s-home-text').value = g('home.text');
    $('#s-contact-intro').value = g('contact.intro'); $('#s-contact-note').value = g('contact.note');
    showView('site');
  }
  async function saveSite(ev) {
    ev.preventDefault();
    var v = { email: $('#s-email').value.trim(), github: $('#s-github').value.trim(), x: $('#s-x').value.trim() }, errs = [];
    if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) errs.push('メールアドレスの形式が正しくありません。');
    if (v.github && !/^https?:\/\/[^\s]+$/i.test(v.github)) errs.push('GitHubのURLは http:// または https:// で始めてください。');
    if (v.x && !/^https?:\/\/[^\s]+$/i.test(v.x)) errs.push('XのURLは http:// または https:// で始めてください。');
    showErrors('#site-errors', errs); if (errs.length) return;
    var btn = $('#site-save'); btn.disabled = true; btn.textContent = '保存中…';
    try {
      var old = state.site || {};
      var out = Object.assign({}, old, { github: v.github, email: v.email, x: v.x });
      out.home = Object.assign({}, old.home, { statement: $('#s-home-statement').value.trim(), text: $('#s-home-text').value.trim() });
      out.about = Object.assign({}, old.about, {
        lead: $('#s-about-lead').value.trim(), profile: $('#s-about-profile').value.replace(/\r\n?/g, '\n').trim(), purpose: $('#s-about-purpose').value.replace(/\r\n?/g, '\n').trim(),
        technologies: $('#s-about-tech').value.split(/[\n,、，]/).map(function (x) { return x.trim(); }).filter(Boolean), policies: lines($('#s-about-policies').value)
      });
      out.contact = Object.assign({}, old.contact, { intro: $('#s-contact-intro').value.trim(), note: $('#s-contact-note').value.trim() });
      await writeFile('data/site.json', JSON.stringify(out, null, 2) + '\n');
      state.site = out; state.log.push('サイト設定を更新');
      renderChanges(); toast('保存しました。下の一覧のファイルをコミットしてください。'); $('#changes').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) { console.error(e); toast('保存に失敗しました: ' + e.message, true); }
    finally { btn.disabled = false; btn.textContent = '保存する'; }
  }

  /* ---------- リンク挿入 ---------- */
  function openLinkDialog() {
    var ta = $('#p-body'), sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
    $('#link-text').value = sel; $('#link-url').value = ''; $('#link-err').hidden = true;
    $('#link-dialog').showModal(); (sel ? $('#link-url') : $('#link-text')).focus();
  }
  function submitLink(ev) {
    ev.preventDefault();
    var text = $('#link-text').value.trim().replace(/[\[\]]/g, ''), url = $('#link-url').value.trim(), err = $('#link-err');
    if (!/^https?:\/\/[^\s)]+$/i.test(url)) { err.textContent = 'リンク先は http:// または https:// で始まるURLを入力してください。'; err.hidden = false; return; }
    if (!text) text = url;
    var ta = $('#p-body'), s = ta.selectionStart, e = ta.selectionEnd, ins = '[' + text + '](' + url + ')';
    ta.value = ta.value.slice(0, s) + ins + ta.value.slice(e); ta.focus(); ta.selectionStart = ta.selectionEnd = s + ins.length;
    $('#link-dialog').close(); updatePreview();
  }

  /* ---------- 初期化 ---------- */
  function init() {
    fillSelect($('#w-category'), CFG.categories, 'games'); refreshGenres(false); fillSelect($('#w-status'), CFG.statuses, 'published');
    $('#btn-folder').addEventListener('click', pickFolder); $('#btn-folder-main').addEventListener('click', pickFolder);
    $$('.adm-tabs button').forEach(function (b) { b.addEventListener('click', function () { switchTab(b.getAttribute('data-tab')); }); });
    $$('[data-back]').forEach(function (b) { b.addEventListener('click', function () { showView('list'); }); });
    $('#btn-new').addEventListener('click', function () { state.tab === 'works' ? openWork(null) : openPost(null); });
    $('#w-tech-add').addEventListener('click', addTech);
    $('#w-tech-new').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addTech(); } });
    $('#w-category').addEventListener('change', function () { refreshGenres(false); });
    $('#w-title').addEventListener('input', function () { if (!$('#w-id').readOnly && !$('#w-id').dataset.touched) $('#w-id').value = slugify($('#w-title').value); });
    $('#w-id').addEventListener('input', function () { $('#w-id').dataset.touched = '1'; });
    $('#p-title').addEventListener('input', function () { /* 記事IDは日本語タイトルから自動生成できないため手入力 */ });
    bindPick('#w-thumb', '#w-thumb-prev', '#w-thumb-clear', 'thumb'); bindPick('#w-main', '#w-main-prev', '#w-main-clear', 'main'); bindPick('#p-thumb', '#p-thumb-prev', '#p-thumb-clear', 'pthumb');
    $('#w-shots').addEventListener('change', function (e) { Array.prototype.forEach.call(e.target.files, function (f) { state.shots.push({ file: f, url: URL.createObjectURL(f), caption: '' }); }); e.target.value = ''; renderShots(); });
    $('#site-form').addEventListener('submit', saveSite); $('#site-reset').addEventListener('click', openSite);
    $('#work-form').addEventListener('submit', saveWork); $('#post-form').addEventListener('submit', savePost);
    $('#p-body').addEventListener('input', updatePreview);
    $('#p-date').addEventListener('change', autoPostId); $('#p-date').addEventListener('input', autoPostId);
    $('#p-id').addEventListener('input', function () { $('#p-id').dataset.touched = '1'; });
    $('#p-insert-link').addEventListener('click', openLinkDialog); $('#link-form').addEventListener('submit', submitLink);
    $('#link-cancel').addEventListener('click', function () { $('#link-dialog').close(); });
    $('#p-insert-img').addEventListener('click', function () { $('#p-body-img').click(); });
    $('#p-body-img').addEventListener('change', function (e) { if (e.target.files[0]) insertBodyImage(e.target.files[0]); e.target.value = ''; });
    $('#btn-copy-msg').addEventListener('click', function () { var i = $('#commit-msg'); (navigator.clipboard ? navigator.clipboard.writeText(i.value) : Promise.reject()).then(function () { toast('コピーしました'); }, function () { i.select(); document.execCommand('copy'); toast('コピーしました'); }); });
    $('#btn-clear-changes').addEventListener('click', function () { state.changes.clear(); state.log = []; renderChanges(); });
    window.addEventListener('beforeunload', function () { /* 保存済みのため確認不要 */ });

    if (!window.showDirectoryPicker) { gateMsg('このブラウザは対応していません。Chrome または Edge で開いてください。'); $('#btn-folder').disabled = $('#btn-folder-main').disabled = true; return; }
    (async function () {
      try {
        var db = await idb(), hd = await new Promise(function (res) { var r = db.transaction('kv').objectStore('kv').get('root'); r.onsuccess = function () { res(r.result); }; r.onerror = function () { res(null); }; });
        if (!hd) return;
        if (await hasPerm(hd, false)) { await connect(hd); return; }
        var rb = $('#btn-reconnect'); rb.hidden = false; rb.textContent = '前回のフォルダ「' + hd.name + '」に再接続';
        rb.addEventListener('click', async function () { if (await hasPerm(hd, true)) await connect(hd); else gateMsg('フォルダへのアクセスが許可されませんでした。'); });
      } catch (e) { /* 記憶されたフォルダなし */ }
    })();
  }
  init();
})();
