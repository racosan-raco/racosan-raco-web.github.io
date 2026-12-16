# DIGITAL PLAYGROUND

個人クリエイター向けポートフォリオサイト。ゲーム／Webアプリ／実験作品／制作記録を紹介します。
HTML / CSS / Vanilla JavaScript のみ。ビルド不要・サーバー不要・無料で **GitHub Pages** に公開できます。

> **現在入っている作品・記事は「サンプル」です。** `SAMPLE` バッジ付きで表示され、実在の作品ではありません。
> 自分の作品を追加したら、サンプルのデータとファイルは削除してください（→ [サンプルの削除](#サンプルを消す)）。

---

## 1. ローカルでの起動方法

作品データ（JSON）を `fetch` で読み込むため、`index.html` をダブルクリック（`file://`）で開くと作品が表示されません。**簡易サーバー経由**で開いてください。

**方法A：VS Code「Live Server」（おすすめ）**
1. VS Code でこのフォルダを開く
2. 拡張機能「Live Server」をインストール
3. `index.html` を右クリック → **Open with Live Server**

**方法B：Python がある場合**
```bash
cd digital-playground
python3 -m http.server 8000
# → http://localhost:8000/ を開く
```

## 2. 最初に設定すること（リンク・ABOUT・CONTACT）

管理画面（次の章）の **SITE タブ** で編集します。ファイルを直接触る必要はありません。

- **リンク**: メールアドレス・GitHub・X のURL。空のものは自動で非表示（CONTACT では「準備中」）になるので、リンク切れにはなりません。
- **ABOUT**: 自己紹介、制作活動の目的、**使用技術**、制作方針。使用技術・制作方針は空にすると、その項目ごとページから消えます。
- **HOME の ABOUT 欄**: トップページのメッセージと補足文。
- **CONTACT**: ページ上部の説明文と注意書き。

最初に入っている文章・使用技術（Java / React / Spring Boot など）は**ひな形**です。**実際に使った技術だけ**を残し、ご自身の言葉に書き換えてください。保存先は `data/site.json` です。

## 3. 管理画面で作品・記事を登録・編集・削除する（おすすめ）

JSON や HTML を手で編集せず、**フォームの入力だけ**で運用できます。

### 初回のみ
1. 上の「ローカルでの起動方法」でサイトを開く（Live Server など）。
2. ブラウザ（**Chrome / Edge**）で `http://localhost:xxxx/admin/` を開く。
3. 「サイトのフォルダを選ぶ」で、`index.html` と `data` フォルダがある **このサイトのフォルダ**を選び、書き込みを許可する。
   - 2回目以降は「前回のフォルダに再接続」を押すだけです。

### 作品を追加・編集・削除
- **WORKS** タブ → 「＋ 作品を登録」。必須項目（赤紫のラベル）を入力し、画像を選んで「保存する」。
  - **カテゴリ**（GAMES / APPLICATIONS / EXPERIMENTS）と**ジャンル**はここで選びます。公開サイトの **PRODUCTS** ページで、この分類どおりに絞り込み表示されます。
  - **使用技術**はチェックボタンで選びます。一覧にない技術は「＋ 追加」で足せます（追加した技術は次回から一覧に並びます）。
  - **YouTube動画URL** を貼ると、詳細ページに動画が埋め込まれます（クリックで再生。`youtu.be/…` や `youtube.com/watch?v=…` に対応）。
  - 作品ID・JSON・詳細ページ（`works/作品ID.html`）・画像は**自動で作成**されます。
  - 画像はどんなサイズでも選べます（16:9に切り抜き、WebPに自動変換・圧縮して保存）。
  - 空欄にした項目（制作目的・スクリーンショットなど）は、詳細ページで自動的に非表示になります。
- 一覧の「編集」「削除」で修正・削除。削除すると詳細ページと、他で使われていない画像も一緒に消えます。
- 最初に入っているサンプル作品・サンプル記事も、一覧の「削除」で消せます。

### 記事（BLOG）を追加・編集・削除
- **BLOG** タブ → 「＋ 記事を登録」。本文は簡単な記法（`## 見出し`、`- 箇条書き` など。フォーム内に書き方あり）で書けます。
  - **記事ID**は投稿日から自動入力されます（例: `20261215`。同じ日に複数書くと `20261215-2`）。
  - **リンク**: 「🔗 リンクを挿入…」ボタン、または本文に `[文字](URL)` / `<a href="URL">文字</a>` / URLだけ、のどれでも書けます（`http://` `https://` のみ有効。外部リンクは新しいタブで開きます）。
  - **画像**は「🖼 画像を挿入…」から。
- 記事ページ（`blog/記事ID.html`）・`posts.json` は自動で作成されます。カテゴリ欄はありません。

### 保存したら：GitHub Desktop でコミット
保存すると、画面の下に **「GitHub にコミットするファイル」** の一覧（NEW=追加 / EDIT=変更 / DELETE=削除）と、**コミットメッセージ案**が出ます。
1. **GitHub Desktop** を開く（左上のリポジトリがこのサイトのものか確認）
2. 左の **Changes** に同じファイルが並ぶ → すべてチェックされていることを確認
3. **Summary** にメッセージ案を貼り付け → **Commit to main**
4. **Push origin** → 1〜2分後に公開サイトへ反映

> 管理画面の変更は、お使いのパソコンのフォルダにだけ書き込まれます。Push するまで公開サイトには影響しません。
> 間違えて保存しても、GitHub Desktop の Changes 画面で個別に取り消せます（元のファイルはGitに残っています）。
> `admin/` フォルダも公開されますが、フォルダを選ぶ許可がなければ何も操作できません。不要なら `admin/` を公開しない運用も可能です。

## 3'. （上級者向け）JSONを直接編集して作品を追加する
管理画面を使わずに手で編集する場合の方法です。

### ① `data/works.json` に1件追加
```json
{
  "id": "my-game",
  "title": "MY GAME",
  "titleJa": "マイゲーム",
  "category": "games",
  "genre": "puzzle",
  "description": "一覧カードに出る短い説明。",
  "thumbnail": "assets/images/games/my-game.jpg",
  "status": "published",
  "technologies": ["JavaScript", "HTML", "CSS"],
  "createdAt": "2026-12-20",
  "playUrl": "https://example.com/my-game/",
  "githubUrl": "https://github.com/あなたのID/my-game",
  "detailUrl": "works/my-game.html",
  "featured": true
}
```

| キー | 説明 |
|---|---|
| `id` | 半角英数とハイフン。詳細ページのファイル名と揃える |
| `category` | `games` / `applications` / `experiments`（PRODUCTSページのカテゴリ絞り込み） |
| `genre` | games: `education` `simulation` `puzzle` `programming` `other`<br>applications: `learning` `qualification` `photo-travel` `devtool` `other`<br>experiments: `3d` `ai` `ui` `minigame` `programming` `other` |
| `status` | `published`（公開中）/ `wip`（制作中）/ `prototype`（試作品） |
| `createdAt` | `YYYY-MM-DD`。新着順の並べ替えに使用 |
| `featured` | `true` で HOME の FEATURED WORKS に表示（最大3件） |
| `playUrl` / `githubUrl` | 空文字 `""` なら、そのボタンは非表示 |

**詳細ページ用の任意項目**（書かない項目はページ上で自動的に非表示）

| キー | 内容 |
|---|---|
| `overview` | 作品概要（未指定なら `description`） |
| `purpose` | 制作目的 |
| `features` | 主な機能（文字列の配列） |
| `screenshots` | `["assets/images/games/a-1.png", {"src": "...", "caption": "説明"}]` |
| `highlights` | 制作上の工夫（配列） |
| `roadmap` | 今後の改善予定（配列） |
| `youtubeUrl` | YouTube動画のURL（詳細ページに埋め込み表示） |
| `mainImage` | 詳細ページ専用のメイン画像（未指定なら `thumbnail`） |
| `sample` | `true` で SAMPLE バッジを表示。**実作品では削除** |

> ジャンルの表示名や種類を変えたい場合は `js/works.js` 先頭の `CONFIG` を編集します。

### ② 詳細ページをコピー
`works/_template.html` を `works/my-game.html` としてコピーし、`{{CATEGORY}}` と `{{WORK_ID}}` の2か所を書き換えます。
```html
<body data-page="work" data-category="games" data-work-id="my-game" data-root="../">
```
`data-work-id` は `works.json` の `id` と同じにします。中身はJSONから自動生成されます。

### ③ 画像を置く
`assets/images/games/my-game.jpg`（1200×675）を配置。完了です。一覧・HOME・詳細ページに自動反映されます。

## 4. （上級者向け）ブログ記事を手で追加する
1. `blog/_template.html` を `blog/記事ID.html` にコピーし、`{{TITLE}}` などの `{{...}}` 部分を書き換え
2. `data/posts.json` に追記
```json
{ "id": "20261220", "title": "記事タイトル", "date": "2026-12-20",
  "thumbnail": "assets/images/blog/20261220.jpg", "summary": "概要", "url": "blog/20261220.html" }
```

## 5. 画像の差し替え方法
管理画面の「編集」で画像を選び直して保存するのが簡単です（サイズ変換も自動）。手動で差し替える場合は次のとおりです。

**同じファイル名で上書き**するか、JSON の `thumbnail` のパスを変更します。サイズ・配置先の一覧は
[`assets/images/IMAGE_SPEC.md`](assets/images/IMAGE_SPEC.md) を参照してください。
画像がない／パスが間違っている場合は「NO IMAGE」のプレースホルダーが表示され、レイアウトは崩れません。

HOME のメインビジュアルは `assets/images/hero/hero-main.webp`（1920×1080）と `hero-main-sm.webp`（960×540）を差し替えます。

## 6. GitHub Pages での公開手順
1. GitHub で新しいリポジトリを作成（例：`digital-playground`、**Public**）
2. このフォルダの中身をすべてリポジトリのルートに配置して push
   ```bash
   git init
   git add .
   git commit -m "first commit"
   git branch -M main
   git remote add origin https://github.com/あなたのID/digital-playground.git
   git push -u origin main
   ```
3. リポジトリの **Settings → Pages** を開く
4. **Source: Deploy from a branch** / **Branch: `main`** / **Folder: `/ (root)`** を選んで Save
5. 1〜数分後、`https://あなたのID.github.io/digital-playground/` で公開されます

- すべて相対パスなので、`https://〜.github.io/リポジトリ名/` のようなサブディレクトリ配信でもそのまま動きます。
- `.nojekyll` を同梱しています（`_template.html` のようなアンダースコア始まりのファイルを GitHub Pages が除外しないため。**消さないでください**）。
- 公開前チェック：APIキー・パスワード・住所・電話番号を入れていないこと／画像や音楽の権利を確認したこと。

## 7. ディレクトリ構成
```
digital-playground/
├── index.html                 HOME
├── pages/                     products / blog / about / contact
├── works/                     作品詳細（_template.html をコピーして追加）
├── blog/                      ブログ記事（_template.html をコピーして追加）
├── admin/                     管理画面（フォームで作品・記事を管理）
├── css/   variables(色・余白) / common / home / gallery / detail
├── js/    main(共通) / navigation(ヘッダー・フッター) / works(作品) / blog(記事) / site(ABOUT・CONTACT)
├── data/  works.json / posts.json / site.json
└── assets/ images/(hero, games, applications, experiments, blog) / icons/
```
- 色は `css/variables.css` の CSS 変数だけで一元管理。
- ヘッダー／フッターは `js/navigation.js` が全ページに共通描画します（メニュー項目の変更は `NAV` 配列のみ）。

## 8. 設計書からの追加・補足事項
- **GAMES / APPLICATIONS / EXPERIMENTS の3ページを `PRODUCTS` に統合**（ご要望による変更）。作品の登録時カテゴリで分類し、PRODUCTSページでカテゴリ→ジャンルの順に絞り込めます。HOMEからは `pages/products.html?category=games` のようにカテゴリ別へ直リンクしています。
- **ブログのカテゴリ欄を廃止**（ご要望による変更）。記事IDは投稿日（`YYYYMMDD`）。
- `data/site.json` と `js/site.js` を追加（ABOUT・CONTACT・リンクを管理画面から編集するため）。
- `admin/`（管理画面）を追加。ローカルのフォルダへ書き込むだけで、サーバー・外部サービス・APIは使いません（設計書の制約内）。
- `data/posts.json`・`js/blog.js`・`blog/` を追加（ブログ一覧とHOMEの制作記録をJSON管理にするため。記事本文は設計書どおり静的HTML）。
- `works.json` に任意項目（`overview` `purpose` `features` `screenshots` `highlights` `roadmap` `mainImage` `sample`）を追加。基本形式は設計書のままです。
- 設計書のサンプル作品 `world-history-quiz` は「サンプル」として `SAMPLE` バッジ付きで収録。実在する作品としては扱っていません。
- 一覧のキーワード検索・タグ・並べ替えは設計書どおり初期版では未実装（新着順固定）。

## 動作確認済み
Chrome で PC(1440px)／スマホ(390px) の全ページを確認。コンソールエラーなし、リンク・画像切れなし、横スクロールなし、
サブディレクトリ配信での動作、ジャンル絞り込み、ハンバーガーメニュー、画像欠損時のフォールバックを確認済みです。
「視差効果を減らす」設定（`prefers-reduced-motion`）に対応しています。
