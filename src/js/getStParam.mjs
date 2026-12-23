import get from 'lodash-es/get.js'
import each from 'lodash-es/each.js'
import getENum from './getENum.mjs'


function getStParam(key, valueTitle, depthTitle, depthMin, depthMax, depths, params, opt = {}) {

    //plotType
    let plotType = get(opt, 'plotType', '')
    if (plotType !== 'line+marker' && plotType !== 'line' && plotType !== 'marker') {
        plotType = 'line+marker'
    }

    //data
    let data = []
    each(depths, (depth, k) => {

        //dp, 缺深度或深度無效之列不畫點(不以0代之)
        let dp = getENum(depth, null)
        if (dp === null) {
            return true //跳出換下一個
        }

        //v, 非有效數字則使用null, 使highcharts能略過繪圖點
        let v = getENum(get(params, k, null), null)

        //d
        let d = [dp, v]

        //push
        data.push(d)

    })
    // console.log('data', data)

    //st
    let st = {
        key,
        // width: 260,
        // height: 550,
        valueTitle,
        depthTitle,
        depthMin,
        depthMax,
        item: {
            name: key,
            data,
        },
        plotType,
    }
    // console.log('st', st)

    return st
}


export default getStParam
