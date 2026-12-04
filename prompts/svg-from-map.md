# プロンプト：会場図 → 会場SVG生成（Gemini向け）

公式の会場レイアウト（PDF/画像）から、このFWのエンジンがそのまま使える **会場SVG** と **boothSpecs（ブース座標）** を生成させる。
SVGは「会場の再現」だけでなく、**エンジンが依存するID/クラス/レイヤー/枠（＝SVG契約）** を満たす必要がある。ここを守らないと動かない。

---

## エンジンが依存する SVG 契約（必須）

`engine.js` は以下を前提に動く。生成SVGは必ずこれらを含めること。

### ルート
```html
<svg id="venueSvg" viewBox="0 0 <W> <H>" preserveAspectRatio="xMidYMid meet" style="touch-action:none;" class="w-full h-full cursor-grab active:cursor-grabbing">
```
- `viewBox` は会場図の縦横比で決める（例 `0 0 820 980`）。この座標系が **boothSpecs / facilities.cx,cy の基準**になる。

### パン/ズーム対象グループ（必須ID）
```html
<g id="mapViewport">  <!-- エンジンが transform でパン/ズームする。地形・区画・通路・出入口・施設・外周枠・空レイヤーを全部この中に -->
  …地形・施設など…
  <g id="foodTrucksLayer"></g>   <!-- 空。キッチンカー列をJSが描画 -->
  <g id="boothsLayer"></g>        <!-- 空。全ブース矩形をJSが boothSpecs から描画 -->
  <rect x=".." y=".." width=".." height=".." fill="none" stroke="#555555" stroke-width="1.8" pointer-events="none" />  <!-- 外周の黒枠 -->
  <g id="highlightLayer" pointer-events="none"></g>  <!-- 空。選択ハイライト/ピンをJSが描画 -->
</g>
```
- **`#boothsLayer` / `#foodTrucksLayer` / `#highlightLayer` は空で置く**（中身はエンジンが生成）。
- **外周の黒枠 `<rect ... stroke="#555">` は必須**（“黒枠の内側に凡例”等のデザイン基準）。

### 凡例コンテナ（mapViewport の外・固定オーバーレイ）
```html
<g id="legendBadge" transform="translate(45, 106)" pointer-events="none" font-family="'M PLUS Rounded 1c','Inter',sans-serif"></g>
```
- 空で置く。中身は `event.config.js` の `legend` からエンジンが描画（パン/ズームに追従させないため mapViewport の外、`</g>` の後ろ・`</svg>` の前に置く）。

### defs のフィルタ（必須ID）
```html
<defs>
  <filter id="highlightGlow" x="-30%" y="-30%" width="160%" height="160%">
    <feDropShadow dx="0" dy="0" stdDeviation="4.5" flood-color="#FF5700" flood-opacity="0.85" />
  </filter>
  <filter id="pinShadow" x="-20%" y="-20%" width="140%" height="140%">
    <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#1C1917" flood-opacity="0.25" />
  </filter>
  <!-- 任意: ストライプ等の pattern -->
</defs>
```

### 施設・特設エリア（クリック可能にするノード）
エンジンでクリック→情報カード表示する区画は、`facility-node` クラスと `data-facility` を付ける。IDは `event.config.js` の `facilities` キーと一致させる。
```html
<g class="facility-node" data-facility="<facilityId>" transform="translate(..)">
  <rect class="facility-shape" ... />
  <text ...>ラベル</text>
</g>
```
- 対応する `facilities[<facilityId>] = { id, title, category, note, cx, cy }` を config に用意（cx,cy は mapViewport 座標）。

### ブースは SVG に描かない
- ブースの“箱”は `boothsLayer` にエンジンが `boothSpecs` から描く（`<g class="booth-node" data-booth-id="N">` を生成）。
- SVGには **ブース矩形を含めない**。ただし配置が分かるよう、行/列のアーチ形状は地形として表現してよい。

---

## 出力してほしい2点

### (1) 会場SVG
上記契約を満たす self-contained な SVG（インライン style/script なし、class と属性のみ）。

### (2) boothSpecs（ブース座標データ）
会場図のブース配置を読み取り、列ごとに `registerLine()` で定義できる形で出力する。`registerLine` の引数:
```
registerLine(ids, startX, startY, stepX, stepY, w, h, fill, stroke, angle)
  ids    … その列のブース番号配列（例 [117,118,119,120,121,122,123]）
  startX,startY … 1個目のブース左上座標（mapViewport座標）
  stepX,stepY   … 隣のブースへのオフセット
  w,h    … ブース矩形の幅/高さ
  fill,stroke … 塗り/枠（カテゴリ島ごとに色を変えると見やすい）
  angle  … 列の回転角（アーチ状配置用、度）
```
番号は**出店社リストのブースNo.と一致**させる（ID管理）。欠番（空き）はそのまま欠番でよい（空き店舗は config の stores 側で vacant 指定）。

