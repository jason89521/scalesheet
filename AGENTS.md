# ScaleSheet Agent Guide

本檔案作為專案的任務入口，遇到對應情境時請先讀取並遵循指定的 Skill。

## 通用協作規範

- **階段性完成確認**：每次工作告一段落後，主動詢問使用者這項工作是否已經完成；若使用者確認完成，便直接執行 commit 並 push 至遠端（並依循 `release-on-push` 規範判斷是否需要發版）。
- **MVP 開發與驗證規範**：
  - **不預設新增測試**：除非使用者明確要求，否則不主動新增單元、整合或 E2E 測試，也不為了可測性而過度抽象程式碼；若既有測試因刻意調整的 MVP 行為而失敗，先回報並詢問是否更新或移除，不要為了過舊測試而硬改產品程式碼。
  - **改完必跑建置驗證**：每次修改產品程式碼後，必須執行 `pnpm build` 確認 TypeScript 與 Vite 打包無誤，避免推上 GitHub Actions 才發現 build fail。
- **套件與執行環境預設使用 LTS**：每次安裝新套件或設定執行環境（如 Node.js、pnpm、GitHub Actions 等）時，預設一律使用最新的 **Active LTS** 版本；對於沒有獨立 LTS 分支的 npm 套件，則預設安裝最新的穩定版（`latest`），避免使用 alpha / beta / rc 等預覽版本。

## Skills 導覽

| 任務情境 | 必須使用的 Skill | 說明 |
| :--- | :--- | :--- |
| 實作新功能、UI 變更或非瑣碎修改前 | [`mvp-grill-implement`](.agents/skills/mvp-grill-implement/SKILL.md) | 以設計樹分輪追問（搭配 MVP 剪枝）收斂所有關鍵決策，輸出摘要並確認後再開始實作。 |
| 執行 `git push` 推送至遠端 `main` 前 | [`release-on-push`](.agents/skills/release-on-push/SKILL.md) | 只要變更包含產品檔案（非僅修改 agent files）且使用者未要求跳過發版，必先更新版號與 `CHANGELOG.md`、建立 tag 並連同推送。 |
