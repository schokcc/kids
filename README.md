# 童樂港灣｜全港幼兒至初小放電好去處（GitHub Pages PWA）

專為香港家長設計的純前端 PWA 網頁 App，收錄全港 18 區 **163 個**幼兒至初小（0–9 歲）放電場地（當中 **88% 完全免費**，連政府平價場地共佔 **91%**），強調免費設施優先，附港鐵出口、巴士路線、GPS 距離計算、康文署今日保養日自動提示，以及三級 BB 車友善度。

## 上載到 GitHub Pages 步驟（3 分鐘完成）

1. 在 GitHub 建立一個新 Repository（例如 `hk-kids-play`）。
2. 將本資料夾所有檔案（包含隱藏檔 `.nojekyll` 及 `icons/` 資料夾）推送到 `main` 分支：
   ```bash
   git init
   git add .
   git commit -m "Initial release: HK Kids Play PWA"
   git branch -M main
   git remote add origin https://github.com/<你的用戶名>/hk-kids-play.git
   git push -u origin main
   ```
3. 進入 Repository 的 **Settings → Pages**：
   - **Build and deployment → Source**：選 `Deploy from a branch`
   - **Branch**：選 `main` / `/ (root)` → 按 **Save**
4. 等約 1–2 分鐘，開啟 `https://<你的用戶名>.github.io/hk-kids-play/` 即可使用（自動啟用 HTTPS，GPS 定位與 PWA 離線快取即刻生效）。

## iOS Safari「加入主畫面」避坑設計清單

本專案已針對 GitHub Pages 子路徑及 iOS Standalone PWA 常見限制逐項處理：

- **相對路徑 `./`**：`manifest.webmanifest`、`sw.js`、圖示及 CSS/JS 全採相對路徑，不會在 `github.io/<repo>/` 出現 404。
- **不透明實體 PNG 圖示**：提供 `180×180` 實體不透明背景 `icons/apple-touch-icon.png`（避免 iOS 忽略 SVG 或把透明背景變黑框）。
- **零外部 CDN**：完全移除外部 Tailwind／字體 CDN，避免離線白屏或 CSP 封鎖。
- **安全區域與 `100dvh`**：配置 `viewport-fit=cover` 與 `env(safe-area-inset-top/bottom)`，避開動態島與底部 Home Indicator。
- **防止 iOS 輸入框自動放大**：手機版 `<input>` 與 `<select>` 均設 `16px`，避免搜尋或篩選時觸發畫面縮放卡死。
- **iOS Modal 防穿透捲動**：彈窗開啟時鎖定背景 `scrollY`，關閉時無縫復原位置。
- **不卡死舊版（Service Worker 策略）**：`index.html` 採 Network-First 策略，並內置「發現新版本・立即更新」提示條，解決 iOS 主畫面 App 沒有重新整理掣的問題。
- **外部地圖與電話不劫持 App**：Apple 地圖／Google Maps 採 `target="_blank" rel="noopener noreferrer"` 開啟，康文署查詢電話支援 `tel:` 一鍵直撥。
- **App 內置瀏覽器偵測**：若家長經 WhatsApp／IG 打開連結，會明確提醒先「在 Safari 開啟」才能加入主畫面。
- **清單備份防 7 日清除**：支援將收藏清單轉成 `#list=...` 網址分享或備份，免受 iOS 儲存空間清理影響。

## 更新場地資料後如何通知 iOS 用戶？

如日後修改了 `data.js` 或 `styles.css`，請順手把 `sw.js` 內的 `CACHE_NAME` 版本號加一（例如改為 `hk-kids-play-v2.0.1`）再 push，iOS 主畫面用戶重新打開時便會自動見到更新提示條。
