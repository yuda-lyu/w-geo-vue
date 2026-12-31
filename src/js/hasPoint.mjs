import some from 'lodash-es/some.js'
import getENum from './getENum.mjs'


//hasPoint, 一組深度與值內是否至少有一點可畫(深度與值皆為有效數字); 參數圖與各方法安全係數比較之各線皆以此決定是否出圖, 使兩處一致
function hasPoint(depths, vs) {
    return some(vs, (v, k) => {
        return getENum(depths[k], null) !== null && getENum(v, null) !== null
    })
}


export default hasPoint
