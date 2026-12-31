<template>
    <div
        :style="``"
        :changeSettings="changeSettings"
        :changeRows="changeRows"
        :changeSptMethodsSelects="changeSptMethodsSelects"
        :changeRowsTrans="changeRowsTrans"
        :changeStsAndKeyParamSelects="changeStsAndKeyParamSelects"
    >

        <div :style="``">

            <div style="padding-bottom:20px;">
                <div style="padding:0px 6px 3px 6px; display:inline-block; border-bottom:1px solid #999;">
                    <div style="display:flex; align-items:center;">
                        <div style="padding-top:2px;">
                            <WIcon
                                :icon="mdiBookOpenPageVariantOutline"
                                :size="24"
                            ></WIcon>
                        </div>
                        <div style="padding-left:10px; font-size:0.85rem; color:#666;">
                            {{textMethods}}
                        </div>
                    </div>
                </div>
            </div>

            <div style="padding-bottom:30px; padding-left:20px;">

                <div
                    :style="`display:inline-block; padding:0px 15px 5px 0px;`"
                    :key="'km-'+km"
                    v-for="(m,km) in sptMethods"
                >
                    <WCheckbox
                        style="white-space:nowrap;"
                        :text="m"
                        :value="getMethodCheck(m)"
                        @input="(v)=>{modifyMethodCheck(m,v)}"
                    >
                    </WCheckbox>
                </div>

            </div>

        </div>

        <!-- 分析拋出例外時顯示錯誤訊息(同時發出error事件), 取代整區空白 -->
        <div
            style="padding-bottom:30px;"
            role="alert"
            v-if="hasErr"
        >
            <div style="display:flex; align-items:center;">
                <div style="padding-top:2px;">
                    <WIcon
                        :icon="mdiAlertCircleOutline"
                        :size="24"
                        :color="'#f26'"
                        :colorHover="'#f26'"
                    ></WIcon>
                </div>
                <div style="padding-left:7px; font-size:0.85rem; color:#f26; word-break:break-word;">
                    {{errMsg}}
                </div>
            </div>
        </div>

        <div
            :style="``"
            v-if="hasSelects && !hasErr"
        >

            <div style="padding-bottom:10px;">
                <div style="padding:0px 6px 3px 4px; display:inline-block; border-bottom:1px solid #999;">
                    <div style="display:flex; align-items:center;">
                        <div style="padding-top:2px;">
                            <WIcon
                                :icon="mdiFileTableBoxOutline"
                                :size="24"
                            ></WIcon>
                        </div>
                        <div style="padding-left:7px; font-size:0.85rem; color:#666;">
                            {{textTable}}
                        </div>
                    </div>
                </div>
            </div>

            <div style="padding-bottom:40px;">
                <!-- 關閉編輯功能, 待日後開發 -->
                <!-- 欄名(含上下標)、數值取位、-err與-stateFS欄提示皆經slot客製(w-aggrid-vue 2.0.56起已移除opt.kpHeadRender等舊鍵), slot由WTableEdit轉發 -->
                <WTableEdit
                    :style="`width:100%; height:${heightTable}px;`"
                    :enableInfor="false"
                    :name="''"
                    :description="''"
                    :opt="optTable"
                    :editable="false"
                    @success="evSuccess"
                    @error="evError"
                    v-bind="optionsTable"
                >
                    <template v-slot:head-render="props">
                        <span v-if="hasHeadHtml(props.key)" v-html="getTitleHtml(props.value)"></span>
                        <span v-else>{{props.value}}</span>
                    </template>
                    <template v-slot:cell-render="props">
                        <span v-html="getCellHtml(props.key, props.value)"></span>
                    </template>
                    <template v-slot:cell-tooltip="props">
                        <div v-if="hasCellTooltip(props.key)" v-html="getCellHtml(props.key, props.value)"></div>
                    </template>
                </WTableEdit>
            </div>

        </div>

        <div
            :style="``"
            v-if="hasSelects && hasSts"
        >

            <WSptLiqPlotDepthsWithGradesAndTools
                :sts="sts"
                :optionsPic="optionsPic"
                v-bind="optionsToolPlot"
                :keyStsSelects.sync="keyStsSelects"
            >
                <template v-slot:zone-top>
                    <slot
                        name="zone-top"
                        :row0="row0Result"
                        :rown="rowNResult"
                        :rows="rowsResult"
                    ></slot>
                </template>
            </WSptLiqPlotDepthsWithGradesAndTools>

        </div>

    </div>
