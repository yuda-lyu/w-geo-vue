import get from 'lodash-es/get.js'
import each from 'lodash-es/each.js'
import map from 'lodash-es/map.js'
import some from 'lodash-es/some.js'
import filter from 'lodash-es/filter.js'
import isarr from 'wsemi/src/isarr.mjs'
import isestr from 'wsemi/src/isestr.mjs'
import getltdtkeys from 'wsemi/src/getltdtkeys.mjs'
import getOptReader from 'wsemi/src/getOptReader.mjs'
import { isRow } from './cvRows.mjs'
import getENum from './getENum.mjs'
import getRowVal from './getRowVal.mjs'
import mapRows from './mapRows.mjs'
import getStGeolayer from './getStGeolayer.mjs'
import getStCmpFS from './getStCmpFS.mjs'
import getStParam from './getStParam.mjs'


//KEYS_ORDER, 各參數圖之內建順序(rows之欄位名稱); 相鄰之兩名為WSptLiqAnalysis轉換前後之欄名, 排在同一位置
const KEYS_ORDER = [
    'N60', 'SPTN',
    'GS', 'WC', 'rsat', 'Gt_sat', 'rd', 'Gt_dry', //物理性質
    'LL', 'PI', 'PL', //稠度
    'D10', 'D30', 'D50', 'D60', 'Cu', 'Cc', 'ctGravel', 'ctSand', 'ctSilt', 'ctClay', 'FC', 'ctFine', //粒徑
    'n', 'e', 'S', //孔隙比與飽和度
    'sv', 'svp', 'svpUsual', 'svpDesign', //應力
]

//KEYS_DEPTH, 深度欄不出圖
const KEYS_DEPTH = ['depthStart', 'depthEnd', 'depth']

//KEYS_SKIP, PARTS_SKIP, 不出圖之欄位: 名稱完全相同者, 與名稱含有者(各方法之計算過程值)
const KEYS_SKIP = ['waterLevelUsual', 'waterLevelDesign', 'PGA', 'Ml', 'Mw', 'vibrationType']
const PARTS_SKIP = ['-H1', '-rrd', '-N160', '-N160cs', '-N172', '-N172cs', '-cFC', '-Na', '-Rl', '-ks', '-cw', '-c1', '-c2', '-CN', '-RL', '-alpha', '-beta', '-dNf', '-CRR75']


//isKeySkip, 是否為不出圖之欄位
function isKeySkip(k) {
    return KEYS_SKIP.includes(k) || some(PARTS_SKIP, (p) => k.indexOf(p) >= 0)
}


//sortKeys, 依keysOrder、內建順序排列, 皆未列者依原先後接在其後; keysOrder內不存在於ks者與重複者略過
function sortKeys(ks, keysOrder) {
    let left = new Set(ks)
    let r = []
    each([...keysOrder, ...KEYS_ORDER], (k) => {
        if (left.delete(k)) {
            r.push(k)
        }
    })
    return [...r, ...left]
}


