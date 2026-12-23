# 回饋

任務中發現之自有套件、全域技能、全域設定之調整提案;只增不改,處置結果另記一列.

| 日期 | 類別 | 對象 | 內容 | 依據 |
|---|---|---|---|---|
| 2026-12-22 | 自有套件 | w-component-vue `WLevelGrade` | `value` 為 `null`(未給分級值,亦為其 prop 預設)時,以 `low <= value && value <= up` 判定,`null` 被當 0,箭頭指向含 0 之級;建議 `value` 非有效數字時不顯示箭頭 | `node_modules/w-component-vue/src/components/WLevelGrade.vue:210-216`(2.5.119,未向 registry 確認最新版);本套件以 `value=NaN` 迴避值無效之情形,值有效但低於全部門檻時仍為 `null` |
| 2026-12-22 | 全域技能 | `role-coder-for-validate`(對拍工具) | 對拍兩份來源路徑不同之 Vue 元件建置時,DOM 之 `data-v-<8 碼>` 樣式雜湊與元件庫指令之亂數 id 會使全部案例判為不同;建議列入正規化清單,並先以同一建置對拍(應 0 差異)驗量法 | 本輪元件對拍首輪 19/24 因亂數 id 判異,第二輪改前改後首案因 `data-v-` 判異 |
