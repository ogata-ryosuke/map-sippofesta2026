# 拡散用リンク集（UTM計測付き）

ベースURL: `https://sippofesta2026.variantcode.co.jp/`

GA4（gtag.js）は URL の `utm_*` を自動で読み取り、流入元を記録します（サイト改修不要）。
各SNS・導線ごとに下記のリンクを使い分けてください。計測結果は
**GA4 → レポート → 集客 → トラフィック獲得**（セッションの参照元/メディア・キャンペーン）で確認できます。

campaign は固定: `sippofesta_2026w`（2026年冬）

## チャネル別リンク

| 用途 | リンク |
| --- | --- |
| Instagram プロフィール | `https://sippofesta2026.variantcode.co.jp/?utm_source=instagram&utm_medium=profile&utm_campaign=sippofesta_2026w` |
| Instagram ストーリーズ（リンクスティック） | `https://sippofesta2026.variantcode.co.jp/?utm_source=instagram&utm_medium=story&utm_campaign=sippofesta_2026w` |
| Instagram 投稿本文 | `https://sippofesta2026.variantcode.co.jp/?utm_source=instagram&utm_medium=post&utm_campaign=sippofesta_2026w` |
| X (Twitter) | `https://sippofesta2026.variantcode.co.jp/?utm_source=x&utm_medium=social&utm_campaign=sippofesta_2026w` |
| LINE | `https://sippofesta2026.variantcode.co.jp/?utm_source=line&utm_medium=social&utm_campaign=sippofesta_2026w` |
| Threads | `https://sippofesta2026.variantcode.co.jp/?utm_source=threads&utm_medium=social&utm_campaign=sippofesta_2026w` |
| Facebook | `https://sippofesta2026.variantcode.co.jp/?utm_source=facebook&utm_medium=social&utm_campaign=sippofesta_2026w` |
| QR（会場・印刷・スライド） | `https://sippofesta2026.variantcode.co.jp/?utm_source=qr&utm_medium=venue&utm_campaign=sippofesta_2026w` |
| 出店者向け（DM・タグ付け） | `https://sippofesta2026.variantcode.co.jp/?utm_source=shop&utm_medium=referral&utm_campaign=sippofesta_2026w` |
| note・ブログ・メディア | `https://sippofesta2026.variantcode.co.jp/?utm_source=note&utm_medium=referral&utm_campaign=sippofesta_2026w` |

## ルール（ブレ防止）

- `utm_source` / `utm_medium` / `utm_campaign` は **すべて小文字・半角** で統一する。
- source = どこから来たか（instagram / x / line / qr / shop …）。
- medium = 種類（social / profile / story / post / qr / venue / referral …）。
- campaign = 施策名。今回は `sippofesta_2026w` で固定。
- 別施策を打つときだけ campaign を変える（例: 直前告知 `sippofesta_2026w_pre`）。

## 確認方法

1. 上記いずれかのリンクを（拡張オフのシークレットウィンドウで）開く。
2. GA4 → **リアルタイム → ユーザーのスナップショット/参照元** に反映される。
3. 翌日以降は **集客 → トラフィック獲得** で source/medium 別に比較 → 効いているチャネルに寄せる。

> 注: Instagram フィードの本文URLはタップ不可。プロフィールのリンク（profile）か
> ストーリーズのリンクスティック（story）経由が主な導線になります。
