# 比價小幫手 · Price Comparison Helper

[繁體中文](#繁體中文) · [English](#english)

---

## 繁體中文

日系清新風格的台灣購物搜尋入口，以 Next.js App Router、Tailwind CSS 與 shadcn/ui 組件模式建置。共用 UI 元件放在 `components/ui/`，透過 `@/components/ui/` 引用。

**線上版本：** https://limerence0527.github.io/search/

### 功能

- 輸入商品名稱後，取得蝦皮、momo、PChome、Yahoo、露天、BigGo、飛比及 Google 購物搜尋入口。
- 依商城／比價平台篩選，熱門關鍵字快速搜尋。
- 支援 `?q=商品名稱`，Ctrl/Cmd + K 聚焦搜尋。
- 手機版、鍵盤操作與減少動態效果設定。

AI 呼叫、API 金鑰設定、圖片辨識與照片上傳功能已移除。開啟新版時會清除舊版存於瀏覽器的 `cp.apiKey`、`cp.model`、`cp.maxUses`。

商品預覽透過公開後端讀取 PChome 搜尋資料與 momo、Yahoo 公開頁面的 JSON-LD 商品資料。每筆顯示商家原有圖片、價格與商品連結，不使用 AI 或付費搜尋 API。支援來源篩選、價格排序與圖片失敗提示。

一次讀取一頁，符合的商品不到 60 件時會自動往後讀到第 3 頁，也可以按「看更多商品」讀到第 5 頁。結果快取 10 分鐘；不同規格、配件與組合商品可能混在搜尋結果中。售價不是成交價保證，運費、庫存及優惠以商家頁面為準。公開頁面格式與存取限制可能改變；失敗來源會獨立標示，不影響其他來源。蝦皮、iOPEN Mall、Coupang、東森等商城的商品透過飛比公開收錄的結果取得，價格可能延遲，連結先經飛比再前往賣場，並非官方 API 或完整即時搜尋。沒有資料時顯示空結果，不捏造商品。

「只看本商品」預設開啟：排除常見配件、維修零件、單耳與不符查詢世代、型號、容量的標題；主商品加贈品或加購品的賣場會保留並標示「組合賣場」。使用者若明確搜尋配件則保留對應配件。可關閉篩選，檢查可能被誤排的商品。此為標題規則比對，無法證明賣場所有選項均符合，不是 AI 真偽鑑定。

### 架構

| 部分 | 位置 | 說明 |
|---|---|---|
| 前端 | `app/`、`components/` | Next.js 靜態匯出（`output: "export"`），`basePath` 為 `/search`，建置結果在 `out/` |
| 商品結果 | `components/product-results.tsx` | 呼叫公開後端 `https://price-helper-api.pages.dev/api/search` |
| 後端 | `backend/worker.mjs`、`backend/pchome.mjs` | 標準 Worker ESM，入口 `/api/search?q=商品名稱&page=1` |
| 比對規則 | `backend/matching.mjs` | 依標題判斷配件、型號、世代與容量；由前端執行，改規則後重新建置網站即可生效 |
| 測試 | `backend/*.test.mjs` | 使用 Node.js 內建測試工具，以假資料檢查解析與比對規則 |

後端目前部署在 Cloudflare Pages 專案 `price-helper-api`（兩個檔案合併成一個 `_worker.js`）；舊後端仍保留，換回去的網址寫在 API 常數旁的註解。可部署到支援標準 Worker ESM 的服務，無需模型或搜尋 API 金鑰。免費使用受託管服務的額度與來源網站可用性限制。

### 開發

需要 Node.js 20.9 以上（Next.js 16 的最低需求）。

```sh
npm ci
npm run dev
```

開啟 `http://localhost:3000/search/`。

```sh
npm run build
npm run typecheck
node --test backend/*.test.mjs   # 比對規則與來源解析
```

建置會輸出 `out/`。此專案以 `/search` 作為 basePath。部署其他路徑時，修改 `next.config.ts`。

### 後端部署（Cloudflare Pages）

1. 將 `backend/worker.mjs` 與 `backend/pchome.mjs` 合併成一個 `_worker.js`。
2. 部署到 Cloudflare Pages 專案。
3. 若改用其他網址，更新 `components/product-results.tsx` 的 `API` 常數後重新建置前端。

後端的 CORS 只允許 `https://limerence0527.github.io`（見 `backend/worker.mjs` 的 `ORIGIN`）；若前端部署到其他網域，需要一併修改。

### GitHub Pages

目前保留從分支根目錄部署的方式。提交發佈版本時，將 `out/` 的內容複製到專案根目錄（包含 `index.html`、`_next/`、`404.html` 等）並保留 `.nojekyll`；不要只更新來源碼。

舊有 `.github/workflows/pages.yml` 只監聽 main 分支，並非目前預設分支的部署來源。

### 參與貢獻與安全性

- 貢獻方式請見 [CONTRIBUTING.md](CONTRIBUTING.md)。
- 回報安全性問題請見 [SECURITY.md](SECURITY.md)。

### AI 開發工具

專案規範在 `AI_INSTRUCTIONS.md`（設計 + 技術），各工具會自動讀取：

| 工具 | 設定檔 | 內容 |
|---|---|---|
| Claude Code | `CLAUDE.md`、`.mcp.json` | 讀取規範；啟用 Playwright MCP |
| Cursor | `.cursor/rules/`、`.cursor/mcp.json` | 分檔規則；啟用 Playwright MCP |
| OpenCode | `opencode.json` | 讀取規範；啟用 Playwright MCP |
| Aider | `.aider.conf.yml` | 每次啟動以唯讀載入規範（Aider 預設會自動 commit） |
| ChatGPT / Claude 網頁版 | `AI_INSTRUCTIONS.md` | 全文貼在提示詞最前面 |

**Playwright MCP**：讓 AI 改完畫面後自己開瀏覽器、截圖檢查排版（需要 Node.js；預設使用本機 Chrome）。第一次啟用時，Claude Code／Cursor 會詢問是否信任專案的 MCP 設定。

**GitHub MCP**（讀 Issue、PR、分支）需要個人存取權杖（PAT），**不要放進專案**，請設定在自己的全域設定：

```bash
claude mcp add-json github '{"type":"http","url":"https://api.githubcopilot.com/mcp","headers":{"Authorization":"Bearer 你的_GITHUB_PAT"}}' --scope user
```

Cursor 則寫在 `~/.cursor/mcp.json`（全域，不是專案內的 `.cursor/mcp.json`）：

```json
{ "mcpServers": { "github": { "url": "https://api.githubcopilot.com/mcp/", "headers": { "Authorization": "Bearer 你的_GITHUB_PAT" } } } }
```

**screenshot-to-code**：截圖喜歡的版面產生 HTML + Tailwind 後，只當參考，請 AI 依 `AI_INSTRUCTIONS.md`「AI 工具與畫面檢查」改寫成本專案的 TSX 元件與設計規範，不要直接貼上。

### 型號篩選修正

完整型號須與品名連續對應（例如 AirPods Pro 2），不再從其他裝置的適用清單借用數字。充電座、充電盤與耳機殼會排除；中文「第 2 代」、Pro2 等寫法統一比對。多型號賣場附上待確認原因，預設不視為精準符合；附贈配件不會把本體一起誤排。

同一份飛比公開索引也納入 iOPEN Mall，逐筆標示來源，不額外增加抓取請求。二手／福利品依標題標示，價格及完整規格以商家頁面為準。來源只回配件時會顯示明確說明，不用錯誤商品填補結果。

### 授權

[MIT License](LICENSE)

---

## English

A clean, light-styled shopping search hub for Taiwanese online shops, built with the Next.js App Router, Tailwind CSS and shadcn/ui component patterns. Shared UI components live in `components/ui/` and are imported via `@/components/ui/`.

**Live site:** https://limerence0527.github.io/search/

### Features

- Enter a product name to get search links for Shopee, momo, PChome, Yahoo, Ruten, BigGo, Feebee and Google Shopping.
- Filter by shop / price-comparison platform, and use popular keywords for quick searches.
- Supports `?q=product name`; Ctrl/Cmd + K focuses the search box.
- Mobile layout, keyboard operation and support for reduced-motion settings.

AI calls, API key settings, image recognition and photo upload were removed. The current version clears the old `cp.apiKey`, `cp.model` and `cp.maxUses` values stored in the browser.

Product previews come from a public backend that reads PChome search data and JSON-LD product data on the public momo and Yahoo pages. Each result shows the shop's own image, price and product link; no AI or paid search API is used. Results can be filtered by source and sorted by price, and failed images are indicated.

One page is loaded at a time. If fewer than 60 matching products are found, the backend automatically reads on up to page 3, and "看更多商品" (load more) reads up to page 5. Results are cached for 10 minutes. Different variants, accessories and bundles may appear in the results. Prices are not guaranteed transaction prices; shipping, stock and promotions are as shown on the shop page. Public page formats and access limits may change; a failed source is marked separately and does not affect the others. Products from Shopee, iOPEN Mall, Coupang, ETMall and similar shops come from results publicly indexed by Feebee; prices may be delayed and links go through Feebee before reaching the shop. This is not an official API or a complete real-time search. When there is no data, an empty result is shown; products are never made up.

"只看本商品" (only this product) is on by default: it excludes titles for common accessories, repair parts, single earbuds, and items that do not match the queried generation, model or capacity. Listings that bundle the main product with gifts or add-ons are kept and labelled "組合賣場" (bundle). If the user explicitly searches for an accessory, matching accessories are kept. The filter can be turned off to check products that may have been excluded by mistake. This is title-based rule matching; it cannot prove that every option of a listing matches, and it is not AI authenticity checking.

### Architecture

| Part | Location | Description |
|---|---|---|
| Frontend | `app/`, `components/` | Next.js static export (`output: "export"`) with `basePath` `/search`; build output goes to `out/` |
| Product results | `components/product-results.tsx` | Calls the public backend at `https://price-helper-api.pages.dev/api/search` |
| Backend | `backend/worker.mjs`, `backend/pchome.mjs` | Standard Worker ESM; endpoint `/api/search?q=product name&page=1` |
| Matching rules | `backend/matching.mjs` | Title rules for accessories, model, generation and capacity; run by the frontend, so rule changes take effect after rebuilding the site |
| Tests | `backend/*.test.mjs` | Node.js built-in test runner with mock data for parsing and matching rules |

The backend is currently deployed as the Cloudflare Pages project `price-helper-api` (both files combined into one `_worker.js`). The old backend is still kept; the URL to switch back is in the comment next to the API constant. It can be deployed to any service that supports standard Worker ESM and needs no model or search API key. Free use is limited by the hosting service's quotas and the availability of the source sites.

### Development

Requires Node.js 20.9 or later (the minimum for Next.js 16).

```sh
npm ci
npm run dev
```

Open `http://localhost:3000/search/`.

```sh
npm run build
npm run typecheck
node --test backend/*.test.mjs   # matching rules and source parsing
```

The build writes `out/`. This project uses `/search` as its basePath. To deploy under another path, edit `next.config.ts`.

### Backend deployment (Cloudflare Pages)

1. Combine `backend/worker.mjs` and `backend/pchome.mjs` into a single `_worker.js`.
2. Deploy it to a Cloudflare Pages project.
3. If you use a different URL, update the `API` constant in `components/product-results.tsx` and rebuild the frontend.

The backend's CORS only allows `https://limerence0527.github.io` (see `ORIGIN` in `backend/worker.mjs`); change it if the frontend is hosted on another domain.

### GitHub Pages

The site is still deployed from the root of the branch. When publishing a release, copy the contents of `out/` to the repository root (including `index.html`, `_next/`, `404.html`, etc.) and keep `.nojekyll`; do not update only the source code.

The existing `.github/workflows/pages.yml` only listens to the `main` branch, which is not the current default branch used for deployment.

### Contributing and security

- See [CONTRIBUTING.md](CONTRIBUTING.md) for how to contribute.
- See [SECURITY.md](SECURITY.md) to report a security issue.

### License

[MIT License](LICENSE)
