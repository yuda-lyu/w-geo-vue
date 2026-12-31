import isestr from 'wsemi/src/isestr.mjs'


//REG_UNIT, 長度單位之平方與立方: m2、m3與含字首者(cm2、km2、mm2等), 其前不得為英文字母(例如param2), 其後不得為英文字母或數字(例如m20)
const REG_UNIT = /(^|[^A-Za-z])([ckm]?m)([23])(?![A-Za-z0-9])/g


//spc2html, 單位之平方立方轉為上標標籤, 其餘照原字元; 非有效字串為空字串
function spc2html(c) {
    if (!isestr(c)) {
        return ''
    }
    return c.replace(REG_UNIT, '$1$2<sup>$3</sup>')
}


export default spc2html
