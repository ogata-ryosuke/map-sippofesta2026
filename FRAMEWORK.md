# Event Map Framework（会場マップFW）

犬・ペット系イベント等の「非公式 会場マップ ペラ1」を、**イベントごとにデータと会場SVGを差し替えるだけ**で量産するための枠組み。
Cloudflare（Workers + Static Assets）で push-to-deploy、ビルド工程なしの単一公開ディレクトリ構成。

## 設計：エンジン / イベント設定 の分離

| レイヤー | ファイル | 役割 | 差し替え |
| --- | --- | --- | --- |
| エンジン（共通ロジック） | `public/engine.js` | パン/ズーム/ピンチ・キーボード追従・スクロール折りたたみ・検索・リスト描画・お気に入り（★パルス）・ハイライト・共有・GA4 `track()`・凡例描画 | 触らない |
| エンジン（共通スタイル） | `public/engine.css` | レイアウト・ブース/施設スタイル・アニメーション・空きブース表現 | 触らない |
| イベント設定（データ） | `public/event.config.js` | `window.EVENT = { storageKey, categories, stores, facilities, boothSpecs }` | 毎回ここ |
| 会場マップ＋凡例 | `public/index.html` 内の `<svg id="venueSvg">` | AI生成の会場SVG。`#boothsLayer` 等の空レイヤー＋凡例 `<g id="legendBadge">` を持つ | 毎回 |
| メタ/OGP/GA/作者/共有 | `public/index.html` の `<head>` と本文＋ `ogp.png` / favicon | タイトル・description・OGP・GA4・作者/共有リンク・出典/確認日。**静的HTMLに必要**（クローラはJS実行しない） | 毎回 |
| デプロイ設定 | `wrangler.toml` / `_headers` / `.node-version` | Cloudflare配信・セキュリティヘッダ・Node固定 | ほぼ固定 |

### イベントごとに触るのは実質2つ
1. **`event.config.js`**（データ：店舗・カテゴリ・施設・ブース座標・storageKey）
2. **`index.html`**（`<head>` のメタ/OGP/GA4/タイトル ＋ 会場 `<svg>`＋凡例 ＋ 本文の作者/共有リンク・出典/確認日）
   - あわせて `ogp.png` / favicon / `wrangler.toml` の `name` / canonical URL を差し替え。

> メタ（OGP/GA/タイトル）・凡例・作者/共有リンクが `index.html` 側にあるのは、**SNSクローラがJSを実行しない**ため静的HTMLに置く必要があるから。データ（店舗など）だけを `event.config.js` に集約している。

## `event.config.js` のスキーマ

```js
// IIFE 内でヘルパー定義 → window.EVENT に公開（engine.js が読む）
window.EVENT = {
  storageKey: 'sippo_festa_2026_fav_v2',          // お気に入りの localStorage キー（イベントごとに固有に）
  // カテゴリ定義（チップ・リストの色/ラベル）
  categories: {
    food:    { label: '🦴 フード・おやつ', badge: 'bg-amber-100 text-amber-800' },
    goods:   { label: '👕 ウェアー・グッズ', badge: 'bg-violet-100 text-violet-800' },
    care:    { label: '✨ ケア・マッサージ', badge: 'bg-sky-100 text-sky-800' },
    service: { label: '🐾 体験・その他',   badge: 'bg-stone-100 text-stone-700' },
  },
  // 番号 → 店舗。vacant:true は空きブース（リスト非表示・地図で減光）
  stores: {
    3:  { name: 'EZOG', category: 'goods', note: '最下部並び（3番）' },
    1:  { name: '空きブース', category: 'vacant', note: '（出店なし）', vacant: true },
    // …全ブース
  },
  // マップ上の特設エリア・施設（クリック可能）
  facilities: {
    'extreme-champ': { id:'extreme-champ', title:'…', category:'イベント', note:'…', cx:410, cy:300 },
  },
  // ブース矩形の座標（番号 → {x,y,w,h,fill,stroke,angle}）
  // IIFE内の registerLine() ヘルパーで列ごとに生成（booths-from-list プロンプト参照）
  boothSpecs: { /* 1..N */ },
};
```

凡例・meta・作者/共有リンクは `index.html`（`<head>` と `<svg>` 内 `#legendBadge`、フッター）にある。

## 既知の設計メモ / 今後の改善余地
- **会場SVGとboothSpecsの二重管理**：現状は base SVG（地形）＋ `boothSpecs`（座標）が別。
  将来は AI生成SVG のブース矩形に `data-booth="番号"` を持たせ、エンジンが `getBBox()` で座標取得する方式に寄せると一本化できる（RUNBOOK の「発展」参照）。
- **OGP/メタは静的必須**：JSで動的に差し込んでもSNSクローラは読まないため、`index.html` に直書き。
- **buildなし**：Tailwindは CDN、JSはプレーン。Cloudflare Pages/Workers のGit連携でそのまま配信。

詳細な作成手順は [RUNBOOK.md](./RUNBOOK.md)、AI生成の定型文は [prompts/](./prompts/) を参照。
