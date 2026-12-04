# プロンプト：会場図 → 会場SVG生成（Gemini向け・決定版レシピ）

公式の会場レイアウト（PDF/画像）から、このFWのエンジンがそのまま使える **会場SVG** を生成するための完全仕様。
**現行の `map-sippofesta2026` の SVG を解析して抽出した規約**なので、これに沿えば次回も同じ品質で動く。
SVGは「会場の再現」だけでなく、**エンジンが依存するID/クラス/レイヤー/枠（＝契約）** と **配色・デザイン規約** を満たす必要がある。

---

## 0. エンジン連携（ID/クラス → 機能）早見表

| SVGの要素 | 役割（engine.js がこれに依存） |
| --- | --- |
| `<svg id="venueSvg" ...>` | ルート。`touch-action:none` でピンチ/パンを自前処理 |
| `<g id="mapViewport">` | **パン/ズームの対象**。engine が `transform="translate() scale()"` を付ける。地形・施設・枠・空レイヤーを全部この中に |
| `<g id="foodTrucksLayer">`（空） | キッチンカー列を engine が `foodTrucks` 設定から描画 |
| `<g id="boothsLayer">`（空） | 全ブース矩形を engine が `boothSpecs` から描画（または data-booth 方式） |
| `<g id="highlightLayer" pointer-events="none">`（空） | 選択時のパルスリング＆吹き出しピンを engine が描画 |
| `<g id="legendBadge" transform="translate(45,106)" pointer-events="none">`（空） | 凡例を engine が `legend` 設定から描画（**mapViewport の外**＝パン/ズーム非追従） |
| `<g class="facility-node" data-facility="ID">` | クリックで施設/エリアを選択（`selectFacility`）。`data-facility` は `event.config.js` の `facilities` キーと一致させる |
| `<rect class="facility-shape">` | 施設の図形。hover/選択で stroke・glow が変わる（CSS） |
| 外周の `<rect ... stroke="#555">` | **黒枠**。凡例の基準・デザインの枠 |
| `<filter id="highlightGlow">` | 選択ブース/施設のグロー（engine CSS が参照） |
| `<filter id="pinShadow">` | 吹き出しピンの影（engine が highlightLayer で参照） |

> engine が後から付与する状態クラス（**書かない**・CSSで効く）: ブース `is-selected`（橙#FF5700＋glow）/ `is-favorite`（枠#D97706＋パルス）/ `is-vacant`（減光 opacity .38）、施設 `is-selected`（glow）。

---

## 1. 座標系・ルート・枠

```html
<svg id="venueSvg" viewBox="0 0 W H" preserveAspectRatio="xMidYMid meet"
     class="w-full h-full cursor-grab active:cursor-grabbing" style="touch-action: none;">
```
- `viewBox` は図の縦横比で決める（現行は `0 0 820 980`＝縦長）。**この座標系が `boothSpecs` / `facilities.cx,cy` の基準**。
- 外周の白背景＋黒枠：
```html
<rect x="0" y="0" width="W" height="H" fill="#FFFFFF" />   <!-- mapViewport 先頭 -->
<rect x="35" y="96" width="757" height="845" fill="none" stroke="#555555" stroke-width="1.8" pointer-events="none" />
```
（枠は内側に少し余白を取る＝現行は上下左右に 35〜96px のマージン）

---

## 2. レイヤー構造（この順で）

```html
<svg id="venueSvg" ...>
  <defs> …パターン・フィルタ（下記）… </defs>
  <g id="mapViewport">
    <rect .../>                      <!-- 白背景 -->
    …地形（芝生/広場/通路/建物）…
    …施設 <g class="facility-node" data-facility=".."> 群…
    <g id="foodTrucksLayer"></g>     <!-- 空 -->
    <g id="boothsLayer"></g>         <!-- 空 -->
    …出入口ラベル…
    <rect ... stroke="#555555" .../> <!-- 黒枠 -->
    <g id="highlightLayer" pointer-events="none"></g>  <!-- 空 -->
  </g>
  <g id="legendBadge" transform="translate(45,106)" pointer-events="none"
     font-family="'M PLUS Rounded 1c','Inter',sans-serif"></g>  <!-- 空・mapViewportの外 -->
</svg>
```

---

## 3. 配色パレット（現行から抽出・次回も流用してよい）

**地形**
- 紙面背景 `#FAF8F3` / 白地 `#FFFFFF`
- 芝生（lawn）`#DCE5BF`（濃いめ `#D5E0B4` / `#D2DEAA`）
- 広場（plaza, ベージュ/クリーム）`#EFE5D2` / `#E7DAC2`
- 建物・トイレ等 `#787878` / `#6B7280` / `#4B5563`
- 通路 `#FFFFFF`

**ブース矩形（カテゴリ島ごとに色分け）**
| 色 | fill | stroke |
| --- | --- | --- |
| コーラル（ピンク系） | `#F6A8B8` | `#C96A80` |
| アンバー（黄系） | `#F8CF6A` | `#C89B2B` |
| パープル | `#B9A4D6` | `#7E65A3` |
（＝区画ごとの色。カテゴリ(food/goods…)の色とは別で、地理的な島分け）

