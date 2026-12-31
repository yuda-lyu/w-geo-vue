import isenum from 'wsemi/src/isenum.mjs'


//getSize, 圖寬高之唯一判定: 大於0之有效數字轉為number回傳, 否則(未給、0、負數、非有效數字)回傳def; 深度、間距等可為0或負數者用getENum
function getSize(v, def) {
    return isenum(v, { gt: 0 }) ? Number(v) : def
}


export default getSize
