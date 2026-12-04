# プロンプト：会場図 → 会場SVG生成

公式の会場レイアウト（PDF/画像）を渡して、インタラクティブ地図用のSVGを生成させるための定型文。

---

## 使い方
会場図の画像/PDFを添付し、下の本文を渡す。出力SVGを `index.html` の `<svg id="venueSvg">…</svg>` に差し込む。

## プロンプト本文

```
添付の会場レイアウト図を、Webのインタラクティブ地図用に忠実再現した SVG を1つ生成してください。

要件:
- ルートは <svg id="venueSvg" viewBox="0 0 <W> 0 <H>" preserveAspectRatio="xMidYMid meet" style="touch-action:none;">。
  viewBox は図の縦横比に合わせて決める（例 0 0 820 980）。
- パン/ズーム対象を <g id="mapViewport"> でまとめる。その中に地形・区画・通路・出入口ラベル・施設・外周枠を描く。
- 外周の枠線は <rect ... fill="none" stroke="#555" stroke-width="1.8" pointer-events="none" />（マップの“黒枠”）。
- 次の空レイヤーを必ず含める（JSが後から描画する）:
    <g id="foodTrucksLayer"></g>
    <g id="boothsLayer"></g>
    <g id="highlightLayer" pointer-events="none"></g>
  これらは mapViewport の中に置く（boothsLayer/foodTrucksLayer）。highlightLayer も中でよい。
- 出入口名・エリア名・施設（トイレ/ステージ/広場等）はテキストと図形で再現。
- 色は淡い紙面トーン（芝生=緑系、広場=ベージュ系、建物=グレー）で、図のイメージに合わせる。
- ブースの“箱”自体はこのSVGには描かない（boothsLayer にJSが後で描く）。ただしブースの行/列の位置が分かるよう、配置の目安（アーチ/列の形）は地形として表現してよい。
- defs にハイライト用 filter（例 id="highlightGlow" の feDropShadow）とピン影 filter を含める。
- インラインstyle/script は使わない（class と属性のみ）。self-contained。

出力はSVGコードのみ。
```

## 生成後の調整メモ
- `viewBox` の値は後続の `boothSpecs` 座標系と一致させる。
- ブースの列は後で `registerLine()` の `startX/startY/stepX/stepY/angle` で重ねるので、SVG上のアーチ/列の形と座標が合うように微調整。
- 施設 `facilities` の `cx/cy` は mapViewport 座標で指定。
