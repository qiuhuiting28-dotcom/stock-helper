# 台股看盤小幫手（線上版）

給長輩看盤的一頁式網站：大字、紅漲綠跌、每檔數字都有白話說明、可自己增刪自選股、可試算買賣價。
資料每天自動更新，手機／平板打開網址就能看。

## 檔案

| 檔案 | 作用 |
|---|---|
| `index.html` | 網站本體（讀 `data.json`） |
| `update.py` | 抓行情的腳本（Yahoo Finance + 證交所） |
| `data.json` | 行情資料（由腳本產生，Actions 會自動更新） |
| `quotes.json` | 即時報價（盤中每 5 分鐘由證交所 MIS 抓，只有價格/量與指數） |
| `manifest.json` | PWA 設定（App 名稱、圖示、standalone 開法） |
| `sw.js` | Service Worker（離線可看、頁面網路優先） |
| `icon-192.png`／`icon-512.png`／`icon-maskable-512.png`／`apple-touch-icon.png` | App 圖示 |
| `.github/workflows/update.yml` | 盤中每 5 分鐘抓即時價；09:03、13:43 完整重算 |

## 安裝到手機桌面（PWA）

- **Android（Chrome）**：開網站 → 右上 ⋮ →「安裝應用程式」／頁面上方會出現「📲 安裝」按鈕，按一下就好。
- **iPhone／iPad（Safari）**：開網站 → 下方「分享」→「加入主畫面」→「新增」。（按頁面上的「📲 安裝」也會顯示提醒）
- 安裝後是獨立視窗、沒有網址列；離線時還看得到上次的資料（Service Worker 快取），開回來會自動抓最新。
- Chrome 要能安裝的條件都已具備：manifest（192／512 圖示、standalone）＋ Service Worker（有 fetch handler）＋ HTTPS（GitHub Pages）。

## 部署到 GitHub Pages（一次就好）

1. 到 https://github.com/new 建立一個 **Public** repo，例如 `stock-helper`。
2. 把這 4 個檔案上傳（或用 git push）。
3. repo → **Settings → Pages** → Source 選 **Deploy from a branch** → Branch: `main` / `/ (root)` → Save。
4. 等 1～2 分鐘，網址會是：
   `https://<你的帳號>.github.io/stock-helper/`
5. repo → **Actions** 分頁確認 `update-data` 有跑過；之後每個交易日 09:05、13:45 會自動更新 `data.json`。

> 手機／平板直接打開上面那個網址即可，會自動載入最新資料。

## 自動更新時間

- **盤中每 5 分鐘（09:00–13:35 台北）**：只抓即時價 → `quotes.json`（價格、開高低、成交量、加權指數）。
- **收盤後**：完整重算 `data.json`（日線、5/20/60/240 日均線、區間、殖利率、三大法人）。
- 網頁右上「🔄 更新報價」會立刻重抓 `data.json` ＋ `quotes.json`，**並直接向證交所要當日收盤行情**（`twse.com.tw` 開放跨網域讀取）；頁面開著時每 5 分鐘也會自己更新一次。
- 週六日不跑；國定假日跑到的話，抓到的是最近一個交易日，數字不會亂跳。

### ⚠ GitHub 排程不可靠（2026-08 起）

GitHub Actions 的 `schedule` 目前會延遲好幾小時、常常整天不跑（見 github/community discussions #207346），
所以 `update.yml` 裡的 cron 只能當備援。現在靠兩層補救：

1. **網頁自己抓證交所收盤資料**：`data.json` 比證交所舊時，按「更新報價」會直接用證交所當日收盤價（上市股、加權指數、三大法人）覆蓋；`data.json` 比較新就不動。
2. **本機排程派工**：`~/AppData/Local/hermes/scripts/stock_helper_poke.py` 在台北交易時段每 5 分鐘叫一次 `workflow_dispatch`（Hermes 內建 cron `stock-helper-poke`）。
   Hermes 有開著、電腦沒睡才會跑；電腦關著時就只剩上面第 1 層，盤中即時價會停在上一次跑到的時候。

手動補跑：`gh workflow run update.yml --repo qiuhuiting28-dotcom/stock-helper -f mode=full`（約 2.5 分鐘）。

GitHub 的排程用 UTC，換算已寫在 workflow 裡；實際觸發可能延遲幾分鐘屬正常。

## 收錄哪些股票

自動取「成交金額前 120 名」的上市股票，再加上 `update.py` 的 `DEFAULT_WATCH`（預設持股）。

- 要調檔數：改 `TOP_N`（預設 120）。
- 要固定保留某檔：把代號加進 `DEFAULT_WATCH`。
- 網頁「＋新增股票」從這些股票裡挑；清單外想加的，把代號加進 `DEFAULT_WATCH` 再讓 Actions 跑一次即可。

## 想在自己電腦先看

在資料夾開終端機：

```
python update.py data.json
python -m http.server 8000
```

瀏覽器開 http://localhost:8000/ 。（直接雙擊 index.html 會被瀏覽器擋住讀取 data.json，要透過 http 伺服器。）

## 注意

- 資料來源 Yahoo Finance 為非官方免費來源，偶爾延遲或被限流；證交所為官方來源（三大法人）。
- 支撐／壓力取「近 30 日最低／最高」，是簡化版，不是精密技術分析。
- 年線（240 日）建議用還原股價看，除息跳空會讓長期均線失真。
- 本工具只做整理與白話說明，不構成買賣建議。
