# 規則帳本:顯示、選項讀取與元件更新(R12～R17)

本檔為 `rulebook.md` 之分冊,收晚於 1.1.107 之規則.格式同主檔:規則、盤點指令(可重跑)、站點全集與判準、對應測試.盤點指令皆於套件根以 Git Bash 執行,`src/App*.vue` 為示範頁,不列入.

### R12 資料值一律以文字顯示;標題只有上下標標籤與單位生效

- 規則:①來自使用端資料之值(儲存格、提示框)交給 `v-html` 或圖表之 HTML 標籤前,先經 `src/js/escapeHTML.mjs` 轉為文字;②標題類文字(軸標題、線名〔即圖例與提示框之名稱〕、表格欄名、參數勾選項)於**顯示處**經 `src/js/title2html.mjs` 轉換一次,只有 `sub`、`sup` 標籤與作為單位之平方立方生效,其餘標籤、實體字樣與 `&` 照原字元顯示;③其餘文字(群組名、分級標題與說明、土柱說明、指標文字)用文字插值.
- `title2html` 之結果不可用於識別鍵、不可傳給另一個元件作標題,否則會重複轉換;圖之 `key`、`getSts` 之輸出維持原文.
- 單位之判定(`src/js/spc2html.mjs` 之 `REG_UNIT`):`m2`、`m3` 與含 `c`、`k`、`m` 字首者,其前不為英文字母、其後不為英文字母或數字.
- 恰轉一次:`-err`、`-stateFS` 欄於 `anaSptLiq` 已轉(R03),`getCellHtml` 對此二類欄不再轉.
- 盤點:`git grep --untracked -nE "v-html|useHTML|innerHTML" -- src ':!src/App*.vue'`(`v-html` 恰 4 處,`useHTML` 恰 3 處);`git grep --untracked -nE "title2html\(|escapeHTML\(" -- src ':!src/App*.vue'`.

| 站點 | 內容 | 判準 |
|---|---|---|
| `WSptLiqAnalysis.vue` 之 `head-render` | 表格欄名(`kpHead`) | 已套 `title2html`;無對應者以文字插值(R02) |
| `WSptLiqAnalysis.vue` 之 `cell-render`、`cell-tooltip` | 儲存格值 | 已套 `escapeHTML`(`getCellHtml`) |
| `WSptLiqPlotDepthsWithGradesAndTools.vue` 之勾選項 | 參數文字 | 已套 `title2html` |
| `WSptLiqPlotDepth.vue` 之 `genLine`、`genHc` | 線名、兩軸標題(`getDefAxis`、`getDefLegend`、`getDefOpt` 皆 `useHTML`) | 已套 `title2html` |
| `WPlot2d.vue` | 使用端之 Highcharts 設定 | 刻意不套:設定物件原樣傳遞,標題內容由使用端負責 |

- 測試:`test/unit-options.test.mjs`(`spc2html`、`title2html`)、`test/unit-components.test.mjs`(軸標題與線名、勾選項、儲存格與欄名)、E2E-119(圖例、軸標題、提示框、勾選項、分級表、土柱說明)、E2E-028(儲存格與欄名).

### R13 使用端給之鍵名以自有鍵讀取

