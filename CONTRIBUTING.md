# 貢獻指南 · Contributing

[繁體中文](#繁體中文) · [English](#english)

## 繁體中文

感謝你願意協助改善比價小幫手。

### 開始之前

1. Fork 並 clone 本專案。
2. 安裝 Node.js 20.9 以上，執行 `npm ci`。
3. 從預設分支建立新的分支。

### 開發與檢查

```sh
npm run dev                     # http://localhost:3000/search/
npm run typecheck
npm run build
node --test backend/*.test.mjs
```

送出 Pull Request 前，請確認以上檢查都通過。

### 修改比對規則

- 商品比對規則集中在 `backend/matching.mjs`，由前端執行。
- 修改規則時，請把實際的商品標題加進 `backend/matching.test.mjs` 的測試案例，確認「該留的有留、該濾的有濾」。

### 修改後端

- 後端在 `backend/worker.mjs` 與 `backend/pchome.mjs`，API 格式需與前端 `components/product-results.tsx` 一致。
- 不要加入任何模型或搜尋 API 金鑰；密鑰不可寫進程式碼。
- 請尊重來源網站的使用條款與流量，不要加入大量平行請求或繞過防護的做法。

### 發布注意事項

網站目前從分支根目錄部署。若變更會影響線上頁面，請在 PR 說明中註明是否需要重新建置並更新根目錄的靜態檔案。

### Pull Request

- 一個 PR 只處理一件事，並說明修改原因與測試方式。
- 修改畫面時，建議附上修改前後的截圖。

## English

Thanks for helping improve 比價小幫手 (Price Comparison Helper).

### Before you start

1. Fork and clone this repository.
2. Install Node.js 20.9 or later and run `npm ci`.
3. Create a new branch from the default branch.

### Develop and check

```sh
npm run dev                     # http://localhost:3000/search/
npm run typecheck
npm run build
node --test backend/*.test.mjs
```

Make sure all of these checks pass before opening a pull request.

### Changing matching rules

- Product matching rules live in `backend/matching.mjs` and are run by the frontend.
- When changing rules, add real product titles to the test cases in `backend/matching.test.mjs` and confirm that products that should be kept are kept and products that should be filtered are filtered.

### Changing the backend

- The backend is in `backend/worker.mjs` and `backend/pchome.mjs`; its API format must stay consistent with `components/product-results.tsx`.
- Do not add any model or search API keys; secrets must never be committed to the code.
- Respect the terms of use and traffic of source sites; do not add large numbers of parallel requests or ways to bypass protections.

### Deployment note

The site is currently deployed from the root of the branch. If a change affects the live pages, say in the PR whether the site needs to be rebuilt and the static files in the root updated.

### Pull requests

- Keep each PR focused on one change, and explain why it is needed and how it was tested.
- For UI changes, before/after screenshots are appreciated.
