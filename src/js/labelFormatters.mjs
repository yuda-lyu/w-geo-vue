import dig from 'wsemi/src/dig.mjs'


//軸標籤之格式函數, 皆為模組層之固定參考: 每次產生設定時若新建函數, 內容相同之設定會被判為已變更而重建整張圖


//fmtsDig, 依小數位數快取之格式函數, 位數由getDigits限為0至100之整數
let fmtsDig = {}


//fmtRaw, 顯示原值
function fmtRaw() {
    return this.value
}


//fmtEmpty, 不顯示文字
function fmtEmpty() {
    return ''
}


//getFmtDig, 取得固定小數位數之格式函數, 相同位數恆為同一函數; n為undefined代表不取位
function getFmtDig(n) {
    if (n === undefined) {
        return fmtRaw
    }
    if (!fmtsDig[n]) {
        fmtsDig[n] = function() {
            return dig(this.value, n)
        }
    }
    return fmtsDig[n]
}


export {
    fmtEmpty,
    getFmtDig
}