- 規則:①**讀項目之欄位**(欄名由使用端以 `keyDepthStart`、`geocolKeyText` 等設定)用 `src/js/getItemVal.mjs`:自有鍵優先(欄名可含句點、方括號),無自有鍵者才依 lodash 路徑;與物件原型成員同名而無自有鍵者為缺鍵.②**查對照表**(以欄名、代碼、方法名查值)用 `src/js/getRowVal.mjs`,只認自有鍵,不走路徑.
- 不以 `get(物件, 變數)` 讀使用端決定之鍵:有自有鍵時 lodash 讀得到,但缺鍵者會改依路徑或讀到原型成員.
- 盤點:`git grep --untracked -nE "\b(get|set|has|haskey)\([^,()]+, *[a-zA-Z_\`]" -- src/components src/js`(命中須只有下列刻意不套者與註解掉之舊碼);`git grep --untracked -nE "getItemVal\(|getRowVal\(|hasRowKey\(" -- src`(已套).
- 刻意不套(變數之值由本套件決定):`WSoilColumnWithAnchors.vue` 之樣式鍵、`WSptLiqAnalysis.vue` 之 `rowsResult.<末列>` 與水位三欄、`WSptLiqPlotDepths.vue` 之 `sts.0`、`getLevelsAndValue.mjs` 之 `tv<i>`、`c<i>`、`l<i>`、`getStCmpFS.mjs`、`getStParam.mjs` 之列序號、`getSts.mjs` 之層界兩欄、`setLegendLoc.mjs` 之邊距四鍵、`getStGeolayer.mjs` 之固定表.
- 已知界限:土柱之繪製由元件庫 `WSegmentsVertical` 以 lodash `get` 讀欄位,有自有鍵者結果與本套件相同.
- 測試:`test/unit-options.test.mjs`(`getItemVal`)、`test/unit-components.test.mjs`(勾選、分級、土柱欄位、圖示代碼、方法勾選,各以 `a.b`、`N[1]`、`S.G.`、`constructor`、`toString`、`length` 為鍵).

### R14 選項給了而無效者取預設;小數位數 0 有效

- 規則:①`optionsPic` 與 `getDef*`、`setLegendLoc` 之選項經 wsemi `getOptReader` 讀取,各鍵給了而無效者取預設(字型、大小、顏色為非空字串;`useTooltip`、`geocolMergeSameLayers` 為布林值;`softMax` 為有效數字;`legendPosition` 為四值之一).②小數位數以 `src/js/getDigits.mjs` 判定:0 至 100 之整數有效(含數字字串),**0 為取整數**,無效者視同未給.③`kpHead` 之標題為非字串者略過而以欄名顯示,空字串維持空白;`textMethods`、`textTable` 非字串者取預設.④型別為物件之屬性,預設寫 `default: () => ({})`(`() => {}` 之預設為 `undefined`).
- 讀取器會留存讀過之值:計算屬性每次計算各取一份(`WSptLiqPlotDepths.vue` 之 `getRdPic`),不可放模組層或 `data` 共用,否則就地改動後仍為舊值.
- 圖例邊距(`setLegendLoc` 之 `getMargin`):駝峰寫法為有效數字(含 0)即採用,無效時才看連字號寫法.
- 盤點:`git grep --untracked -nE "getOptReader\(" -- src`(7 處);`git grep --untracked -nE "getDigits\(|dig\(" -- src`(`dig` 之位數恆先經 `getDigits`);`git grep --untracked -nE "default: \(\) => \{\}" -- src`(應為空).

| 位數站點 | 無效時 |
|---|---|
| `getDefAxis.mjs` 之 `vDig` | 顯示原值 |
| `WSptLiqPlotDepthsWithGrades.vue` 之 `valueDig` | 不取位 |
| `getCellText.mjs`(`kpDig`) | 不取位 |
| `WSoilColumn.vue` 之 `tickDigits` | 預設 1 |

- 測試:`test/unit-options.test.mjs`(各鍵之值軸)、`test/unit-components.test.mjs`(`valueDig`、`tickDigits`、`kpDig`、物件預設、標題文字設定).

### R15 圖寬高大於 0;圖與外框同尺寸;筆數由使用端決定者不展開為引數

