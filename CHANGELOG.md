# Changelog

本專案的所有重要變更都會記錄在此檔案中。版號遵循 [Semantic Versioning](https://semver.org/)，並由 GitHub Actions 依據此檔案自動發布 GitHub Release。

## [0.1.0] - 2026-12-10

### 新增
- **ScaleSheet MVP 首版上線**：專為 iPad 譜架練琴打造的離線優先 PWA，支援暖白紙張視覺風格與本機 IndexedDB 譜面儲存，並內建 *Stella By Starlight* 範例譜方便直接上手。
- **極簡 Real Book 製譜介面**：採用低音譜號（Bass Clef）與 4/4 拍排版，支援每小節 1～2 個和弦輸入與即時和弦組成音解析，並可自由增減小節。
- **Scale 標記與雙模式練習**：支援常用音階自動補全與自訂標記，並提供「顯示模式」與「練習模式（隱藏 Scale）」一鍵切換。
- **雙層疊加五線譜推算空間**：點擊任一和弦即可開啟推算視窗，將曲子主調音階與和弦音階疊加顯示於低音譜號五線譜上，清楚對照升降變化與雙層級數。
- **GitHub Pages 與自動化發布流程**：建立 GitHub Pages 自動部署 workflow，並新增自動擷取 `CHANGELOG.md` 發布 GitHub Release 的工作流程。
