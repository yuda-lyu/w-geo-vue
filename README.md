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
- 不適用:一般統計圖表請用 w-plot-vue 或 w-highcharts-vue;地圖請用 w-leaflet-vue 或 w-maplibregl-vue

## API 一覽

<!-- wpt:api:start files=components/WGeoVue.vue -->

| 名稱 | 參數 | 說明 |
| --- | --- | --- |
| WPlot2d | [options], [options.chart.width], [options.chart.height], [height] | 由Highcharts設定物件繪製2D圖，繪圖寬度取用設定物件內之chart.width，若非有效數字則使用400；繪圖高度優先取用設定物件內之chart.height，若非有效數字則取用組件height |
| WSoilColumn | [items], [keyDepthStart], [keyDepthEnd], [keyText], [keyLegendCode], [mergeSameLayers], [kpIcon], [width], [height], [paddingStyle], [depthMin], [depthMax], [title], [tickSize], [segmentSize], [tickDownPositive], [tickDigits], [funFormatTickValue], [layerWithPopup], [layerCanClick], [optionsSegments] | 以WSegmentsVertical繪製隨深度之土柱圖，各土層依土壤圖例代碼(legendCode)顯示對應土壤圖示，為WSoilColumnWithAnchors與WSptLiqPlotDepths共用之土柱圖核心 事件:click-layer |
| WSoilColumnWithAnchors | [items], [keyDepthStart], [keyDepthEnd], [width], [height], [groundY], [paddingBottom], [paddingLeft], [tickSize], [segmentSize], [depthMin], [depthMax], [tickDownPositive], [tickDigits], [funFormatTickValue], [groundColor], [groundWidth], [layerWithPopup], [layerCanClick], [optionsColumn], [optionsSegments], [markers], [markers.key], [markers.depth], [markers.text], [markers.subText], [markers.state], [markers.title], [markers.style], [markerStyle], [markerRight], [markerGap], [markerMinSpacing], [surfaceClearance] | 以WSoilColumn繪製隨深度之土柱圖，並於地表上方與土柱右側依深度錨定指標區塊(marker)，地表指標區塊(depth&lt;=0)靠右水平排列，地下指標區塊(depth>0)依深度定位於土柱右側並自動防重疊 事件:click-marker、click-layer |
| WSptLiqAnalysis | [sptMethods], [sptMethodsSelects], [unitSvSvp], [rows], [kpTransRowKey], [kpHead], [kpDig], [keyParamSelects], [depthTitle], [optionsPic], [optionsTable], [optionsToolPlot], [optionsMethodData], [optionsMethodData.textMethods], [optionsMethodData.textTable] | 提供SPT液化分析之整合組件，含分析方法勾選區、分析結果數據表格(WTableEdit)，以及分析結果之深度剖線繪圖區(WSptLiqPlotDepthsWithGradesAndTools) 事件:update:sptMethodsSelects、error |
| WSptLiqPlotDepth | [st], [st.key], [st.valueTitle], [st.depthTitle], [st.depthMin], [st.depthMax], [st.width], [st.height], [st.plotType], [st.item], [st.item.name], [st.item.data], [optionsPic], [optionsPic.useTooltip], [optionsPic.plotBorderColor], [optionsPic.softMax], [optionsPic.vDig], [optionsPic.titleFontFamily], [optionsPic.titleFontSize], [optionsPic.titleColor], [optionsPic.labelFontFamily], [optionsPic.labelFontSize], [optionsPic.labelColor], [optionsPic.legnedFontFamily], [optionsPic.legnedFontSize], [optionsPic.legnedColor], [optionsPic.legendBackgroundColor], [optionsPic.legnedBorderColor], [optionsPic.legendPosition] | 繪製單一參數之深度剖線圖，深度為縱軸(由上而下)、參數值為橫軸，當參數名稱含有'-FS'或'-cmpFS'時，會自動添加FS=1之基準線並將值軸範圍鎖定為0至3 |
| WSptLiqPlotDepths | [sts], [optionsPic], [optionsPic.zoneTopHeight], [optionsPic.zoneBottomHeight], [optionsPic.spaceGeolayer], [optionsPic.spacePlot], [optionsPic.geocolKeyValueStart], [optionsPic.geocolKeyValueEnd], [optionsPic.geocolKeyText], [optionsPic.geocolKeyLegendCode], [optionsPic.geocolMergeSameLayers] | 並排繪製多個參數之深度剖線圖，當sts第1筆之key為'Geolayer'時，會於最左側改以土柱圖繪製地層並標註地下水位，其餘參數則各自呼叫WSptLiqPlotDepth繪圖，且僅最左側參數圖保留深度軸標題與刻度文字 |
| WSptLiqPlotDepthsWithGrades | [sts], [withGrade], [optionsPic], [optionsPic.kpGrade], [optionsPic.kpGrade.title], [optionsPic.kpGrade.valueDig], [optionsPic.kpGrade.unit], [optionsPic.kpGrade.n], [optionsPic.kpGrade.tv0], [optionsPic.kpGrade.c0], [optionsPic.kpGrade.l0] | 於WSptLiqPlotDepths各參數圖上方添加分級評估結果，取用各參數圖數據最深處之值，並依kpGrade之分級門檻繪製等級條與顯示數值 |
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

`Vue.use` 註冊全部元件後畫土柱圖(取自 `src/AppZoneWSoilColumn.vue`,只留前四層)。注意:`Vue.use` 註冊之 2D 圖標籤為 `w-plot-2-d`,不是 `w-plot-2d`。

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

## Breaking changes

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