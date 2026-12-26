//hasRowKey, 物件是否有此自有鍵; 原型鏈上之同名成員不算(例如欄名為constructor而某列缺該欄)
function hasRowKey(row, k) {
    return Object.prototype.hasOwnProperty.call(row, k)
}


//getRowVal, 取物件之自有鍵之值, 缺鍵者回傳undefined; row須為cvRows正規化後之列, 或以isRow確認過之對照表
function getRowVal(row, k) {
    return hasRowKey(row, k) ? row[k] : undefined
}


export { hasRowKey }
export default getRowVal
