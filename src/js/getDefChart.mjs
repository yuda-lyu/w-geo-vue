import getOptReader from 'wsemi/src/getOptReader.mjs'
import isestr from 'wsemi/src/isestr.mjs'


/**
 * 產生預設Highcharts圖物件
 *
 * @param {Object} [opt={}] 輸入設定物件，須為一般物件，非一般物件者整個視同未給，各鍵給了而無效者取預設，預設{}
 * @param {String} [opt.plotBorderColor='#666'] 輸入繪圖框線顏色字串，預設'#666'
 * @returns {Object} 回傳物件
 */
function getDefChart(opt = {}) {

    //rd, 非一般物件之opt視同未給, 各鍵給了而無效者取預設
    let rd = getOptReader('w-geo-vue getDefChart', opt)

    let plotBorderColor = rd('plotBorderColor', '#666', isestr, 'a non-empty string')

    let sp = 5 //邊緣最少5px以上, 否則曲線圖標貼框時會被裁切

    let obj = {
        animation: false, //關閉動畫
        plotBorderColor,
        plotBorderWidth: 1,
        marginLeft: sp + 70,
        marginRight: sp,
        marginTop: sp + 20, //考慮土柱圖上方地下水位為0時之最小marginTop
        marginBottom: sp + 60,
        spacingLeft: 0,
        spacingRight: 0,
        spacingTop: 0,
        spacingBottom: 0,
    }

    return obj
}


export default getDefChart