**特設エリアの斜めストライプ（`<defs>` の pattern、全て `patternTransform="rotate(28 0 0)"`）**
| id | 背景 / 線 | 用途例 |
| --- | --- | --- |
| `pinkStripe` | `#FFF7F9` / `#F6C6D4` | 競技系 |
| `blueStripe` | `#F4FAFF` / `#A7D3EE` | 体験・撮影系 |
| `extPinkStripe` | `#FFF2F7` / `#F4A7C4` | 体験系 |
| `greenStripe` | `#F3FAEE` / `#BFE0A5` | 迷路・イベントエリア |
| `chapelStripe` | `#FFF8EE` / `#F5C48D` | チャペル等 |

**アクセント / マーカー / 文字**
- 選択グロー `#FF5700`（highlightGlow の flood-color）
- ピン影 `#1C1917`
- ハート（待機所）`#F472B6` / 水飲み場ドロップ `#63B8E8`
- テキスト `#1F2937`（出入口17.5px/800）・施設ラベル `#222222`（11〜15px/800）

**フィルタ（`<defs>`）**
```html
<filter id="highlightGlow" x="-30%" y="-30%" width="160%" height="160%">
  <feDropShadow dx="0" dy="0" stdDeviation="4.5" flood-color="#FF5700" flood-opacity="0.85" />
</filter>
<filter id="pinShadow" x="-20%" y="-20%" width="140%" height="140%">
  <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#1C1917" flood-opacity="0.25" />
</filter>
```

---

## 4. 要素ごとの描き方（規約）

### 出入口ラベル（四隅、枠の内側）
```html
<g font-size="17.5" font-weight="800" fill="#1F2937">
  <text x="38"  y="226" text-anchor="start">記念館口</text>
  <text x="782" y="114" text-anchor="end">高松口</text>
  <text x="38"  y="958" text-anchor="start">立川口</text>
  <text x="782" y="962" text-anchor="end">あけぼの口</text>
</g>
```

### 施設・特設エリア（クリック可能）
```html
<g class="facility-node" data-facility="<英小文字ID>">
  <rect class="facility-shape" x".." y".." width".." height".."
        fill="#E35D5B" stroke="#B93836" stroke-width="1.2" />   <!-- or fill="url(#greenStripe)" -->
  <text x".." y".." text-anchor="middle" font-size="12" font-weight="800" fill="#222222">ラベル</text>
</g>
```
- `data-facility` は `event.config.js` の `facilities` キーと**完全一致**。施設は一覧にも出る（`facilities[].cat`＝一覧カテゴリ、無ければ `area`）。
- 特設エリアは `fill="url(#…Stripe)"` を使うと"らしく"なる。トイレ/建物は `#787878` のポリゴン＋白丸アイコン等。
- **1図形＝1施設**。元PDFで2店舗が一体なら分けて別 `facility-node` にする（例：フォトスタジオ／うちの子トレカ）。
- **マップ上の名称ラベル表示の基準（忠実再現）：元の会場図に名称が記載されている施設・エリアだけ `<text>` ラベルを入れる。記載がなければ図形/アイコンのみ**（名称はタップのカード＆一覧で補完される。`facility-node` 自体は記載の有無に関わらず置き、クリック可能にする）。

### ブース（2方式）
**方式A（現行・boothSpecs）**：ブースは SVGに描かず `boothsLayer` を空にし、engine が `event.config.js` の `boothSpecs` から下記を生成する。生成されるDOMは参考：
```html
<g class="booth-node" data-booth-id="N" transform="rotate(angle cx cy)">
  <rect class="booth-shape" x y width height rx="2" fill="<島色>" stroke="<島色stroke>" stroke-width="1.1"/>
  <text class="booth-text" x=cx y=cy+3.2 text-anchor="middle"
        font-size="8.6(=番号<100) / 7.6(=番号>=100)" font-weight="800" fill="#1F2937">N</text>
</g>
```
→ この場合は別途 `registerLine(ids, startX, startY, stepX, stepY, w, h, fill, stroke, angle)` 群も出力（[booths-from-list.md](./booths-from-list.md)）。

**方式B（推奨・data-booth。engine 対応済み）**：`event.config.js` の `boothSpecs` を**空 `{}`** にすると、engine は SVG内の `.booth-node[data-booth-id]` を使う（座標は `getBBox`、状態クラス＆クリックを自動付与）。この場合は上記の `<g class="booth-node" data-booth-id="N">…</g>` を **`boothsLayer` 内に直接全ブース出力**する（座標とIDがSVGで完結＝二重管理なし）。
- `data-booth-id` は出店社リストのブースNo.。空きブースも矩形は出力（engine が `stores.vacant` を見て減光）。

