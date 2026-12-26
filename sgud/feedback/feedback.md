# 回饋

任務中發現之自有套件、全域技能、全域設定之調整提案;只增不改,處置結果另記一列.

| 日期 | 類別 | 對象 | 內容 | 依據 |
|---|---|---|---|---|
| 2026-12-22 | 自有套件 | w-component-vue `WLevelGrade` | `value` 為 `null`(未給分級值,亦為其 prop 預設)時,以 `low <= value && value <= up` 判定,`null` 被當 0,箭頭指向含 0 之級;建議 `value` 非有效數字時不顯示箭頭 | `node_modules/w-component-vue/src/components/WLevelGrade.vue:210-216`(2.5.119,未向 registry 確認最新版);本套件以 `value=NaN` 迴避值無效之情形,值有效但低於全部門檻時仍為 `null` |
| 2026-12-22 | 全域技能 | `role-coder-for-validate`(對拍工具) | 對拍兩份來源路徑不同之 Vue 元件建置時,DOM 之 `data-v-<8 碼>` 樣式雜湊與元件庫指令之亂數 id 會使全部案例判為不同;建議列入正規化清單,並先以同一建置對拍(應 0 差異)驗量法 | 本輪元件對拍首輪 19/24 因亂數 id 判異,第二輪改前改後首案因 `data-v-` 判異 |
| 2026-12-26 | 自有套件(處置結果) | w-component-vue `WLevelGrade` | 2026-12-22 所提之 `value` 為 `null` 時箭頭指向含 0 之級,已於 2.5.120 起改為非有效數字不顯示箭頭 | 實裝 2.5.121 之 `WLevelGrade.vue`;本套件 E2E-117 |
| 2026-12-26 | 自有套件 | w-geo `calcLiquefaction.calc` | 輸入列自有欄名為 `length` 者(數值),輸出之該列只剩 3 個欄位,安全係數等皆不見而不拋錯;建議列之逐欄走訪改以自有鍵為準 | 夾具第 1 列加 `length: 3`,方法 `sptHBF2017`,w-geo 1.2.91 |
| 2026-12-26 | 自有套件 | w-aggrid-vue `setobj` 與表頭 slot 之 `key` | 欄名與原型成員同名(例如 `constructor`)而 `opt.kpHead` 等對照表未給者,以 `haskey`(含原型鏈)查得函數,表頭成為函數原文;建議改以自有鍵判斷.另 ag-grid 對此類欄名之 `colId` 會加註序號(`constructor_1`),`head-render`、`head-tooltip` slot 之 `key` 取自 `colId` 而與 `opt.keys` 不符(`cell-render`、`cell-tooltip` 取自 `field`,無此問題);建議改取 `field` | `node_modules/w-aggrid-vue/src/components/WAggridVue.vue` 之 `setobj`、`HeaderSlotRenderer`(2.1.103,為私有倉庫之最新版);本套件以每欄皆給予標題迴避前者(E2E-027) |
| 2026-12-26 | 自有套件 | wsemi `getltdtkeys` | 逐列判斷是否為 String 包裝物件時以拋錯後攔截判定,1 萬列 × 60 欄時約 28 ms,佔該函數 44 ms 之六成;建議原型為 `Object.prototype` 或 `null` 之一般物件先行放行,其餘才作此判定 | Node.js 26,同一批資料去除該判斷為 16 ms;wsemi 1.9.127 |
