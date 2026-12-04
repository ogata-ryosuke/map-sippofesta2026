# RUNBOOK：新しいイベントの会場マップを作る手順

このリポジトリ（`map-sippofesta2026`）を**テンプレート**として、別イベントのマップを量産する手順。
設計は [FRAMEWORK.md](./FRAMEWORK.md)、AI定型文は [prompts/](./prompts/)。

---

## 入力情報（新イベントで事前に集めるもの）

まずこれらを揃える。◎=必須 / ○=推奨 / 任意=無くても可。

| # | 入力 | 要否 | 反映先（ファイル・キー） | 備考 |
|---|---|---|---|---|
| 1 | **会場レイアウト図**（PDF/画像） | ◎ | `index.html` の `<svg>`（Gemini生成）＋ `event.config.js` の `boothSpecs`/`facilities` | 地形・区画・出入口・施設・ブース配置の基準 |
| 2 | **出店社一覧**（店名＋ブースNo.） | ◎ | `event.config.js` `stores`（＋空き番号 `vacant`） | URL or コピペ。ブース総数Nもここから自動導出 |
| 3 | **イベント名・表記** | ◎ | `ui.mapTitle` / `ui.searchPrefix`、`index.html` title/meta/OGP | 例「Sippo Festa. 2026」 |
| 4 | **会場名・開催日** | ◎ | `index.html`（title/免責）。SVGの出入口名と一致確認 | 会場名↔門名の整合は公開前チェック |
| 5 | **公開URL（独自ドメイン）** | ◎ | `index.html` canonical/OGP、`wrangler.toml` `[[routes]]` | 同一Cloudflareアカウントのゾーン推奨 |
| 6 | **GA4 測定ID**（G-XXXX） | ◎ | `index.html` gtag（`gtag/js?id=` と `config` の2箇所） | 計測 |
| 7 | **作者情報**（IG投稿URL/アカウント） | ◎ | `index.html` ヘッダー `work_by` / フッター `#shareLink` / 免責 | 共有ボタンの飛び先 |
| 8 | **非公式/公認の別** | ◎ | `index.html` 全体（非公式表記） | 非公式なら明記必須 |
| 9 | ロゴ画像（透過PNG） | ○ | favicon一式（[scripts/gen-ogp.md](./scripts/gen-ogp.md)） | 無ければ汎用 |
| 10 | カテゴリ分類方針 | ○ | `event.config.js` `categories` ＋ 各storeの`category` | food/goods/care/service |
| 11 | 出典・確認日 | ○ | `index.html` フッター免責 | 「出典: ○○／確認日: YYYY-MM-DD」 |
| 12 | 凡例に必要な特別マーク | 任意 | `event.config.js` `legend` | 水飲み場・待機所等。無ければ `[]` |
| 13 | 特設エリア/施設 | 任意 | `event.config.js` `facilities` ＋ SVGの `data-facility` | ステージ・イベントエリア等 |
| 14 | キッチンカー/フードエリア | 任意 | `event.config.js` `foodTrucks`（無ければ `null`） | 本数・開始座標・間隔・角度 |
| 15 | テーマ色 | 任意 | `engine.css` `:root` or `index.html` inline `<style>` | 省略可 |

> 最低限 **1・2・3・5・6・7（＋4・8は表記の正確性のため必須級）** があれば公開できる。

---

## 0. 新リポジトリを用意
```bash
# このリポジトリをテンプレとしてコピー（.git は持ち込まない）
rsync -a --exclude='.git' --exclude='node_modules' map-sippofesta2026/ map-<event>/
cd map-<event> && git init && git add -A && git commit -m "chore: scaffold from event-map framework"
```

### 差し替えるファイル（イベント固有）／そのまま使うファイル（共通）
| 差し替える（イベント固有） | そのまま（共通エンジン/基盤） |
| --- | --- |
| `public/index.html`（メタ/OGP/GA＋会場SVG＋凡例コンテナ） | `public/engine.js` / `public/engine.css` |
| `public/event.config.js`（店舗/カテゴリ/施設/boothSpecs/ui/legend/foodTrucks） | `scripts/verify.mjs`（回帰テスト） |
| `public/ogp.png` / `public/favicon*` | `wrangler.toml` 構造・`_headers`・`.node-version`・`package.json` |
| `misc/`（元会場図）・`SHARE_LINKS.md`（UTMのsource/campaign） | `FRAMEWORK.md` / `prompts/` / `scripts/gen-ogp.md` |
| `wrangler.toml` の `name`／独自ドメイン | — |

> まず `public/event.config.js` の中身を新イベントのデータに、`public/index.html` の `EVENT-SPECIFIC` ブロックと `<svg>` を差し替える、の2つが主作業。

## 1. 会場図（公式マップ）を入手
- 公式が出す会場レイアウト（PDF/画像）を `misc/` に保存（解析用・消さない）。
- 出店社一覧（店名＋ブースNo.）のURL/ページも確保。

## 2. 会場SVGをAIで生成
- [prompts/svg-from-map.md](./prompts/svg-from-map.md) に会場図を渡してSVGを生成。
- 要件：viewBox固定、地形/区画/出入口/施設を再現、`#boothsLayer`/`#foodTrucksLayer`/`#highlightLayer` の空 `<g>` を残す、外周の黒枠 `<rect>`、`<g id="mapViewport">` でパン/ズーム対象をまとめる。
- 生成SVGを `index.html` の `<svg id="venueSvg">…</svg>` に差し込む。

