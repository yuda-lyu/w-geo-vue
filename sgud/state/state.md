# 狀態(現況)

本檔為當前已開發功能之最新狀態:各功能做到哪裡、對應之規則帳本條目與測試檔、已知缺口與待辦、最近一次驗證或發布之版本.只記現況,不寫過程(過程寫入 `sgud/exp/experience.md`).

## 版本

- 套件版本 `1.1.102`(`package.json`;HEAD `176ec93`,2026-12-21).
- 晚於 1.1.102(工作樹,未提交):數值判定改用有效數字、缺深度之列不畫點(R07);另有主控升級之 `wsemi` ^1.9.122(`package.json`、`package-lock.json`).
- 依賴(實裝):wsemi 1.9.122、w-component-vue 2.5.119、w-geo 1.2.88(`calcLiquefaction`)、w-table-vue 1.0.109(其下 w-aggrid-vue 2.1.101)、w-highcharts-vue 1.0.110;測試用 w-package-tools-e2e 1.0.97.

## 功能與狀態

| 功能 | 狀態 | 規則帳本 | 測試 |
|---|---|---|---|
| `WSptLiqAnalysis` 表格(欄名/取位/提示經 `WTableEdit` slot,數值欄轉型,過濾器) | 完成 | R01~R04 | `test/e2e-liq-analysis.test.mjs`、`test/unit-cvNumCols.test.mjs` |
| `WSptLiqAnalysis` 分析例外攔截(錯誤訊息 + `error` 事件,首次只發一次) | 完成 | R05 | 同上(R05 三案、E2E-015) |
| `WSptLiqAnalysis` 繪圖參數自動勾選(新勾選方法之 FS/PL/stlTS/stlIY 自動勾選並繪圖,取消則移除;使用者選擇維持) | 完成 | R06 | `test/unit-getKeyStsSelects.test.mjs`、`test/e2e-liq-analysis.test.mjs`(E2E-010~015) |
| 儲存格取位只對有效數字(`'0x10'`、`Infinity`、`'1e400'` 照原樣文字) | 完成 | R03、R04 | `test/unit-cvNumCols.test.mjs` |
| 深度、寬高、間距、水位、分級門檻之數值判定(有效數字);缺深度之列不畫點;分級門檻以數值取中點;無效分級值不顯示箭頭 | 完成(晚於 1.1.102) | R07 | `test/unit-numeric.test.mjs`、`test/e2e-numeric.test.mjs` |
| `WPlot2d`、`WSoilColumn`、`WSoilColumnWithAnchors`、`WSptLiqPlotDepth(s)`、`WSptLiqPlotDepthsWithGrades(AndTools)` | 有渲染與數值判定案;互動(勾選、滑桿、下載、popup)未測 | R07 | `test/e2e-numeric.test.mjs`(E2E-101~115) |

## 已知缺口與待辦

- 土柱圖之層 `depthStart`/`depthEnd` 無效時,`WSegmentsVertical` 仍將該層畫自 0(本套件原樣轉傳,刻意不濾;主控裁定 2026-12-23).
- `WLevelGrade`(w-component-vue)將 `value: null` 當 0:分級值有效但低於最低門檻時箭頭指向含 0 之級(現行行為,已記 `sgud/feedback/feedback.md`).
- `kpDig` 之位數值須為非負整數(wsemi `dig` 對其他值回空字串,該欄整欄空白;屬使用端輸入,未防護).
- 數值過濾比對儲存格原值,非畫面取位值(R04);`-err`/`-stateFS` 欄資料為 HTML 實體字串(R03);`defCellAlighH` 拼錯鍵已移除未改正(R01).
- 取消勾選全部繪圖參數後,不再自動恢復預設勾選(R06).

## 最近一次驗證

- 2026-12-23 gv1087(晚於 1.1.102,工作樹):全套 `npm test` 88 passing、0 failing;改動檔 eslint 0;`readme-lint` 通過.
- 本套件無 pixel baseline,標準圖 0 張變動.
