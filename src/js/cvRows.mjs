import map from 'lodash-es/map.js'
import isarr from 'wsemi/src/isarr.mjs'


//isStrObj, 是否為String包裝物件, 以內部槽判定(同wsemi getltdtkeys); 其必有自有之length, 無者不必再判, 避免逐列拋錯攔截
function isStrObj(v) {
    if (!Object.prototype.hasOwnProperty.call(v, 'length')) {
        return false
    }
    try {
        String.prototype.valueOf.call(v)
        return true
    }
    catch (err) {
        return false
    }
}


//isRow, 是否為物件之列, 為本套件唯一之認定, 與wsemi getltdtkeys取鍵之對象完全一致: null、原始值、函數、陣列、TypedArray、DataView與String包裝物件皆不是
function isRow(v) {
    return typeof v === 'object' && v !== null && !Array.isArray(v) && !ArrayBuffer.isView(v) && !isStrObj(v)
}


//cvRows, 列陣列之正規化: 非陣列為空陣列, 非物件之列換為空物件(保留列數與順序), 其餘為原列; 各函數於取值前先呼叫, 其後以getRowVal讀各列之自有鍵
function cvRows(rows) {
    if (!isarr(rows)) {
        return []
    }
    return map(rows, (row) => {
        return isRow(row) ? row : {}
    })
}


export { isRow }
export default cvRows
