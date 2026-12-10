# Changelog

本專案的所有重要變更都會記錄在此檔案中。版號遵循 [Semantic Versioning](https://semver.org/)，並由 GitHub Actions 依據此檔案自動發布 GitHub Release。

## [0.2.2] - 2026-12-11

### 調整
- **補齊內建 *Stella By Starlight* 完整 32 小節範例譜**：將預設範例譜由原本前半段（16 小節）擴充為完整的 32 小節 Bb 大調和弦進行（含後半段 C–D 段的和弦與對應 Scale 標記），並遞增範例資料版本號（`SAMPLE_VERSION`），讓既有使用者重新開啟後也能自動更新為完整版範例譜。

## [0.2.1] - 2026-12-11

### 調整
- **全面升級套件與建置環境至最新 LTS／穩定版**：將所有前端與開發依賴升級至最新穩定版（含 Vite 8、TypeScript 7、Vitest 5、vite-plugin-pwa 2、lucide-react 1.x 與 `@vitejs/plugin-react` 6），並補齊 `src/vite-env.d.ts` 以相容 TypeScript 7 嚴格匯入檢查。
- **升級 CI 執行環境與 GitHub Actions**：新增 `.nvmrc` 統一鎖定 Node.js 26（Active LTS），將 GitHub Actions 升級至最新主版（`actions/checkout@v7`、`actions/setup-node@v7`、`actions/upload-pages-artifact@v5`），並於部署 workflow 加入 `paths-ignore`，避免僅修改 Agent 設定檔時觸發多餘的 GitHub Pages 部署。
- **更新 AI 協作與發版條件規範**：於 `AGENTS.md` 明訂安裝套件與設定執行環境預設使用 Active LTS／最新穩定版，並在 `release-on-push` 規範中新增「僅異動 Agent 設定檔時跳過發版」條件。

## [0.2.0] - 2026-12-11

### 調整
- **改為 iRealPro 風格單頁純和弦譜面**：移除主畫面的 VexFlow 五線譜渲染，改以每行 4 小節的純和弦網格搭配左右實線小節線與結尾雙線呈現，保留暖色紙張淺色風格與精簡 Scale 標籤（練習模式可一鍵隱藏，點擊和弦仍可開啟雙層疊加五線譜推算彈窗）。
- **單頁免滾動與統一格子比例**：瀏覽與練習模式鎖定視窗高度（`100dvh`），並以 32 小節（8 行）為基準均分版面，無需滾動即可一覽全曲和弦；無論曲子小節數多寡、或單小節內含 1～2 個和弦，所有和弦格高度與字體大小皆保持一致。
- **編輯模式維持可捲動輸入**：切換至「編輯譜面」時自動切回可捲動卡片編輯介面，方便在小螢幕與行動裝置上輸入和弦與增刪小節。

## [0.1.1] - 2026-12-11

### 調整
- **精簡 AI 協作入口與模組化 Skills**：將 `AGENTS.md` 重構為精簡的任務導覽入口，並將發版流程與 MVP 需求訪談規範拆分為按需載入的獨立 Skills（`release-on-push`、`mvp-grill-implement`），降低日常對話的 context 負擔。
- **新增階段性完成確認規範**：在 `AGENTS.md` 中明訂每次工作告一段落後主動確認是否完成，確認後即自動 commit 並推送至遠端。

## [0.1.0] - 2026-12-10

### 新增
- **ScaleSheet MVP 首版上線**：專為 iPad 譜架練琴打造的離線優先 PWA，支援暖白紙張視覺風格與本機 IndexedDB 譜面儲存，並內建 *Stella By Starlight* 範例譜方便直接上手。
- **極簡 Real Book 製譜介面**：採用低音譜號（Bass Clef）與 4/4 拍排版，支援每小節 1～2 個和弦輸入與即時和弦組成音解析，並可自由增減小節。
- **Scale 標記與雙模式練習**：支援常用音階自動補全與自訂標記，並提供「顯示模式」與「練習模式（隱藏 Scale）」一鍵切換。
- **雙層疊加五線譜推算空間**：點擊任一和弦即可開啟推算視窗，將曲子主調音階與和弦音階疊加顯示於低音譜號五線譜上，清楚對照升降變化與雙層級數。
- **GitHub Pages 與自動化發布流程**：建立 GitHub Pages 自動部署 workflow，並新增自動擷取 `CHANGELOG.md` 發布 GitHub Release 的工作流程。