### 凡例・特別マーク
- 凡例は `#legendBadge` を空で置き、中身は engine が `event.config.js` の `legend`（`heart`/`drop`/`dot`＋色＋ラベル）から描く。**SVGには凡例テキストを書かない**。
- 会場内の記号（待機所ハート `#F472B6`、水飲み場ドロップ `#63B8E8` 等）は、該当位置に**地形として静的に描いてよい**（凡例と色を合わせる）。

---

## 5. Geminiに渡すプロンプト本文

```
あなたはSVGで地図を描く専門家です。添付の「会場レイアウト図」を、Webのインタラクティブ地図用SVGとして忠実かつ整然と再現してください。出力はSVGコードのみ。

【最重要・エンジン契約／必ず守る】
1. ルート: <svg id="venueSvg" viewBox="0 0 W H" preserveAspectRatio="xMidYMid meet"
   class="w-full h-full cursor-grab active:cursor-grabbing" style="touch-action:none;">。viewBoxは図の縦横比で。
2. <defs> に filter id="highlightGlow"（feDropShadow flood-color #FF5700 stdDeviation 4.5）と
   id="pinShadow"（feDropShadow #1C1917）を入れる。斜めストライプの pattern（rotate(28)）を必要数。
3. <g id="mapViewport"> の中に：白背景rect → 地形（芝生/広場/通路/建物）→ 施設 →
   空の <g id="foodTrucksLayer"></g> / <g id="boothsLayer"></g> → 出入口ラベル →
   外周黒枠 <rect ... fill="none" stroke="#555555" stroke-width="1.8" pointer-events="none"/> →
   空の <g id="highlightLayer" pointer-events="none"></g>。
4. mapViewport の外（</g>の後）に凡例コンテナを空で：
   <g id="legendBadge" transform="translate(45,106)" pointer-events="none"
      font-family="'M PLUS Rounded 1c','Inter',sans-serif"></g>
5. クリック可能な施設/特設エリアは <g class="facility-node" data-facility="英小文字ID">、中の図形は
   <rect class="facility-shape" .../>（特設は fill="url(#…Stripe)" 可）。1図形=1施設（一体表記は分割）。
   名称 <text> は【元の会場図に名称の記載があるものだけ】入れる（記載が無ければ図形/アイコンのみ。
   facility-node 自体は記載の有無に関わらず置きクリック可能にする）。
6. ブースは boothsLayer 内に <g class="booth-node" data-booth-id="番号"> で直接描く
   （rect class="booth-shape" rx=2 stroke-width=1.1、text class="booth-text" font-size 8.6/7.6 fill #1F2937、
    番号=出店社リストのブースNo.、欠番=空きも矩形は描く）。回転列は transform="rotate(angle cx cy)"。
7. インラインの style属性/script は使わない（class と属性のみ）。self-contained。

【配色】芝生 #DCE5BF、広場 #EFE5D2/#E7DAC2、建物 #787878、通路 白、
   ブース島色＝コーラル #F6A8B8/#C96A80・アンバー #F8CF6A/#C89B2B・パープル #B9A4D6/#7E65A3、
   文字 #1F2937、出入口は font-size 17.5 font-weight 800。図の雰囲気に合わせ角丸・余白を意識。

【出力2（方式Aにする場合のみ）】ブースを boothsLayer に描かず空にし、代わりに
   registerLine(ids[], startX,startY, stepX,stepY, w,h, fill,stroke, angle) 群で boothSpecs を定義して出力。
```

---

## 6. 取り込み手順（生成後）
1. 出力SVGを `public/index.html` の `<svg id="venueSvg">…</svg>` と丸ごと差し替え。
2. 方式B＝`event.config.js` の `boothSpecs: {}`。方式A＝`buildAllBoothSpecs()` に `registerLine` 群を反映。
3. `facilities`（data-facility と一致）・`legend`・`ui.mapTitle`・`foodTrucks` を会場に合わせて更新。
4. **`npm run verify`**（17項目の回帰テスト）＋ `npm run dev` で目視。ブース位置・施設クリック・凡例・ハイライトを確認。
5. ズレがあれば座標（registerLine or 矩形の x/y/w/h/rotate、facilities.cx/cy）を微調整。

## 7. チェックリスト / 落とし穴
- [ ] 必須ID 5つ（mapViewport / boothsLayer / foodTrucksLayer / highlightLayer / legendBadge）が揃い、**空にすべき4つが空**。
- [ ] 黒枠 `<rect stroke="#555">` あり。凡例は mapViewport の**外**。
- [ ] `data-facility` が `facilities` のキーと一致。`data-booth-id` が出店社No.と一致。
- [ ] `highlightGlow` / `pinShadow` フィルタが defs にある（無いと選択グロー/ピンが出ない）。
- [ ] インライン `style=`（svgルートの touch-action 以外）や `<script>` を含めない。
- [ ] viewBox と `boothSpecs`/`facilities.cx,cy` の座標系が一致。
- [ ] 会場名・出入口名が実際の会場と一致（別会場レイアウトの流用に注意）。
