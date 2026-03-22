# CLAUDE.md — 全球檢測法規工具

## 專案架構
- Backend: FastAPI + SQLModel + SQLite (`backend/`)，port 8000
- Frontend: Next.js 16 + React 19 + Tailwind (`frontend/`)，port 3000
- DB 路徑: `backend/data/regulations.db`（SQLite）
- 語言: 繁體中文為主，使用者是台灣人

## 常用指令
- **首次建置順序**: `make install` → `make seed` → `make dev`
- `make dev` — 同時啟動前後端
- `make test` — 跑全部後端測試 (pytest -v)
- `make test-quick` — 快速測試 (pytest -q)
- `make clean` — 清除 port 8000/3000
- `make seed` — 重新 seed 資料庫
- `make install` — 安裝前後端依賴

## Server 管理 — 避免浪費 token
- **不要反覆重啟 preview server**，它是暫時性的，idle 就會停
- 確認 server 狀態只需 `curl -s http://localhost:8000/api/v1/health`，不要用 Playwright 逐頁驗證
- 重啟前先清 port: `lsof -ti:8000 | xargs kill -9 2>/dev/null`
- 建議使用者用 `make dev` 在終端自行啟動，比 preview server 穩定
- **Server 掛了不需要全頁重驗**，health check 通過即可

## 程式碼慣例
- Router prefix 短寫（如 `/reports`），由 main.py `include_router(prefix="/api/v1")` 統一加前綴
- admin_router 例外：自帶 `/api/v1/admin` 前綴，直接 include 不加 prefix
- Model default_factory 一律用 `lambda: datetime.now(timezone.utc)`，不用已棄用的 `datetime.utcnow`
- 錯誤處理: router 層 try-catch 回傳 HTTPException，service 層 logger.exception

## 測試慣例
- 測試放 `backend/tests/`，用 pytest + TDD（先寫測試再實作）
- 測試隔離: `tmp_engine` fixture 建立獨立 SQLite（參考 test_bsmi_scrape_service.py）
- countries 表 INSERT 需包含 `created_at`（NOT NULL 欄位）
- 目前 45 個測試，修改後必須全部通過

## CJK 中文處理
- PDF (reportlab) 必須用 CJK 字型，否則中文顯示為 ■■■ 豆腐字
- 使用 `report_service.register_cjk_font()`：ArialUni → MSung-Light → STSong-Light
- macOS 系統字型: `/Library/Fonts/Arial Unicode.ttf`（PingFang.ttc 不支援 reportlab）
- Excel (openpyxl) 不需要特別處理中文字型
- BSMI 爬蟲的 title_en 和 title_zh 內容相同（都是中文），這是正常行為

## 跨域注意
- Frontend (3000) → Backend (8000) 是跨域
- `<a download>` 在跨域時被瀏覽器忽略，必須用 fetch + blob + URL.createObjectURL
- CORS 已在 main.py 設定允許 localhost:3000
- 檔案下載統一用 JavaScript blob download（參考 reports/page.tsx handleDownload）

## 資料庫注意
- countries 表 PK 是 `id`（如 "TWN", "USA", "EU"），不是 `country_id`
- regulations 表的 `regulation_code` 無 UNIQUE 約束，查詢用 `LIMIT 1`
- BSMI 爬蟲用 country_id = "TWN"

## BSMI 爬蟲
- URL: `https://www.bsmi.gov.tw/wSite/lp?ctNode=8797&CtUnit=73&BaseDSD=7&mp=1`
- HTML: `div.list > ul > li > a`，regulation_code 從 URL 的 `id=` 或 `lawId=` 取 32 字元 hex
- SSL 憑證有問題，httpx 必須 `verify=False`
- 排程: APScheduler，每週一 02:00 UTC，max_instances=1
- ScrapeLog 記錄狀態: running → success/partial/failed

## Code Review 注意
- 不要全專案掃描，先用 `git diff` 限縮範圍
- 本專案 code review agent 誤報率曾達 75%（16 issue 中 12 個誤報）
- 修正前先用實際 DB 查詢驗證問題是否真的存在，不要盲目修改