</template>

<script>
import { mdiBookOpenPageVariantOutline, mdiFileTableBoxOutline, mdiAlertCircleOutline } from '@mdi/js'
import get from 'lodash-es/get.js'
import each from 'lodash-es/each.js'
import map from 'lodash-es/map.js'
import size from 'lodash-es/size.js'
import cloneDeep from 'lodash-es/cloneDeep.js'
import isEqual from 'lodash-es/isEqual.js'
import isstr from 'wsemi/src/isstr.mjs'
import isestr from 'wsemi/src/isestr.mjs'
import replace from 'wsemi/src/replace.mjs'
import getErrorMessage from 'wsemi/src/getErrorMessage.mjs'
import WIcon from 'w-component-vue/src/components/WIcon.vue'
import WCheckbox from 'w-component-vue/src/components/WCheckbox.vue'
import WTableEdit from 'w-table-vue/src/components/WTableEdit.vue'
import WSptLiqPlotDepthsWithGradesAndTools from './WSptLiqPlotDepthsWithGradesAndTools.vue'
import spc2html from '../js/spc2html.mjs'
import title2html from '../js/title2html.mjs'
import escapeHTML from '../js/escapeHTML.mjs'
import getRowVal from '../js/getRowVal.mjs'
import getCellText from '../js/getCellText.mjs'
import getIdig from '../js/getIdig.mjs'
import getKeyStsSelects from '../js/getKeyStsSelects.mjs'
import anaSptLiq, { isLongTextKey } from '../js/anaSptLiq.mjs'
import transRowsKey from '../js/transRowsKey.mjs'
import getENum from '../js/getENum.mjs'


