import cvRows, { isRow } from './cvRows.mjs'
import { hasRowKey } from './getRowVal.mjs'


//transRowsKey, 依對照表kp(原欄名對應新欄名)將各列欄位改名而建立新列物件; 列與對照表皆只讀自有鍵(欄名可為constructor、length、空字串等), 未列於對照表者保留原名, 各列維持自己之欄位先後
//非物件之列為空物件, 保留列數與順序; rows非陣列為空陣列; 不更改傳入之rows與kp
function transRowsKey(rows, kp) {
    let kpUse = isRow(kp) ? kp : {}
    return cvRows(rows).map((row) => {
        let r = {}
        for (let k of Object.keys(row)) {
            r[hasRowKey(kpUse, k) ? kpUse[k] : k] = row[k]
        }
        return r
    })
}


export default transRowsKey
