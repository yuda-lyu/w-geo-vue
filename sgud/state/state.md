# 狀態(現況)

本檔為當前已開發功能之最新狀態:各功能做到哪裡、對應之規則帳本條目與測試檔、已知缺口與待辦、最近一次驗證或發布之版本.只記現況,不寫過程(過程寫入 `sgud/exp/experience.md`).

## 版本

- 套件版本 `1.1.104`(`package.json`;HEAD `fcb4e97`).
- 晚於 1.1.104(工作樹,未提交):液化方法名隨 w-geo 改為 `sptJRA1996`、`sptJRA2017`(R10);圖序固定並可由 `keysOrder` 指定(R08);表格欄位、欄位型別與圖取自全部列之欄位(R09);`getSts` 列為公開路徑(README),沒有任何有效層界時 `depthMin`、`depthMax` 為 `null`(R07);層界無效之土層不畫,且不與有效土層合併(R07);`WSptLiqAnalysis` 之設定以內容比較、同一輪改變多項輸入只分析一次、相同內容之 `sptMethodsSelects` 不覆寫使用者之勾選(R11).
- 依賴(實裝):wsemi 1.9.127、w-component-vue 2.5.121、w-geo 1.2.91(`calcLiquefaction`)、w-table-vue 1.0.111(其下 w-aggrid-vue 2.1.103)、w-highcharts-vue 1.0.111;測試用 w-package-tools-e2e 1.0.101.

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
| `WPlot2d`、`WSoilColumn`、`WSoilColumnWithAnchors`、`WSptLiqPlotDepth(s)`、`WSptLiqPlotDepthsWithGrades(AndTools)` | 有渲染與數值判定案;互動(勾選、滑桿、下載、popup)未測 | R07 | `test/e2e-numeric.test.mjs`(E2E-101~118);`WPlot2d` 之圖寬高另有 `test/unit-numeric.test.mjs` 四案 |

## 已知缺口與待辦

- `sptMethodsSelects` 含不認得之方法名時整次分析不成立,且畫面上無對應之勾選項可取消,須由使用端改正(R10).
- 輸入列自有欄名為 `length` 且值為非負整數者,w-geo 輸出之該列只剩少數欄位而不拋錯(計算端,已記 `sgud/feedback/feedback.md`);本套件於傳入前之改欄名已不漏欄.
- 欄名 `__proto__` 不支援(R09).欄名為 `constructor` 等與原型成員同名者,其 `kpHead` 標題含上下標時表頭顯示為原碼(表頭 slot 之 `key` 為加註序號之欄識別碼,已記 `sgud/feedback/feedback.md`);取位、值與圖不受影響.
- `WSptLiqAnalysis` 之 `rows` 不可於模板內寫字面值(R11,README 已寫明);`kpHead`、`kpCvKey` 之標題相同或為 `Geolayer`、`All-cmpFS` 時各圖無法區分,不檢查(README、JSDoc 已寫明).
- `WSptLiqPlotDepthsWithGradesAndTools` 之 `keyStsSelects` 於模板內寫字面值時,父層重繪會清掉使用者之參數勾選(與 R11 之方法勾選同類,尚未處理);`WSptLiqAnalysis` 以 `.sync` 綁定內部資料,不受影響.
- `kpDig` 之位數值須為非負整數(wsemi `dig` 對其他值回空字串,該欄整欄空白;屬使用端輸入,未防護).
- 數值過濾比對儲存格原值,非畫面取位值(R04);`-err`/`-stateFS` 欄資料為 HTML 實體字串(R03);`defCellAlighH` 拼錯鍵已移除未改正(R01).
- 取消勾選全部繪圖參數後,不再自動恢復預設勾選(R06).

## 最近一次驗證

- 2026-12-26(晚於 1.1.104,工作樹):全套 `npm test` 148 passing、0 failing、0 pending(單元 90、e2e 57〔`e2e-liq-analysis` 39、`e2e-numeric` 18〕、`all.test.mjs` 1);`src`、`test` eslint 0 錯誤;`readme-lint` 通過.
- 本套件無 pixel baseline,標準圖 0 張變動.
