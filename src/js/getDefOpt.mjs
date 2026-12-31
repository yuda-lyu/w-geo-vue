import getOptReader from 'wsemi/src/getOptReader.mjs'
import isbol from 'wsemi/src/isbol.mjs'


/**
 * 產生預設Highcharts設定物件
 *
 * @param {Object} [opt={}] 輸入設定物件，須為一般物件，非一般物件者整個視同未給，各鍵給了而無效者取預設，預設{}
 * @param {Boolean} [opt.useTooltip=true] 輸入是否顯示提示框布林值，預設true
 * @returns {Object} 回傳物件
 */
function getDefOpt(opt = {}) {

    //rd, 非一般物件之opt視同未給, 各鍵給了而無效者取預設
    let rd = getOptReader('w-geo-vue getDefOpt', opt)

    //useTooltip
    let useTooltip = rd('useTooltip', true, isbol, 'a boolean')

    let _opt = {

        credits: {
            enabled: false //不顯示highchart icon
        },

        navigation: {
            buttonOptions: {
                enabled: false //若有引用export.js時關閉匯出按鈕
            }
        },

        boost: {
            enabled: true,
            // useGPUTranslations: true,
        },

        plotOptions: {
            series: {
                animation: false, //關閉動畫
            },
        },

        title: {
            text: ''
        },

        subtitle: {
            text: ''
        },

        tooltip: {
            useHTML: true,
            enabled: useTooltip,
        },

    }

    return _opt
}


export default getDefOpt