/**
 * 由各土層(可含液化分析結果)之數據產生隨深度繪圖之狀態物件陣列，供WSptLiqPlotDepths等組件之sts使用；為純函數，不需瀏覽器，可於Node.js內使用
 *
 * 回傳之順序固定：土柱(key為'Geolayer')恆在最前，其後為各參數圖，各方法安全係數比較(key為'All-cmpFS')恆在最後。
 * 各參數圖先依opt.keysOrder，再依內建順序，兩者皆未列之欄位依全部列之首見順序接在其後；已列欄位於rows內之先後不影響圖序。
 * 內建順序為N60(SPTN)、GS、WC、rsat(Gt_sat)、rd(Gt_dry)、LL、PI、PL、D10、D30、D50、D60、Cu、Cc、ctGravel、ctSand、ctSilt、ctClay、FC(ctFine)、n、e、S、sv、svp、svpUsual、svpDesign，括號內為WSptLiqAnalysis轉換前之欄名，排在同一位置
 *
 * 欄位取自全部列之鍵：某欄於第1列缺而其他列有值者照樣出圖，缺該欄之列其值為null而不畫點。
 * 各欄於深度有效之列內至少有一個有效數字才出圖；深度欄、waterLevelUsual、waterLevelDesign、PGA、Ml、Mw、vibrationType與各方法之計算過程值(-CN、-CRR75等)不出圖。
 * 只讀各列與kpCvKey之自有鍵(原型鏈上者視為缺鍵)；非物件之列(null、數字、字串、陣列、TypedArray等)視為沒有任何欄位之列，不畫點亦不影響其他列。不更改傳入之rows、keysOrder與opt
 *
 * 各圖以key識別，故各圖之標題(無對應者為欄位名稱)須彼此相異，且不得為'Geolayer'或'All-cmpFS'，否則下游組件無法分辨同key之圖
 *
 * @param {Array} rows 輸入各土層數據物件陣列，各列之depthStart、depthEnd、depth為層頂、層底與取樣深度，legendCode、soilClassification、description供土柱使用，其餘欄位為繪圖參數；非陣列視為空陣列
 * @param {Object} kpCvKey 輸入欄位名稱對應標題之物件，有對應者以標題作為該圖之key、valueTitle與數據名稱，不給者用欄位名稱；標題須彼此相異，且不得為'Geolayer'或'All-cmpFS'
 * @param {String} depthTitle 輸入深度軸標題字串
 * @param {Number} geolayerWidth 輸入土柱圖寬度數字，單位px
 * @param {Number} geolayerWaterLevel 輸入土柱圖之地下水位深度數字，單位m
 * @param {Object} [opt={}] 輸入設定物件，預設{}
 * @param {Array} [opt.keysOrder=[]] 輸入優先排列之rows欄位名稱字串陣列，以欄位名稱而非kpCvKey之標題比對；其內非字串、空字串、重複、不存在之欄位略過；給了而非陣列者用內建順序，預設[]
 * @param {String} [opt.plotTypeForParam='line+marker'] 輸入參數圖種類字串，可選'line+marker'、'line'、'marker'，給了而非可選值者用預設，預設'line+marker'
 * @param {Boolean} [opt.debug=false] 輸入是否對不合之設定輸出警告布林值，預設false
 * @param {Function} [opt.funLog=null] 輸入警告輸出函數，格式為(msg)=>{}，未給則用console.warn，預設null
 * @returns {Array} 回傳繪圖狀態物件陣列，各物件含key、valueTitle、depthTitle、item、plotType；參數圖與'All-cmpFS'另含depthMin、depthMax(取自全部列之有效層界，沒有任何有效層界時為null)；參數圖之item為{ name, data: [[深度, 值], ...] }；'All-cmpFS'之item.data為各方法之{ name, data }陣列；'Geolayer'另含width、waterLevel，其item為{ type, name, data: [{ depthStart, depthEnd, depth, legendCode, description }, ...] }
 * @example
 *
 * import getSts from 'w-geo-vue/src/js/getSts.mjs'
 *
 * let rows = [
 *     { depthStart: 0, depthEnd: 2, depth: 1, soilClassification: 'SM', rd: 15.2, N60: 6 },
 *     { depthStart: 2, depthEnd: 5, depth: 3.5, soilClassification: 'CL', rd: 14.8, N60: 9, FC: 88 },
 * ]
 *
 * let sts = getSts(rows, { FC: 'FC(%)' }, 'Depth(m)', 240, 1.5)
 * console.log(sts.map((st) => st.key))
 * // => [ 'Geolayer', 'N60', 'rd', 'FC(%)', 'All-cmpFS' ]
 * console.log(sts[3].item)
 * // => { name: 'FC(%)', data: [ [ 1, null ], [ 3.5, 88 ] ] }
 *
 * sts = getSts(rows, { FC: 'FC(%)' }, 'Depth(m)', 240, 1.5, { keysOrder: ['FC'] })
 * console.log(sts.map((st) => st.key))
 * // => [ 'Geolayer', 'FC(%)', 'N60', 'rd', 'All-cmpFS' ]
 *
 */
