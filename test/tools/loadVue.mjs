import fs from 'node:fs'
import module from 'node:module'
import { fileURLToPath } from 'node:url'
import { parse, compileTemplate } from 'vue/compiler-sfc'


//於 node 直接載入本套件 src/components 之 .vue(不起瀏覽器, 不需建置 dist): 以載入掛鉤將 .vue 編成 ESM
//其他套件之 .vue(w-highcharts-vue、w-component-vue、w-table-vue)以只收屬性之替身取代, 使測試只驗本套件算出並傳出之值


//REG_STUB, 以替身取代之 .vue
let REG_STUB = /\/node_modules\/(w-highcharts-vue|w-component-vue|w-table-vue)\/.+\/([^/]+)\.vue$/


//genStub, 替身: 不宣告 props, 傳入之屬性留於 vnode 之 data.attrs
function genStub(name) {
    return `export default { name: ${JSON.stringify('Stub' + name)}, render: function(h) { return h('div') } }\n`
}


//cvVue, 將單檔元件轉為 ESM 原始碼, 樣式不處理; 無 template 者(註冊用之 WGeoVue)只取其程式
function cvVue(fp) {
    let source = fs.readFileSync(fp, 'utf8')
    let d = parse({ source, filename: fp })
    if (!d.template) {
        return d.script.content
    }
    let t = compileTemplate({ source: d.template.content, filename: fp })
    if (t.errors.length > 0) {
        throw new Error(`can not compile template of ${fp}: ${t.errors.join('; ')}`)
    }
    let n = d.script.content.split('export default {').length - 1
    if (n !== 1) {
        throw new Error(`can not find the only one "export default {" in ${fp}`)
    }
    let script = d.script.content.replace('export default {', () => 'const __cmp = {')
    return `${script}\n${t.code}\n__cmp.render = render\n__cmp.staticRenderFns = staticRenderFns\nexport default __cmp\n`
}


//REG_PIC, 以替身取代之轉圖與下載函數
let REG_PIC = /\/node_modules\/wsemi\/src\/(domConvertToPic|downloadFileFromB64)\.mjs$/


module.registerHooks({
    //.vue 所匯入之 .vue 沿用其 ?set=, 使同一組之元件皆為同一份
    resolve(specifier, context, nextResolve) {
        let r = nextResolve(specifier, context)
        let m = /\.vue(\?set=\w+)$/.exec(context.parentURL || '')
        return m && r.url.endsWith('.vue') ? { ...r, url: `${r.url}${m[1]}` } : r
    },
    load(url, context, nextLoad) {
        let p = REG_PIC.exec(url)
        if (p) {
            return { format: 'module', source: `export { ${p[1]} as default } from ${JSON.stringify(new URL('./picStub.mjs', import.meta.url).href)}\n`, shortCircuit: true }
        }
        let u = url.split('?')[0]
        if (!u.startsWith('file:') || !u.endsWith('.vue')) {
            return nextLoad(url, context)
        }
        let m = REG_STUB.exec(u)
        let source = m ? genStub(m[2]) : cvVue(fileURLToPath(u))
        return { format: 'module', source, shortCircuit: true }
    },
})


/**
 * 載入本套件之元件
 *
 * Vue.extend會將建構函數存於元件設定物件，且不分是哪一份Vue，故使用另一份Vue之測試檔須給set，取得與其他測試檔不共用之元件
 *
 * @param {String} name 輸入元件檔名字串(不含副檔名)，例如'WPlot2d'
 * @param {String} [set=''] 輸入元件組名字串，同組者共用，預設''
 * @returns {Promise} 回傳Promise，resolve回傳元件設定物件
 */
async function loadVue(name, set = '') {
    let r = await import(new URL(`../../src/components/${name}.vue${set ? `?set=${set}` : ''}`, import.meta.url).href)
    return r.default
}


export default loadVue
