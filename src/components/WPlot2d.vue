<template>
    <div
        :style="`display:inline-block; width:${widthInp}px; min-width:${widthInp}px; height:${heightInp}px; overflow-y:hidden;`"
        v-if="hasOptions"
    >

        <WHighchartsVue
            :options="optionsEff"
        ></WHighchartsVue>

    </div>
</template>

<script>
import get from 'lodash-es/get.js'
import cloneDeep from 'lodash-es/cloneDeep.js'
import isestr from 'wsemi/src/isestr.mjs'
import isenum from 'wsemi/src/isenum.mjs'
import WHighchartsVue from 'w-highcharts-vue/src/components/WHighchartsVue.vue'
import getSize from '../js/getSize.mjs'


//OPTIONS_ABSENT, options未給時之預設空物件, 供與使用端給予之空物件區分: 未給者不渲染, 給空物件者渲染
let OPTIONS_ABSENT = Object.freeze({})


//isPercent, 是否為大於0之百分比字串(如'50%'), 只適用於圖高
let isPercent = (v) => isestr(v) && v.endsWith('%') && isenum(v.slice(0, -1), { gt: 0 })


/**
 * 由Highcharts設定物件繪製2D圖，繪圖寬度取用設定物件內之chart.width，未給或無效時使用400；繪圖高度優先取用設定物件內之chart.height，未給或無效時取用組件height；寬高皆須大於0，圖與外框使用同一尺寸
 *
 * @vue-prop {Object} [options={}] 輸入Highcharts繪圖設定物件，需有給予才會渲染繪圖，未給或null者不渲染，預設{}
 * @vue-prop {Number} [options.chart.width] 輸入繪圖寬度數字，單位px，須大於0，亦可給數字字串，未給或無效(如0、負數、'0x10'、'50%'、'500px'、NaN、Infinity)時圖與外框皆使用400，不收百分比，預設無
 * @vue-prop {Number} [options.chart.height] 輸入繪圖高度數字，單位px，須大於0，優先於組件height，亦可給數字字串，未給或無效(如0、負數、'0x10'、'300px'、NaN、Infinity)時圖與外框皆使用組件height；給'50%'等大於0之百分比(只適用於height)者由Highcharts依圖寬換算圖高，外框仍使用組件height，預設無
 * @vue-prop {Number} [height=400] 輸入繪圖高度數字，單位px，須大於0，無效時使用400，當options.chart.height有效時則不使用，預設400
 * @vue-computed {Boolean} hasOptions 回傳是否有給予options布林值
 * @vue-computed {Number} widthInp 回傳實際使用之繪圖寬度數字
 * @vue-computed {Number} heightInp 回傳實際使用之繪圖高度數字
 * @vue-computed {Object} optionsEff 回傳實際傳給Highcharts之設定物件，chart之寬高皆可用者為options本身，否則為其複本並補上實際使用之寬高
 */
export default {
    components: {
        WHighchartsVue,
    },
    props: {
        options: {
            type: Object,
            default: () => OPTIONS_ABSENT,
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

        hasOptions: function() {
            let vo = this
            return !!vo.options && vo.options !== OPTIONS_ABSENT
        },

        widthInp: function() {
            //console.log('computed widthInp')

            let vo = this

            //w, 優先使用options內寬度
            let w = getSize(get(vo, 'options.chart.width'), 400)

            return w
        },

        heightInp: function() {
            //console.log('computed heightInp')

            let vo = this

            //h, 優先使用options內高度
            let h = getSize(get(vo, 'options.chart.height'), getSize(vo.height, 400))

            return h
        },

        //optionsEff, chart之寬高未給或無效者補上實際使用之值, 否則Highcharts會自行取用容器尺寸或轉型而與外框不符
        //圖高為百分比者保留, 由Highcharts依圖寬換算; 百分比只適用於height, Highcharts之width不收百分比(會算成NaN)
        //補值時用深複本而不與options共用內層: 就地改動options內容(如series.push)後, 新舊設定之內容才比得出不同而更新圖表; 不改動使用端給予之物件
        optionsEff: function() {
            let vo = this
            let chart = get(vo, 'options.chart')
            let w = getSize(get(chart, 'width'), null)
            let h = getSize(get(chart, 'height'), null)
            if (h === null && isPercent(get(chart, 'height'))) {
                h = get(chart, 'height')
            }
            if (w !== null && h !== null) {
                return vo.options
            }
            return cloneDeep({
                ...vo.options,
                chart: {
                    ...chart,
                    width: vo.widthInp,
                    height: h !== null ? h : vo.heightInp,
                },
            })
        },

    },
    methods: {

    },
}
</script>

<style scoped>
</style>