function getSts(rows, kpCvKey, depthTitle, geolayerWidth, geolayerWaterLevel, opt = {}) {

    //rd
    let rd = getOptReader('w-geo-vue getSts', opt)

    //keysOrder, 只取非空字串
    let keysOrder = filter(rd('keysOrder', [], isarr, 'an array', 'the built-in order'), isestr)

    //plotTypeForParam
    let plotTypeForParam = rd.enum('plotTypeForParam', 'line+marker', ['line+marker', 'line', 'marker'])

    //optParam
    let optParam = {
        plotType: plotTypeForParam,
    }

    //ksUse, 全部列之自有鍵(依首見順序), 排除不出圖之欄位
    let ksUse = filter(getltdtkeys(rows), (k) => !isKeySkip(k))
    // console.log('ksUse', ksUse)

    //rows, 各列改為只含ksUse內自有鍵之新物件(不更改傳入之rows); 非物件之列為空物件, 仍佔住其位置使各列與depths對應
    rows = mapRows(rows, ksUse)
    // console.log('rows(clean)', rows)

    //ks, 出圖之欄位與順序
    let ks = sortKeys(filter(ksUse, (k) => !KEYS_DEPTH.includes(k)), keysOrder)
    // console.log('ks', ks)

    //depths, 無效者為null, 該列之點不畫
    let depths = map(rows, (v) => {
        return getENum(get(v, 'depth'), null)
    })
    // console.log('depths', depths)

    //depthMin, depthMax, 取自全部列之層界(缺取樣深度之列亦納入, 使參數圖與土柱圖之深度軸一致), depthStart與depthEnd各自判定; 全部無效者為null, 下游組件視為未給而由資料自動決定
    let depthMin = null
    let depthMax = null
    each(rows, (v) => {
        each(['depthStart', 'depthEnd'], (kd) => {
            let d = getENum(get(v, kd), null)
            if (d !== null) {
                depthMin = depthMin === null ? d : Math.min(depthMin, d)
                depthMax = depthMax === null ? d : Math.max(depthMax, d)
            }
        })
    })

    //kpTitle, 欄位名稱對應標題, 只取自有鍵
    let kpTitle = isRow(kpCvKey) ? kpCvKey : {}

    //sts
    let sts = []

    //sts for parms
    if (true) {
        each(ks, (k) => {

            //title, 欄位名稱對應之標題
            let title = getRowVal(kpTitle, k)

            //key
            let key = isestr(title) ? title : k

            //valueTitle
            let valueTitle = title
            if (!isestr(valueTitle) && k.indexOf('-CRR') >= 0) {
                valueTitle = 'CRR'
            }
            if (!isestr(valueTitle) && k.indexOf('-CSR') >= 0) {
                valueTitle = 'CSR'
            }
            if (!isestr(valueTitle) && k.indexOf('-FS') >= 0) {
                valueTitle = 'FS'
            }
            if (!isestr(valueTitle) && k.indexOf('-PL') >= 0) {
                valueTitle = 'PL'
            }
            if (!isestr(valueTitle) && k.indexOf('-stl') >= 0) {
                valueTitle = 'Settlement(m)'
            }
            if (!isestr(valueTitle) && k.indexOf('-vstr') >= 0) {
                valueTitle = 'Vol. strain(%)'
            }
            if (!isestr(valueTitle)) {
                valueTitle = k
            }

            //params, 原值由getStParam判定與轉值
            let params = map(rows, (row) => getRowVal(row, k))
            // console.log(k, 'params', params)

            //check, 深度有效之列內至少一個有效值才出圖
            let b = some(params, (p, kp) => {
                return depths[kp] !== null && getENum(p, null) !== null
            })
            if (!b) {
                return true //跳出換下一個
            }

            //getStParam
            let st = getStParam(key, valueTitle, depthTitle, depthMin, depthMax, depths, params, optParam)
            // console.log(k, 'st', st)

            //push
            sts.push(st)

        })
    }

    //sts for cmpFS
    if (true) {

        //getStCmpFS
        let st = getStCmpFS(rows, depthTitle, depthMin, depthMax, depths)
        // console.log('st', st)

        //push
        sts.push(st)

    }

    //sts for Geolayer
    if (true) {

        //getStGeolayer
        let st = getStGeolayer(rows, depthTitle, geolayerWidth, geolayerWaterLevel)
        // console.log('st', st)

        //插入最前面
        sts = [
            st,
            ...sts,
        ]

    }

    return sts
}


export default getSts
