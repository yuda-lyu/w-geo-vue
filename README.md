# w-geo-vue
A geo component for vue(vue2).

![language](https://img.shields.io/badge/language-JavaScript-orange.svg) 
[![language](https://img.shields.io/badge/vue-2.x-brightgreen.svg)](https://github.com/vuejs/vue) 
[![npm version](http://img.shields.io/npm/v/w-geo-vue.svg?style=flat)](https://npmjs.org/package/w-geo-vue) 
[![license](https://img.shields.io/npm/l/w-geo-vue.svg?style=flat)](https://npmjs.org/package/w-geo-vue) 
[![npm download](https://img.shields.io/npm/dt/w-geo-vue.svg)](https://npmjs.org/package/w-geo-vue) 
[![npm download](https://img.shields.io/npm/dm/w-geo-vue.svg)](https://npmjs.org/package/w-geo-vue) 
[![jsdelivr download](https://img.shields.io/jsdelivr/npm/hm/w-geo-vue.svg)](https://www.jsdelivr.com/package/npm/w-geo-vue)

## 定位

大地工程繪圖與液化分析之vue2元件套件

## 何時用 / 不適用

- 適用:依深度畫土柱圖(`WSoilColumn`、附深度指標的 `WSoilColumnWithAnchors`)
- 適用:SPT 液化分析的整合畫面(`WSptLiqAnalysis`:分析法勾選、結果表格、深度剖線圖),或只畫深度剖線圖(`WSptLiqPlotDepth(s)` 系列)
- 不適用:只要液化或土壤分類計算、不要畫面者,請用 w-geo
- 不適用:一般統計圖表請用 w-plot-vue 或 w-highcharts-vue;地圖請用 w-leaflet-vue 或 w-maplibregl-vue,三維之鑽孔或地層模型請用 w-maplibregl-vue

## API 一覽

<!-- wpt:api:start files=components/WGeoVue.vue -->

| 名稱 | 參數 | 說明 |
| --- | --- | --- |
| WPlot2d | [options], [options.chart.width], [options.chart.height], [height] | 由Highcharts設定物件繪製2D圖，繪圖寬度取用設定物件內之chart.width，未給或無效時使用400；繪圖高度優先取用設定物件內之chart.height，未給或無效時取用組件height；寬高皆須大於0，圖與外框使用同一尺寸 |
| WSoilColumn | [items], [keyDepthStart], [keyDepthEnd], [keyText], [keyLegendCode], [mergeSameLayers], [kpIcon], [width], [height], [paddingStyle], [depthMin], [depthMax], [title], [tickSize], [segmentSize], [tickDownPositive], [tickDigits], [funFormatTickValue], [layerWithPopup], [layerCanClick], [optionsSegments] | 以WSegmentsVertical繪製隨深度之土柱圖，各土層依土壤圖例代碼(legendCode)顯示對應土壤圖示，為WSoilColumnWithAnchors與WSptLiqPlotDepths共用之土柱圖核心 事件:click-layer |
| WSoilColumnWithAnchors | [items], [keyDepthStart], [keyDepthEnd], [width], [height], [groundY], [paddingBottom], [paddingLeft], [tickSize], [segmentSize], [depthMin], [depthMax], [tickDownPositive], [tickDigits], [funFormatTickValue], [groundColor], [groundWidth], [layerWithPopup], [layerCanClick], [optionsColumn], [optionsSegments], [markers], [markers.key], [markers.depth], [markers.text], [markers.subText], [markers.state], [markers.title], [markers.style], [markerStyle], [markerRight], [markerGap], [markerMinSpacing], [surfaceClearance] | 以WSoilColumn繪製隨深度之土柱圖，並於地表上方與土柱右側依深度錨定指標區塊(marker)，地表指標區塊(depth&lt;=0)靠右水平排列，地下指標區塊(depth>0)依深度定位於土柱右側並自動防重疊 事件:click-marker、click-layer |
| WSptLiqAnalysis | [sptMethods], [sptMethodsSelects], [unitSvSvp], [rows], [kpTransRowKey], [kpHead], [kpDig], [keyParamSelects], [keysOrder], [depthTitle], [optionsPic], [optionsTable], [optionsToolPlot], [optionsMethodData], [optionsMethodData.textMethods], [optionsMethodData.textTable] | 提供SPT液化分析之整合組件，含分析方法勾選區、分析結果數據表格(WTableEdit)，以及分析結果之深度剖線繪圖區(WSptLiqPlotDepthsWithGradesAndTools) 事件:update:sptMethodsSelects、error |
| WSptLiqPlotDepth | [st], [st.key], [st.valueTitle], [st.depthTitle], [st.depthMin], [st.depthMax], [st.width], [st.height], [st.plotType], [st.item], [st.item.name], [st.item.data], [optionsPic], [optionsPic.useTooltip], [optionsPic.plotBorderColor], [optionsPic.softMax], [optionsPic.vDig], [optionsPic.titleFontFamily], [optionsPic.titleFontSize], [optionsPic.titleColor], [optionsPic.labelFontFamily], [optionsPic.labelFontSize], [optionsPic.labelColor], [optionsPic.legendFontFamily], [optionsPic.legendFontSize], [optionsPic.legendColor], [optionsPic.legendBackgroundColor], [optionsPic.legendBorderColor], [optionsPic.legendPosition] | 繪製單一參數之深度剖線圖，深度為縱軸(由上而下)、參數值為橫軸，當參數名稱含有'-FS'或'-cmpFS'時，會自動添加FS=1之基準線並將值軸範圍鎖定為0至3，基準線由深度軸最小值畫至最大值，未給者以數據之深度極值代之，沒有任何有效深度時不添加 |
| WSptLiqPlotDepths | [sts], [optionsPic], [optionsPic.zoneTopHeight], [optionsPic.zoneBottomHeight], [optionsPic.spaceGeolayer], [optionsPic.spacePlot], [optionsPic.geocolKeyValueStart], [optionsPic.geocolKeyValueEnd], [optionsPic.geocolKeyText], [optionsPic.geocolKeyLegendCode], [optionsPic.geocolMergeSameLayers] | 並排繪製多個參數之深度剖線圖，當sts第1筆之key為'Geolayer'時，會於最左側改以土柱圖繪製地層並標註地下水位，其餘參數則各自呼叫WSptLiqPlotDepth繪圖，且僅最左側參數圖保留深度軸標題與刻度文字 |
| WSptLiqPlotDepthsWithGrades | [sts], [withGrade], [optionsPic], [optionsPic.kpGrade], [optionsPic.kpGrade.title], [optionsPic.kpGrade.valueDig], [optionsPic.kpGrade.unit], [optionsPic.kpGrade.n], [optionsPic.kpGrade.tv0], [optionsPic.kpGrade.c0], [optionsPic.kpGrade.l0] | 於WSptLiqPlotDepths各參數圖上方添加分級評估結果，取用各參數圖數據最深處之值(深度最大之列，不依列之先後，同深度者取後者)，並依kpGrade之分級門檻繪製等級條與顯示數值 |
| WSptLiqPlotDepthsWithGradesAndTools | [sts], [keyStsSelects], [optionsPic], [textParams], [textTools], [textPlots], [textGeocolMergeSameLayers], [textPlotWithInfor], [textPlotWithLine], [textGeocolPlotWidth], [textPlotWidth], [textPlotHeight], [textDownloadPic], [textDownloadPicProcessing], [groupParams], [groupParams.title], [groupParams.flts], [groupParams.flts.keyFull], [groupParams.flts.keyPart], [groupParams.flts.text] | 於WSptLiqPlotDepthsWithGrades外，另提供參數勾選區與工具區之繪圖組件，可由使用者自行勾選欲繪製參數、切換土柱合併重複與鑽孔潛勢資訊、切換是否繪製折線、調整土柱圖寬與數據圖寬高，並可將繪圖區下載成為圖片 事件:update:keyStsSelects |

<!-- wpt:api:end -->

## Example
To view some examples for more understanding, visit examples:

> **all components:** [web](//yuda-lyu.github.io/w-geo-vue/examples/app.html) [[source code](https://github.com/yuda-lyu/w-geo-vue/blob/master/docs/examples/app.html)]

## Installation

### Using npm(ES6 module):
```alias
npm i w-geo-vue
```
Import all components:
```alias
//choose component
<w-plot-2d
    ...
></w-plot-2d>

//import
import WGeoVue from 'w-geo-vue'

//use
Vue.use(WGeoVue)
```
Import one component:
```alias
//choose component
<w-plot-2d
    ...
></w-plot-2d>

//import
import WPlot2d from 'w-geo-vue/src/components/WPlot2d.vue'

//component
Vue.component('w-plot-2d',WPlot2d)
//or
export default {
    components: {
        WPlot2d,
        //or
        'w-plot-2d': WPlot2d,
    },
    ...
}
```

### In a browser(UMD module):

Add script for w-geo-vue.
```alias
<script src="https://yuda-lyu.github.io/w-geo-vue/dist/w-geo-vue.umd.js"></script>
```

Directly use:
```alias
//app and component
<div id="app">
    <w-plot-2d
        ...
    ></w-plot-2d>
</div>

//use
Vue.use(window['w-geo-vue'])

//new
new Vue({
    el: '#app',
    data: {
        ...
    }
})
```

## 用法

`Vue.use` 註冊全部元件後畫土柱圖(取自 `src/AppZoneWSoilColumn.vue`,只留前四層)。`Vue.use` 註冊之標籤為各元件名稱之連字號寫法,`WPlot2d` 為 `w-plot-2d`(1.1.107 以前為 `w-plot-2-d`)。

```vue
<template>
    <w-soil-column :items="items"></w-soil-column>
</template>

<script>
import Vue from 'vue'
import WGeoVue from 'w-geo-vue'

Vue.use(WGeoVue)

export default {
    data: function() {
        return {
            items: [
                { depthStart: 0, depthEnd: 2.025, legendCode: '207', description: 'Silty Gravel' },
                { depthStart: 2.025, depthEnd: 5.025, legendCode: '227', description: 'Silty Fine Sand' },
                { depthStart: 5.025, depthEnd: 6.525, legendCode: '227', description: 'Silty Fine Sand' },
                { depthStart: 6.525, depthEnd: 8.025, legendCode: '106', description: 'Low Plasticity Clay' },
            ],
        }
    },
}
</script>
```

### 由各土層數據產生繪圖資料(`getSts`)

`w-geo-vue/src/js/getSts.mjs` 為可依賴之公開路徑,預設匯出函數 `getSts`:把各土層之數據(可含 w-geo 液化分析結果)轉成深度剖線圖之資料 `sts`,供 `WSptLiqPlotDepths`、`WSptLiqPlotDepthsWithGrades`、`WSptLiqPlotDepthsWithGradesAndTools` 之 `sts` 屬性使用.它是純函數,不需瀏覽器,可直接於 Node.js 使用.

```js
import getSts from 'w-geo-vue/src/js/getSts.mjs'

let rows = [
    { depthStart: 0, depthEnd: 2, depth: 1, soilClassification: 'SM', rd: 15.2, N60: 6 },
    { depthStart: 2, depthEnd: 5, depth: 3.5, soilClassification: 'CL', rd: 14.8, N60: 9, FC: 88 },
]

let sts = getSts(rows, { FC: 'FC(%)' }, 'Depth(m)', 240, 1.5)
console.log(sts.map((st) => st.key))
// => [ 'Geolayer', 'N60', 'rd', 'FC(%)', 'All-cmpFS' ]
console.log(sts[3].item)
// => { name: 'FC(%)', data: [ [ 1, null ], [ 3.5, 88 ] ] }

sts = getSts(rows, { FC: 'FC(%)' }, 'Depth(m)', 240, 1.5, { keysOrder: ['FC'] })
console.log(sts.map((st) => st.key))
// => [ 'Geolayer', 'FC(%)', 'N60', 'rd', 'All-cmpFS' ]
```

參數依序為:

| 參數 | 說明 |
| --- | --- |
| `rows` | 各土層數據物件陣列:`depthStart`、`depthEnd`、`depth` 為層頂、層底與取樣深度,`legendCode`、`soilClassification`、`description` 供土柱使用,其餘欄位為繪圖參數.非陣列視為空陣列 |
| `kpCvKey` | 欄位名稱對應標題之物件(只讀自有鍵),有對應者以標題作為該圖之 `key`、`valueTitle` 與數據名稱.各圖之標題(無對應者為欄位名稱)須彼此相異,且不得為 `Geolayer` 或 `All-cmpFS`:標題即圖之識別鍵,相同者於勾選與繪圖時無法區分,本函數不檢查 |
| `depthTitle` | 深度軸標題 |
| `geolayerWidth` | 土柱圖寬度(px) |
| `geolayerWaterLevel` | 土柱圖之地下水位深度(m) |
| `opt.keysOrder` | 優先排列之欄位名稱陣列,預設 `[]` |
| `opt.plotTypeForParam` | 參數圖種類,`'line+marker'`(預設)、`'line'` 或 `'marker'` |
| `opt.debug`、`opt.funLog` | `debug` 為 `true` 時,`opt` 內不合之設定以 `funLog(msg)`(未給則 `console.warn`)輸出警告;預設不輸出 |

回傳之陣列每個元素為一張圖:

| 欄位 | 說明 |
| --- | --- |
| `key`、`valueTitle`、`depthTitle`、`plotType` | 圖之識別鍵、值軸標題、深度軸標題、圖種類 |
| `depthMin`、`depthMax` | 全部列有效層界之範圍;沒有任何有效層界時皆為 `null`,繪圖時等同未給(深度軸由資料自動決定).`'All-cmpFS'` 亦有此二欄,只有土柱(`'Geolayer'`)沒有 |
| `item` | 參數圖為 `{ name, data: [[深度, 值], …] }`,缺值或非有效數字者之值為 `null`,深度非有效數字之列不列入;`'All-cmpFS'` 之 `data` 為各方法之 `{ name, data }` 陣列,沒有任何一點可畫之方法不列入,沒有可畫之 `-FS` 欄位時為空陣列;`'Geolayer'` 為 `{ type, name, data }`,`data` 為各土層 |
| `width`、`waterLevel` | 只有 `'Geolayer'` 有 |

出圖之欄位:於深度有效之列內至少有一個有效數字者.深度欄、`waterLevelUsual`、`waterLevelDesign`、`PGA`、`Ml`、`Mw`、`vibrationType` 與各方法之計算過程值(例如 `-CN`、`-CRR75`)不出圖.

圖序規則:

- 土柱(`'Geolayer'`)恆在最前,各方法安全係數比較(`'All-cmpFS'`)恆在最後,列於 `opt.keysOrder` 亦同.
- 其間之參數圖先依 `opt.keysOrder`,再依內建順序:`N60`(`SPTN`)、`GS`、`WC`、`rsat`(`Gt_sat`)、`rd`(`Gt_dry`)、`LL`、`PI`、`PL`、`D10`、`D30`、`D50`、`D60`、`Cu`、`Cc`、`ctGravel`、`ctSand`、`ctSilt`、`ctClay`、`FC`(`ctFine`)、`n`、`e`、`S`、`sv`、`svp`、`svpUsual`、`svpDesign`;括號內為 `WSptLiqAnalysis` 轉換前之欄名,排在同一位置.兩者皆未列之欄位依全部列之首見順序接在其後.
- `opt.keysOrder` 以欄位名稱比對,不以 `kpCvKey` 之標題比對;其內非字串、空字串、重複或不存在之欄位略過,不影響其餘;給了而不是陣列者用內建順序.
- 欄位取自全部列之自有鍵:第一列缺某欄而其他列有值者照樣出圖.非物件之列(`null`、數字、字串、函數、陣列、TypedArray、DataView、`new String()` 物件)視為沒有任何欄位之列.欄位名稱為 `constructor`、`length` 等者視為一般欄位;不支援 `__proto__`.傳入之 `rows` 與 `opt` 不會被更改.

`WSptLiqAnalysis` 以 `keysOrder` 屬性傳入同一設定(欄位名稱為 `kpTransRowKey` 轉換後者,例如 `FC`、`sptJRA2017-FS`).參數勾選區之分組與組內各過濾項之先後由 `optionsToolPlot.groupParams` 決定,同一過濾項符合多個參數者(例如 `-FS`)才依此順序.

### `WSptLiqAnalysis` 之輸入更新

同一輪改變多項輸入只以全部新值分析一次;分析失敗每次發出一次 `error` 事件.各輸入何時引起重新分析:

| 屬性 | 比較方式 | 可否於模板內寫字面值 |
| --- | --- | --- |
| `unitSvSvp`、`kpHead`、`kpDig`、`kpTransRowKey`、`depthTitle`、`keysOrder` | 比較內容:內容不變者不重新分析,就地改內容者會重新分析 | 可 |
| `sptMethodsSelects` | 與上次所給之內容比較:相同者維持使用者於畫面之勾選,不同者(含就地改)才以所給內容取代 | 可 |
| `rows` | 不比較內容(數據量可能很大):給予新陣列、以 `push` 或 `splice` 等方法增減列、改既有列之既有欄位值皆重新分析 | 不可 |

- `rows` 須放在 `data` 或 `computed`,不可寫成 `:rows="[{ … }]"`、`:rows="list.filter(…)"` 等每次重繪皆產生新陣列之運算式:父層每次重繪都會重新分析;分析失敗而父層又於 `error` 事件更新自己之畫面時,會反覆分析而不停止.
- `rows` 以索引換列(`rows[1] = 新列`)、於既有列新增原無之欄位,或資料為 `Object.freeze` 凍結者,Vue 2 偵測不到,不會重新分析;請改用 `splice`、`this.$set`,或給予新陣列.
- `sptMethodsSelects` 未用 `.sync` 時,使用者改過勾選後再給予與上次相同之內容不會恢復勾選;要由程式控制勾選者請用 `.sync`,使所給內容與畫面一致.
- `kpHead` 之標題(無對應者為欄位名稱)須彼此相異,且不得為 `Geolayer` 或 `All-cmpFS`,理由同上節之 `kpCvKey`.

### 圖之寬高、小數位數與標題

- 寬高(`WPlot2d` 之 `options.chart.width`、`options.chart.height` 與 `height`,深度剖線圖之 `st.width`、`st.height`)須為大於 0 之有效數字;未給、0、負數或非有效數字者取預設.`WPlot2d` 只給 `height` 屬性時,圖高與外框皆為該值.
- 小數位數(`optionsPic.vDig`、`optionsPic.kpGrade.….valueDig`、`kpDig`、`tickDigits`)須為 0 至 100 之整數,0 為取整數;無效者視同未給.
- 標題類文字(軸標題、圖例名稱、表格欄名、參數勾選項)只有 `<sub>`、`<sup>` 標籤與作為單位之 `m2`、`m3`、`cm2`、`cm3`、`mm2`、`mm3`、`km2`、`km3` 顯示為上下標,其餘標籤與字元以文字顯示;資料值一律以文字顯示.

## Breaking changes

版本晚於 1.1.107:

- **`Vue.use` 註冊之 2D 圖標籤改為 `w-plot-2d`**(原為 `w-plot-2-d`,不並存舊名).自行以 `Vue.component` 或 `components` 註冊者不受影響.
- **圖例設定鍵更正拼字**:`optionsPic` 之 `legnedFontFamily`、`legnedFontSize`、`legnedColor`、`legnedBorderColor` 改為 `legendFontFamily`、`legendFontSize`、`legendColor`、`legendBorderColor`,舊鍵不再讀取.
- **資料值一律以文字顯示**:表格儲存格之值照原字元顯示.軸標題、圖例名稱、表格欄名與參數勾選項只有 `<sub>`、`<sup>` 標籤與單位之上標生效,其餘照原字元顯示;原以 `<br>`、`<b>` 或 `&gamma;` 等寫法設定標題者,請改為直接寫該字元(例如 `γ`).
- **`m2`、`m3` 只於作為單位時轉為上標**:其前為英文字母(例如 `param2`)或其後為英文字母、數字(例如 `m20`)者不再轉換.
- **小數位數 0 為取整數**:`vDig` 給 0 時刻度文字取整數(原顯示原值).`vDig`、`valueDig`、`kpDig`、`tickDigits` 給了負數、非整數等無效者視同未給.
- **寬高為 0 或負數者取預設**(原照用).`WPlot2d` 之 `options.chart` 沒有可用之寬高時,傳給 Highcharts 者為補上寬高之複本:只給 `height` 屬性時圖高與外框相同(原圖高恆為 Highcharts 預設之 400),傳入之設定物件不變;`options.chart.height` 為 `'300px'` 等無效寫法者用 `height` 屬性,大於 0 之百分比仍由 Highcharts 依圖寬換算.
- **`optionsPic` 各鍵給了而無效者取預設**:字型、字體大小、顏色須為非空字串,`useTooltip`、`geocolMergeSameLayers` 須為布林值(`'false'` 不再視為 `true`),`softMax` 須為有效數字,`legendPosition` 須為四個可選值之一,土柱之 `geocolKey…` 各鍵須為非空字串.
- **各方法安全係數比較(`'All-cmpFS'`)不列沒有任何一點可畫之方法**,圖例不再出現空線.
- **各參數只歸於最先匹配之群組**:參數勾選區內,同一參數符合數個群組或數個過濾項時只出現一次(原會重複出現).
- **分級取用之值改取深度最大之有效列**(原取排列在最後之有效列):同深度者取排列在後者.各列依深度由淺至深排列者不變.
- **`WSptLiqPlotDepthsWithGradesAndTools` 之 `keyStsSelects` 以內容比較**:內容與上次所給相同者不覆寫使用者之勾選(原只要父層重繪而為新陣列即覆寫).要由程式控制勾選者請用 `.sync`.
- **以代碼或名稱查對照表者只認自有鍵**(土壤圖示 `kpIcon`、分級 `kpGrade`、方法與參數之勾選):代碼為 `constructor` 等而表內沒有者視為沒有對應.欄名設定(`keyDepthStart` 等)先認項目之自有欄名,沒有才視為路徑.
- **FS=1 線之起訖**:缺深度範圍之一端或兩端者以該圖資料之深度極值補上(原起訖深度為空),沒有任何有效深度者不加此線.

版本晚於 1.1.104:

- **液化分析方法 `sptNJRA1996`、`sptNJRA2017` 更名為 `sptJRA1996`、`sptJRA2017`**(隨 w-geo),不並存舊名,計算結果不變.`WSptLiqAnalysis` 之 `sptMethods`、`sptMethodsSelects`、結果欄名(例如 `sptJRA2017-FS`)及圖與表格之標題皆為新名;`sptMethodsSelects` 預設為 `sptHBF2017` 與 `sptJRA2017`.使用端以舊名寫在 `kpHead`、`kpDig`、`keyParamSelects`、`optionsPic.kpGrade`、`optionsToolPlot.groupParams` 之鍵,或自行保存之欄名,須一併改.
- **`sptMethodsSelects` 仍給舊名(或任何不認得之方法名)時整次分析不成立**:元件內顯示 `invalid methods[1]: must be one of 'sptSeed', 'sptHBF2012', …`(序號為該名在陣列內之位置)並發出 `error` 事件,表格與圖不顯示;方法勾選區與頁面其餘部分照常.該名不在勾選區內,無法由畫面取消,須由使用端改正.
- **圖序固定**:列於 `keysOrder` 或內建順序之欄位不再隨 `rows` 之欄位先後改變,例如 `FC` 恆在粒徑各欄之後;兩者皆未列之欄位仍依首見順序接在其後.參數勾選區內同一過濾項符合多個參數者之先後隨之改變,已勾選之參數不變.要沿用自己之順序者以 `keysOrder` 指定.
- **表格欄位、欄位型別與圖改取全部列之欄位**(原只看第一列):第一列缺某欄而其他列有值者,現在會成欄並出圖;缺該欄之列其儲存格為空白、該圖不畫點.
- **起始或結束深度非有效數字之土層不再畫於土柱圖**(原以深度 0 代之而照畫);`mergeSameLayers` 時,起訖深度有任一無效之土層不與相鄰土層合併,相鄰之有效土層照其原範圍顯示.
- **`WSptLiqAnalysis` 不再於父層重繪時重新分析**:`unitSvSvp`、`kpHead`、`kpDig`、`kpTransRowKey`、`depthTitle`、`keysOrder` 之內容不變者不重新分析(原於模板內寫字面值時每次重繪皆重新分析).
- **`sptMethodsSelects` 之內容與上次所給相同者不再覆寫使用者之勾選**(原只要是新陣列即覆寫):以給予相同內容之新陣列恢復勾選之作法不再有效,請改用 `.sync`.
- **欄名對照只認自有鍵**:`kpTransRowKey` 與 `getSts` 之 `kpCvKey` 不再讀取原型鏈上之成員,欄位名稱為 `constructor`、`toString`、`length` 或空字串者照一般欄位處理(原 `constructor` 等會改成錯誤之欄名,列有整數之 `length` 欄者整列其他欄位不見,空字串欄名無法對照).惟 `length` 欄之值為非負整數時,計算端(w-geo)輸出之該列仍缺其他欄位,請避免以 `length` 為 `WSptLiqAnalysis` 之 `rows` 欄名.
- **`getSts` 於沒有任何有效層界時,`depthMin`、`depthMax` 為 `null`**(原為 `1e20` 與 `-1e20`).

版本晚於 1.1.103:

- **`WSptLiqAnalysis` 表格之 `-err`、`-stateFS` 欄另將 `&` 轉為 `&amp;`**(原只轉 `<` 與 `>`):儲存格與提示框顯示之字元與原文相同,原文含 `&lt;` 等實體字樣者不再被解讀為 `<`。原文含 `&` 者,匯出值與 `zone-top` 插槽之 `rows` 亦隨之為 `&amp;`,該欄之文字過濾亦須輸入 `&amp;`;不含 `&` 者與先前相同。
- **表格儲存格之 `NaN` 顯示為 `NaN`**(原為 `null`);無法轉為 JSON 字串之值(函數、Symbol 等)顯示為空字串。
- **`WPlot2d` 之 `options.chart.width` 給了而非有效數字者不再傳給 Highcharts**,圖寬與外框皆為 400(原由 Highcharts 自行轉型,`'50%'`、`'500px'` 算成 `NaN`,`true` 為 1,與外框不符)。`options.chart.height` 為 `'50%'` 等百分比者仍由 Highcharts 依圖寬換算;百分比只適用於 `height`。
- **`WSptLiqPlotDepth` 之 `st.plotType` 未給或非有效字串時取預設 `'line+marker'`**(原拋出錯誤而整張圖不顯示)。

版本晚於 1.1.102:

- **數值判定改用有效數字**(深度、深度範圍、寬高、間距、水位、分級門檻、深度剖線圖之資料欄、指標深度、圖例邊界):只接受有限數字,或去頭尾空白後為十進位寫法之數字字串(wsemi `isenum`),通過者轉為數值後使用。`'0x10'`、`'0b11'`、`'Infinity'`、`'1e400'`、`NaN`、`±Infinity` 一律視同未給:取預設值或資料之極值,或略過該點。輸入皆為有效數字時,輸出與先前相同。
- **缺深度或深度無效之列不再畫在深度 0**:該列之點在各參數圖與 FS 比較圖皆不畫,分級取用之最深值亦只看深度有效之列;該列之 `depthStart`、`depthEnd` 有效者仍納入深度範圍,使參數圖與土柱圖之深度軸一致。
- **分級門檻為字串時以數值取中點**(例如 `'5'`、`'15'` 之級落在 10);分級取用之值無效時不顯示箭頭。

## Documentation
To view documentation or get support, visit [docs](https://yuda-lyu.github.io/w-geo-vue/global.html).