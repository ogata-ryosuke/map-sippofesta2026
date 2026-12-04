# Event Map Framework（会場マップFW）

犬・ペット系イベント等の「非公式 会場マップ ペラ1」を、**イベントごとにデータと会場SVGを差し替えるだけ**で量産するための枠組み。
Cloudflare（Workers + Static Assets）で push-to-deploy、ビルド工程なしの単一公開ディレクトリ構成。

## 設計：エンジン / イベント設定 の分離

| レイヤー | ファイル | 役割 | 差し替え |
| --- | --- | --- | --- |
| エンジン（共通ロジック） | `public/engine.js` | パン/ズーム/ピンチ・キーボード追従・スクロール折りたたみ・検索・リスト描画・お気に入り（★パルス）・ハイライト・共有・GA4 `track()`・凡例描画 | 触らない |
| エンジン（共通スタイル） | `public/engine.css` | レイアウト・ブース/施設スタイル・アニメーション・空きブース表現 | 触らない |
| イベント設定（データ＋固有文言） | `public/event.config.js` | `window.EVENT = { storageKey, categories, stores, facilities, boothSpecs, ui, legend }`。**しっぽフェスタ固有の動的文言（マップ見出し・検索例・凡例ラベル）もここに退避** | 毎回ここ |
| 会場マップ | `public/index.html` 内の `<svg id="venueSvg">` | AI生成の会場SVG。`#boothsLayer`/`#foodTrucksLayer`/`#highlightLayer` の空レイヤー、外周黒枠、空の凡例コンテナ `#legendBadge`（中身は engine が `legend` から描画）を持つ。→ [prompts/svg-from-map.md](./prompts/svg-from-map.md) の **SVG契約** | 毎回 |
| メタ/OGP/GA/作者/共有 | `public/index.html` の `<head>`（`EVENT-SPECIFIC` マーカー）と本文＋ `ogp.png` / favicon | タイトル・description・OGP・GA4・作者/共有リンク・出典/確認日。**静的HTMLに必要**（クローラはJS実行しない） | 毎回 |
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
  // 動的UIの固有文言（engine が描画時に適用。ベタ書き禁止でここへ）
  ui: {
    mapTitle: 'Sippo Festa. 2026 会場 MAP',
    searchPlaceholder: '番号・店名・キーワードで検索（例: …）',
    searchPrefix: 'Sippo Festa',          // 店舗HPのGoogle検索に付ける接頭辞
  },
  // 凡例（symbol: 'heart' | 'drop' | 'dot'）。不要なら []
  legend: [ { symbol:'heart', color:'#F472B6', labelColor:'#BE185D', label:'ちょっと待っててルーム' } ],
  // キッチンカー列の配置（飲食エリア）。無い会場は null
  foodTrucks: { count: 15, startX: 198, startY: 774, stepX: 21, stepY: 8.4, angle: 22 },
};
```

- ブース総数 N は `engine.js` が `stores`/`boothSpecs` の最大番号から自動導出（ハードコードしない）。
- meta・OGP・GA4・作者/共有リンク・出典/確認日は、SNSクローラ対策で **`index.html` に静的**（`EVENT-SPECIFIC` マーカーで集約）。
- **施設・特設エリア（`facilities`）も店舗と同じ一覧要素**：検索・カテゴリ絞り込み・タップ対象。一覧カテゴリは `facilities[].cat`（無ければ `area`＝「🎪 会場エリア」）。マップ上の名称ラベルは**元の会場図に記載があるものだけ**。
- **回帰テスト**：`npm run verify`（[scripts/verify.mjs](./scripts/verify.mjs)）がヘッドレスChromeで17項目を検証。**イベント差し替え・engine変更の前後で必ず実行**してデグレを検知。

## 既知の設計メモ / 今後の改善余地
- **ブース描画は dual-mode（engine 対応済み）**：
  - `boothSpecs` に座標がある → そこから矩形生成（現行・しっぽフェスタ）。
  - `boothSpecs` が空 `{}` → AI生成SVGの `.booth-node[data-booth-id]` を使い、engine が状態クラス＋クリックを付与（座標は `getBBox`）。
  後者にすると**座標とIDがSVGで完結・二重管理なし**。→ [prompts/svg-from-map.md](./prompts/svg-from-map.md) の「data-booth 方式」。
  ※ data-booth 経路は現行の回帰テストでは通らないため、初回採用時に実データで検証すること。
- **OGP/メタは静的必須**：JSで動的に差し込んでもSNSクローラは読まないため、`index.html` に直書き。
- **buildなし**：Tailwindは CDN、JSはプレーン。Cloudflare Pages/Workers のGit連携でそのまま配信。

詳細な作成手順は [RUNBOOK.md](./RUNBOOK.md)、AI生成の定型文は [prompts/](./prompts/) を参照。
