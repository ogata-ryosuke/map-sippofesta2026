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

## デプロイ（Cloudflare Pages / push to deploy）

`main` への push で Cloudflare Pages が自動ビルド・デプロイします。
初回のみ Cloudflare ダッシュボードでこのリポジトリを接続してください
（`corp` と同じ Cloudflare アカウント）。

**Workers & Pages → Create → Pages → Connect to Git** で本リポジトリを選択し、
以下を設定します。

| 項目 | 値 |
| --- | --- |
| Production branch | `main` |
| Framework preset | `None` |
| Build command | （空欄） |
| Build output directory | `public` |
| Root directory | `/` |

接続後は `main` への push ごとにプレビュー / 本番デプロイが走ります。

CLI から手動デプロイする場合（Node.js 22.12+ が必要）:

```bash
npm run deploy
```
