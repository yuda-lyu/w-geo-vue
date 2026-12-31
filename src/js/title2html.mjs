import escapeHTML from './escapeHTML.mjs'
import spc2html from './spc2html.mjs'


//title2html, 標題與線名轉為供html呈現之字串: 只有上下標標籤(<sub>、<sup>)與單位之平方立方生效, 其餘照原字元顯示
//只於顯示處(v-html與圖表之軸標題、線名)呼叫一次, 不可用於識別鍵或再傳給其他元件之標題, 否則會重複轉換
function title2html(c) {
    return escapeHTML(spc2html(c)).replace(/&lt;(\/?su[bp])&gt;/g, '<$1>')
}


export default title2html
