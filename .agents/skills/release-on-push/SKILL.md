---
name: release-on-push
description: >-
  MANDATORY before running `git push` to push changes to the remote `main` branch,
  unless the user explicitly asks to skip release (不要發版 / skip release) or all
  changed files are agent-only files (e.g. `AGENTS.md`, `.agents/**`).
  Handles SemVer version bumping in `package.json`, writing Traditional Chinese
  release notes in `CHANGELOG.md`, tagging `vX.Y.Z`, and pushing both `main` and
  the tag to trigger GitHub Release automation.
---

# Push 至 Remote 時自動發版規範

**每次執行 `git push` 將變更推送到遠端 `main` 分支前**，請先依序確認是否需要發版，若需要則完成以下發版流程：

## 0. 判斷是否需要發版（跳過條件）

先檢查本次待推送的變更檔案（例如比對上一個 release tag：`git diff --name-only $(git describe --tags --abbrev=0)..HEAD`，或比對 `origin/main..HEAD`）。

符合下列**任一條件**時，**直接跳過發版流程**（僅執行 `git push origin main`，不更新版號、`CHANGELOG.md` 與 tag）：

1. 使用者明確要求「不要發版 / skip release」。
2. **所有變更檔案皆為 Agent 相關檔案**（例如 `AGENTS.md`、`.agents/**`、`CLAUDE.md`、`.claude/**`），未異動任何產品或建置／部署相關檔案。

只要變更包含任何**非 Agent 檔案**（如 `src/**`、`public/**`、`index.html`、`package.json`、`pnpm-lock.yaml`、建置設定或 `.github/workflows/**` 等），即視為產品相關變更，必須執行以下發版流程。

## 1. 決定下一個 SemVer 版號

參考 `package.json` 的 `version` 與現有 git tags：

- **Minor（`X.(Y+1).0`）**：包含使用者可見的新功能或主要行為擴充。
- **Patch（`X.Y.(Z+1)`）**：Bug 修復、UI 微調、重構、效能優化、文件或 CI/設定調整。
- **Major（`(X+1).0.0`）**：僅在使用者明確要求或出現重大不相容變更時使用。
- 若目前 `package.json` 的版號尚未建立過對應 git tag，則直接使用該版號。

## 2. 更新版號與 `CHANGELOG.md`

- 更新 `package.json` 中的 `version` 欄位。
- 在專案根目錄的 `CHANGELOG.md` 最上方新增該版本區塊，格式如下：

  ```markdown
  ## [X.Y.Z] - YYYY-MM-DD

  ### 新增
  - ...

  ### 調整
  - ...

  ### 修復
  - ...
  ```

- **內容品質要求**：
  - 一律使用**繁體中文**撰寫。
  - 以**給人看的有意義摘要**說明改了什麼與帶來什麼效果／解決什麼問題，不可直接貼上原始 commit 標題敷衍了事。
  - 僅保留有實際項目的子分類（`新增`、`調整`、`修復`），不要留下空白分類。

## 3. 建立 Tag 並連同推送

- 將 `package.json` 與 `CHANGELOG.md` 的更新納入 commit。
- 建立對應的 git tag：`git tag vX.Y.Z`（例如 `v0.1.1`）。
- 同時推送分支與 tag：`git push origin main vX.Y.Z`。
- 推送後由 `.github/workflows/release.yml` 自動擷取 `CHANGELOG.md` 中對應版本的內容並發布 GitHub Release。
