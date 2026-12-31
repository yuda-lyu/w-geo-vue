# 狀態(現況)

本檔為當前已開發功能之最新狀態:各功能做到哪裡、對應之規則帳本條目與測試檔、已知缺口與待辦、最近一次驗證或發布之版本.只記現況,不寫過程(過程寫入 `sgud/exp/experience.md`).

## 版本

- 套件版本 `1.1.107`(`package.json`;HEAD `51d8fce`).
- 晚於 1.1.107(工作樹,2026-12-31,gv1711):資料值一律以文字顯示,標題只有上下標標籤與單位生效(R12);使用端給之鍵名以自有鍵讀取(R13);選項給了而無效者取預設,小數位數 0 有效(R14);圖寬高須大於 0 且圖與外框同尺寸,大筆數之土層、指標、深度剖線可繪製,分級取深度最大之有效列(R15);內容不變之設定不重建圖,參數勾選可於模板寫字面值(R16);各滑桿之延後更新互不取代,元件銷毀後不更新、不下載(R17);註冊標籤改為 `w-plot-2d`.使用端可見之改變列於 README〈Breaking changes〉.
- 晚於 1.1.108(2027-01-01,主控):`AppZoneWSoilColumnWithAnchors.vue` 不再匯入 `lodash-es`,由它產生之 2 個示範頁原本開啟即拋 `ReferenceError`,改後可開啟;`toolg/gExtractHtml.mjs` 轉交 `extra`(w-package-tools 1.1.50).全套 `npm test` 238 passing／0 failing.
- 依賴(實裝):wsemi 1.9.132、w-component-vue 2.5.128、w-geo 1.2.93(`calcLiquefaction`)、w-table-vue 1.0.118(其下 w-aggrid-vue 2.1.109)、w-highcharts-vue 1.0.115;建置與測試用 w-package-tools 1.1.49、w-package-tools-e2e 1.0.107.

## 功能與狀態

| 功能 | 狀態 | 規則帳本 | 測試 |
|---|---|---|---|
| `WSptLiqAnalysis` 表格(欄名/取位/提示經 `WTableEdit` slot,數值欄轉型,過濾器) | 完成 | R01~R04 | `test/e2e-liq-analysis.test.mjs`、`test/unit-cvNumCols.test.mjs` |
| `WSptLiqAnalysis` 分析例外攔截(錯誤訊息 + `error` 事件,首次只發一次) | 完成 | R05 | 同上(R05 三案、E2E-015) |
| `WSptLiqAnalysis` 繪圖參數自動勾選(新勾選方法之 FS/PL/stlTS/stlIY 自動勾選並繪圖,取消則移除;使用者選擇維持) | 完成 | R06 | `test/unit-getKeyStsSelects.test.mjs`、`test/e2e-liq-analysis.test.mjs`(E2E-010~015) |
| 儲存格取位只對有效數字(`'0x10'`、`Infinity`、`'1e400'` 照原樣文字) | 完成 | R03、R04 | `test/unit-cvNumCols.test.mjs` |
| 儲存格文字恆為字串(`NaN` 為 `'NaN'`,無法轉為 JSON 字串者為空字串);-err/-stateFS 欄之 `&`、`<`、`>` 恰轉一次為實體,顯示字元同原文 | 完成(1.1.104 起) | R03 | `test/unit-cvNumCols.test.mjs`、`test/e2e-liq-analysis.test.mjs` |
| 圖序固定(土柱、`keysOrder`、內建順序、首見順序、安全係數比較);`WSptLiqAnalysis` 之 `keysOrder` | 完成(晚於 1.1.104) | R08 | `test/unit-getSts.test.mjs`、`test/e2e-liq-analysis.test.mjs`(E2E-019、020) |
| 表格欄位、欄位型別、參數圖與安全係數比較取自全部列之欄位;列之認定與欄名對照只認自有鍵 | 完成(晚於 1.1.104) | R09 | `test/unit-getSts.test.mjs`、`test/unit-cvNumCols.test.mjs`、E2E-018、027 |
| `WSptLiqAnalysis` 之輸入更新:字面值綁定不重新分析、就地改內容仍更新、同一輪只分析一次、方法勾選與 `.sync` | 完成(晚於 1.1.104) | R11 | E2E-021~026 |
| 液化方法名與 w-geo 一致;不認得之名稱於元件內顯示原因 | 完成(晚於 1.1.104) | R10 | E2E-016、017 |
| 深度、寬高、間距、水位、分級門檻之數值判定(有效數字);缺深度之列不畫點;分級門檻以數值取中點;分級值無效或低於全部門檻不顯示箭頭;層界無效之土層不畫 | 完成(1.1.103 起;土層一項晚於 1.1.104) | R07 | `test/unit-numeric.test.mjs`、`test/e2e-numeric.test.mjs` |
| 資料值以文字顯示、標題之上下標與單位 | 完成(晚於 1.1.107) | R12 | `test/unit-options.test.mjs`、`test/unit-components.test.mjs`、E2E-028、119 |
| 鍵名可含句點、方括號或與物件成員同名(參數名、分級關鍵字、土柱欄位名、圖示代碼、方法名) | 完成(晚於 1.1.107) | R13 | `test/unit-options.test.mjs`、`test/unit-components.test.mjs` |
| 選項之預設與小數位數、圖例邊距 | 完成(晚於 1.1.107) | R14 | `test/unit-options.test.mjs`、`test/unit-components.test.mjs` |
| 圖寬高、大筆數、FS=1 線與分級取用之列 | 完成(晚於 1.1.107) | R15 | `test/unit-numeric.test.mjs`、`test/unit-components.test.mjs`、E2E-101 |
| 內容不變不重建圖;`keyStsSelects` 以內容比較 | 完成(晚於 1.1.107) | R16 | `test/unit-components.test.mjs` |
| 滑桿、下載圖片與銷毀;註冊標籤 | 完成(晚於 1.1.107) | R17 | `test/unit-components.test.mjs`、E2E-120 |
| `WPlot2d`、`WSoilColumn`、`WSoilColumnWithAnchors`、`WSptLiqPlotDepth(s)`、`WSptLiqPlotDepthsWithGrades(AndTools)` | 有渲染、數值判定、文字、勾選與下載案;滑桿以單元測試驗延後更新,未以真滑鼠拖曳;說明彈窗未測 | R07、R12~R17 | `test/e2e-numeric.test.mjs`(E2E-101~120)、`test/unit-numeric.test.mjs`、`test/unit-components.test.mjs` |

