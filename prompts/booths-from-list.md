# プロンプト：出店社一覧 → ブースデータ化

公式の出店社一覧（店名＋ブースNo.）を `event.config.js` の `stores` 形式に変換するための定型文。

---

## 使い方
出店社一覧（コピペ or ページHTML/URL）を渡す。全ブース数 N（最大番号）も伝える。
出力を `event.config.js` の `stores` に反映し、一覧に無い番号は `vacant:true` にする。

## プロンプト本文

```
以下の出店社一覧を、JSオブジェクト `stores`（番号 → {name, category, note}）に変換してください。

対象ブース番号は 1〜<N>。要件:
- 各エントリから「ブースNo.」を抽出し、キーをその数値にする。
- name は店名（HTMLエンティティは復元：&amp;→& 等）。㈱/＊/☆ 等の全角記号は原文どおり。
- category は次のいずれかに分類（商材から推定。不明は goods）:
    food    … フード・おやつ・ごはん・カフェ・鮮魚/肉系
    goods   … ウェア・グッズ・雑貨・首輪/リード・カート
    care    … ケア・マッサージ・トリミング・健康/サプリ
    service … 体験・撮影・保険・その他サービス
- note は短い補足（商材の一言 or 位置の目安）。無ければ空文字。
- 一覧に【無い】番号（1〜N のうち欠番）は {name:'空きブース', category:'vacant', note:'（出店なし）', vacant:true} にする。
- 出力は `stores = { … }` の形で、番号昇順。

一覧:
<ここに貼り付け>
```

## 検算（データ投入後）
- 一覧の件数 ＝ `vacant` でない stores の件数 になっているか。
- 欠番（空き）の番号が想定どおりか。
- 既存マップ（更新の場合）との差分を取り、番号ずれ/表記ゆれを目視確認（過去セッションの Python 差分スクリプトを流用）。

## カテゴリの色（categories）
`categories` の label/badge（Tailwindクラス）も商材に合わせて調整:
```js
categories: {
  food:    { label:'🦴 フード・おやつ',  badge:'bg-amber-100 text-amber-800' },
  goods:   { label:'👕 ウェアー・グッズ', badge:'bg-violet-100 text-violet-800' },
  care:    { label:'✨ ケア・マッサージ',  badge:'bg-sky-100 text-sky-800' },
  service: { label:'🐾 体験・その他',     badge:'bg-stone-100 text-stone-700' },
}
```
