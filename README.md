# map-sippofesta2026

Sippo Festa. 2026 会場マップ。Tailwind（CDN）+ Google Fonts で動く静的サイトです。ビルド工程はありません。
**他イベントでも使い回せるよう、エンジン（共通ロジック）とイベント設定（データ）を分離**しています（→ [FRAMEWORK.md](./FRAMEWORK.md) / [RUNBOOK.md](./RUNBOOK.md)）。

## ディレクトリ構成

```
.
├── public/                 # 公開ディレクトリ（Cloudflare の配信ルート）
│   ├── index.html          # シェル：<head>メタ/OGP/GA ＋ 会場SVG ＋ UI骨格
│   ├── engine.js           # 共通ロジック（操作・検索・リスト・共有・GA4）※触らない
│   ├── engine.css          # 共通スタイル ※触らない
│   ├── event.config.js     # ★イベント固有データ（店舗/カテゴリ/施設/ブース座標）
│   ├── ogp.png             # OGP画像
│   ├── _headers            # セキュリティヘッダー
│   └── favicon*            # ファビコン一式
├── misc/                   # 元HTML（解析用。削除しない）
├── prompts/                # AI生成の定型文（SVG生成・ブースデータ化）
├── scripts/                # OGP/favicon 生成手順
├── FRAMEWORK.md / RUNBOOK.md / SHARE_LINKS.md
├── wrangler.toml / .node-version / package.json
└── README.md
```

新イベントで差し替えるのは実質 **`event.config.js`** と **`index.html`（メタ＋会場SVG＋凡例）** の2つ。`engine.js`/`engine.css` は共通です。詳細は [RUNBOOK.md](./RUNBOOK.md)。

## ローカルで確認する

```bash
npm run dev     # http://localhost:3000 で public/ を配信
```

## デプロイ（Cloudflare / push to deploy）

`main` への push で Cloudflare が自動デプロイします（`corp` と同じく
Worker + Static Assets 形式）。初回のみダッシュボードでこのリポジトリを
接続してください（`corp` と同じ Cloudflare アカウント）。

現在の Cloudflare は Pages と Workers が「Workers & Pages」に統合されています。

**Workers & Pages → `+ Create application` → `From Git repository`
→ `Connect GitHub`** で本リポジトリ（`map-sippofesta2026`）を選択し、以下を設定します。

| 項目 | 値 |
| --- | --- |
| Production branch | `main` |
| Build command | （空欄 / ビルド不要） |
| Deploy command | `npx wrangler deploy`（既定） |
| Root directory | `/` |

`wrangler.toml` の `[assets] directory = "./public"` を読み取り、`public/` を
静的アセットとして配信します。接続後は `main` への push ごとに自動デプロイされます。

### 公開URL（カスタムドメイン）

本番URL: **https://sippofesta2026.variantcode.co.jp**

`wrangler.toml` の `[[routes]] custom_domain = true` で設定済み。`variantcode.co.jp`
は同一 Cloudflare アカウントのゾーンのため、初回デプロイ時に DNS レコードと
証明書が自動で作成されます（手動の DNS 設定は不要）。

CLI から手動デプロイする場合（Node.js 22.12+ が必要。初回は `npx wrangler login`）:

```bash
npm run deploy
```
