<template>
    <div
        :style="``"
        :changeGroupParams="changeGroupParams"
        :changeKeyStsSelects="changeKeyStsSelects"
    >

        <div :style="``">

            <div style="padding-bottom:20px;">
                <div style="padding:0px 6px 3px 4px; display:inline-block; border-bottom:1px solid #999;">
                    <div style="display:flex; align-items:center;">
                        <div style="padding-top:2px;">
                            <WIcon
                                :icon="mdiClipboardCheckOutline"
                                :size="24"
                            ></WIcon>
                        </div>
                        <div style="padding-left:7px; font-size:0.85rem; color:#666;">
                            {{textParams}}
                        </div>
                    </div>
                </div>
            </div>

            <div style="padding-bottom:20px; padding-left:20px;">

                <div
                    style="padding:0px 30px 10px 0px; display:inline-block; vertical-align:top;"
                    :key="'kp'+kp"
                    v-for="(p,kp) in piss"
                >

                    <div style="padding-bottom:5px; font-size:0.7rem; color:#999;">
                        {{p.title}}
                    </div>

                    <div
                        :key="'kpi-'+kpi"
                        v-for="(pi,kpi) in p.pis"
                    >
                        <WCheckbox
                            style="white-space:nowrap;"
                            :text="pi.text"
                            :value="getParamCheck(pi)"
                            @input="(v)=>{modifyParamCheck(pi,v)}"
                        >
                            <template v-slot:text="props">
                                <span v-html="getTitleHtml(props.text)"></span>
                            </template>
                        </WCheckbox>
                    </div>

                </div>

            </div>

        </div>

        <div :style="``">

            <div style="padding-bottom:20px;">
                <div style="padding:0px 6px 3px 4px; display:inline-block; border-bottom:1px solid #999;">
                    <div style="display:flex; align-items:center;">
                        <div style="padding-top:2px;">
                            <WIcon
                                :icon="mdiTools"
                                :size="24"
                            ></WIcon>
                        </div>
                        <div style="padding-left:7px; font-size:0.85rem; color:#666;">
                            {{textTools}}
                        </div>
                    </div>
                </div>
            </div>

            <div style="padding-bottom:40px; padding-left:20px;">

                <div style="padding:0px 30px 5px 0px; display:inline-block; vertical-align:middle;">
                    <div style="height:30px;">

                        <div style="padding-top:3px;"></div>

                        <WButtonChip
                            :paddingStyle="{v:1,h:8}"
                            :text="useTextDownloadPic"
                            :icon="mdiDownloadCircleOutline"
                            :borderRadius="4"
                            :editable="!downloadPicProcessing"
                            @click="donwloadPic"
                        ></WButtonChip>

                    </div>
                </div>

                <div style="padding:0px 30px 5px 0px; display:inline-block; vertical-align:middle;">
                    <div style="display:flex; align-items:center; height:30px;">

                        <div style="padding-right:10px; font-size:0.85rem; white-space:nowrap; color:#666;">
                            {{textGeocolMergeSameLayers}}:
                        </div>

                        <WSwitch
                            v-model="geocolMergeSameLayers"
                            @input="modifyGeocolMergeSameLayers"
                        ></WSwitch>

                    </div>
                </div>

                <div style="padding:0px 30px 5px 0px; display:inline-block; vertical-align:middle;">
                    <div style="display:flex; align-items:center; height:30px;">

                        <div style="padding-right:10px; font-size:0.85rem; white-space:nowrap; color:#666;">
                            {{textPlotWithInfor}}:
                        </div>

                        <WSwitch
                            v-model="plotWithGrade"
                            @input="modifyPlotWithGrade"
                        ></WSwitch>

                    </div>
                </div>

                <div style="padding:0px 30px 5px 0px; display:inline-block; vertical-align:middle;">
                    <div style="display:flex; align-items:center; height:30px;">

                        <div style="padding-right:10px; font-size:0.85rem; white-space:nowrap; color:#666;">
                            {{textPlotWithLine}}:
                        </div>

                        <WSwitch
                            v-model="plotWithLine"
                            @input="modifyPlotWithLine"
                        ></WSwitch>

                    </div>
                </div>

                <div style="padding:0px 30px 5px 0px; display:inline-block; vertical-align:middle;">
                    <div style="display:flex; align-items:center; height:30px;">

                        <div style="padding-right:10px; font-size:0.85rem; white-space:nowrap; color:#666;">
                            {{textGeocolPlotWidth}}:
                        </div>

                        <WSlider
                            style="width:160px;"
                            :valueMin="250"
                            :valueMax="1000"
                            :valueStep="10"
                            :value="geocolPlotWidth"
                            @input="modifyGeocolPlotWidth"
                        ></WSlider>

                    </div>
                </div>

                <div style="padding:0px 30px 5px 0px; display:inline-block; vertical-align:middle;">
                    <div style="display:flex; align-items:center; height:30px;">

                        <div style="padding-right:10px; font-size:0.85rem; white-space:nowrap; color:#666;">
                            {{textPlotWidth}}:
                        </div>

                        <WSlider
                            style="width:160px;"
                            :valueMin="240"
                            :valueMax="340"
                            :valueStep="10"
                            :value="plotWidth"
                            @input="modifyPlotWidth"
                        ></WSlider>

                    </div>
                </div>

                <div style="padding:0px 30px 5px 0px; display:inline-block; vertical-align:middle;">
                    <div style="display:flex; align-items:center; height:30px;">

                        <div style="padding-right:10px; font-size:0.85rem; white-space:nowrap; color:#666;">
                            {{textPlotHeight}}:
                        </div>

                        <WSlider
                            style="width:160px;"
                            :valueMin="400"
                            :valueMax="1200"
                            :valueStep="50"
                            :value="plotHeight"
                            @input="modifyPlotHeight"
                        ></WSlider>

                    </div>
                </div>

            </div>

        </div>

        <div :style="``">

            <div style="padding-bottom:10px;">
                <div style="padding:0px 6px 3px 4px; display:inline-block; border-bottom:1px solid #999;">
                    <div style="display:flex; align-items:center;">
                        <div style="padding-top:2px;">
                            <WIcon
                                :icon="mdiChartScatterPlot"
                                :size="24"
                            ></WIcon>
                        </div>
                        <div style="padding-left:7px; font-size:0.85rem; color:#666;">
                            {{textPlots}}
                        </div>
                    </div>
                </div>
            </div>

            <div :style="`width:100%; overflow-x:auto;`">

                <div
                    ref="rpl"
                    style="background:#fff;"
                >

                    <!-- slot上方資訊區 -->
                    <div
                        style="position:relative;"
                        v-if="plotWithGrade"
                    >
                        <div style="position:absolute; top:0px; left:0px;">
                            <slot
                                name="zone-top"
                            ></slot>
                        </div>
                    </div>

                    <!-- 不提供slot, 調整設定時若有提供slot會造成強制渲染, 進而導致其內組件一直重繪出現效能問題 -->
                    <WSptLiqPlotDepthsWithGrades
                        :sts="useSts"
                        :withGrade="plotWithGrade"
                        :optionsPic="useOptionsExt"
                    ></WSptLiqPlotDepthsWithGrades>

                </div>

            </div>

        </div>

    </div>