## 3. 出店社リストをデータ化
- [prompts/booths-from-list.md](./prompts/booths-from-list.md) に一覧を渡し、`番号 → {name, category, note}` を生成。
- **過不足の調整**：全ブース番号 1..N のうち一覧に無い番号は `vacant:true`（空きブース）にする。
- 結果を `event.config.js` の `stores` に反映。

## 4. ブース座標（boothSpecs）を作る
- 会場SVGのブース配置に合わせて `registerLine(ids, startX, startY, stepX, stepY, w, h, fill, stroke, angle)` で列ごとに座標を定義 → `boothSpecs` を生成。
- （発展）SVGのブース矩形に `data-booth` を持たせ、エンジンの `getBBox()` で自動取得する方式に切り替えると手打ち不要。

## 5. カテゴリ・凡例・UI文言・施設（すべて event.config.js）
- `categories` を商材に合わせて調整（food/goods/care/service など）。
- `storageKey` をイベント固有の値に（お気に入りが他イベントと混ざらないよう）。
- `ui.mapTitle` / `ui.searchPlaceholder` を差し替え（マップ見出し・検索の例文）。
- `legend` を会場の記号に合わせて（`{symbol:'heart'|'drop'|'dot', color, labelColor, label}`）。不要なら `[]`。
  - `index.html` 側は空コンテナ `<g id="legendBadge">` のみ（中身は engine が描画）。
- 特設エリアがあれば `facilities` に `{id,title,category,note,cx,cy}`（SVG側に `data-facility="id"` のノード）。

## 6. ブランド / メタ / 計測を設定（すべて index.html）
OGP/GA/タイトルは静的HTML必須のため **`index.html`** 側で設定：
- `<head>`：タイトル・description・canonical・OGP(`og:*`/`twitter:*`)・`og:image` URL
- GA4 測定ID（`gtag/js?id=` と `gtag('config', …)` の2箇所）
- 本文：作者リンク（ヘッダー `work_by`）・共有ボタン（フッター `#shareLink`）の飛び先・出典/確認日（フッター免責）
- `wrangler.toml` の `name`、独自ドメイン `[[routes]]`
- テーマ色は `engine.css` の `:root` 変数、または `index.html` にインライン `<style>` で上書き

## 7. OGP画像を生成
- [scripts/gen-ogp.md](./scripts/gen-ogp.md) の手順で 1200×630 の `ogp.png` を作成（地図サムネ＋タイトル＋URL＋作者）。

## 8. favicon を差し替え
- ロゴ画像から `favicon.ico`/`favicon-16/32/192`/`apple-touch-icon.png` を生成（ImageMagick）。手順は gen-ogp と同じ要領。

## 9. ローカル & ブラウザ回帰テスト
```bash
npm run dev      # http://localhost:3000 で目視
npm run verify   # ブラウザ回帰テスト（ヘッドレスChrome・17項目・PASSで exit 0）
```
`npm run verify`（[scripts/verify.mjs](./scripts/verify.mjs)）は、EVENTロード／リスト件数／ブース・空き／フードトラック／凡例／見出し／検索／カテゴリ／お気に入りパルス／選択カード／ピンチズーム／スクロール折りたたみ→展開／GAイベント／コンソールエラーを自動検証。**変更の前後で実行してデグレを検知**する。

目視でも確認：
- リスト件数＝出店数（空き除外）、カテゴリ絞り込み、検索、★お気に入り（地図でパルス）
- スマホ：ピンチズーム、キーボードで入力欄がせり上がる、Enter/検索でキーボードが閉じる
- スクロールでマップ折りたたみ → 店舗タップで元サイズ
- 共有ボタン → 投稿URL
- `?utm_source=test` でGA4リアルタイムに出る
- headless検証の型は過去コミット（例：`feat: add GA4 events…`）の手法を流用。

## 10. デプロイ & 拡散
- Cloudflare：Workers & Pages → Create → From Git repository → Connect GitHub → 本リポジトリ。
  - Build command: 空 / Deploy: `npx wrangler deploy` / Root: `/`。
  - `wrangler.toml` の `[assets] directory = "./public"` を使用。
- 独自ドメイン：`[[routes]] custom_domain = true`（同一アカウントのゾーンならDNS自動）。
- GA4：測定IDで計測開始。UTMリンクは [SHARE_LINKS.md](./SHARE_LINKS.md) を複製して `source`/`campaign` を更新。
- 拡散：出店者タグ付け投稿（テンプレは過去セッション参照）・OGPカード（X/LINE）・会場QR。

---

## チェックリスト（公開前）
- [ ] 非公式表記（タイトル・ヘッダー・フッター免責）
- [ ] 出典・確認日を更新
- [ ] 会場名・開催日が正しい（地図の出入口名と一致）
- [ ] GA4 IDが新イベントのもの
- [ ] OGP画像・favicon・独自ドメイン・wrangler name を差し替え
- [ ] 空きブースの除外・件数表示が正しい
- [ ] 実機（iOS/Android）でピンチ・キーボード・共有を確認
