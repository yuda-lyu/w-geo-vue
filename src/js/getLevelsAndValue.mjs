import get from 'lodash-es/get.js'
import reverse from 'lodash-es/reverse.js'
import getENum from './getENum.mjs'


//getLevelsAndValue, 依分級設定grade(n為分級數, tv0~為各級門檻, c0~顏色, l0~文字)與數值v, 回傳由高至低之各級levels與供WLevelGrade定位箭頭之value
//門檻與v皆須為有效數字, 通過者轉為number後才比較: 上下限皆有效者取中點; 上限無效者為開放區間(v>=low); 下限無效者該級不落入任何值; 不屬任何級(含低於全部門檻)時value為null
//range與low、up照原輸入值供顯示, 箭頭定位另用vLow、vUp(數值); v無效時value回NaN; value為null或NaN時WLevelGrade皆不顯示箭頭
function getLevelsAndValue(grade, v) {

    //x, v之有效數值, 無效為null
    let x = getENum(v, null)

    //levels, value
    let levels = []
    let value = null
    for (let i = 0; i <= grade.n; i++) {
        let ks = `tv${i}`
        let low = get(grade, ks, '')
        let ke = `tv${i + 1}`
        let up = get(grade, ke, '')
        let cs = get(grade, `c${i}`, '')
        let text = get(grade, `l${i}`, '')
        let nLow = getENum(low, null)
        let nUp = getENum(up, null)
        let outer = false
        let range = ''
        if (nLow !== null && nUp !== null) {
            range = `${low}~${up}`
        }
        else {
            outer = true
            up = 1e20
            range = `>${low}`
        }

        //vLow, vUp, 下限無效時給予永不成立之區間
        let vLow = Number.MAX_VALUE
        let vUp = -Number.MAX_VALUE
        if (nLow !== null) {
            vLow = nLow
            vUp = outer ? 1e20 : nUp
        }

        let level = {
            outer,
            range,
            low,
            up,
            vLow,
            vUp,
            delimiter: '~',
            text,
            color: cs,
        }
        if (x !== null && x >= vLow && x < vUp) {
            //最末級之開放區間取中點(同既有行為), 中間缺上限之開放區間取下限, 使箭頭不落到更高級
            value = outer && i < grade.n ? vLow : (vLow + vUp) / 2
        }
        levels.push(level)
    }

    //reverse
    levels = reverse(levels)

    //check
    if (x === null) {
        value = NaN
    }

    return {
        levels,
        value,
    }
}


export default getLevelsAndValue
