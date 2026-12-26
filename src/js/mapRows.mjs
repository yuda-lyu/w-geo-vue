import map from 'lodash-es/map.js'
import cvRows from './cvRows.mjs'
import { hasRowKey } from './getRowVal.mjs'


//mapRows, 逐列以ks(由getltdtkeys取自全部列之鍵)內之自有鍵建立新列物件; getFun(k)回傳該欄之轉換函數(v)=>{}, 未給或回傳非函數者該欄照原值
//缺鍵之列不補該鍵; 非物件之列(null、數字、字串、陣列等)為空物件, 保留列數與順序; rows非陣列為空陣列; 不更改傳入之rows
function mapRows(rows, ks, getFun = null) {

    //cols, 各欄之轉換函數先取一次, 列數多時不逐格判斷
    let cols = map(ks, (k) => {
        let fun = getFun ? getFun(k) : null
        return { k, fun: typeof fun === 'function' ? fun : null }
    })

    return map(cvRows(rows), (row) => {
        let r = {}
        for (let { k, fun } of cols) {
            if (hasRowKey(row, k)) {
                r[k] = fun ? fun(row[k]) : row[k]
            }
        }
        return r
    })
}


export default mapRows