/**
 * 提供SPT液化分析之整合組件，含分析方法勾選區、分析結果數據表格(WTableEdit)，以及分析結果之深度剖線繪圖區(WSptLiqPlotDepthsWithGradesAndTools)
 *
 * 內部先依kpTransRowKey轉換rows各欄位key，再以w-geo之calcLiquefaction計算液化分析，並由計算結果產生表格設定與各參數繪圖狀態物件。地下水位取自rows第1筆之waterLevel、waterLevelUsual、waterLevelDesign(依序覆蓋)
 *
 * 表格為唯讀不提供編輯，計算結果中key含'-err'與'-stateFS'者會自動轉換&與角括號為HTML實體字元(儲存格顯示原字元)並開啟儲存格提示框
 *
 * 表格之欄名(依kpHead顯示上下標)、儲存格(依kpDig取位)與提示框皆經WTableEdit之slot(head-render、cell-render、cell-tooltip)實作，不再使用w-aggrid-vue 2.0.56起已移除之kpHeadRender、kpCellRender、kpCellTooltip設定
 *
 * 計算結果中來源為文字之數值欄會於顯示文字不變之前提下轉為數值並使用數值過濾器，其餘有值之欄使用文字過濾器；數值過濾比對原值而非依kpDig取位後之顯示值(例如顯示15.275之原值15.274999999999999以15.275過濾不中)
 *
 * 儲存格與提示框之值一律以文字顯示，欄名只有單位之上標與sub、sup標籤生效，其餘標籤與字元以文字顯示；'-err'與'-stateFS'欄之值為HTML實體字串，匯出值與rows插槽亦為實體字串，文字過濾須以實體字串比對
 *
 * 各輸入之更新：unitSvSvp、kpHead、kpDig、kpTransRowKey、depthTitle、keysOrder以內容比較，內容不變者(例如模板內之字面值隨父層重繪而為新物件)不重新分析，就地改內容者仍重新分析；sptMethodsSelects之內容與上次所給相同者不覆寫使用者之勾選，不同者(含就地改)才同步；rows因數據量大不比較內容，給予新陣列、以push或splice等方法增減列、改既有列之既有欄位值皆重新分析，以索引換列(rows[0]=新列)、新增原無之欄位與改動已凍結之列則不會(Vue 2之限制)，須給予新陣列，故不可於模板內寫字面值，亦不可以每次重繪皆產生新陣列之運算式給予，否則分析失敗而父層於error事件更新畫面時會反覆分析。同一輪改變多項輸入只分析一次
 *
 * 分析(含w-geo計算)拋出例外時，不顯示表格與繪圖並於組件內顯示錯誤訊息，同時發出error事件；輸入rows為空時視為尚無數據，不計算亦不視為錯誤
 *
 * 繪圖參數之勾選：首次分析結果與日後新勾選之液化分析方法，其符合keyParamSelects之參數(-FS、-cmpFS、-PL、-stlTS、-stlIY等)自動勾選並繪圖；取消勾選方法時其參數與圖移除，再次勾選時重新自動勾選；已存在參數之勾選結果維持使用者之選擇，不因分析結果更新而改變
 *
 * 圖與參數勾選項之順序：土柱在最前、各方法安全係數比較在最後，其間依keysOrder、內建順序(N60、GS、WC、γ、稠度、粒徑、孔隙比與飽和度、應力)，列於此二者之欄位不受rows內欄位先後影響，其餘依分析結果欄位之首見順序；參數勾選區之分組與組內各過濾項之先後另由optionsToolPlot.groupParams決定，同一過濾項符合多個參數者才依此順序
 *
 * 表格欄位與圖取自分析結果全部列之欄位，第1列缺某欄而其他列有值者仍成欄與出圖；地下水位、PGA等設計條件只取自第1筆
 *
 * 具名插槽(slot)：'zone-top'為繪圖區上方之資訊區塊，提供作用域參數row0(分析結果第1筆)、rown(分析結果最末筆)、rows(分析結果全部)
 *
 * @vue-prop {Array} [sptMethods] 輸入可供勾選之液化分析方法字串陣列，預設['sptSeed','sptHBF2012','sptHBF2017','sptNCEER','sptJRA1996','sptJRA2017','sptTY']
 * @vue-prop {Array} [sptMethodsSelects] 輸入已勾選之液化分析方法字串陣列，可使用.sync雙向綁定，內容與上次所給相同者維持使用者之勾選，預設['sptHBF2017','sptJRA2017']
 * @vue-prop {String} [unitSvSvp='MPa'] 輸入應力單位字串，供取代kpHead內之'{unitSvSvp}'標記，預設'MPa'
 * @vue-prop {Array} [rows=[]] 輸入各深度之土層與試驗數據物件陣列，給予新陣列、以push或splice等方法增減列、改既有列之既有欄位值皆重新分析，不可於模板內寫字面值或每次重繪皆產生新陣列，預設[]
 * @vue-prop {Object} [kpTransRowKey] 輸入rows各欄位key之轉換對照物件，key為輸入資料欄位key，值為分析用欄位key，預設已提供SPTN、Gt_dry、Gt_sat、ctFine、code、USCS等對照
 * @vue-prop {Object} [kpHead] 輸入分析用欄位key對應表格標題與繪圖軸標題之物件，值可使用sub與sup標籤，並可使用'{unitSvSvp}'標記代表應力單位，非字串之標題略過而以欄位key顯示，各標題(無對應者為欄位key)須彼此相異且不得為'Geolayer'或'All-cmpFS'，預設已提供PGA、depth、waterLevelUsual、waterLevelDesign、WC、PI、FC、γ、σ等對照
 * @vue-prop {Object} [kpDig] 輸入分析用欄位key對應表格數值取用小數點位數之物件，位數須為0至100之整數，為0時取整數，無效者顯示原值，預設已提供depth、N60、WC、γ、σ、D10等對照
 * @vue-prop {Array} [keyParamSelects] 輸入預設勾選繪圖參數之過濾設定物件陣列，套用於首次出現與日後新出現之參數(例如新勾選液化分析方法後其-FS、-PL、-stlTS、-stlIY等)，已出現參數之勾選結果不因此改變，物件可給予keyFull(需完全相同)或keyPart(需部份含有)，預設已提供Geolayer、N60、FC(%)、-FS、-cmpFS、-PL、-stl等過濾
 * @vue-prop {Array} [keysOrder=[]] 輸入優先排列之分析用欄位key(kpTransRowKey轉換後)字串陣列，以欄位key而非kpHead之標題比對，未列者依內建順序，不存在之欄位略過，預設[]
 * @vue-prop {String} [depthTitle='Depth(m)'] 輸入繪圖深度軸標題字串，預設'Depth(m)'
 * @vue-prop {Object} [optionsPic={}] 輸入繪圖設定物件，鍵值同WSptLiqPlotDepthsWithGradesAndTools之optionsPic並向下傳遞，預設{}
 * @vue-prop {Object} [optionsTable={}] 輸入提供組件WTableEdit之額外參數物件，預設{}
 * @vue-prop {Object} [optionsToolPlot={}] 輸入提供組件WSptLiqPlotDepthsWithGradesAndTools之額外參數物件，預設{}
 * @vue-prop {Object} [optionsMethodData={}] 輸入標題文字設定物件，預設{}
 * @vue-prop {String} [optionsMethodData.textMethods='Methods'] 輸入分析方法勾選區標題字串，預設'Methods'
 * @vue-prop {String} [optionsMethodData.textTable='Table data'] 輸入數據表格區標題字串，預設'Table data'
 * @vue-data {Object} settingsTrans 儲存內部使用之分析設定物件，含unitSvSvp、kpHead、kpDig、kpTransRowKey、depthTitle、keysOrder，為使用端所給內容之複本，內容改變時才更新
 * @vue-data {Array} rowsTrans 儲存內部使用之輸入數據物件陣列
 * @vue-data {Array} sptMethodsSelectsTrans 儲存內部使用之已勾選液化分析方法字串陣列
 * @vue-data {Object} kpMehtodSelect 儲存液化分析方法對應是否勾選物件
 * @vue-data {Number} heightTable 儲存數據表格高度數字，單位px
 * @vue-data {Object} optTable 儲存供WTableEdit使用之表格設定物件，其列為已將文字數值欄轉為數值之列
 * @vue-data {Array} rowsAna 儲存液化分析結果之數據物件陣列(未轉型，供rowsResult與zone-top插槽使用)
 * @vue-data {Array} sts 儲存分析結果各參數之繪圖狀態物件陣列
 * @vue-data {Array} stsKeysPrev 儲存前次處理時分析結果各參數之key字串陣列，供判斷新出現與已消失之參數
 * @vue-data {Array} keyStsSelects 儲存已勾選繪製參數之key字串陣列，新勾選液化分析方法時其符合keyParamSelects之參數會自動加入，取消勾選時其參數自此移除
 * @vue-data {String} errMsg 儲存分析拋出例外之錯誤訊息字串，無錯誤時為空字串
 * @vue-computed {String} textMethods 回傳分析方法勾選區標題字串
 * @vue-computed {String} textTable 回傳數據表格區標題字串
 * @vue-computed {Boolean} hasSelects 回傳是否已勾選液化分析方法布林值
 * @vue-computed {Boolean} hasSts 回傳是否已有繪圖狀態物件布林值
 * @vue-computed {Boolean} hasErr 回傳分析是否拋出例外而有錯誤訊息布林值
 * @vue-computed {Object} useKpHead 回傳已取代應力單位與轉換上下標語法之欄位標題對照物件
 * @vue-computed {Array} rowsResult 回傳液化分析結果之數據物件陣列(各欄值型別同w-geo計算結果，不受表格數值欄轉型影響)
 * @vue-computed {Object} row0Result 回傳液化分析結果第1筆數據物件
 * @vue-computed {Object} rowNResult 回傳液化分析結果最末筆數據物件
 * @vue-event {Array} update:sptMethodsSelects 當使用者勾選或取消液化分析方法時，回傳已勾選方法之字串陣列
 * @vue-event {Error} error 當分析(含w-geo計算)拋出例外時，回傳該例外物件(例如rows[0].PGA為空時之'rows[0].PGA or opt.PGA is not a number')，每次分析失敗皆發出一次
 */
