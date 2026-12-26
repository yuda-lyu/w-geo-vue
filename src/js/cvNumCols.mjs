import each from 'lodash-es/each.js'
import isnum from 'wsemi/src/isnum.mjs'
import isenum from 'wsemi/src/isenum.mjs'
import isstr from 'wsemi/src/isstr.mjs'
import cdbl from 'wsemi/src/cdbl.mjs'
import getltdtkeys from 'wsemi/src/getltdtkeys.mjs'
import cvRows from './cvRows.mjs'
import getCellText from './getCellText.mjs'
import getIdig from './getIdig.mjs'
import getRowVal from './getRowVal.mjs'
import mapRows from './mapRows.mjs'


function isBlank(v) {
    return v === null || v === undefined || v === ''
}


//cvNum, 非空文字轉為數值, 其餘照原值
function cvNum(v) {
    return isstr(v) && !isBlank(v) ? cdbl(v) : v
}


//isSafeNum, 數值字串之值須為有限且絕對值不超過安全整數上限, 否則轉數值會夾限(Infinity)或失去精度(極大整數)而改變數值
function isSafeNum(v) {
    let n = Number(v)
    return Number.isFinite(n) && Math.abs(n) <= Number.MAX_SAFE_INTEGER
}


//isNumCell, 儲存格值(非空)為數值且轉數值前後顯示文字相同; 非字串者無須轉換(含Infinity, 不改動其值與顯示); 字串須為有效數字(isenum, 與getCellText取位之判斷一致)方可轉換
function isNumCell(v, idig) {
    if (!isstr(v)) {
        return isnum(v)
    }
    if (!isenum(v)) {
        return false
    }
    if (!isSafeNum(v)) {
        return false
    }
    return getCellText(cdbl(v), idig) === getCellText(v, idig)
}


/**
 * 將表格各列中以文字傳入之數值欄轉為數值，並依欄位型別給予過濾器型別
 *
 * 計算結果列之數值欄在來源列為文字時會原樣保留文字，表格預設之數值過濾器('num')比對文字值會得不到列。
 * 逐欄判型：①欄內非空值皆為數值或有效數字字串(isenum：十進位寫法，可帶正負號、小數點、科學記號，轉換後為有限值)，且各值轉為數值前後之顯示文字(含kpDig取位)皆相同時，該欄文字值轉為數值並給予'num'過濾器；
 * ②其餘有非空值之欄維持原值並給予'text'過濾器(例如含NP、-之欄，或不取位而尾零會因轉數值消失之欄)；③全為空值之欄不指定(沿用表格預設之數值過濾器，因無資料故無實質影響)。
 * 顯示文字不變為硬約束，故轉換不會改變儲存格所見：有kpDig之欄，有效數字字串取位前後之顯示文字必然相同(檢查恆成立，保障來自取位本身)，
 * 無kpDig之欄才實際比對字面(尾零、前導零、前後空白、科學記號、正負號等字面不同者維持文字)；
 * 十六進位、八進位、二進位字樣('0x10')、'Infinity'、溢位科學記號('1e400')等非有效數字之字串，不論有無kpDig皆維持文字(與getCellText不取位、照原樣顯示一致)；
 * 有效數字字串另須絕對值不超過安全整數上限，否則(超過2^53之整數)維持文字，避免轉換時失去精度；原生數值(含Infinity)無須轉換，不改動其值與顯示
 *
 * 欄位取自全部列之自有鍵，各列之鍵可不同：某列缺某欄視為該列無值，輸出亦不補該鍵；非物件之列(null、數字、字串、陣列等)不貢獻鍵，輸出為空物件而保留列數與順序
 *
 * @param {Array} rows 輸入列物件陣列，非陣列視為空陣列
 * @param {Object} [kpDig={}] 輸入欄位鍵對應顯示小數位數之物件
 * @param {Array} [ks=getltdtkeys(rows)] 輸入rows全部列之鍵陣列，呼叫端已取得者可傳入以免重取，不給則自行取得
 * @returns {Object} 回傳物件，含rows(新的列物件陣列，不改動輸入)與kpHeadFilterType(欄位鍵對應'num'或'text'之物件)
 */
function cvNumCols(rows, kpDig = {}, ks = getltdtkeys(rows)) {

    //rows, 非陣列為空陣列, 非物件之列視為無任何欄位
    rows = cvRows(rows)

    //colsNum, kpHeadFilterType
    let colsNum = new Set()
    let kpHeadFilterType = {}
    each(ks, (k) => {

        //idig
        let idig = getIdig(kpDig, k)

        //n, b, 該欄之非空值數, 與非空值是否皆可為數值; 缺鍵之列視為無值
        let n = 0
        let b = true
        for (let row of rows) {
            let v = getRowVal(row, k)
            if (isBlank(v)) {
                continue
            }
            n++
            if (!isNumCell(v, idig)) {
                b = false
                break
            }
        }

        //check, 全為空值之欄不指定
        if (n === 0) {
            return true //跳出換下一個
        }

        //save
        if (b) {
            colsNum.add(k)
            kpHeadFilterType[k] = 'num'
        }
        else {
            kpHeadFilterType[k] = 'text'
        }

    })

    //rowsOut, 數值欄之非空文字轉為數值
    let rowsOut = mapRows(rows, ks, (k) => {
        return colsNum.has(k) ? cvNum : null
    })

    return {
        rows: rowsOut,
        kpHeadFilterType,
    }
}


export default cvNumCols