</template>

<script>
import { mdiDownloadCircleOutline, mdiClipboardCheckOutline, mdiTools, mdiChartScatterPlot } from '@mdi/js'
import get from 'lodash-es/get.js'
import each from 'lodash-es/each.js'
import map from 'lodash-es/map.js'
import size from 'lodash-es/size.js'
import filter from 'lodash-es/filter.js'
import uniq from 'lodash-es/uniq.js'
import pullAll from 'lodash-es/pullAll.js'
import isEqual from 'lodash-es/isEqual.js'
import cloneDeep from 'lodash-es/cloneDeep.js'
import isobj from 'wsemi/src/isobj.mjs'
import isestr from 'wsemi/src/isestr.mjs'
import debounce from 'wsemi/src/debounce.mjs'
import domConvertToPic from 'wsemi/src/domConvertToPic.mjs'
import downloadFileFromB64 from 'wsemi/src/downloadFileFromB64.mjs'
import WIcon from 'w-component-vue/src/components/WIcon.vue'
import WCheckbox from 'w-component-vue/src/components/WCheckbox.vue'
import WButtonChip from 'w-component-vue/src/components/WButtonChip.vue'
import WSwitch from 'w-component-vue/src/components/WSwitch.vue'
import WSlider from 'w-component-vue/src/components/WSlider.vue'
import WSptLiqPlotDepthsWithGrades from './WSptLiqPlotDepthsWithGrades.vue'
import getSize from '../js/getSize.mjs'
import getRowVal from '../js/getRowVal.mjs'
import title2html from '../js/title2html.mjs'


