import get from 'lodash-es/get.js'
import { hasRowKey } from './getRowVal.mjs'


//getItemVal, 以使用端給之欄名(keyDepthStart、keyLegendCode等)讀項目之值, 為土層等項目之唯一讀法; 項目為null、undefined或值為undefined者回傳def
//自有鍵優先(欄名可含句點、方括號), 無自有鍵者才依lodash路徑(例如'info.start', 含類別實例之取值子); 與物件原型成員同名(例如constructor)而無自有鍵者為缺鍵
//對照表(以欄名或代碼查值之物件)不用本函數, 以getRowVal只認自有鍵
function getItemVal(item, k, def) {
    if (item === null || item === undefined) {
        return def
    }
    if (hasRowKey(item, k)) {
        return item[k] === undefined ? def : item[k]
    }
    return k in Object.prototype ? def : get(item, k, def)
}


export default getItemVal
