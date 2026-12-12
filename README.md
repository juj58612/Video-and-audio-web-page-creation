# 學校活動影音網頁計畫

每年可重複使用的「學校活動影音網頁」產生器（第一個應用：國小運動會）。

- 相片放 Google 相簿、影片放 Google 雲端硬碟，首頁按鈕連到分享連結
- 首頁放在 GitHub Pages
- 後台設定：網頁名稱、日期、工作人員、各活動的相片／影片連結；連結留空的按鈕不顯示

## 目前內容

設計階段的預覽版（佔位內容）：

- `index.html`：預覽入口
- `preview/style-a.html`、`style-b.html`、`style-c.html`：三款首頁風格
- `preview/admin.html`、`preview/style-library.html`：後台樣式稿

## 影音網頁產生器（後台）

正式版放在 Claude：https://claude.ai/artifact/JxWVtKwUtL6JbyVT6YiQnp
`generator/` 是它的原始碼備份（`sitegen.js` 負責把設定轉成首頁 HTML）。