- 規則:①圖之寬高以 `src/js/getSize.mjs` 判定:大於 0 之有效數字才採用,未給、0、負數、非有效數字者取預設.深度、間距、區塊高等可為 0 者仍用 `getENum`(R07).②`WPlot2d` 之寬或高未給或無效時,傳給 Highcharts 者為補上實際寬高之**深複本**,使圖與外框同尺寸;寬高皆可用者原物件照傳.大於 0 之百分比圖高保留,由 Highcharts 依圖寬換算.不改動使用端之物件.③`WPlot2d` 之 `options` 未給或為 `null` 時不渲染,給空物件者渲染.④極值以 `src/js/getItemsExt.mjs`(wsemi `arrMin`、`arrMax`)取得,不寫 `Math.min(...陣列)`:十餘萬筆即超過呼叫堆疊上限.⑤逐項查另一陣列者先建 `Set`,不以巢狀迴圈走訪.
- 用深複本之理由:只換 `chart` 而共用其餘內層時,就地改動內容後新舊設定之內容相同,圖不更新.
- FS=1 線之兩端:深度範圍有給者用之,缺一端或兩端者以該圖資料之有效深度極值補上,仍缺者不加線.
- 分級取用之列為深度最大之有效列,同深度者取後者,不依列之先後;該列之值無效者不改取較淺之列.
- 盤點:`git grep --untracked -nE "getSize\(" -- src`;`git grep --untracked -nE "Math\.(min|max)\(\.\.\." -- src`(命中只有 `getItemsExt.mjs` 之註解);`git grep --untracked -nE "getItemsExt\(" -- src ':!src/js/getItemsExt.mjs'`(7 處).
- 測試:`test/unit-numeric.test.mjs`(`WPlot2d` 各案)、`test/unit-components.test.mjs`(20 萬筆之土層、指標與深度剖線圖;勾選清單之走訪次數;FS=1 線;最深列)、E2E-101.

### R16 內容不變者不重建、不覆寫

- 規則:①圖之設定內之函數為**固定參考**(`src/js/labelFormatters.mjs`:`fmtEmpty`、依位數快取之 `getFmtDig`):`WHighchartsVue` 以內容比較設定,函數比參考,每次新建者即使內容相同亦重建整張圖.②`WSptLiqPlotDepthsWithGradesAndTools` 之 `keyStsSelects` 與上次所給之內容比較(`selsGiven`),相同者維持使用者之勾選(`selsNow`),不同者(含就地改)才取代;`update:keyStsSelects` 發出複本.與 `WSptLiqAnalysis` 之方法勾選同一作法(R11).③比較用之紀錄放非響應式屬性(`created` 內設定).
- `getSts` 之各參數圖與安全係數比較以 `src/js/hasPoint.mjs` 決定出圖與否:至少一點之深度與值皆有效;兩處共用,不各寫一份.
- 盤點:`git grep --untracked -nE "formatter" -- src/js src/components`;`git grep --untracked -nE "hasPoint\(|selsGiven|selsNow" -- src`.
- 測試:`test/unit-components.test.mjs`(只改土柱寬時其他圖之設定內容不變;真父元件於模板寫字面值、就地改、`.sync`)、`test/unit-numeric.test.mjs`(`getStCmpFS`).

### R17 延後執行之動作互不取代,銷毀後不生效

- 規則:①各滑桿各有自己之防抖動(`dbcGeocolPlotWidth`、`dbcPlotWidth`、`dbcPlotHeight`),不共用;`beforeDestroy` 逐一 `cancel`.②`await` 之後先判元件是否已銷毀才續行(`donwloadPic` 於轉圖後).③分析拋出之錯誤以 wsemi `getErrorMessage` 取訊息,取不到為 `Error`(R05).
- 註冊標籤(`toolg/gMergeComps.mjs` 產生 `WGeoVue.vue`):元件名稱之連字號寫法,數字後不另加連字號(`w-plot-2d`).
- 盤點:`git grep --untracked -nE "debounce\(|\.cancel\(|await " -- src/components`.
- 測試:`test/unit-components.test.mjs`(連續調整不同滑桿、銷毀時取消、等待轉圖期間銷毀、註冊標籤)、E2E-120(下載之 PNG 為繪圖內容 3 倍寬高且非空白).
