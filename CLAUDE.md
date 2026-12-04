# CLAUDE.md — event-map framework

このリポジトリは **犬・ペット系イベントの「非公式 会場マップ（ペラ1）」を量産する FW** のテンプレート。
Tailwind(CDN)＋プレーンJSの**ビルドなし静的サイト**で、Cloudflare(Workers+Static Assets)に push-to-deploy する。

## 新しいイベントのマップを作るとき（最重要）
1. まず **[RUNBOOK.md](./RUNBOOK.md) の「運用の流れ（自分 vs AI・一貫実行）」と「起動時チェックリスト」** を読む。
2. **起動時チェックリストの不足入力を `AskUserQuestion` で一括質問**（公開ドメイン名・GA4測定ID・会場SVGの渡し方・季節・出店店舗一覧・イベントHP URL・共有リンク・デプロイ方針 等）。
3. 回答が揃ったら、**途中で止まらず最後まで一貫実行**（数時間かかってよい）：
   HP読取 → `stores`/`facilities`/`legend`/`foodTrucks` を `public/event.config.js` に → 会場SVGを `public/index.html` に統合 → メタ/OGP/GA4/canonical/ドメイン反映 → OGP画像＋季節の肉球favicon生成 → **`npm run verify`（17項目の回帰テスト）** → コミット。
4. 設計は [FRAMEWORK.md](./FRAMEWORK.md)、AI定型文は [prompts/](./prompts/)（SVG生成の決定版レシピ＝`prompts/svg-from-map.md`）。

## ファイルの役割（どこを触るか）
- **イベントごとに差し替える**：`public/event.config.js`（店舗/カテゴリ/施設/boothSpecs/ui/legend/foodTrucks）、`public/index.html`（`EVENT-SPECIFIC` メタ/OGP/GA4 ＋ 会場 `<svg>` ＋ 凡例コンテナ）、`public/ogp.png`・`public/favicon*`、`wrangler.toml` の `name`・独自ドメイン。
- **共通（原則触らない）**：`public/engine.js`（ロジック）、`public/engine.css`（スタイル）、`scripts/verify.mjs`（回帰テスト）。バグ修正以外で変更しない。
- データは `window.EVENT`（event.config.js）に集約。engine はイベント固有値を持たない。

## 既定（毎回決めない・流用する）
- **非公式が既定**（タイトル・ヘッダーバッジ・フッター免責の非公式表記は維持）。
- **作者は常に `@rsk_jp`**（ヘッダー `work_by`／フッター共有／免責）。共有リンクは新告知投稿があれば差し替え。
- **マップ/アプリの配色は今回を流用**。OGP・宣伝画像だけHPの雰囲気で作る。
- **施設名のマップ表示は、元の会場図に記載があるものだけ**。施設は店舗と同じく一覧・検索・カテゴリ(`area`)対象。

## コマンド
```bash
npm run dev      # http://localhost:3000 で目視
npm run verify   # ブラウザ回帰テスト（ヘッドレスChrome・17項目・PASSで exit 0）
```
**変更をコミットする前に必ず `npm run verify` を通す**（デグレ検知）。Node は 24.14.1（`.node-version`）。

## 人の手作業（AIでは完結しない3つ）
① GeminiでSVG生成（または会場図画像をAIに渡す）② GA4プロパティ作成・測定ID取得 ③ Cloudflare接続・独自ドメイン。
GA4 IDが未取得なら**プレースホルダで進め、最後に差し込む**（ビルドは止めない）。
