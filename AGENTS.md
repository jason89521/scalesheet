# ScaleSheet Agent Guide

本檔案作為專案的任務入口，遇到對應情境時請先讀取並遵循指定的 Skill。

## 通用協作規範

- **階段性完成確認**：每次工作告一段落後，主動詢問使用者這項工作是否已經完成；若使用者確認完成，便直接執行 commit 並 push 至遠端（並依循 `release-on-push` 規範處理發版）。

## Skills 導覽

| 任務情境 | 必須使用的 Skill | 說明 |
| :--- | :--- | :--- |
| 實作新功能、UI 變更或非瑣碎修改前 | [`mvp-grill-implement`](.agents/skills/mvp-grill-implement/SKILL.md) | 先進行簡短需求訪談收斂 MVP 範圍，實作時預設不額外新增測試。 |
| 執行 `git push` 推送至遠端 `main` 前 | [`release-on-push`](.agents/skills/release-on-push/SKILL.md) | 除非使用者明確要求跳過發版，否則必先更新版號與 `CHANGELOG.md`、建立 tag 並連同推送。 |
