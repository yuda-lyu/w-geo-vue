import getOptReader from 'wsemi/src/getOptReader.mjs'
import isestr from 'wsemi/src/isestr.mjs'


/**
 * 產生預設Highcharts圖例物件
 *
 * @param {Object} [opt={}] 輸入設定物件，須為一般物件，非一般物件者整個視同未給，各鍵給了而無效者取預設，預設{}
 * @param {String} [opt.legendFontFamily='微軟正黑體'] 輸入圖例字型字串，預設'微軟正黑體'
 * @param {String} [opt.legendFontSize='9pt'] 輸入圖例字體大小字串，預設'9pt'
 * @param {String} [opt.legendColor='#222'] 輸入圖例文字顏色字串，預設'#222'
 * @param {String} [opt.legendBackgroundColor='rgba(255,255,255,0.75)'] 輸入圖例背景顏色字串，預設'rgba(255,255,255,0.75)'
 * @param {String} [opt.legendBorderColor='#aaa'] 輸入圖例框線顏色字串，預設'#aaa'
 * @returns {Object} 回傳物件
 */
function getDefLegend(opt = {}) {

    //rd, 非一般物件之opt視同未給, 各鍵給了而無效者取預設
    let rd = getOptReader('w-geo-vue getDefLegend', opt)

    let legendFontFamily = rd('legendFontFamily', '微軟正黑體', isestr, 'a non-empty string')
    let legendFontSize = rd('legendFontSize', '9pt', isestr, 'a non-empty string')
    let legendColor = rd('legendColor', '#222', isestr, 'a non-empty string')

    let legendBackgroundColor = rd('legendBackgroundColor', 'rgba(255,255,255,0.75)', isestr, 'a non-empty string')
    let legendBorderColor = rd('legendBorderColor', '#aaa', isestr, 'a non-empty string')

    let obj = {
        useHTML: true,
        enabled: true,
        shared: true,
        floating: true,
        layout: 'vertical',
        // align: 'right',
        // verticalAlign: 'top',
        // x: -5,
        // y: 5,
        backgroundColor: legendBackgroundColor,
        borderColor: legendBorderColor,
        borderWidth: 1,
        itemStyle: {
            fontFamily: legendFontFamily,
            fontSize: legendFontSize,
            color: legendColor,
        },
    }

    return obj
}


export default getDefLegend
