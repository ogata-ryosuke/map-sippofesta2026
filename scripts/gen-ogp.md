# OGP画像 & favicon の生成手順

ビルド工程なしで、ローカルの Chrome（ヘッドレス）＋ ImageMagick で生成する。

前提: macOS に Google Chrome と ImageMagick（`brew install imagemagick`）、Node 22.12+（wrangler用。OG生成自体はNode不要）。

## OGP画像（1200×630 → `public/ogp.png`）

手順（過去セッションで実績あり）:
1. アプリをローカル配信して、地図ペインのスクショを撮る。
   ```bash
   npx serve public -l 4640 &
   CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
   "$CHROME" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=2 \
     --window-size=1200,900 --virtual-time-budget=2600 \
     --screenshot=/tmp/app.png "http://localhost:4640/"
   ```
2. 地図グラフィック部分だけをトリミングして `/tmp/map_thumb.png` を作る（ImageMagick の `-crop WxH+X+Y`）。
3. 1200×630 の合成HTML（タイトル・非公式ピル・URL・作者・地図サムネを配置）を作り、スクショ→ `public/ogp.png`。
   - 合成HTMLのテンプレは過去コミット（`feat: add OGP / Twitter Card meta tags and preview image`）の `__og.html` を流用。
   - 文言（「全N店舗を検索・ハイライト」等）とサムネ画像を差し替えるだけ。
   ```bash
   "$CHROME" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=2 \
     --window-size=1200,630 --virtual-time-budget=3000 \
     --screenshot=/tmp/ogp_2x.png "http://localhost:<port>/__og.html"
   sips -z 630 1200 /tmp/ogp_2x.png --out public/ogp.png
   ```
4. OG画像は 1MB 未満推奨（LINE等）。一時ファイル（`__*.html`）は必ず削除。

## favicon（ロゴPNGから一式）

```bash
SRC=/path/to/logo.png   # 透過PNG推奨
# 余白付き正方形マスター
magick "$SRC" -trim +repage -resize 440x440 -background none -gravity center -extent 512x512 /tmp/m512.png
magick /tmp/m512.png -resize 32x32  public/favicon-32x32.png
magick /tmp/m512.png -resize 16x16  public/favicon-16x16.png
magick /tmp/m512.png -resize 192x192 public/favicon-192x192.png
magick /tmp/m512.png -define icon:auto-resize=48,32,16 public/favicon.ico
# apple-touch-icon は透過を黒化しないよう背景を敷く
magick "$SRC" -trim +repage -resize 152x152 -background "#FAF8F3" -gravity center -extent 180x180 public/apple-touch-icon.png
```

`index.html` の favicon リンクと `theme-color` を忘れず差し替え。

## ヘッドレス検証の注意（学習済みの落とし穴）
- `serve` は `.html?query` を**クリーンURLにリダイレクトして query を落とす**。UTM等を含む検証は `python3 -m http.server` を使う。
- headless Chrome は **最小ウィンドウ幅500px**のクセがあり、`--window-size=390` でも内部500pxで描画→390で切り取るため右端がクリップされる。幅は 520 以上で検証するか、`--force-device-scale-factor=2` と合わせて使う。
- `--virtual-time-budget` 下で**ネストした rAF 読み取り**は不安定。`setInterval` ポーリングか単一 `setTimeout` で読む。