export default {
    components: {
        WIcon,
        WCheckbox,
        WTableEdit,
        WSptLiqPlotDepthsWithGradesAndTools,
    },
    props: {
        sptMethods: {
            type: Array,
            default: () => {
                return [
                    'sptSeed',
                    'sptHBF2012',
                    'sptHBF2017',
                    'sptNCEER',
                    'sptJRA1996',
                    'sptJRA2017',
                    'sptTY',
                ]
            },
        },
        sptMethodsSelects: {
            type: Array,
            default: () => {
                return [
                    'sptHBF2017',
                    'sptJRA2017',
                ]
            },
        },
        unitSvSvp: {
            type: String,
            default: 'MPa',
        },
        rows: {
            type: Array,
            default: () => [],
        },
        kpTransRowKey: {
            type: Object,
            default: () => {
                return {
                    'SPTN': 'N60',
                    'Gt_dry': 'rd',
                    'Gt_sat': 'rsat',
                    'ctFine': 'FC',
                    'code': 'legendCode',
                    'USCS': 'soilClassification',
                }
            },
        },
        kpHead: {
            type: Object,
            default: () => {
                return {
                    'PGA': 'PGA(g)',
                    'depth': 'depth(m)',
                    'depthStart': 'depthStart(m)',
                    'depthEnd': 'depthEnd(m)',
                    'waterLevelUsual': 'waterLevelUsual(m)',
                    'waterLevelDesign': 'waterLevelDesign(m)',
                    'WC': 'WC(%)',
                    'PI': 'PI(%)',
                    'PL': 'PL(%)',
                    'LL': 'LL(%)',
                    'S': 'S(%)',
                    'FC': 'FC(%)',
                    'rd': 'γ<sub>dry</sub>(kN/m3)',
                    'rsat': 'γ<sub>sat</sub>(kN/m3)',
                    'sv': 'σ<sub>v</sub>({unitSvSvp})',
                    'svp': `σ'<sub>v</sub>({unitSvSvp})`,
                    'svpUsual': `σ'<sub>v,usual</sub>({unitSvSvp})`,
                    'svpDesign': `σ'<sub>v,design</sub>({unitSvSvp})`,
                    'D10': 'D10(mm)',
                    'D30': 'D30(mm)',
                    'D50': 'D50(mm)',
                    'D60': 'D60(mm)',
                    'ctGravel': 'ctGravel(%)',
                    'ctSand': 'ctSand(%)',
                    'ctSilt': 'ctSilt(%)',
                    'ctClay': 'ctClay(%)',
                }
            },
        },
        kpDig: {
            type: Object,
            default: () => {
                return {
                    'depth': 3,
                    'depthStart': 3,
                    'depthEnd': 3,
                    'waterLevelUsual': 1,
                    'waterLevelDesign': 1,
                    'N60': 1,
                    'WC': 1,
                    'PI': 1,
                    'PL': 1,
                    'LL': 1,
                    'S': 2,
                    'rd': 2,
                    'rsat': 2,
                    'sv': 4,
                    'svp': 4,
                    'svpUsual': 4,
                    'svpDesign': 4,
                    'D10': 5,
                    'D30': 5,
                    'D50': 5,
                    'D60': 5,
                    'ctGravel': 1,
                    'ctSand': 1,
                    'ctSilt': 1,
                    'ctClay': 1,
                    'FC': 1,
                }
            },
        },
        keyParamSelects: {
            type: Array,
            default: () => {
                return [
                    {
                        keyFull: 'Geolayer',
                    },
                    {
                        keyPart: 'N60',
                    },
                    // {
                    //     keyPart: 'γ',
                    // },
                    // {
                    //     keyFull: 'PI(%)',
                    // },
                    {
                        keyFull: 'FC(%)',
                    },
                    {
                        keyPart: '-FS',
                    },
                    // {
                    //     keyPart: '-stateFS', //儲存文字無法繪圖
                    // },
                    {
                        keyPart: '-cmpFS',
                    },
                    {
                        keyPart: '-PL',
                    },
                    {
                        keyPart: '-stl',
                    },
                ]
            },
        },
        keysOrder: {
            type: Array,
            default: () => [],
        },
        depthTitle: {
            type: String,
            default: 'Depth(m)',
        },
        optionsPic: {
            type: Object,
            default: () => ({}),
        },
        optionsTable: { //提供組件WTableEdit額外參數
            type: Object,
            default: () => ({}),
        },
        optionsToolPlot: { //提供組件WSptLiqPlotDepthsWithGradesAndTools額外參數
            type: Object,
            default: () => ({}),
        },
        optionsMethodData: {
            type: Object,
            default: () => ({}),
        },
    },
    data: function() {
        return {
            mdiBookOpenPageVariantOutline,
            mdiFileTableBoxOutline,
            mdiAlertCircleOutline,

            // dbc: debounce(),

            //分析只讀下列內部欄位, 於首次渲染及使用端改變時由各computed先存入, 分析(changeRowsTrans)最後執行
            settingsTrans: {},
            rowsTrans: [],
            sptMethodsSelectsTrans: [],
            kpMehtodSelect: {},

            heightTable: 400,

            optTable: {},

            rowsAna: [],

            sts: [],
            stsKeysPrev: [],
            keyStsSelects: [],

            errMsg: '',

        }
    },
    created: function() {
        let vo = this

        //供computed比對內容之非響應式紀錄; 刻意不放入data, 否則computed會因自己寫入之欄位而再次觸發
        vo.settingsGiven = null //使用端上次所給之分析設定
        vo.methodsGiven = null //使用端上次所給之方法勾選
        vo.methodsNow = null //目前之方法勾選(同sptMethodsSelectsTrans)
    },
    computed: {

        //以下4個computed依template內之先後執行: 設定、rows與方法先存入內部欄位, 分析最後執行, 使同一輪改變多項輸入時只以全部新值分析一次

        changeSettings: function() {
            let vo = this

            //settings, 取複本: 逐層讀取使就地改內容亦觸發, 且上次所給者不隨使用端就地改變
            let settings = cloneDeep({
                unitSvSvp: vo.unitSvSvp,
                kpHead: vo.kpHead,
                kpDig: vo.kpDig,
                kpTransRowKey: vo.kpTransRowKey,
                depthTitle: vo.depthTitle,
                keysOrder: vo.keysOrder,
            })

            //check, 使用端於模板內寫字面值時每次重繪皆為新物件, 內容同上次者不寫入, 不重新分析
            if (isEqual(settings, vo.settingsGiven)) {
                return ''
            }

            //save, 凍結使其不轉為響應式
            vo.settingsGiven = settings
            vo.settingsTrans = Object.freeze(settings)

            return ''
        },

        changeRows: function() {
            let vo = this

            //save, 列數可能很多故不比對內容, 給予新陣列即重新分析
            vo.rowsTrans = vo.rows

            return ''
        },

        changeSptMethodsSelects: function() {
            let vo = this

            //ms, 取複本: 理由同changeSettings
            let ms = cloneDeep(vo.sptMethodsSelects)

            //check, 內容同上次所給者(例如模板內之字面值)維持使用者之勾選
            if (isEqual(ms, vo.methodsGiven)) {
                return ''
            }
            vo.methodsGiven = ms

            //check, 內容同目前勾選者(使用端以.sync寫回)不須更新
            if (isEqual(ms, vo.methodsNow)) {
                return ''
            }

            //kpMehtodSelect
            let kpMehtodSelect = {}
            each(ms, (m) => {
                kpMehtodSelect[m] = true
            })

            //saveMethods
            vo.saveMethods(ms, kpMehtodSelect)

            return ''
        },

        changeRowsTrans: function() {
            let vo = this

            //trigger
            let rowsTrans = vo.rowsTrans

            //analysis
            vo.analysis(rowsTrans)

            return ''
        },

        changeStsAndKeyParamSelects: function() {
            let vo = this

            //check, 未勾選任何分析方法時w-geo會以全部方法計算(結果不顯示), 不依其結果判斷參數之新出現; 勾選與前次鍵集一併清空, 再勾選方法時視為首次出現而重新自動勾選
            if (!vo.hasSelects) {
                if (size(vo.keyStsSelects) > 0) {
                    vo.keyStsSelects = []
                }
                if (size(vo.stsKeysPrev) > 0) {
                    vo.stsKeysPrev = []
                }
                return ''
            }

            //getKeyStsSelects, 新出現之參數(首次分析結果與新勾選方法之-FS,-PL,-stl等)依keyParamSelects自動勾選, 已消失者(取消勾選方法)移除, 其餘維持使用者之勾選結果
            let r = getKeyStsSelects(map(vo.sts, 'key'), vo.stsKeysPrev, vo.keyStsSelects, vo.keyParamSelects)
            // console.log('getKeyStsSelects', r)

            //update, 參照不變(無變更)則不寫回, 避免此computed因自身依賴被寫入而重複觸發
            if (r.keysPrev !== vo.stsKeysPrev) {
                vo.stsKeysPrev = r.keysPrev
            }
            if (r.keyStsSelects !== vo.keyStsSelects) {
                vo.keyStsSelects = r.keyStsSelects
            }

            return ''
        },

        textMethods: function() {
            let vo = this
            let t = get(vo, 'optionsMethodData.textMethods')
            return isstr(t) ? t : 'Methods' //液化分析方法
        },

        textTable: function() {
            let vo = this
            let t = get(vo, 'optionsMethodData.textTable')
            return isstr(t) ? t : 'Table data' //數據表格
        },

        hasSelects: function() {
            let vo = this
            let b = size(vo.sptMethodsSelectsTrans) > 0
            return b
        },

        hasSts: function() {
            let vo = this
            let b = size(vo.sts) > 0
            return b
        },

        hasErr: function() {
            let vo = this
            let b = vo.errMsg !== ''
            return b
        },

        useKpHead: function() {
            let vo = this
            let { kpHead, unitSvSvp } = vo.settingsTrans
            let kp = {}
            each(Object.keys(kpHead || {}), (k) => {

                //v, 非字串(null、數字等)之標題視為未給, 該欄以欄位key顯示
                let v = kpHead[k]
                if (!isstr(v)) {
                    return true //跳出換下一個
                }

                //replace, 單位以字面取代, 單位內之$等字元不具特殊意義
                if (isestr(v) && isstr(unitSvSvp)) {
                    v = replace(v, '{unitSvSvp}', unitSvSvp)
                }

                kp[k] = spc2html(v)
            })
            return kp
        },

        rowsResult: function() {
            let vo = this
            return vo.rowsAna
        },

        row0Result: function() {
            let vo = this
            let row = get(vo, 'rowsResult.0', {})
            return row
        },

        rowNResult: function() {
            let vo = this
            let n = size(vo.rowsResult)
            let row = get(vo, `rowsResult.${n - 1}`, {})
            return row
        },

    },
    methods: {

        analysis: function() {
            let vo = this

            //core
            try {
                vo.analysisCore()
            }
            catch (err) {

                //分析(含w-geo計算)拋出例外, 清除舊結果, 改於組件內顯示錯誤訊息, 並發出error事件供使用端處理
                vo.optTable = {}
                vo.rowsAna = []
                vo.sts = []
                vo.errMsg = getErrorMessage(err) || 'Error'

                //emit, 於nextTick發出, 避免在computed(渲染期間)內同步觸發使用端handler, 元件已銷毀則不再發出
                vo.$nextTick(() => {
                    if (vo._isDestroyed || vo._isBeingDestroyed) {
                        return
                    }
                    vo.$emit('error', err)
                })

            }

        },

        analysisCore: function() {
            let vo = this

            let rowsIn = vo.rowsTrans
            // console.log('rowsIn', cloneDeep(rowsIn))

            let { unitSvSvp, kpDig, kpTransRowKey, depthTitle, keysOrder } = vo.settingsTrans

            //無數據(使用端資料載入前之常態)不算錯誤, 不進行計算
            if (size(rowsIn) === 0) {
                vo.optTable = {}
                vo.rowsAna = []
                vo.sts = []
                vo.errMsg = ''
                return
            }

            //kpTransRowKey
            rowsIn = transRowsKey(rowsIn, kpTransRowKey)
            // console.log('rowsIn(kpTransRowKey)', cloneDeep(rowsIn))

            //waterLevel, 依序以waterLevel、waterLevelUsual、waterLevelDesign之有效值覆蓋
            let waterLevel = 0
            if (true) {
                each(['waterLevel', 'waterLevelUsual', 'waterLevelDesign'], (k) => {
                    waterLevel = getENum(get(rowsIn, `0.${k}`), waterLevel)
                })
            }

            // //add params
            // rowsIn = map(rowsIn, (row) => {

            //     if (!isnum(row.waterLevelUsual) && isNumber(vo.waterLevelUsual)) {
            //         row.waterLevelUsual = vo.waterLevelUsual
            //     }
            //     else if (isnum(row.waterLevelUsual)) {
            //         row.waterLevelUsual = cdbl(row.waterLevelUsual)
            //     }

            //     if (!isnum(row.waterLevelDesign) && isNumber(vo.waterLevelDesign)) {
            //         row.waterLevelDesign = vo.waterLevelDesign
            //     }
            //     else if (isnum(row.waterLevelDesign)) {
            //         row.waterLevelDesign = cdbl(row.waterLevelDesign)
            //     }

            //     if (!isnum(row.PGA) && isNumber(vo.PGA)) {
            //         row.PGA = vo.PGA
            //     }
            //     else if (isnum(row.PGA)) {
            //         row.PGA = cdbl(row.PGA)
            //     }

            //     if (!isnum(row.Mw) && isNumber(vo.Mw)) {
            //         row.Mw = vo.Mw
            //     }
            //     else if (isnum(row.Mw)) {
            //         row.Mw = cdbl(row.Mw)
            //     }

            //     return row
            // })
            // // console.log('rowsIn(add params)', cloneDeep(rowsIn))

            let opt = {
                // waterLevelUsual: vo.waterLevelUsual,
                // waterLevelDesign: vo.waterLevelDesign,
                // PGA: vo.PGA,
                // Mw: vo.Mw,
                unitSvSvp,
                methods: vo.sptMethodsSelectsTrans,
                kpHead: vo.useKpHead,
                kpDig,
                depthTitle,
                geolayerWaterLevel: waterLevel, //由rows[0]取得
                keysOrder,
            }
            // console.log('opt', opt)

            //anaSptLiq
            let r = anaSptLiq(rowsIn, opt)
            //console.log('r', r)

            //save
            vo.optTable = r.optTable
            vo.rowsAna = r.rows
            vo.sts = r.sts
            vo.errMsg = ''

        },

        hasHeadHtml: function(k) {
            let vo = this

            //僅kpHead有給予標題之欄位其標題含上下標等html語法, 無對應者表頭為欄位鍵字面, 以文字呈現(同修正前未經kpHeadRender之預設表頭)
            return Object.prototype.hasOwnProperty.call(vo.useKpHead, k)
        },

        hasCellTooltip: function(k) {
            return isLongTextKey(k)
        },

        getCellHtml: function(k, v) {
            let vo = this

            //idig, kpDig內有給予該欄位小數位數時取位
            let idig = getIdig(vo.settingsTrans.kpDig, k)

            //t
            let t = getCellText(v, idig)

            //輸出供v-html使用, 儲存格一律以文字顯示: -err與-stateFS欄之值已於分析時escapeHTML, 不可重複轉換; 其餘欄於此轉換
            return isLongTextKey(k) ? t : escapeHTML(t)
        },

        getTitleHtml: function(text) {
            return title2html(text)
        },

        evSuccess: function(msg) {
            console.log('evSuccess:', msg)
        },

        evError: function(msg) {
            console.log('evError:', msg)
        },

        getMethodCheck: function(m) {
            // console.log('methods getMethodCheck', m)

            let vo = this

            let b = getRowVal(vo.kpMehtodSelect, m) === true
            // console.log('getMethodCheck', b)

            return b
        },

        //saveMethods, 方法勾選之唯一寫入處
        saveMethods: function(ms, kpMehtodSelect) {
            let vo = this
            vo.methodsNow = ms
            vo.sptMethodsSelectsTrans = ms
            vo.kpMehtodSelect = kpMehtodSelect
        },

        modifyMethodCheck: function(m, b) {
            // console.log('methods modifyMethodCheck', m, b)

            let vo = this

            //kpMehtodSelect
            let kpMehtodSelect = cloneDeep(vo.kpMehtodSelect)

            //modify
            kpMehtodSelect[m] = b

            //sptMethodsSelects
            let sptMethodsSelects = []
            each(kpMehtodSelect, (v, k) => {
                if (v) {
                    sptMethodsSelects.push(k)
                }
            })

            //saveMethods
            vo.saveMethods(sptMethodsSelects, kpMehtodSelect)
            // console.log('sptMethodsSelects', sptMethodsSelects)
            // console.log('kpMehtodSelect', kpMehtodSelect)

            //emit, 給予複本, 使用端日後就地改動不影響內部
            vo.$emit('update:sptMethodsSelects', [...sptMethodsSelects])

        },

    }
}
</script>

<style scoped>
</style>