/**
 * 於WSptLiqPlotDepthsWithGrades外，另提供參數勾選區與工具區之繪圖組件，可由使用者自行勾選欲繪製參數、切換土柱合併重複與鑽孔潛勢資訊、切換是否繪製折線、調整土柱圖寬與數據圖寬高，並可將繪圖區下載成為圖片
 *
 * 參數勾選區依groupParams分組並過濾sts產生，各參數僅會歸屬於最先匹配之群組。勾選結果會同步觸發update:keyStsSelects事件，故可由外部使用keyStsSelects.sync雙向綁定
 *
 * 具名插槽(slot)：'zone-top'為繪圖區上方之資訊區塊，需開啟鑽孔與潛勢資訊才會顯示
 *
 * @vue-prop {Array} [sts=[]] 輸入多個繪圖狀態物件陣列，可由getSts產生，格式同WSptLiqPlotDepths之sts，預設[]
 * @vue-prop {Array} [keyStsSelects=[]] 輸入欲繪製參數之key字串陣列，可使用.sync雙向綁定，內容與上次所給相同者(例如模板內之字面值隨父層重繪而為新陣列)維持使用者之勾選，不同者(含就地改)才同步，預設[]
 * @vue-prop {Object} [optionsPic={}] 輸入繪圖設定物件，鍵值同WSptLiqPlotDepthsWithGrades之optionsPic並向下傳遞，其中geocolMergeSameLayers由工具區之土柱合併重複開關複寫，預設{}
 * @vue-prop {String} [textParams='Parameters'] 輸入參數勾選區標題字串，預設'Parameters'
 * @vue-prop {String} [textTools='Tools'] 輸入工具區標題字串，預設'Tools'
 * @vue-prop {String} [textPlots='Plots'] 輸入繪圖區標題字串，預設'Plots'
 * @vue-prop {String} [textGeocolMergeSameLayers='Merge same layers'] 輸入土柱合併重複開關文字字串，預設'Merge same layers'
 * @vue-prop {String} [textPlotWithInfor='With information'] 輸入鑽孔與潛勢資訊開關文字字串，預設'With information'
 * @vue-prop {String} [textPlotWithLine='With line'] 輸入繪製折線開關文字字串，預設'With line'
 * @vue-prop {String} [textGeocolPlotWidth='Layers plot width(px)'] 輸入土柱圖寬滑桿文字字串，預設'Layers plot width(px)'
 * @vue-prop {String} [textPlotWidth='Plot width(px)'] 輸入數據圖寬滑桿文字字串，預設'Plot width(px)'
 * @vue-prop {String} [textPlotHeight='Plot height(px)'] 輸入數據圖高滑桿文字字串，預設'Plot height(px)'
 * @vue-prop {String} [textDownloadPic='Download image'] 輸入下載圖片按鈕文字字串，預設'Download image'
 * @vue-prop {String} [textDownloadPicProcessing='Downloading...'] 輸入下載圖片中之按鈕文字字串，預設'Downloading...'
 * @vue-prop {Array} [groupParams] 輸入參數勾選區之分組設定物件陣列，預設已提供Layer、Basic、Plastic、Particle size等分組
 * @vue-prop {String} [groupParams.title] 輸入分組標題字串，預設無
 * @vue-prop {Array} [groupParams.flts] 輸入分組內參數過濾設定物件陣列，預設無
 * @vue-prop {String} [groupParams.flts.keyFull] 輸入需完全相同之參數key字串，預設無
 * @vue-prop {String} [groupParams.flts.keyPart] 輸入需部份含有之參數key字串，與keyFull擇一給予且優先使用，預設無
 * @vue-prop {String} [groupParams.flts.text] 輸入參數顯示文字字串，給予'{key}'代表直接顯示參數key，可使用sub與sup標籤，其餘標籤與字元以文字顯示，預設無
 * @vue-data {Boolean} plotWithLine 儲存是否繪製折線布林值，關閉時各參數圖改以散點繪製
 * @vue-data {Number} plotWidth 儲存數據圖寬度數字，單位px
 * @vue-data {Number} plotHeight 儲存數據圖高度數字，單位px
 * @vue-data {Boolean} plotWithGrade 儲存是否顯示鑽孔與潛勢資訊(含分級評估與zone-top插槽)布林值
 * @vue-data {Number} geocolPlotWidth 儲存土柱圖寬度數字，單位px
 * @vue-data {Boolean} geocolMergeSameLayers 儲存土柱圖是否合併相鄰重複土層布林值
 * @vue-data {Boolean} downloadPicProcessing 儲存是否正在下載圖片布林值
 * @vue-data {Array} piss 儲存參數勾選區之各分組與其參數項目陣列
 * @vue-data {Array} keyStsSelectsTrans 儲存內部使用之已勾選參數key字串陣列
 * @vue-data {Object} kpPis 儲存參數key對應是否勾選物件
 * @vue-computed {Array} useSts 回傳實際供繪圖使用之繪圖狀態物件陣列，已過濾未勾選參數並套用圖寬圖高與繪圖型態
 * @vue-computed {Object} useOptionsExt 回傳實際向下傳遞至WSptLiqPlotDepthsWithGrades之繪圖設定物件
 * @vue-computed {String} useTextDownloadPic 回傳下載圖片按鈕之顯示文字字串
 * @vue-event {Array} update:keyStsSelects 當使用者勾選或取消參數時，回傳已勾選參數之key字串陣列
 */
