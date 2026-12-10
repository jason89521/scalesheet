# ScaleSheet Agent Guide

本檔案作為專案的任務入口，遇到對應情境時請先讀取並遵循指定的 Skill。

## 通用協作規範

- **階段性完成確認**：每次工作告一段落後，主動詢問使用者這項工作是否已經完成；若使用者確認完成，便直接執行 commit 並 push 至遠端（並依循 `release-on-push` 規範判斷是否需要發版）。
- **套件與執行環境預設使用 LTS**：每次安裝新套件或設定執行環境（如 Node.js、pnpm、GitHub Actions 等）時，預設一律使用最新的 **Active LTS** 版本；對於沒有獨立 LTS 分支的 npm 套件，則預設安裝最新的穩定版（`latest`），避免使用 alpha / beta / rc 等預覽版本。

## Skills 導覽

| 任務情境 | 必須使用的 Skill | 說明 |
| :--- | :--- | :--- |
| 實作新功能、UI 變更或非瑣碎修改前 | [`mvp-grill-implement`](.agents/skills/mvp-grill-implement/SKILL.md) | 先進行簡短需求訪談收斂 MVP 範圍，實作時預設不額外新增測試。 |
| 執行 `git push` 推送至遠端 `main` 前 | [`release-on-push`](.agents/skills/release-on-push/SKILL.md) | 只要變更包含產品檔案（非僅修改 agent files）且使用者未要求跳過發版，必先更新版號與 `CHANGELOG.md`、建立 tag 並連同推送。 |
