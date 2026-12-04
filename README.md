# map-sippofesta2026

Sippo Festa. 2026 会場マップ。Tailwind（CDN）+ Google Fonts で動く単一ページの静的サイトです。ビルド工程はありません。

## ディレクトリ構成

```
.
├── public/                 # 公開ディレクトリ（Cloudflare Pages の配信ルート）
│   ├── index.html          # 会場マップ本体
│   └── _headers            # セキュリティ / キャッシュヘッダー
├── misc/                   # 元HTML（解析用。削除しない）
│   └── sippo_festa_2026_map.html
├── wrangler.toml           # Cloudflare Pages 設定
├── package.json
└── README.md
```

`public/index.html` が公開対象です。`misc/sippo_festa_2026_map.html` は元データとして解析用に残しています。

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
