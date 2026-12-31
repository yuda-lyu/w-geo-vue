import isestr from 'wsemi/src/isestr.mjs'
import cstr from 'wsemi/src/cstr.mjs'


//escapeHTML, 轉為html專用顯示符號, 使以html呈現時顯示原字元; &須最先轉換, 否則會把<與>轉出之實體再轉一次
function escapeHTML(c) {
    c = cstr(c)
    if (isestr(c)) {
        c = c
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            // .replace(/"/g, '&quot;')
            // .replace(/'/g, '&#39;')
    }
    return c
}


export default escapeHTML