export default {
    components: {
        WIcon,
        WCheckbox,
        WButtonChip,
        WSwitch,
        WSlider,
        WSptLiqPlotDepthsWithGrades,
    },
    props: {
        sts: {
            type: Array,
            default: () => [],
        },
        keyStsSelects: {
            type: Array,
            default: () => [],
        },
        optionsPic: {
            type: Object,
            default: () => ({}),
        },
        textParams: {
            type: String,
            default: 'Parameters', //參數
        },
        textTools: {
            type: String,
            default: 'Tools', //工具
        },
        textPlots: {
            type: String,
            default: 'Plots', //繪圖
        },
        textGeocolMergeSameLayers: {
            type: String,
            default: 'Merge same layers', //土柱合併重複
        },
        textPlotWithInfor: {
            type: String,
            default: 'With information', //鑽孔與潛勢資訊
        },
        textPlotWithLine: {
            type: String,
            default: 'With line', //繪製折線
        },
        textGeocolPlotWidth: {
            type: String,
            default: 'Layers plot width(px)', //土柱圖寬(px)
        },
        textPlotWidth: {
            type: String,
            default: 'Plot width(px)', //數據圖寬(px)
        },
        textPlotHeight: {
            type: String,
            default: 'Plot height(px)', //數據圖高(px)
        },
        textDownloadPic: {
            type: String,
            default: 'Download image', //下載成為圖片
        },
        textDownloadPicProcessing: {
            type: String,
            default: 'Downloading...', //下載中...
        },
        groupParams: {
            type: Array,
            default: () => {
                return [
                    {
                        title: 'Layer',
                        flts: [
                            {
                                keyFull: 'Geolayer',
                                text: '{key}',
                            },
                        ],
                    },
                    {
                        title: 'Basic',
                        flts: [
                            {
                                keyFull: 'N60',
                                text: '{key}',
                            },
                            {
                                keyFull: 'SPTN',
                                text: '{key}',
                            },
                            {
                                keyPart: 'N160cs', //因部份判斷得要於N160之前執行
                                text: '{key}',
                            },
                            {
                                keyPart: 'N160',
                                text: '{key}',
                            },
                            {
                                keyPart: 'N172cs', //因部份判斷得要於N172之前執行
                                text: '{key}',
                            },
                            {
                                keyPart: 'N172',
                                text: '{key}',
                            },
                            {
                                keyFull: 'GS',
                                text: '{key}',
                            },
                            {
                                keyFull: 'e',
                                text: '{key}',
                            },
                            {
                                keyPart: 'γ',
                                text: '{key}',
                            },
                            {
                                keyFull: 'WC(%)',
                                text: '{key}',
                            },
                            {
                                keyFull: 'S(%)',
                                text: '{key}',
                            },
                        ],
                    },
                    {
                        title: 'Plastic',
                        flts: [
                            {
                                keyFull: 'LL(%)',
                                text: '{key}',
                            },
                            {
                                keyFull: 'PL(%)',
                                text: '{key}',
                            },
                            {
                                keyFull: 'PI(%)',
                                text: '{key}',
                            },
                        ],
                    },
                    {
                        title: 'Particle size',
                        flts: [
                            {
                                keyFull: 'D10(mm)',
                                text: '{key}',
                            },
                            {
                                keyFull: 'D30(mm)',
                                text: '{key}',
                            },
                            {
                                keyFull: 'D50(mm)',
                                text: '{key}',
                            },
                            {
                                keyFull: 'D60(mm)',
                                text: '{key}',
                            },
                            {
                                keyFull: 'ctGravel(%)',
                                text: '{key}',
                            },
                            {
                                keyFull: 'ctSand(%)',
                                text: '{key}',
                            },
                            {
                                keyFull: 'ctSilt(%)',
                                text: '{key}',
                            },
                            {
                                keyFull: 'ctClay(%)',
                                text: '{key}',
                            },
                            {
                                keyFull: 'ctFine(%)',
                                text: '{key}',
                            },
                            {
                                keyFull: 'FC(%)',
                                text: '{key}',
                            },
                            {
                                keyFull: 'code',
                                text: '{key}',
                            },
                            {
                                keyFull: 'legendCode',
                                text: '{key}',
                            },
                        ],
                    },
                    {
                        title: 'Stress',
                        flts: [
                            {
                                keyPart: 'stress',
                                text: '{key}',
                            },
                            {
                                keyPart: 'σ',
                                text: '{key}',
                            },
                        ],
                    },
                    {
                        title: 'CRR & CSR',
                        flts: [
                            {
                                keyPart: '-CRR',
                                text: '{key}',
                            },
                            {
                                keyPart: '-CSR',
                                text: '{key}',
                            },
                        ],
                    },
                    {
                        title: 'FS',
                        flts: [
                            {
                                keyPart: '-FS',
                                text: '{key}',
                            },
                            {
                                keyPart: '-cmpFS',
                                text: 'Compare-FS',
                            },
                        ],
                    },
                    {
                        title: 'PL',
                        flts: [
                            {
                                keyPart: '-PL',
                                text: '{key}',
                            },
                        ],
                    },
                    {
                        title: 'Vol. strain',
                        flts: [
                            {
                                keyPart: '-vstr',
                                text: '{key}',
                            },
                        ],
                    },
                    {
                        title: 'Settlement',
                        flts: [
                            {
                                keyPart: '-stl',
                                text: '{key}',
                            },
                        ],
                    },
                ]
            },
        },
    },
    data: function() {
        return {
            mdiDownloadCircleOutline,
            mdiClipboardCheckOutline,
            mdiTools,
            mdiChartScatterPlot,

            //各滑桿各有防抖動, 不可共用, 否則先調整者未生效前即被後調整者取代
            dbcGeocolPlotWidth: debounce(),
            dbcPlotWidth: debounce(),
            dbcPlotHeight: debounce(),

            plotWithLine: true,
            plotWidth: 260,
            plotHeight: 550,
            plotWithGrade: true,

            geocolPlotWidth: 350,
            // geocolPlotHeight
            geocolMergeSameLayers: true,

            downloadPicProcessing: false,

            piss: [],

            keyStsSelectsTrans: [],
            kpPis: {},

        }
    },
    created: function() {
        let vo = this

        //供computed比對內容之非響應式紀錄; 刻意不放入data, 否則computed會因自己寫入之欄位而再次觸發
        vo.selsGiven = null //使用端上次所給之勾選
        vo.selsNow = [] //目前之勾選(同keyStsSelectsTrans)
    },
    beforeDestroy: function() {
        let vo = this

        //丟棄尚未生效之滑桿調整
        vo.dbcGeocolPlotWidth.cancel()
        vo.dbcPlotWidth.cancel()
        vo.dbcPlotHeight.cancel()
    },
    computed: {

        changeGroupParams: function() {
            let vo = this

            //ks, 尚未歸屬群組之參數key
            let ks = uniq(filter(map(vo.sts, 'key'), isestr))
            // console.log('sts ks', ks)

            //piss
            let piss = []
            each(filter(vo.groupParams, isobj), (gc) => {

                //pis
                let pis = []
                each(filter(gc.flts, isobj), (flt) => {
                    // console.log('flt', JSON.stringify(flt))

                    //_pis
                    let _pis = []
                    each(ks, (k) => {

                        //b
                        let b = false
                        if (isestr(flt.keyPart)) {
                            b = k.indexOf(flt.keyPart) >= 0
                        }
                        else if (isestr(flt.keyFull)) {
                            b = k === flt.keyFull
                        }

                        //check
                        if (b) {

                            //text
                            let text = flt.text
                            if (text === '{key}') {
                                text = k
                            }

                            //o
                            let o = {
                                key: k,
                                text,
                            }

                            //push
                            _pis.push(o)

                        }

                    })
                    // console.log('_pis', cloneDeep(_pis))

                    //pullAll, 已歸屬者移除, 使各參數只歸於最先匹配者
                    pullAll(ks, map(_pis, 'key'))
                    // console.log('ks', cloneDeep(ks))

                    //merge
                    pis = [
                        ...pis,
                        ..._pis,
                    ]

                })

                //check
                if (size(pis) === 0) {
                    return true //跳出換下一個
                }

                //push
                piss.push({
                    title: gc.title,
                    pis,
                })

            })
            // console.log('piss', piss)

            //save
            vo.piss = piss

            return ''
        },

        changeKeyStsSelects: function() {
            let vo = this

            //sels, 取複本: 使就地改內容亦觸發, 且上次所給者不隨使用端就地改變
            let sels = map(vo.keyStsSelects)

            //check, 內容同上次所給者(例如模板內之字面值隨父層重繪而為新陣列)維持使用者之勾選, 不同者才以所給取代
            if (!isEqual(sels, vo.selsGiven)) {
                vo.selsGiven = sels
                vo.selsNow = sels
            }

            //kpPis, 依目前之各圖重新對照
            let kpSels = new Set(vo.selsNow)
            let kpPis = {}
            each(filter(vo.sts, isobj), (v) => {
                kpPis[v.key] = kpSels.has(v.key)
            })
            // console.log('kpPis', kpPis)

            //save
            vo.keyStsSelectsTrans = vo.selsNow
            vo.kpPis = kpPis

            return ''
        },

        useSts: function() {
            let vo = this

            //sts
            let sts = []
            each(filter(vo.sts, isobj), (v) => {
                // console.log(v)

                //b
                let b = vo.getParamCheck(v)
                // console.log(v.key, b)

                //check
                if (!b) {
                    return true //跳出換下一個
                }
                // console.log(v.key, v)

                //width, st.width非大於0之有效數字時用工具區之寬度
                let width = getSize(get(v, 'width'), vo.plotWidth)
                if (v.key === 'Geolayer') {
                    width = vo.geocolPlotWidth
                }

                //height
                let height = getSize(get(v, 'height'), vo.plotHeight)

                //plotType
                let plotType = get(v, 'plotType', '')
                if (vo.plotWithLine) {
                    plotType = 'line+marker'
                }
                else {
                    plotType = 'marker'
                }

                //st
                let st = {
                    ...v,
                    width,
                    height,
                    plotType,
                }

                //push
                sts.push(st)

            })

            return sts
        },

        useOptionsExt: function() {
            let vo = this

            //optionsPic
            let optionsPic = {
                ...vo.optionsPic,
                geocolMergeSameLayers: vo.geocolMergeSameLayers,
            }

            return optionsPic
        },

        useTextDownloadPic: function() {
            let vo = this
            return vo.downloadPicProcessing ? vo.textDownloadPicProcessing : vo.textDownloadPic
        },

    },
    methods: {

        modifyGeocolMergeSameLayers: function() {
            //console.log('methods modifyGeocolMergeSameLayers')
            // let vo = this
        },

        modifyPlotWithLine: function() {
            //console.log('methods modifyPlotWithLine')
            // let vo = this
        },

        modifyPlotWithGrade: function() {
            //console.log('methods modifyPlotWithGrade')
            // let vo = this
        },

        modifyGeocolPlotWidth: function(geocolPlotWidth) {
            // console.log('methods modifyGeocolPlotWidth', geocolPlotWidth)

            let vo = this

            //dbcGeocolPlotWidth
            vo.dbcGeocolPlotWidth(() => {
                vo.geocolPlotWidth = geocolPlotWidth
                // console.log('dbc geocolPlotWidth', geocolPlotWidth)
            })

        },

        modifyPlotWidth: function(plotWidth) {
            // console.log('methods modifyPlotWidth', plotWidth)

            let vo = this

            //dbcPlotWidth
            vo.dbcPlotWidth(() => {
                vo.plotWidth = plotWidth
                // console.log('dbc plotWidth', plotWidth)
            })

        },

        modifyPlotHeight: function(plotHeight) {
            // console.log('methods modifyPlotHeight', plotHeight)

            let vo = this

            //dbcPlotHeight
            vo.dbcPlotHeight(() => {
                vo.plotHeight = plotHeight
                // console.log('dbc plotHeight', plotHeight)
            })

        },

        donwloadPic: function() {
            //console.log('methods donwloadPic')

            let vo = this

            async function core() {

                //downloadPicProcessing
                vo.downloadPicProcessing = true

                //ele
                let ele = get(vo, '$refs.rpl', null)
                if (!ele) {
                    return Promise.reject('invalid ele')
                }

                //b64
                let b64 = await domConvertToPic(ele, { scale: 3 })

                //check, 等待轉圖期間元件已銷毀則不下載
                if (vo._isDestroyed || vo._isBeingDestroyed) {
                    return
                }

                //downloadFileFromB64
                downloadFileFromB64('plot.png', b64)

            }

            //core
            core()
                .catch((err) => {
                    console.log(err)
                })
                .finally(() => {

                    //downloadPicProcessing
                    vo.downloadPicProcessing = false

                })

        },

        getParamCheck: function(pi) {
            // console.log('methods getParamCheck', pi)

            let vo = this

            let b = getRowVal(vo.kpPis, pi.key) === true
            // console.log('getParamCheck', b)

            return b
        },

        getTitleHtml: function(text) {
            return title2html(text)
        },

        modifyParamCheck: function(pi, b) {
            // console.log('methods modifyParamCheck', pi, b)

            let vo = this

            //cloneDeep
            let kpPis = cloneDeep(vo.kpPis)

            //kpPis
            kpPis[pi.key] = b
            // console.log('kpPis', kpPis)

            //keyStsSelectsTrans
            let keyStsSelectsTrans = []
            each(kpPis, (b, k) => {
                if (b) {
                    keyStsSelectsTrans.push(k)
                }
            })
            // console.log('keyStsSelectsTrans', keyStsSelectsTrans)

            //update
            vo.selsNow = keyStsSelectsTrans
            vo.keyStsSelectsTrans = keyStsSelectsTrans
            vo.kpPis = kpPis

            //emit, 給予複本, 使用端日後就地改動不影響內部
            vo.$emit('update:keyStsSelects', [...keyStsSelectsTrans])

        },

    }
}
</script>

<style scoped>
</style>
