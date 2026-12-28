# ddio.io

ddio 的個人首頁，目前是一頁作品倉庫：依關注的主題，列出做過的專案、寫過的文章、講過的演講和隨手小玩具。

## 怎麼改內容

所有內容都在 [`works.yaml`](works.yaml)。新增作品就是在對應的主題下加一筆：

```yaml
- title: 作品名稱
  url: https://example.com
  year: "2026"
  kind: 工具          # 資料集、工具、網站、文章、演講、社群、服務、遊戲
  summary: 一句話說明
  repo: https://github.com/…   # 有公開原始碼才填
  children: []                  # 子專案、相關文章
```

## 建置

```sh
npm install
npm run build   # 產生 dist/index.html
npm run dev     # 改檔自動重建
```

推上 `main` 後由 GitHub Actions 部署到 GitHub Pages。

`ddio.io` 由 Cloudflare Worker（[`worker/worker.js`](worker/worker.js)）轉送到 GitHub Pages。Worker 很少需要改，改了要另外部署到 Cloudflare。

## 授權

程式碼 MIT，文字內容 CC BY-SA 4.0。
