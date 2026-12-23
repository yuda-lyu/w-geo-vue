import isenum from 'wsemi/src/isenum.mjs'


//getENum, 有效數字(wsemi isenum: 有限數字, 或去頭尾空白後為十進位寫法之數字字串)轉為number回傳, 否則回傳def
//判定與轉值集中於此, 使檢測之值即使用之值: 深度、寬高、間距、水位、分級門檻等皆由此取用
function getENum(v, def) {
    return isenum(v) ? Number(v) : def
}


export default getENum
