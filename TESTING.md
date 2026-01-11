# 本地測試指南

本文檔說明如何在本地測試 `@hardanonymous/marquee-selector` 套件。

## 快速開始

### 1. 構建套件

首先，在套件根目錄構建最新版本：

```bash
npm run build
```

### 2. 建立全局連結

在套件根目錄執行：

```bash
npm link
```

這會在全局 npm 中創建一個指向本地套件的符號連結。

### 3. 啟動測試環境

在 `examples` 目錄已經配置好測試環境，只需要執行：

```bash
cd examples
npm install  # 首次需要安裝依賴
npm link @hardanonymous/marquee-selector  # 連結本地套件
npm run dev
```

### 4. 訪問測試頁面

開發伺服器啟動後，在瀏覽器訪問：

- **導航頁**: http://localhost:5173/
- **Vanilla JS**: http://localhost:5173/vanilla/
- **Vue 3**: http://localhost:5173/vue/
- **React**: http://localhost:5173/react/

## 測試功能

在每個範例頁面中，您應該能夠：

1. ✅ 看到隨機分佈的藍色方塊
2. ✅ 拖曳滑鼠創建選取框
3. ✅ 被選中的方塊變為綠色
4. ✅ 顯示選中的元素數量
5. ✅ 使用 "Reset Selection" 按鈕清除選取
6. ✅ 點擊空白處清除選取（觸發 onClearClick）
7. ✅ 打開開發者工具查看 console 日誌

## 開發流程

### 修改源代碼後

1. 重新構建套件：

   ```bash
   npm run build
   ```

2. 刷新瀏覽器測試頁面即可看到更新

> **注意**: 由於使用 `npm link`，examples 會自動使用最新構建的本地版本，無需重新安裝。

### 監聽模式開發

如果需要頻繁修改代碼，可以使用監聽模式：

```bash
# 在套件根目錄
npm run dev
```

這會在文件修改時自動重新構建。

## 清理

測試完成後，如果需要解除連結：

### 在套件根目錄

```bash
npm unlink -g
```

### 在 examples 目錄

```bash
npm unlink @hardanonymous/marquee-selector
```

## 目錄結構

```
marquee-selector/
├── src/                    # 源代碼
├── dist/                   # 構建輸出
├── examples/               # 測試範例
│   ├── package.json       # 統一配置
│   ├── index.html         # 導航頁
│   ├── vanilla/           # Vanilla JS 範例
│   ├── vue/               # Vue 3 範例
│   └── react/             # React 範例
└── ...
```

## 常見問題

### Q: 為什麼需要 npm link？

A: `npm link` 允許在不發布到 npm 的情況下測試本地套件，Vite 可以正確解析 npm 包名（如 `@hardanonymous/marquee-selector`）。

### Q: 為什麼不能直接用相對路徑？

A: 雖然可以使用相對路徑（如 `../../dist/index.mjs`），但這不能真實模擬使用者從 npm 安裝後的使用方式。使用 `npm link` 可以確保測試環境與實際使用環境一致。

### Q: 修改代碼後沒有生效？

A: 確保已執行 `npm run build` 重新構建套件。Vite 只會重新載入 examples 中的代碼，不會自動構建套件源碼。

### Q: 如何測試 TypeScript 類型定義？

A: 在 examples 中的 `.js` 文件裡，IDE（如 VSCode）會自動提供類型提示。如果沒有看到類型提示，檢查 `dist/` 目錄是否包含 `.d.ts` 文件。

## 建議

- 在修改套件後，測試所有三個框架範例以確保兼容性
- 檢查瀏覽器控制台是否有錯誤或警告
- 測試不同的使用場景（多次選取、清除、重複操作等）
- 確認 `onSelectionChange`、`onSelectionEnd`、`onClearClick` 等回調正常觸發
