import map from 'lodash-es/map.js'
import arrFilterByENum from 'wsemi/src/arrFilterByENum.mjs'
import getItemVal from './getItemVal.mjs'


//getItemsExt, 各項目之某欄(key為欄名或陣列索引)內有效數字之極值, funExt給arrMin或arrMax; 沒有任何有效數字者回傳def
//筆數由使用端決定, 故以arrMin、arrMax逐筆比較, 不可寫Math.min(...ds), 否則十餘萬筆即超過呼叫堆疊上限
function getItemsExt(items, key, funExt, def) {
    let ds = arrFilterByENum(map(items, (v) => getItemVal(v, key)))
    return ds.length > 0 ? funExt(ds) : def
}


export default getItemsExt
