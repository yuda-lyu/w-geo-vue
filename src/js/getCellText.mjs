import isnum from 'wsemi/src/isnum.mjs'
import isenum from 'wsemi/src/isenum.mjs'
import isnan from 'wsemi/src/isnan.mjs'
import isstr from 'wsemi/src/isstr.mjs'
import isnull from 'wsemi/src/isnull.mjs'
import isundefined from 'wsemi/src/isundefined.mjs'
import cstr from 'wsemi/src/cstr.mjs'
import dig from 'wsemi/src/dig.mjs'
import getDigits from './getDigits.mjs'


/**
 * 取得表格儲存格之顯示文字
 *
 * 給予idig(kpDig內該欄位之小數位數)且值為有效數字(isenum：有限數字，或去頭尾空白後為十進位寫法之數字字串)時取位，
 * 其餘空值為空字串、字串與數字原樣轉字串、物件與陣列轉JSON字串(無法轉為JSON字串者為空字串，如含循環參照者、函數、Symbol、toJSON回傳undefined者)，
 * 故十六進位字樣('0x10')、NaN、Infinity、溢位科學記號('1e400')等非有效數字不取位，照原樣當文字顯示(不為空字串)，
 * 轉換規則同w-aggrid-vue預設儲存格顯示，使儲存格slot與數值欄轉型前後之顯示比對共用同一份定義
 *
 * @param {*} v 輸入儲存格值
 * @param {Integer} [idig] 輸入小數位數整數，須為0至100，為0時取整數，未給或無效(負數、非整數、非數字)代表不取位
 * @returns {String} 回傳顯示文字字串
 */
function getCellText(v, idig) {

    //n, 位數無效者視同未給
    let n = getDigits(idig, undefined)

    //dig, 取位只對有效數字(wsemi 1.9.36起dig對非有效數字回傳空字串, 故須先以isenum判斷, 非有效數字落入下方原樣轉字串)
    if (n !== undefined && isenum(v)) {
        return dig(v, n)
    }

    //check
    if (isnull(v) || isundefined(v)) {
        return ''
    }
    if (isstr(v) || isnum(v)) {
        return cstr(v)
    }

    //NaN, 非屬isnum且JSON.stringify會轉為'null', 故同Infinity照原樣顯示
    if (isnan(v)) {
        return 'NaN'
    }

    //物件與陣列, 含循環參照時JSON.stringify會拋錯, 函數、Symbol與toJSON回傳undefined者則得undefined, 皆退為空字串
    try {
        let r = JSON.stringify(v)
        return isstr(r) ? r : ''
    }
    catch (err) {
        return ''
    }

}


export default getCellText
