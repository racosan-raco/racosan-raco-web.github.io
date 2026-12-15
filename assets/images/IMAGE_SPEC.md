# 画像配置仕様（差し替え用）

画像は **同じファイル名で上書き** するだけで差し替えできます。形式は WebP / PNG / JPG が使えます。
画像が見つからない場合は `assets/images/placeholder.svg`（NO IMAGE）が自動表示され、レイアウトは崩れません。

| 用途 | 配置先 | 推奨サイズ（比率） | 備考 |
|---|---|---|---|
| メインビジュアル（HOME） | `hero/hero-main.webp` / `hero/hero-main-sm.webp` | 1920×1080 / 960×540（16:9） | 左側に文字が乗るため、左半分は暗め・シンプルだと読みやすい。現在のものはこのサイト用に生成したオリジナル画像 |
| ゲームのサムネイル | `games/作品ID.jpg` | 1200×675（16:9） | `works.json` の `thumbnail` で指定。詳細ページのメイン画像にも使用 |
| アプリのサムネイル | `applications/作品ID.jpg` | 1200×675（16:9） | 同上 |
| 実験作品のサムネイル | `experiments/作品ID.jpg` | 1200×675（16:9） | 同上 |
| ブログのサムネイル | `blog/記事ID.jpg` | 1200×675（16:9） | `posts.json` の `thumbnail` で指定 |
| 詳細ページ専用のメイン画像（任意） | 任意 | 1920×1080（16:9） | `works.json` の `mainImage` に指定（未指定なら thumbnail を使用） |
| スクリーンショット（任意） | `games/作品ID-1.png` など | 1200×675 以上（16:9 推奨） | `works.json` の `screenshots` に配列で指定 |
| ファビコン | `../icons/favicon.svg` | 正方形SVG | |

## 現在入っている素材
- `hero/hero-main*.webp` … HOME用のオリジナル生成イラスト（夜の山と月）
- `games/world-history.jpg` … サンプル作品用の仮画像（地球儀）。**実作品の画像に置き換えてください**
- `blog/sample-post.jpg` … サンプル記事用の仮画像
- `applications/placeholder-applications.webp` / `experiments/placeholder-experiments.webp` … 作品追加時に仮のサムネイルとして使えるプレースホルダー

## 注意
- 他人が作った画像・音楽・フォントは、公開前に利用規約・著作権を確認してください。
- 1枚あたり 300KB 以下を目安に圧縮すると、表示が軽くなります（WebP 推奨）。
