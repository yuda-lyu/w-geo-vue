<template>
    <div
        :style="`display:inline-block; width:${widthInp}px; min-width:${widthInp}px; height:${heightInp}px; overflow-y:hidden;`"
        v-if="options"
    >

        <WHighchartsVue
            :options="optionsEff"
        ></WHighchartsVue>

    </div>
</template>

<script>
import get from 'lodash-es/get.js'
import omit from 'lodash-es/omit.js'
import filter from 'lodash-es/filter.js'
import isnum from 'wsemi/src/isnum.mjs'
import isenum from 'wsemi/src/isenum.mjs'
import WHighchartsVue from 'w-highcharts-vue/src/components/WHighchartsVue.vue'
import getENum from '../js/getENum.mjs'


/**
 * 由Highcharts設定物件繪製2D圖，繪圖寬度取用設定物件內之chart.width，若非有效數字則使用400；繪圖高度優先取用設定物件內之chart.height，若非有效數字則取用組件height
 *
 * @vue-prop {Object} [options={}] 輸入Highcharts繪圖設定物件，需有內容才會渲染繪圖，預設{}
 * @vue-prop {Number} [options.chart.width] 輸入繪圖寬度數字，單位px，非有效數字時使用400，預設無
 * @vue-prop {Number} [options.chart.height] 輸入繪圖高度數字，單位px，優先於組件height，預設無
 * @vue-prop {Number} [height=400] 輸入繪圖高度數字，單位px，當options.chart.height為有效數字時則不使用，預設400
 * @vue-computed {Number} widthInp 回傳實際使用之繪圖寬度數字
 * @vue-computed {Number} heightInp 回傳實際使用之繪圖高度數字
 * @vue-computed {Object} optionsEff 回傳實際傳給Highcharts之設定物件，chart.width或chart.height原視為數值而非有效數字者(如'0x10'、Infinity)予以移除，其餘與options相同
 */
export default {
    components: {
        WHighchartsVue,
    },
    props: {
        options: {
            type: Object,
            default: () => {},
        },
        // width: {
        //     type: Number,
        //     default: 400,
        // },
        height: {
            type: Number,
            default: 400,
        },
    },
    data: function() {
        return {
        }
    },
    computed: {

        widthInp: function() {
            //console.log('computed widthInp')

            let vo = this

            //w, 優先使用options內寬度
            let w = getENum(get(vo, 'options.chart.width'), 400)

            return w
        },

        heightInp: function() {
            //console.log('computed heightInp')

            let vo = this

            //h, 優先使用options內高度
            let h = getENum(get(vo, 'options.chart.height'), getENum(vo.height, 400))

            return h
        },

        //optionsEff, 寬高原視為數值而今非有效數字者(如'0x10'、Infinity)自傳給Highcharts之設定移除, 使其沿用容器尺寸(即未給之結果), 其餘原樣傳遞(含'50%'等Highcharts之寫法)
        optionsEff: function() {
            let vo = this
            let chart = get(vo, 'options.chart')
            let ks = filter(['width', 'height'], (k) => {
                let v = get(chart, k)
                return isnum(v) && !isenum(v)
            })
            if (ks.length === 0) {
                return vo.options
            }
            return {
                ...vo.options,
                chart: omit(chart, ks),
            }
        },

    },
    methods: {

    },
}
</script>

<style scoped>
</style>
