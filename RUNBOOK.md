# RUNBOOK：新しいイベントの会場マップを作る手順

このリポジトリ（`map-sippofesta2026`）を**テンプレート**として、別イベントのマップを量産する手順。
設計は [FRAMEWORK.md](./FRAMEWORK.md)、AI定型文は [prompts/](./prompts/)。

---

## 運用の流れ（自分 vs AI・一貫実行）

新イベントは「**材料を一度に全部渡せば、AI（Claude）が検証込みで最後まで一気に仕上げる**」のが基本。
人の手作業は**3つだけ**（① GeminiでSVG生成 ② GA4測定ID取得 ③ Cloudflare接続・独自ドメイン）に閉じ込め、
それ以外（HP読取・データ化・config組立・SVG統合・メタ/OGP・OGP画像/favicon・回帰テスト・コミット）はAIが止めずに通す。**数時間かかってよい**。

### 止まらず走らせるコツ
- **AIは起動時に、途中で止まりうる入力を「質問形式でまとめて」取得してから一貫実行する**（下の「起動時チェックリスト」）。回答を得たら以降は最後まで止まらない。
- GA4 IDが未取得でも**プレースホルダで進め、最後に差し込む**（ブロックしない）。
- Cloudflare接続・独自ドメインは**最後にまとめて人が実施**（ビルドは止めない）。

### 起動時チェックリスト（AIが最初に `AskUserQuestion` 等でまとめて聞く）
途中停止の芽を**最初に全部**つぶす。AIは不足分を一括質問 → 回答後に通し実行する。
1. **イベントHP URL**（名称・会場・日程・カテゴリ方針・OGPの雰囲気の元）
2. **出店店舗一覧**（URL or 貼り付け）
3. **会場SVGの渡し方**（(a) Gemini生成SVGを貼る／(b) 会場図画像からAIが生成を試みる）
4. **公開ドメイン名**（`[フェス名][年号][季節]`、例 `sippofesta2026s`）
5. **季節**（肉球ロゴ色：春/夏/秋/冬）
6. **GA4 測定ID**（`G-…`／未取得なら「プレースホルダで進める」）
7. **共有リンク**（新IG告知投稿URL／「据え置き」）
8. **既定の流用確認**（非公式表記・作者 `@rsk_jp`・マップ配色をそのまま流用でよいか）
9. **デプロイ**（Cloudflare接続・独自ドメインは最後に人が実施、で良いか）

### 順番
1. **事前にそろえる**：イベントHP URL／会場マップ(PDF/画像)／出店店舗一覧(URL or コピペ)／公開ドメイン名 `[フェス名][年号][季節]`／季節。
2. **会場SVGをGeminiで生成**（[prompts/svg-from-map.md](./prompts/svg-from-map.md) のプロンプト＋会場図）→ SVGを受け取る。※会場図画像をClaudeに渡してレシピ通り生成を試みてもよい（ハンドオフ削減）。
3. **（できれば先に）GA4 測定ID取得**：ドメイン決定後、GA4でプロパティ/ウェブストリーム作成 → `G-…` を取得。
4. **新リポでClaudeに丸投げ（一貫実行）**：下の「初手メッセージ例」で全材料を渡す → AIが build→OGP→favicon→`npm run verify`→コミット まで連続実行。
5. **最後の外部手作業**：Cloudflare接続・独自ドメイン（下記10）／未投入ならGA4 ID差し込み／(任意)IG告知投稿で共有リンク差し替え。

### 初手メッセージ例（新リポの Claude に貼る）
```
この repo は event-map framework のテンプレです。RUNBOOK.md と FRAMEWORK.md に従い、
新イベント版を最後まで一貫して仕上げてください（数時間かかってOK）。
まず RUNBOOK の「起動時チェックリスト」の不足項目を【質問形式でまとめて】確認し、
回答が揃ったら以降は途中で止まらず最後まで進めてください。
- イベントHP: https://…           ← 名称・会場・日程・カテゴリ方針・OGPの雰囲気を読み取る
- 会場SVG: （Gemini生成SVGを貼る or ファイルパス／または会場図画像を添付）
- 出店店舗一覧: https://…（or 貼り付け）
- 公開ドメイン: https://[newdomain].variantcode.co.jp ／ 季節: 冬
- GA4測定ID: G-XXXX（未取得ならプレースホルダで進め、最後に差し込み指示する）
既定を流用：非公式・作者@rsk_jp・マップ配色。施設ラベルは元会場図に記載があるものだけ。
やること：HP読取→stores/facilities/legend/foodTrucks を event.config.js に、
SVGを index.html に統合、メタ/OGP/GA4/canonical/ドメイン/wrangler name を反映、
OGP画像＋季節の肉球favicon生成、各段階で npm run verify（17項目）を通し、コミットまで。
```

