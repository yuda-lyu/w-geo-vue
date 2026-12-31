import getOptReader from 'wsemi/src/getOptReader.mjs'
import isestr from 'wsemi/src/isestr.mjs'
import getDigits from './getDigits.mjs'
import { getFmtDig } from './labelFormatters.mjs'


/**
 * 產生預設Highcharts軸物件
 *
 * @param {Object} [opt={}] 輸入設定物件，須為一般物件，非一般物件者整個視同未給，各鍵給了而無效者取預設，預設{}
 * @param {Number} [opt.softMax=undefined] 輸入軸之軟性最大值數字，預設undefined
 * @param {Integer} [opt.vDig=undefined] 輸入軸刻度文字之小數位數整數，須為0至100，為0時取整數，未給時顯示原值，預設undefined
 * @param {String} [opt.titleFontFamily='微軟正黑體'] 輸入軸標題字型字串，預設'微軟正黑體'
 * @param {String} [opt.titleFontSize='12pt'] 輸入軸標題字體大小字串，預設'12pt'
 * @param {String} [opt.titleColor='#000000'] 輸入軸標題顏色字串，預設'#000000'
 * @param {String} [opt.labelFontFamily='微軟正黑體'] 輸入軸刻度文字字型字串，預設'微軟正黑體'
 * @param {String} [opt.labelFontSize='9pt'] 輸入軸刻度文字字體大小字串，預設'9pt'
 * @param {String} [opt.labelColor='#222'] 輸入軸刻度文字顏色字串，預設'#222'
 * @returns {Object} 回傳物件
 */
function getDefAxis(opt = {}) {
    //預設軸物件

    //rd, 非一般物件之opt視同未給, 各鍵給了而無效者取預設
    let rd = getOptReader('w-geo-vue getDefAxis', opt)

    let softMax = rd.num('softMax', undefined)
    let vDig = getDigits(rd.read('vDig'), undefined)

    let titleFontFamily = rd('titleFontFamily', '微軟正黑體', isestr, 'a non-empty string')
    let titleFontSize = rd('titleFontSize', '12pt', isestr, 'a non-empty string')
    let titleColor = rd('titleColor', '#000000', isestr, 'a non-empty string')

    let labelFontFamily = rd('labelFontFamily', '微軟正黑體', isestr, 'a non-empty string')
    let labelFontSize = rd('labelFontSize', '9pt', isestr, 'a non-empty string')
    let labelColor = rd('labelColor', '#222', isestr, 'a non-empty string')

    let obj = {

        crosshair: true,

        title: {
            useHTML: true,
            text: '',
            style: {
                fontFamily: titleFontFamily,
                fontSize: titleFontSize,
                color: titleColor,
            },
        },

        softMax,

        labels: {
            autoRotation: false,
            style: {
                fontFamily: labelFontFamily,
                fontSize: labelFontSize,
                color: labelColor,
            },
            formatter: getFmtDig(vDig),
        },

        lineColor: '#666',
        lineWidth: 1,

        //tickInterval: 0.2,
        gridLineColor: '#eeeeee',
        gridLineWidth: 1,

        //minorTickInterval: 0.1,
        minorGridLineColor: '#eeeeee',
        minorGridLineWidth: 1,

        tickPosition: 'inside',
        tickColor: '#222222',
        tickWidth: 1,
        tickLength: 5,

        minorTickPosition: 'inside',
        minorTickColor: '#222222',
        minorTickWidth: 1,
        minorTickLength: 5,

        //opposite: false,

    }

    return obj
}


export default getDefAxis
