import iseint from 'wsemi/src/iseint.mjs'


//getDigits, 小數位數之唯一判定: 0至100之整數(含數字字串)轉為number回傳, 0為有效(取整數); 其餘(未給、負數、非整數、非數字)回傳def
function getDigits(v, def) {
    return iseint(v, { use: 'digits' }) ? Number(v) : def
}


export default getDigits
