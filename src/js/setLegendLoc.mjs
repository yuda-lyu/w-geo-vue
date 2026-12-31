import get from 'lodash-es/get.js'
import getOptReader from 'wsemi/src/getOptReader.mjs'
import getENum from './getENum.mjs'


//getMargin, 圖邊距: 駝峰鍵為有效數字(含0)即採用, 否則才看連字號鍵, 皆無效為0
function getMargin(opt, key, keyKebab) {
    return getENum(get(opt, `chart.${key}`), getENum(get(opt, `chart.${keyKebab}`), 0))
}


/**
 * 使用繪圖設定物件針對Highcharts物件處理圖例位置
 *
 * @param {Object} [opt={}] 輸入設定物件，預設{}
 * @param {Object} [optionsPic={}] 輸入繪圖設定物件，須為一般物件，非一般物件者整個視同未給，預設{}
 * @param {String} [optionsPic.legendPosition='bottomleft'] 輸入圖例位置字串，可選'topleft'、'topright'、'bottomleft'、'bottomright'，給了而非可選值者用預設，預設'bottomleft'
 * @returns {Object} 回傳物件
 */
function setLegendLoc(opt, optionsPic = {}) {

    //rd, 給了而非可選值者取預設
    let rd = getOptReader('w-geo-vue setLegendLoc', optionsPic)

    let legendPosition = rd.enum('legendPosition', 'bottomleft', ['topleft', 'topright', 'bottomleft', 'bottomright'])

    let ml = getMargin(opt, 'marginLeft', 'margin-left')
    let mr = getMargin(opt, 'marginRight', 'margin-right')
    let mt = getMargin(opt, 'marginTop', 'margin-top')
    let mb = getMargin(opt, 'marginBottom', 'margin-bottom')
    // console.log('ml', ml)
    // console.log('mr', mr)
    // console.log('mt', mt)
    // console.log('mb', mb)

    // let sl = get(opt, 'chart.spacingLeft') || get(opt, 'chart.spacing-left')
    // sl = cdbl(sl)
    // let sr = get(opt, 'chart.spacingRight') || get(opt, 'chart.spacing-right')
    // sr = cdbl(sr)
    // let st = get(opt, 'chart.spacingTop') || get(opt, 'chart.spacing-top')
    // st = cdbl(st)
    // let sb = get(opt, 'chart.spacingBottom') || get(opt, 'chart.spacing-bottom')
    // sb = cdbl(sb)
    // console.log('sl', sl)
    // console.log('sr', sr)
    // console.log('st', st)
    // console.log('sb', sb)

    let lg = get(opt, 'legend', {})
    opt.legend = lg //若無, 則先給予空物件, 避免後續無法直接鏈式給予值

    //legendPosition
    if (legendPosition === 'topleft') {
        opt.legend.align = 'left'
        opt.legend.verticalAlign = 'top'
        let dx = 5
        let dy = 5
        opt.legend.x = ml + dx
        opt.legend.y = mt + dy
    }
    else if (legendPosition === 'bottomleft') {
        opt.legend.align = 'left'
        opt.legend.verticalAlign = 'bottom'
        let dx = 5
        let dy = -5
        opt.legend.x = ml + dx
        opt.legend.y = -mb + dy
    }
    else if (legendPosition === 'bottomright') {
        opt.legend.align = 'right'
        opt.legend.verticalAlign = 'bottom'
        let dx = -5
        let dy = -5
        opt.legend.x = -mr + dx
        opt.legend.y = -mb + dy
    }
    else { //legendPosition==='topright'
        opt.legend.align = 'right'
        opt.legend.verticalAlign = 'top'
        let dx = -5
        let dy = 5
        opt.legend.x = -mr + dx
        opt.legend.y = mt + dy
    }

    return opt
}


export default setLegendLoc