### 役割分担
| あなた（外部・手作業：3つだけ） | Claude（リポ内・一貫実行） |
| --- | --- |
| ① GeminiでSVG生成 ② GA4プロパティ作成・ID取得 ③ Cloudflare接続・独自ドメイン（＋ドメイン名/季節の決定、任意でIG投稿） | HP読取→名称/会場/カテゴリ／店舗データ化／config組立／SVG統合／meta・OGP・GA4反映／OGP画像＆肉球favicon生成／`npm run verify`／コミット・push |

---

## 入力情報（新イベントで事前に集めるもの）

**基本方針**：多くの情報は**イベント公式HPに載っている**ので、特殊なもの（会場マップ・出店店舗一覧）以外は
**イベントHPのURLを1つ渡せば、AIがHPから収集**する。足りない項目はAIが補足する。

### A. イベントHP URL（これ1つでまとめて収集）
HPから収集・不足はAIが補完：
- **イベント名・表記**（例「Sippo Festa. 2026」）→ `ui.mapTitle` / `ui.searchPrefix`、`index.html` title/meta/OGP
- **会場名・開催日** → `index.html`（title/免責）。SVGの出入口名と一致確認
- **カテゴリ分類方針**（food/goods/care/service/area 等）→ `event.config.js` `categories`
- **出典・確認日** → `index.html` フッター免責

### 配色の方針（重要）
- **マップ/アプリの配色**（`categories` のカテゴリ色・`engine.css` のUIテーマ）は、**今回の配色を次回もベースとして流用してよい**。HPから無理に取らなくてよい（統一感・可読性のため既定を踏襲）。
- **OGP画像・宣伝画像だけ**は、**イベントHPの雰囲気（配色・トーン）を元に作成**する（[scripts/gen-ogp.md](./scripts/gen-ogp.md)）。会場ごとの"らしさ"は販促ビジュアルで出す。

### B. 特殊データ（HPから機械抽出できない・別途用意）
- **会場レイアウト図**（PDF/画像）→ Geminiで `<svg>` 生成＋`boothSpecs`/`facilities`
- **出店店舗一覧**（店名＋ブースNo.）→ `event.config.js` `stores`（空き番号も）

### C. 制作者が決める／用意する（HPに無い）
- **公開URL（独自ドメイン）** → 都度指定。イベントは年・季節ごとに開催されるため、
  **`[フェス名][年号][季節]` 形式のサブドメイン**（例：`sippofesta2026w`＝2026冬）を `variantcode.co.jp` 配下に。
  → `index.html` canonical/OGP、`wrangler.toml` `name`・`[[routes]] custom_domain`。
- **GA4 測定ID**（G-XXXX）→ **ドメイン決定後に手動で**GA4のプロパティ/ウェブストリームを作成して取得 → `index.html` gtag（2箇所）。
- **ロゴ画像 → 都度生成**（透過PNG）→ favicon一式（[scripts/gen-ogp.md](./scripts/gen-ogp.md)）。生成方針は gen-ogp.md 参照。

### 共通の既定（毎回集めなくてよい・今回のものを流用）
- **非公式/公認：既定は「非公式」**。タイトル・ヘッダーバッジ・フッター免責の非公式表記はそのまま維持。公認を得た場合のみ表記を変更。
- **作者情報は常に `@rsk_jp`（今回と同じ）を流用**。ヘッダー `work_by` / フッター `#shareLink` / 免責。
  - 共有ボタン（`#shareLink`）の飛び先は、新イベントの**告知投稿があればその投稿URLに差し替え**、無ければ**据え置き可**。

### D. アイコン・マーク（凡例・施設・フードエリア）
- `legend`（凡例）/ `facilities`（施設・エリア）/ `foodTrucks`（キッチンカー）について、
  **会場図やHPにアイコンの記載があれば流用**。無ければ**施設の意味をAIが汲み取り、基本 emoji から**アイコンを決める。
- 施設・エリア（イベントエリア・フォトスタジオ等）は**店舗と同じく一覧に出てカテゴリ・検索の対象**になる（`facilities` に `category` キーを設定）。
- **マップ上の施設名ラベルは「元の会場図に記載があるものだけ」表示**（忠実再現）。記載が無ければアイコン/図形のみ（名称はタップのカード＆一覧で補完）。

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

## 4. ブース座標（2方式・engine は両対応）
- **方式A（boothSpecs）**：`registerLine(ids, startX, startY, stepX, stepY, w, h, fill, stroke, angle)` で列ごとに座標を定義 → `boothSpecs` を生成。
- **方式B（data-booth・推奨）**：`event.config.js` の `boothSpecs: {}`（空）にすると、engine は SVG内の `.booth-node[data-booth-id]` を使う（座標は `getBBox`）。SVGにブース矩形を直接出力すれば**手打ち不要・ID自己完結**。詳細は [prompts/svg-from-map.md](./prompts/svg-from-map.md)。
  - ※方式B経路は現行イベント（方式A）の回帰テストでは通らないため、初回採用時に実データで確認する。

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