## 已知缺口與待辦

- `sptMethodsSelects` 含不認得之方法名時整次分析不成立,且畫面上無對應之勾選項可取消,須由使用端改正(R10).
- 輸入列自有欄名為 `length` 且值為非負整數者,w-geo 輸出之該列只剩少數欄位而不拋錯(計算端,已記 `sgud/feedback/feedback.md`);本套件於傳入前之改欄名已不漏欄.
- 欄名 `__proto__` 不支援(R09).欄名為 `constructor` 等與原型成員同名者,其 `kpHead` 標題含上下標時表頭顯示為原碼(表頭 slot 之 `key` 為加註序號之欄識別碼,已記 `sgud/feedback/feedback.md`);取位、值與圖不受影響.
- `WSptLiqAnalysis` 之 `rows` 不可於模板內寫字面值(R11,README 已寫明);`kpHead`、`kpCvKey` 之標題相同或為 `Geolayer`、`All-cmpFS` 時各圖無法區分,不檢查(README、JSDoc 已寫明).
- 就地替換 `rows` 之某一列(`rows[i] = 新列`)不會觸發重新分析,須整個換新或用 `splice`(Vue 2 之限制,README 已寫明);凍結之 `rows` 亦同.
- `WPlot2d` 之 `options` 內文字原樣交給 Highcharts,是否含標籤由使用端負責(R12).
- 數值過濾比對儲存格原值,非畫面取位值(R04);`-err`/`-stateFS` 欄資料為 HTML 實體字串(R03);`defCellAlighH` 拼錯鍵已移除未改正(R01).
- 取消勾選全部繪圖參數後,不再自動恢復預設勾選(R06).

## 最近一次驗證

- 2026-12-31(gv1711,晚於 1.1.107,工作樹):全套 `npm test` 238 passing、0 failing、0 pending(單元 177、e2e 60〔`e2e-liq-analysis` 40、`e2e-numeric` 20〕、`all.test.mjs` 1);`src`、`test` eslint 0 錯誤;README 格式檢查通過.
- 8 個示範頁新舊對拍:圖 85 張、頁 8 頁皆相同.
- 變異檢查:可變異之改動行 329 行皆至少驗一項;存活者除 4 項等價外皆已補案轉紅.
- 本套件無 pixel baseline,標準圖 0 張變動.