---

## プロンプト本文（Geminiに渡す）

```
あなたはSVGで地図を描く専門家です。添付の「会場レイアウト図」を、Webのインタラクティブ地図用SVGとして忠実かつ整然と再現してください。

【最重要・エンジン契約／必ず守る】
1. ルート: <svg id="venueSvg" viewBox="0 0 W H" preserveAspectRatio="xMidYMid meet"
   style="touch-action:none;" class="w-full h-full cursor-grab active:cursor-grabbing">。viewBoxは図の縦横比で決める。
2. <g id="mapViewport"> の中に地形・区画・通路・出入口ラベル・施設・外周枠と、次の空レイヤーを置く:
   <g id="foodTrucksLayer"></g> / <g id="boothsLayer"></g> / <g id="highlightLayer" pointer-events="none"></g>
   ※これら3つは必ず空（中身はプログラムが描画する）。
3. 外周に黒枠: <rect ... fill="none" stroke="#555555" stroke-width="1.8" pointer-events="none" />。
4. mapViewport の外（</g>の後）に凡例コンテナを空で置く:
   <g id="legendBadge" transform="translate(45,106)" pointer-events="none"
      font-family="'M PLUS Rounded 1c','Inter',sans-serif"></g>
5. <defs> に filter id="highlightGlow"（feDropShadow flood-color #FF5700）と id="pinShadow" を入れる。
6. クリック可能な特設エリア/施設は <g class="facility-node" data-facility="ID"> ... </g> とし、
   rectに class="facility-shape" を付ける。IDは任意の英小文字キー。
7. ブースの箱（矩形）はSVGに描かない（boothsLayerにプログラムが描く）。配置の目安となる列/アーチの地形は描いてよい。
8. インラインの style属性/scriptは使わない。class と属性のみ。self-contained。

【デザイン】
- 淡い紙面トーン: 芝生=緑系(#DCE5BF 等)、広場=ベージュ/クリーム系、建物=グレー(#787878)、通路=白。
- 出入口名・エリア名・施設（トイレ/ステージ/広場/インフォ等）はテキスト＋図形で再現。
- 角丸・余白を意識し、図の雰囲気に合わせる。

【出力1】上記を満たすSVGコードのみ。

【出力2】続けて、図のブース配置を読み取り、列ごとに registerLine(...) 呼び出しの羅列で
boothSpecs を定義するJSを出力する。引数は
registerLine(ids[], startX, startY, stepX, stepY, w, h, fill, stroke, angle)。
番号は会場図/出店社リストのブースNo.に一致させること。欠番はそのままでよい。
```

---

## 取り込み手順（生成後）
1. 出力(1)のSVGを `public/index.html` の `<svg id="venueSvg">…</svg>` と丸ごと差し替え。
2. 出力(2)の `registerLine(...)` 群を `public/event.config.js` の `buildAllBoothSpecs()` 内に反映。
3. `facilities` / `legend` / `ui.mapTitle` を会場に合わせて更新。
4. ローカル＆ヘッドレスで、ブースが正しい位置に乗るか・施設クリック・凡例表示を確認（RUNBOOK 9）。
5. ズレがあれば registerLine の startX/startY/stepX/stepY/angle を微調整。

## data-booth 方式（engine 対応済み・推奨）
`event.config.js` の `boothSpecs` を**空 `{}`**にすると、engine は boothSpecs から生成せず、**SVG内に直接あるブースノード**を使う（`wireBoothsFromSvg`／中心座標は `getBBox`）。
この場合、出力(2)の `registerLine` 群は不要で、代わりに**ブースを次の形で `boothsLayer` 内に直接出力**する（＝座標とIDがSVGで完結・二重管理なし）:

```html
<g id="boothsLayer">
  <g class="booth-node" data-booth-id="3" transform="rotate(0 410 500)">
    <rect class="booth-shape" x="400" y="492" width="20" height="16" rx="2" fill="#B9A4D6" stroke="#7E65A3" stroke-width="1.1"/>
    <text class="booth-text" x="410" y="503" text-anchor="middle" font-size="8.6" font-weight="800" fill="#1F2937">3</text>
  </g>
  <!-- …全ブース（番号=出店社No.）… -->
</g>
```
- `data-booth-id` は出店社リストのブースNo.。engine が `is-vacant`/`is-favorite`/`is-selected` とクリックを自動付与する。
- 塗りはエリアごとに変える（カテゴリ色ではなく区画色でよい）。番号100以上は `font-size="7.6"`。
- 空きブースも矩形は出力してよい（engine が `stores` の `vacant` を見て減光する）。

> 注意: この経路は現行イベント（boothSpecs 使用）のブラウザ回帰テストでは通らない。初回採用時に `npm run verify` 相当の確認を実データで行うこと。
