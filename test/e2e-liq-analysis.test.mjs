//WSptLiqAnalysis 真瀏覽器 e2e: 對應 建議w-geo-vue修正.md(Gitea issue #8)〈4. 驗證建議〉三項與規則帳本 R01~R05
//待測物為現況 src/ 建置之 UMD(before 建到 test/_tmp/liq-analysis/, after 刪除), 以宿主頁 test/pages/liq-analysis.html 掛載
import fs from 'fs'
import assert from 'assert'
import { mdiDownload } from '@mdi/js'
import getDataFromExcelFileU8Arr from 'wsemi/src/getDataFromExcelFileU8Arr.mjs'
import calcLiquefaction from 'w-geo/src/calcLiquefaction.mjs'
import dig from 'wsemi/src/dig.mjs'
import isnum from 'wsemi/src/isnum.mjs'
import isenum from 'wsemi/src/isenum.mjs'
import { buildUmd, prepareBrowser, useTmpDir, openPage, setRows, cellsByCol, rowCount, headerCell, typeIntoFloatingFilter, waitRowCount, scrollToCol, collectAllCells, checkboxStates, checkboxLocator, plotNames, plotCount, compState } from './tools/e2e-setup.mjs'
import { waitUntilExist, pollUntil, waitGridIdle, LAUNCH_HOOK_TIMEOUT_MS } from './tools/e2eLib.mjs'
import { getRowsLiq, getRowsLiqForColType, getRowsLiqForDepthFloat } from './fixtures/rowsLiq.mjs'


//元件預設值(src/components/WSptLiqAnalysis.vue 之 props 預設), 作為顯示語意之獨立期望來源
const KP_TRANS_ROW_KEY = { 'SPTN': 'N60', 'Gt_dry': 'rd', 'Gt_sat': 'rsat', 'ctFine': 'FC', 'code': 'legendCode', 'USCS': 'soilClassification' }
const KP_DIG = {
    'depth': 3,
    'depthStart': 3,
    'depthEnd': 3,
    'waterLevelUsual': 1,
    'waterLevelDesign': 1,
    'N60': 1,
    'WC': 1,
    'PI': 1,
    'PL': 1,
    'LL': 1,
    'S': 2,
    'rd': 2,
    'rsat': 2,
    'sv': 4,
    'svp': 4,
    'svpUsual': 4,
    'svpDesign': 4,
    'D10': 5,
    'D30': 5,
    'D50': 5,
    'D60': 5,
    'ctGravel': 1,
    'ctSand': 1,
    'ctSilt': 1,
    'ctClay': 1,
    'FC': 1,
}
const METHODS = ['sptHBF2017', 'sptJRA2017']
const KEY_STATE = 'sptHBF2017-stateFS'
const MSG_NO_PGA = 'rows[0].PGA or opt.PGA is not a number'
const ofM = (m) => [`${m}-FS`, `${m}-PL`, `${m}-stlTS`, `${m}-stlIY`] //規格(Gitea #34): 方法之 FS、PL 與沉陷量(stlTS、stlIY)參數
const COMMON_SELECTS = ['Geolayer', 'N60', 'FC(%)', 'All-cmpFS'] //元件預設 keyParamSelects 對與方法無關之參數的預設勾選(sts 之 key)
const TEXT_OF_KEY = { 'All-cmpFS': 'Compare-FS' } //參數勾選區顯示文字與 sts key 不同者(子元件 groupParams 之 text)


//diagUi, 等待逾時時附上畫面現況(已勾選狀態、圖軸標題、圖個數), 供判讀失敗成因
async function diagUi(page) {
    let st = await checkboxStates(page)
    let titles = await plotNames(page)
    let n = await plotCount(page)
    let html = await page.evaluate(() => {
        let c = document.querySelector('.highcharts-container')
        return c ? c.innerHTML.slice(0, 500) : '(no .highcharts-container)'
    })
    return `checkboxStates=${JSON.stringify(st)} plotNames=${JSON.stringify(titles)} plotCount=${n} firstContainer=${html}`
}


//waitSelected, 等畫面上某些參數已勾選(checkboxStates 為 true)且圖已繪出(軸標題含該 key)
async function waitSelected(page, keys, label) {
    try {
        await pollUntil(`${label}: ${keys.join(',')} 已勾選並繪圖`, async () => {
            let st = await checkboxStates(page)
            let titles = await plotNames(page)
            return keys.every((k) => st[k] === true && titles.includes(k))
        }, { timeout: 20000, interval: 150 })
    }
    catch (err) {
        err.message += '\n畫面現況: ' + (await diagUi(page))
        throw err
    }
}


//waitAbsent, 等畫面上某些參數已不存在(參數勾選區無此項、圖無其軸標題)
async function waitAbsent(page, keys, label) {
    try {
        await pollUntil(`${label}: ${keys.join(',')} 已移除`, async () => {
            let st = await checkboxStates(page)
            let titles = await plotNames(page)
            return keys.every((k) => st[k] === undefined && !titles.includes(k))
        }, { timeout: 20000, interval: 150 })
    }
    catch (err) {
        err.message += '\n畫面現況: ' + (await diagUi(page))
        throw err
    }
}


//calcRows, 同元件之鍵轉換與選項, 直接以 w-geo 計算
function calcRows(rowsIn, methods = METHODS) {
    let rows = rowsIn.map((row) => {
        let r = {}
        Object.keys(row).forEach((k) => {
            r[KP_TRANS_ROW_KEY[k] || k] = row[k]
        })
        return r
    })
    return calcLiquefaction.calc('SPT', rows, { unitSvSvp: 'MPa', methods })
}


//expectCellsFromCalc, 以 w-geo 直接計算(同元件之鍵轉換與選項)並套用[修前之顯示語意]得各欄各列應顯示之文字:
//kpDig 所列欄位值為數字時取位(dig), 其餘字串/數字原樣, 空值為空字串; -err/-stateFS 欄顯示為原字元(元件先轉 HTML 實體再以 HTML 呈現, 使用者所見即原字元)
function expectCellsFromCalc(rowsIn) {
    let out = calcRows(rowsIn)
    let cols = {}
    out.forEach((r, i) => {
        Object.keys(r).forEach((k) => {
            let v = r[k]
            let t
            if (v === null || v === undefined) {
                t = ''
            }
            else if (KP_DIG[k] !== undefined && isenum(v)) { //取位只對有效數字(wsemi isenum), 十六進位字樣與 Infinity 等照原樣
                t = dig(v, KP_DIG[k])
            }
            else {
                t = String(v)
            }
            if (!cols[k]) {
                cols[k] = []
            }
            cols[k][i] = t
        })
    })
    return cols
}


describe('e2e-liq-analysis', function() {
    this.timeout(180000)

    let tmp = useTmpDir('liq-analysis')

    before(async function() {
        this.timeout(LAUNCH_HOOK_TIMEOUT_MS)
        await prepareBrowser()
        await buildUmd(tmp.dir)
    })

    after(function() {
        tmp.clean()
    })


    //E2E-001 R01: 開頁 console 無「was removed in 2.0.56」警告, 且無 console error(元件不得以舊鍵或例外污染 console)
    it('R01 console無已移除舊鍵警告與錯誤', async function() {
        let ctx = await openPage({ rows: getRowsLiq() })
        try {
            let texts = ctx.logs.map((m) => m.text)
            let removed = texts.filter((t) => /was removed in 2\.0\.56/.test(t))
            assert.deepStrictEqual(removed, [], '不得有 was removed in 2.0.56 警告') //驗證建議1: console 無「was removed in 2.0.56」警告
            let errs = ctx.pageErrors.concat(ctx.logs.filter((m) => m.type === 'error').map((m) => m.text))
            assert.deepStrictEqual(errs, [], 'pageerror 或 console error')
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-002 R02: 欄名之 <sub>/<sup> 顯示為下標上標而非 HTML 原碼
    it('R02 欄名顯示為下標上標', async function() {
        let ctx = await openPage({ rows: getRowsLiq() })
        try {
            let { page } = ctx
            await scrollToCol(page, 'rsat')
            let h = headerCell(page, 'rsat')

            //驗證建議1: 欄名顯示為下標上標而非原碼
            assert.strictEqual(await h.locator('sub').count(), 1, 'γ_sat 應有一個 <sub> 元素')
            assert.strictEqual((await h.locator('sub').innerText()).trim(), 'sat')
            assert.strictEqual(await h.locator('sup').count(), 1, 'm3 應轉為一個 <sup> 元素')
            assert.strictEqual((await h.locator('sup').innerText()).trim(), '3')
            let text = (await h.innerText()).replace(/\s+/g, '')
            assert.ok(!/[<>]/.test(text), `欄名不得含 HTML 原碼: ${text}`)
            assert.strictEqual(text, 'γsat(kN/m3)', '欄名可見文字')
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-002b R02: 無對應 kpHead 之欄位鍵其表頭為字面文字(不把欄位鍵當 HTML 解析, 同修正前之預設表頭)
    it('R02 無kpHead對應之欄名維持字面文字', async function() {
        let rows = getRowsLiq()
        let kc = 'custom<sup>x</sup>'
        rows[0][kc] = '1'
        let ctx = await openPage({ rows })
        try {
            let { page } = ctx
            await scrollToCol(page, kc)
            let h = headerCell(page, kc)
            assert.strictEqual(await h.locator('sup').count(), 0, '無 kpHead 對應者不得被解析為 <sup> 元素')
            assert.strictEqual((await h.innerText()).trim(), kc, '表頭為欄位鍵字面文字')
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-003 R03: 儲存格依 kpDig 取位(depth 由 depthStart/depthEnd 取中點計算, 浮點誤差之長小數須取位顯示)
    it('R03 depth依kpDig取位', async function() {
        let rows = getRowsLiqForDepthFloat()
        assert.strictEqual(String(calcRows(rows)[1].depth), '15.274999999999999', '夾具須確實產生浮點誤差之長小數(issue 實測鑽孔之形態)')
        let ctx = await openPage({ rows })
        try {
            let { page } = ctx

            //驗證建議1: depth 依 kpDig 取位(kpDig.depth=3)
            let cells = await cellsByCol(page)
            assert.strictEqual(cells.depth[1], '15.275', 'depth 取3位')
            assert.strictEqual(cells.depth[0], '7.600', 'depth 取3位並補0')
            assert.strictEqual(cells.depth[2], '17.675', 'depth 取3位')
        }
        finally {
            await ctx.close()
        }
    })


    //hoverTip, 先將游標移開並等既有提示框關閉, 再 hover 目標儲存格(真滑鼠 L3), 回傳 hover 後 1 秒內出現之提示框文字(無則 null)
    async function hoverTip(page, cell, waitShow) {
        await page.mouse.move(0, 0)
        await waitUntilExist(page, '既有提示框已關閉', () => document.querySelectorAll('.tippy-box').length === 0, { timeout: 15000 })
        await cell.hover()
        if (waitShow) {
            let tip = page.locator('.tippy-box').first()
            await tip.waitFor({ state: 'visible', timeout: 10000 })
            return (await tip.locator('.tippy-content').textContent()).trim()
        }
        await page.waitForTimeout(1000) //負向觀察窗: tippy 之 delay 為 150ms, 1 秒內未出現即視為無提示框
        let n = await page.locator('.tippy-box').count()
        if (n === 0) {
            return null
        }
        return (await page.locator('.tippy-box').first().locator('.tippy-content').textContent()).trim()
    }


    //E2E-004 R03: -stateFS 欄游標停留出現完整文字提示(含 <、> 原字元); 非 -err/-stateFS 欄(depth)游標停留不出現提示
    it('R03 -stateFS游標停留有完整提示且非目標欄無提示', async function() {
        let ctx = await openPage({ rows: getRowsLiq() })
        try {
            let { page } = ctx

            //驗證建議1: -stateFS 欄游標停留出現完整文字提示
            await scrollToCol(page, KEY_STATE)
            let cell = page.locator(`.ag-center-cols-container .ag-row[row-index="0"] .ag-cell[col-id="${KEY_STATE}"]`)
            let full = '非液化之土壤分類[CL]; depth[0.4]<waterLevelDesign[0.5]; PI[14]>7'
            assert.strictEqual((await cell.textContent()).trim(), full, '儲存格顯示原字元(不得出現 &lt; 實體字面)')
            assert.strictEqual(await hoverTip(page, cell, true), full, '提示框為完整文字且 <、> 為原字元')

            //逐欄界線: 其他欄(depthStart)之儲存格游標停留不得出現提示框(cell-tooltip 之 v-if 只對 -err/-stateFS 欄回傳內容)
            await scrollToCol(page, 'depthStart')
            let cell2 = page.locator('.ag-center-cols-container .ag-row[row-index="2"] .ag-cell[col-id="depthStart"]')
            assert.strictEqual(await hoverTip(page, cell2, false), null, '非目標欄不得有提示框')
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-004b R03: -err 欄游標停留出現完整文字提示(選用 sptSeed 方法, 第 7 列之 CRR75 超出研究範疇而有 -err 訊息)
    it('R03 -err游標停留有完整提示', async function() {
        let rows = getRowsLiq()
        let methods = ['sptSeed']
        let exp = calcRows(rows, methods)[6]['sptSeed-err']
        assert.ok(/CRR75/.test(exp), `夾具須確實產生 -err 訊息: ${exp}`)
        let ctx = await openPage({ initRows: rows, initMethods: methods })
        try {
            let { page } = ctx
            await waitGridIdle(page, { minCells: 1, timeout: 30000 })
            await scrollToCol(page, 'sptSeed-err')
            let cell = page.locator('.ag-center-cols-container .ag-row[row-index="6"] .ag-cell[col-id="sptSeed-err"]')
            assert.strictEqual((await cell.textContent()).trim(), exp, '儲存格顯示完整 -err 訊息')
            assert.strictEqual(await hoverTip(page, cell, true), exp, '提示框為完整 -err 訊息')
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-005 R03/R04: 全表各欄各列之顯示文字與[修前顯示語意]逐格相同(轉數值不得改變顯示值)
    it('R03/R04 全欄顯示文字不變', async function() {
        let rows = getRowsLiqForColType()
        let ctx = await openPage({ rows })
        try {
            let { page } = ctx
            let exp = expectCellsFromCalc(rows)
            let act = await collectAllCells(page)
            let ks = Object.keys(exp)
            assert.ok(ks.length >= 60, `預期欄數應涵蓋基本欄與兩方法之計算欄, 實為 ${ks.length}`)
            let diffs = []
            ks.forEach((k) => {
                if (!act[k]) {
                    diffs.push(`${k}: 未渲染`)
                    return
                }
                exp[k].forEach((t, i) => {
                    if (act[k][i] !== t) {
                        diffs.push(`${k}[${i}]: 期望 ${JSON.stringify(t)} 實際 ${JSON.stringify(act[k][i])}`)
                    }
                })
            })
            assert.deepStrictEqual(diffs.slice(0, 20), [], `顯示文字不一致共 ${diffs.length} 格`)

            //尾零與文字原樣(無損): WC 有 kpDig 取位 17.0; Ml 無 kpDig 須維持 6.80; PI 之 NP 維持
            assert.strictEqual(act.WC[1], '17.0')
            assert.strictEqual(act.Ml[2], '6.80')
            assert.strictEqual(act.Ml[0], '6.8')
            assert.strictEqual(act.PI[6], 'NP')
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-006 R04: 輸入列之 depthStart 為文字 "9.5", 於過濾列輸入 9.5 得該列; 數值過濾為相等比較(輸入 5 只得 depthStart=5 之列, 非包含比對)
    it('R04 文字數值欄之數值過濾有效', async function() {
        let ctx = await openPage({ rows: getRowsLiqForColType() })
        try {
            let { page } = ctx
            assert.strictEqual(await rowCount(page), 8)

            //驗證建議2: 輸入 9.5 得該列(depthStart=9.5, depth=10.25)
            await typeIntoFloatingFilter(page, 'depthStart', '9.5')
            await waitRowCount(page, 1)
            let cells = await cellsByCol(page)
            assert.strictEqual(cells.depthStart[0], '9.500') //kpDig.depthStart=3
            assert.strictEqual(cells.depth[0], '10.250')

            //清除過濾復原全部列
            await typeIntoFloatingFilter(page, 'depthStart', '')
            await waitRowCount(page, 8)

            //輸入 5: 數值相等僅 depthStart=5 之列(文字包含比對會連 3.5、6.5 皆命中)
            await typeIntoFloatingFilter(page, 'depthStart', '5')
            await waitRowCount(page, 1)
            cells = await cellsByCol(page)
            assert.strictEqual(cells.depthStart[0], '5.000')
            await typeIntoFloatingFilter(page, 'depthStart', '')
            await waitRowCount(page, 8)

            //有 kpDig 之欄(WC)即使來源為尾零文字('17.0'), 顯示由 kpDig 決定而不變(17.0), 轉數值後以相等比較: 輸入 17.00 得該列(文字包含比對則得不到)
            await scrollToCol(page, 'WC')
            await typeIntoFloatingFilter(page, 'WC', '17.00')
            await waitRowCount(page, 1)
            cells = await cellsByCol(page)
            assert.strictEqual(cells.WC[0], '17.0')
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-007 R04: 非數值之欄(土壤分類文字、含尾零而不可無損轉換之 Ml)之過濾為文字比對, 可用輸入找到列
    it('R04 文字欄與不可無損轉數值之欄以文字過濾', async function() {
        let rows = getRowsLiqForColType()
        let ctx = await openPage({ rows })
        try {
            let { page } = ctx

            //土壤分類 SP-SM 兩列, 輸入 SP 以文字包含比對得 2 列
            await scrollToCol(page, 'soilClassification')
            await typeIntoFloatingFilter(page, 'soilClassification', 'SP')
            await waitRowCount(page, 2)
            let cells = await cellsByCol(page)
            assert.deepStrictEqual(cells.soilClassification, ['SP-SM', 'SP-SM'])
            await typeIntoFloatingFilter(page, 'soilClassification', '')
            await waitRowCount(page, 8)

            //Ml 第2列為 6.80(不可無損轉數值, 維持文字), 輸入 6.80 以文字比對僅得該列
            await scrollToCol(page, 'Ml')
            await typeIntoFloatingFilter(page, 'Ml', '6.80')
            await waitRowCount(page, 1)
            cells = await cellsByCol(page)
            assert.strictEqual(cells.Ml[0], '6.80')
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-008 R05: 輸入列之 PGA 為空, 元件不整區空白, 於元件內顯示錯誤訊息並發出 error 事件; 修正輸入後復原; 空列(尚無資料)不是錯誤
    it('R05 analysis拋例外時顯示錯誤訊息並發出error事件', async function() {
        let ctx = await openPage() //宿主頁以空列掛載
        try {
            let { page } = ctx

            //空列(使用端資料載入前之常態)不算錯誤: 無錯誤訊息、無 error 事件、無 console error
            await page.waitForTimeout(300)
            assert.strictEqual(await page.getByRole('alert').count(), 0, '空列不得顯示錯誤訊息')
            assert.deepStrictEqual(await page.evaluate(() => window.__errs), [], '空列不得發出 error 事件')

            //驗證建議3: PGA 為空 → 顯示錯誤訊息並發出 error 事件
            let bad = getRowsLiq().map((r) => ({ ...r, PGA: '' }))
            await setRows(ctx, bad, { waitTable: false })
            let alert = page.getByRole('alert')
            await alert.waitFor({ state: 'visible', timeout: 10000 })
            assert.ok((await alert.innerText()).includes(MSG_NO_PGA), `錯誤訊息應含計算端原因: ${await alert.innerText()}`)
            await pollUntil('error 事件', async () => (await page.evaluate(() => window.__errs.length)) === 1, { timeout: 10000, interval: 100 })
            let errs = await page.evaluate(() => window.__errs)
            assert.ok(errs[0].includes(MSG_NO_PGA), `error 事件之 err 應為計算端例外: ${errs[0]}`)
            assert.strictEqual(await rowCount(page), 0, '失敗時不得留舊結果之表格列')
            assert.strictEqual(await page.getByText('Parameters', { exact: true }).count(), 0, '失敗時不得顯示繪圖區')

            //修正輸入後復原: 錯誤訊息消失、表格與繪圖區回來、不再發 error 事件
            await setRows(ctx, getRowsLiq())
            await alert.waitFor({ state: 'detached', timeout: 10000 })
            assert.strictEqual(await rowCount(page), 8)
            assert.strictEqual(await page.getByText('Parameters', { exact: true }).count(), 1, '成功時顯示繪圖區(參數選擇)')
            assert.strictEqual(await page.evaluate(() => window.__errs.length), 1, '成功之分析不得再發 error 事件')

            //再次失敗(此時已有成功之表格與繪圖區): 再顯示、再發出, 且舊結果須清除(不留舊表格列與舊繪圖區)
            await setRows(ctx, bad, { waitTable: false })
            await alert.waitFor({ state: 'visible', timeout: 10000 })
            await pollUntil('第2次 error 事件', async () => (await page.evaluate(() => window.__errs.length)) === 2, { timeout: 10000, interval: 100 })
            assert.strictEqual(await rowCount(page), 0, '成功後再失敗, 不得留舊表格列')
            assert.strictEqual(await page.getByText('Parameters', { exact: true }).count(), 0, '成功後再失敗, 不得留舊繪圖區')

            //成功→空列(使用端清空資料): 無錯誤、無新 error 事件、表格與繪圖區清空
            await setRows(ctx, getRowsLiq())
            await alert.waitFor({ state: 'detached', timeout: 10000 })
            assert.strictEqual(await rowCount(page), 8)
            await setRows(ctx, [], { waitTable: false })
            await pollUntil('清空後表格無列', async () => (await rowCount(page)) === 0, { timeout: 10000, interval: 100 })
            assert.strictEqual(await page.getByRole('alert').count(), 0, '空列不得顯示錯誤訊息')
            assert.strictEqual(await page.getByText('Parameters', { exact: true }).count(), 0, '空列不得留舊繪圖區')
            assert.strictEqual(await page.evaluate(() => window.__errs.length), 2, '空列不得發 error 事件')

            //整程無 pageerror 與 console error
            let errLogs = ctx.pageErrors.concat(ctx.logs.filter((m) => m.type === 'error').map((m) => m.text))
            assert.deepStrictEqual(errLogs, [], 'pageerror 或 console error')
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-008b R05: 首次即帶資料掛載(使用端資料已備好之情形): 錯誤資料只發出一次 error 事件(不得因初始化次序先以空方法分析而重複發出); 正常資料直接顯示
    it('R05 首次即帶錯誤資料掛載只發出一次error事件', async function() {
        let bad = getRowsLiq().map((r) => ({ ...r, PGA: '' }))
        let ctx = await openPage({ initRows: bad })
        try {
            let { page } = ctx
            let alert = page.getByRole('alert')
            await alert.waitFor({ state: 'visible', timeout: 10000 })
            await page.waitForTimeout(1000) //負向觀察窗: 待可能之重複分析與 nextTick 事件出齊
            assert.strictEqual((await page.evaluate(() => window.__errs)).length, 1, '同一份錯誤資料首次掛載只應發出一次 error')
            assert.ok((await alert.innerText()).includes(MSG_NO_PGA))
        }
        finally {
            await ctx.close()
        }
    })


    it('R05 首次即帶正常資料掛載直接顯示表格且無錯誤', async function() {
        let ctx = await openPage({ initRows: getRowsLiq() })
        try {
            let { page } = ctx
            await waitGridIdle(page, { minCells: 1, timeout: 30000 })
            assert.strictEqual(await rowCount(page), 8)
            assert.strictEqual(await page.getByRole('alert').count(), 0)
            assert.deepStrictEqual(await page.evaluate(() => window.__errs), [])
            let errLogs = ctx.pageErrors.concat(ctx.logs.filter((m) => m.type === 'error').map((m) => m.text))
            assert.deepStrictEqual(errLogs, [], 'pageerror 或 console error')
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-009a R04: 轉為數值之欄(來源為文字)點表頭排序依數值大小(11 在 2 之後); 守門用: w-aggrid-vue 之 auto 排序對數值字串本即為數值比較, 轉型不應改變排序語意(拿掉轉型此案仍綠, 不屬轉型敏感案)
    it('R04 轉數值之欄依數值大小排序', async function() {
        let ctx = await openPage({ rows: getRowsLiq() })
        try {
            let { page } = ctx

            //act: 真滑鼠點擊 depthEnd 表頭(升冪)
            await headerCell(page, 'depthEnd').click()
            let exp = ['0.800', '2.000', '3.500', '5.000', '6.500', '8.400', '9.500', '11.000']
            await pollUntil('depthEnd 升冪', async () => JSON.stringify((await cellsByCol(page)).depthEnd) === JSON.stringify(exp), { timeout: 10000, interval: 100 })
            //降冪
            await headerCell(page, 'depthEnd').click()
            await pollUntil('depthEnd 降冪', async () => JSON.stringify((await cellsByCol(page)).depthEnd) === JSON.stringify(exp.slice().reverse()), { timeout: 10000, interval: 100 })
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-009 R04: 匯出值之語意不變: 表格下載之 xlsx 中, 計算結果為數值者原值, 文字者若該欄被轉為數值則匯出為數值且與原文字數值相等, 否則逐字相同(-err/-stateFS 欄維持既有之 HTML 實體字面)
    it('R04 下載匯出值之語意不變', async function() {
        let rows = getRowsLiqForColType()
        let ctx = await openPage({ rows })
        try {
            let { page } = ctx

            //act: 真滑鼠點擊表格上方之下載鈕(圖示 mdiDownload)
            let box = await page.locator(`svg:has(path[d="${mdiDownload}"])`).first().boundingBox()
            let dlP = page.waitForEvent('download', { timeout: 15000 })
            await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
            let dl = await dlP
            let fp = tmp.file('export.xlsx')
            await dl.saveAs(fp)
            let d = await getDataFromExcelFileU8Arr(new Uint8Array(fs.readFileSync(fp)), { fmt: 'array', valueToString: false })
            fs.rmSync(fp, { force: true })
            let mat = d[0].data
            let hdr = mat[0]
            let exp = calcRows(rows)
            assert.strictEqual(mat.length - 1, exp.length, '匯出列數')
            let diffs = []
            let nNum = 0
            hdr.forEach((k, j) => {
                exp.forEach((r, i) => {
                    let v = r[k]
                    let e = mat[i + 1][j]
                    e = e === null || e === undefined ? '' : e
                    let ok
                    if (typeof v === 'number') {
                        ok = e === v
                    }
                    else if (typeof e === 'number') {
                        ok = isnum(v) && Number(v) === e
                        nNum++
                    }
                    else {
                        let ev = (k.indexOf('-err') >= 0 || k.indexOf('-stateFS') >= 0) ? String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') : v
                        ok = e === ev
                    }
                    if (!ok) {
                        diffs.push(`${k}[${i}]: 計算值 ${JSON.stringify(v)} 匯出 ${JSON.stringify(e)}`)
                    }
                })
            })
            assert.deepStrictEqual(diffs.slice(0, 20), [], `匯出值不一致共 ${diffs.length} 格`)

            //被轉為數值之欄(depthStart)匯出為數值; 不可無損轉換之欄(Ml 含 6.80)維持文字
            let col = (k) => mat.slice(1).map((r) => r[hdr.indexOf(k)])
            assert.deepStrictEqual(col('depthStart'), [0, 0.8, 2, 3.5, 5, 6.5, 8.4, 9.5])
            assert.deepStrictEqual(col('Ml'), ['6.8', '6.8', '6.80', '6.8', '6.8', '6.8', '6.8', '6.8'])
            assert.ok(nNum > 0, '應至少有一欄被轉為數值匯出')
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-010 R06(Gitea #34 驗證建議1+3): 頁面初始已勾之方法(sptSeed)其 FS、PL、stlTS、stlIY 為已勾並有其圖; 首次渲染只分析一次
    it('R06 初始已勾方法之FS/PL/stlTS/stlIY自動勾選並繪圖, 首次只分析一次', async function() {
        let ctx = await openPage({ initRows: getRowsLiq(), initMethods: ['sptSeed'] })
        try {
            let { page } = ctx
            await waitSelected(page, ofM('sptSeed'), '初始')
            let st = await checkboxStates(page)
            assert.strictEqual(st.sptSeed, true, '方法 sptSeed 為已勾') //spec: 頁面初始已勾之方法
            assert.strictEqual(st.sptTY, false, '未勾之方法 sptTY 為未勾')
            COMMON_SELECTS.forEach((k) => assert.strictEqual(st[TEXT_OF_KEY[k] || k], true, `與方法無關之預設參數 ${k} 為已勾`))
            assert.strictEqual(st['sptSeed-CRR'], false, '不在預設過濾內之參數(CRR)為未勾')
            assert.strictEqual((await plotNames(page)).includes('sptSeed-CRR'), false, '未勾選之參數不繪圖')
            let s = await compState(page)
            assert.deepStrictEqual([...s.keyStsSelects].sort(), [...COMMON_SELECTS, ...ofM('sptSeed')].sort(), 'keyStsSelects 為預設過濾所得')
            assert.deepStrictEqual(s.errs, [], '無 error 事件')
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-011 R06(Gitea #34 驗證建議2): 再以真滑鼠勾選 sptTY → 其 FS/PL/stlTS/stlIY 自動勾選, keyStsSelects 增加其鍵並增列其圖; 再取消勾選 → 其參數與圖移除
    //未寫回(使用端不用 .sync, prop 不變)與寫回(.sync)兩種用法皆須成立, 且每次勾選只分析一次(寫回時 prop 變動不得再觸發分析)
    for (let sync of [false, true]) {
        it(`R06 勾選與取消勾選sptTY, 其參數自動勾選/移除(${sync ? '.sync寫回' : '不寫回'})`, async function() {
            let ctx = await openPage({ initRows: getRowsLiq() }) //宿主頁預設方法 sptHBF2017、sptJRA2017
            try {
                let { page } = ctx
                await page.evaluate((b) => {
                    window.__syncMethods = b
                }, sync)
                let base = [...COMMON_SELECTS, ...ofM('sptHBF2017'), ...ofM('sptJRA2017')]
                await waitSelected(page, [...ofM('sptHBF2017'), ...ofM('sptJRA2017')], '初始')
                await waitAbsent(page, ofM('sptTY'), '初始')
                let n0 = await plotCount(page)
                let s0 = await compState(page)
                assert.deepStrictEqual([...s0.keyStsSelects].sort(), [...base].sort(), '初始 keyStsSelects')

                //act: 真滑鼠勾選 sptTY
                await checkboxLocator(page, 'sptTY').click()
                await waitSelected(page, ofM('sptTY'), '勾選 sptTY')
                let st = await checkboxStates(page)
                assert.strictEqual(st.sptTY, true)
                let s1 = await compState(page)
                assert.deepStrictEqual([...s1.keyStsSelects].sort(), [...base, ...ofM('sptTY')].sort(), 'keyStsSelects 增加 sptTY 之 FS/PL/stlTS/stlIY') //驗證建議2
                assert.strictEqual(await plotCount(page), n0 + 4, '增列 sptTY 之 4 張圖')
                assert.strictEqual((await page.evaluate(() => window.__updMethods)).length, 1)

                //act: 真滑鼠取消勾選 sptTY
                await checkboxLocator(page, 'sptTY').click()
                await waitAbsent(page, ofM('sptTY'), '取消勾選 sptTY')
                let s2 = await compState(page)
                assert.deepStrictEqual([...s2.keyStsSelects].sort(), [...base].sort(), '取消勾選後 sptTY 之鍵自 keyStsSelects 移除')
                assert.strictEqual(await plotCount(page), n0, '取消勾選後其圖移除')
                assert.strictEqual((await checkboxStates(page)).sptTY, false)

                //再勾選: 重新自動勾選(新勾選之方法)
                await checkboxLocator(page, 'sptTY').click()
                await waitSelected(page, ofM('sptTY'), '再勾選 sptTY')

                let errLogs = ctx.pageErrors.concat(ctx.logs.filter((m) => m.type === 'error').map((m) => m.text))
                assert.deepStrictEqual(errLogs, [], 'pageerror 或 console error')
            }
            finally {
                await ctx.close()
            }
        })
    }


    //E2E-012 R06: 使用端於掛載後才改 sptMethodsSelects(例如先以預設方法掛載再載入設定): 新方法之參數自動勾選並繪圖, 舊方法之參數與圖移除
    it('R06 掛載後使用端改變sptMethodsSelects, 新方法參數自動勾選', async function() {
        let ctx = await openPage({ initRows: getRowsLiq() }) //預設 sptHBF2017、sptJRA2017
        try {
            let { page } = ctx
            await waitSelected(page, ofM('sptHBF2017'), '初始')

            //setup: 使用端改 prop(非 act)
            await page.evaluate(() => {
                window.__vm.methods = ['sptSeed']
            })
            await waitSelected(page, ofM('sptSeed'), '改為 sptSeed')
            await waitAbsent(page, [...ofM('sptHBF2017'), ...ofM('sptJRA2017')], '改為 sptSeed')
            let s = await compState(page)
            assert.deepStrictEqual([...s.keyStsSelects].sort(), [...COMMON_SELECTS, ...ofM('sptSeed')].sort())
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-013 R06: 掛載時無資料(使用端資料載入前之常態)、其後才給 rows: 首次出現之參數照常自動勾選
    it('R06 掛載時無資料, 其後才給rows, 參數自動勾選', async function() {
        let ctx = await openPage({ initMethods: ['sptSeed'] }) //空列掛載
        try {
            let { page } = ctx
            await setRows(ctx, getRowsLiq())
            await waitSelected(page, ofM('sptSeed'), '資料載入後')
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-014 R06: 使用者對既有參數之勾選結果不因勾選方法而改變(取消勾選之 sptSeed-PL 不恢復); 全部方法取消再勾選時視為新勾選而重新自動勾選
    it('R06 使用者對既有參數之選擇維持, 全部方法取消後再勾選重新自動勾選', async function() {
        let ctx = await openPage({ initRows: getRowsLiq(), initMethods: ['sptSeed'] })
        try {
            let { page } = ctx
            await waitSelected(page, ofM('sptSeed'), '初始')

            //act: 使用者取消勾選參數 sptSeed-PL
            await checkboxLocator(page, 'sptSeed-PL').click()
            await pollUntil('sptSeed-PL 取消勾選', async () => (await checkboxStates(page))['sptSeed-PL'] === false, { timeout: 10000, interval: 100 })
            assert.strictEqual((await plotNames(page)).includes('sptSeed-PL'), false, '取消勾選後其圖移除')

            //act: 勾選 sptTY → sptTY 參數自動勾選, sptSeed-PL 維持使用者之取消
            await checkboxLocator(page, 'sptTY').click()
            await waitSelected(page, ofM('sptTY'), '勾選 sptTY')
            let st = await checkboxStates(page)
            assert.strictEqual(st['sptSeed-PL'], false, '使用者取消勾選之參數不因勾選其他方法而恢復')
            assert.strictEqual(st['sptSeed-FS'], true)

            //act: 取消全部方法 → 參數區與繪圖區消失, 內部勾選清空
            await checkboxLocator(page, 'sptTY').click()
            await checkboxLocator(page, 'sptSeed').click()
            await pollUntil('參數區消失', async () => (await page.getByText('Parameters', { exact: true }).count()) === 0, { timeout: 10000, interval: 100 })
            assert.deepStrictEqual((await compState(page)).keyStsSelects, [], '全部方法取消後勾選清空')

            //act: 再勾選 sptSeed → 新勾選之方法, 其 4 個參數(含先前取消之 PL)重新自動勾選
            await checkboxLocator(page, 'sptSeed').click()
            await waitSelected(page, ofM('sptSeed'), '再勾選 sptSeed')
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-015 R06(Gitea #34 驗證建議3): 保留 1.1.x 之改進: 首次渲染以實際勾選之方法只分析一次; 之後每次勾選方法或使用端改 prop 各分析一次(參數自動勾選與 prop 寫回皆不得多觸發分析)
    for (let sync of [false, true]) {
        it(`R06 分析次數: 首次渲染一次, 每次勾選一次(${sync ? '.sync寫回' : '不寫回'})`, async function() {
            let ctx = await openPage({ initRows: getRowsLiq() })
            try {
                let { page } = ctx
                await page.evaluate((b) => {
                    window.__syncMethods = b
                }, sync)
                await waitSelected(page, ofM('sptHBF2017'), '初始')
                assert.strictEqual((await compState(page)).nAna, 1, '首次渲染只分析一次') //驗證建議3: 首次渲染只分析一次

                await checkboxLocator(page, 'sptTY').click()
                await waitSelected(page, ofM('sptTY'), '勾選 sptTY')
                await page.waitForTimeout(500) //負向觀察窗: 待可能之重複分析出齊
                assert.strictEqual((await compState(page)).nAna, 2, '勾選一次只分析一次')

                await checkboxLocator(page, 'sptTY').click()
                await waitAbsent(page, ofM('sptTY'), '取消勾選 sptTY')
                await page.waitForTimeout(500)
                assert.strictEqual((await compState(page)).nAna, 3, '取消勾選一次只分析一次')
            }
            finally {
                await ctx.close()
            }
        })
    }


    it('R06 分析次數: 使用端改 sptMethodsSelects 只分析一次', async function() {
        let ctx = await openPage({ initRows: getRowsLiq() })
        try {
            let { page } = ctx
            await waitSelected(page, ofM('sptHBF2017'), '初始')
            await page.evaluate(() => {
                window.__vm.methods = ['sptSeed']
            })
            await waitSelected(page, ofM('sptSeed'), '改為 sptSeed')
            await page.waitForTimeout(500)
            assert.strictEqual((await compState(page)).nAna, 2, 'prop 改變只分析一次')
        }
        finally {
            await ctx.close()
        }
    })


    it('R06 分析失敗: 首次即帶錯誤資料只分析一次且只發出一次error事件', async function() {
        let bad = getRowsLiq().map((r) => ({ ...r, PGA: '' }))
        let ctx = await openPage({ initRows: bad, initMethods: ['sptSeed'] })
        try {
            let { page } = ctx
            let alert = page.getByRole('alert')
            await alert.waitFor({ state: 'visible', timeout: 10000 })
            await page.waitForTimeout(1000) //負向觀察窗: 待可能之重複分析與 nextTick 事件出齊
            let s = await compState(page)
            assert.strictEqual(s.nAna, 1, '首次渲染只分析一次') //驗證建議3
            assert.strictEqual(s.errs.length, 1, '分析失敗時 error 事件不重複發出') //驗證建議3
        }
        finally {
            await ctx.close()
        }
    })

    //E2E-016 R10: 使用端未給 sptMethods 與 sptMethodsSelects 時, 勾選區列出 w-geo 支援之 7 種方法, 預設勾選 sptHBF2017 與 sptJRA2017 並出圖; 其餘可勾選並計算
    it('R10 未給方法時列出7種方法並勾選預設2種', async function() {
        let names = ['sptSeed', 'sptHBF2012', 'sptHBF2017', 'sptNCEER', 'sptJRA1996', 'sptJRA2017', 'sptTY']
        //7種名稱即計算端所認得者(取自其拒絕訊息所列), 計算端再更名時本案轉紅
        assert.throws(() => calcRows(getRowsLiq(), ['?']), (err) => {
            assert.deepStrictEqual(err.message.match(/'[^']+'/g).map((s) => s.slice(1, -1)), names)
            return true
        })

        let ctx = await openPage({ initRows: getRowsLiq(), initMethods: null })
        try {
            let { page } = ctx
            await waitSelected(page, [...ofM('sptHBF2017'), ...ofM('sptJRA2017')], '預設方法')
            let st = await checkboxStates(page)
            assert.deepStrictEqual(Object.keys(st).slice(0, 7), names, '方法勾選區依序列出7種方法')
            assert.deepStrictEqual(names.filter((m) => st[m]), ['sptHBF2017', 'sptJRA2017'], '預設勾選')

            //act: 真滑鼠勾選 sptJRA1996
            await checkboxLocator(page, 'sptJRA1996').click()
            await waitSelected(page, ofM('sptJRA1996'), '勾選 sptJRA1996')

            assert.deepStrictEqual((await compState(page)).errs, [], '不得有 error 事件')
            let errLogs = ctx.pageErrors.concat(ctx.logs.filter((m) => m.type === 'error').map((m) => m.text))
            assert.deepStrictEqual(errLogs, [], 'pageerror 或 console error')
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-017 R10、R05: 使用端仍給舊方法名: 元件內顯示計算端之原因(含可用名稱)並發出 error 事件, 不顯示表格與圖, 方法勾選區仍在且頁面無例外; 使用端改用新名後復原
    it('R10 給予舊方法名時顯示錯誤訊息而不使整頁失效, 改用新名後復原', async function() {
        let msg = `invalid methods[1]: must be one of 'sptSeed', 'sptHBF2012', 'sptHBF2017', 'sptNCEER', 'sptJRA1996', 'sptJRA2017', 'sptTY'`
        let ctx = await openPage({ initRows: getRowsLiq(), initMethods: ['sptHBF2017', 'sptNJRA2017'] })
        try {
            let { page } = ctx
            let alert = page.getByRole('alert')
            await alert.waitFor({ state: 'visible', timeout: 10000 })
            assert.strictEqual((await alert.innerText()).trim(), msg)
            await pollUntil('error 事件', async () => (await compState(page)).errs.length === 1, { timeout: 10000, interval: 100 })
            assert.deepStrictEqual((await compState(page)).errs, [msg])
            assert.strictEqual(await rowCount(page), 0, '不顯示表格列')
            assert.strictEqual(await plotCount(page), 0, '不顯示圖')
            let st = await checkboxStates(page)
            assert.strictEqual(Object.keys(st).length, 7, '方法勾選區仍列出7種方法')
            assert.deepStrictEqual(Object.keys(st).filter((k) => st[k]), ['sptHBF2017'], '不認得之名稱沒有對應之勾選項')
            assert.deepStrictEqual(ctx.pageErrors.concat(ctx.logs.filter((m) => m.type === 'error').map((m) => m.text)), [], '頁面不得有例外')

            //使用端改用新名: 錯誤訊息消失, 表格與圖出現
            await page.evaluate(() => {
                window.__vm.methods = ['sptHBF2017', 'sptJRA2017']
            })
            await waitSelected(page, [...ofM('sptHBF2017'), ...ofM('sptJRA2017')], '改用新名')
            assert.strictEqual(await alert.count(), 0)
            assert.strictEqual(await rowCount(page), 8)
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-018 R09: 第1列缺某欄(FC)而其他列有值: 表格仍有該欄(第1列空白)、參數勾選區有該項且依預設勾選、圖照樣出現
    it('R09 第1列缺欄時表格欄位、勾選項與圖照樣出現', async function() {
        let rows = getRowsLiq()
        delete rows[0].ctFine //轉換後為 FC
        let ctx = await openPage({ initRows: rows })
        try {
            let { page } = ctx
            await waitSelected(page, ['N60', 'FC(%)'], '第1列缺FC')
            let st = await checkboxStates(page)
            assert.strictEqual(st['FC(%)'], true)
            await waitGridIdle(page, { minCells: 1, timeout: 30000 })
            await scrollToCol(page, 'FC')
            assert.deepStrictEqual((await cellsByCol(page)).FC.map((t) => t.trim()), ['', '94.0', '99.0', '99.0', '99.0', '99.0', '10.0', '10.0'])
            assert.deepStrictEqual((await compState(page)).errs, [])
        }
        finally {
            await ctx.close()
        }
    })


    //plotOrder, 由左至右各圖之數據名稱; 去除無名稱之圖例項與基準線之圖例(FS=1). 末圖(安全係數比較)之名稱為各方法之-FS, 比對時只取其前各圖
    const plotOrder = async (page) => (await plotNames(page)).filter((t) => t !== '' && t !== 'FS=1')


    //E2E-019 R08: 輸入列之欄位先後不同時, 圖之左右順序相同(N60 在 FC 之前)
    it('R08 輸入列之欄位先後不影響圖序', async function() {
        let exp = ['N60', 'FC(%)', ...['sptHBF2017', 'sptJRA2017'].flatMap((m) => [`${m}-FS`, `${m}-PL`, `${m}-stlTS`, `${m}-stlIY`])]
        for (let label of ['原順序', '倒序']) {
            let rows = getRowsLiq()
            if (label === '倒序') {
                rows = rows.map((r) => Object.fromEntries(Object.entries(r).reverse()))
            }
            let ctx = await openPage({ initRows: rows })
            try {
                let { page } = ctx
                await waitSelected(page, exp, label)
                assert.deepStrictEqual((await plotOrder(page)).slice(0, exp.length), exp, label)
            }
            finally {
                await ctx.close()
            }
        }
    })


    //E2E-020 R08、R06: 使用端以 keysOrder 指定順序: 圖依其排列; 參數勾選區內同一過濾項符合之多個參數(γ、-FS)亦依其排列; 執行中改變時重新排列, 使用者之勾選結果維持
    it('R08 使用端以keysOrder指定圖與參數勾選項之順序', async function() {
        let ctx = await openPage({ initRows: getRowsLiq(), initProps: { keysOrder: ['rd', 'sptJRA2017-FS', 'FC', '無此欄'] } })
        try {
            let { page } = ctx
            //itemsOf, 參數勾選區內文字含 s 者(依畫面先後)
            let itemsOf = async (s) => Object.keys(await checkboxStates(page)).filter((k) => k.includes(s))
            await waitSelected(page, ['N60', 'FC(%)', 'sptJRA2017-FS', 'sptHBF2017-FS'], '初始')
            assert.deepStrictEqual((await plotOrder(page)).slice(0, 4), ['sptJRA2017-FS', 'FC(%)', 'N60', 'sptHBF2017-FS'])
            let gs = await itemsOf('γ')
            assert.strictEqual(gs.length, 2)
            assert.deepStrictEqual(gs.map((t) => (t.includes('dry') ? 'rd' : 'rsat')), ['rd', 'rsat'])
            assert.deepStrictEqual(await itemsOf('-FS'), ['sptJRA2017-FS', 'sptHBF2017-FS', 'Compare-FS'])

            //act: 使用者取消勾選 N60
            await checkboxLocator(page, 'N60').click()
            await waitUntilExist(page, 'N60圖已移除', () => !Array.from(document.querySelectorAll('.highcharts-legend-item')).some((e) => e.textContent.trim() === 'N60'))

            //使用端改變 keysOrder: 順序改變, N60 維持未勾選
            await page.evaluate(() => {
                window.__vm.initProps = { keysOrder: ['sptHBF2017-FS'] }
            })
            await pollUntil('順序已改變', async () => (await plotOrder(page))[0] === 'sptHBF2017-FS', { timeout: 20000, interval: 150 })
            assert.deepStrictEqual((await plotOrder(page)).slice(0, 2), ['sptHBF2017-FS', 'FC(%)'])
            assert.deepStrictEqual((await itemsOf('γ')).map((t) => (t.includes('dry') ? 'rd' : 'rsat')), ['rsat', 'rd'], '未列者回到內建順序')
            assert.deepStrictEqual(await itemsOf('-FS'), ['sptHBF2017-FS', 'sptJRA2017-FS', 'Compare-FS'])
            assert.strictEqual((await checkboxStates(page)).N60, false, '使用者取消勾選者維持')
            assert.deepStrictEqual((await compState(page)).errs, [])
        }
        finally {
            await ctx.close()
        }
    })


    //hostOf, 真父元件之模板: attrs 為寫在元件標籤上之綁定; 父層另有[重繪]鈕(改變與分析無關之文字)與錯誤次數, 兩者改變時父層重繪而模板內之字面值皆為新物件
    const hostOf = (attrs, data = {}) => ({
        template: `<div id="app" style="width:1300px; padding:10px;"><button @click="tick++">重繪{{tick}}</button><span id="err-count">{{errCount}}</span><w-spt-liq-analysis :rows="rows" @error="onError" ${attrs}></w-spt-liq-analysis></div>`,
        data,
    })

    //redraw, 真滑鼠按[重繪]鈕 n 次並等父層已重繪; 其後之觀察窗供可能之重複分析與 nextTick 事件出齊
    const redraw = async (page, n) => {
        let btn = page.getByRole('button', { name: /^重繪\d+$/ })
        for (let i = 0; i < n; i++) {
            let t = Number((await btn.innerText()).replace('重繪', ''))
            await btn.click()
            await pollUntil('父層已重繪', async () => (await btn.innerText()) === `重繪${t + 1}`, { timeout: 10000, interval: 50 })
        }
        await page.waitForTimeout(500)
    }

    //change, 使用端於同一輪(同步)改變父層資料(setup, 非 act); 其後之觀察窗同上
    const change = async (page, fun, arg) => {
        await page.evaluate(fun, arg)
        await page.waitForTimeout(500)
    }

    //LITERALS, 分析所用之設定皆於模板內寫字面值
    const LITERALS = `:unit-sv-svp="'MPa'" :depth-title="'深度(m)'" :keys-order="['FC']" :kp-head="{ FC: 'FC(%)' }" :kp-dig="{ depth: 3 }" :kp-trans-row-key="{ SPTN: 'N60', Gt_dry: 'rd', Gt_sat: 'rsat', ctFine: 'FC', code: 'legendCode', USCS: 'soilClassification' }"`


    //E2E-021 R11: 分析所用之設定於模板內寫字面值, 父層重繪(內容相同)不重新分析, 畫面維持
    it('R11 設定於模板內寫字面值時, 父層重繪不重新分析', async function() {
        let ctx = await openPage({ initRows: getRowsLiq(), initHost: hostOf(LITERALS) })
        try {
            let { page } = ctx
            await waitSelected(page, ['FC(%)', 'N60', ...ofM('sptHBF2017')], '初始')
            assert.strictEqual((await compState(page)).nAna, 1, '首次渲染只分析一次')
            assert.deepStrictEqual((await plotOrder(page)).slice(0, 2), ['FC(%)', 'N60'], '字面值之 keysOrder 確被採用')

            //act: 真滑鼠使父層重繪3次
            await redraw(page, 3)
            let s = await compState(page)
            assert.strictEqual(s.nAna, 1, '父層重繪不得重新分析')
            assert.deepStrictEqual(s.errs, [])
            assert.deepStrictEqual((await plotOrder(page)).slice(0, 2), ['FC(%)', 'N60'])
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-022 R11、R05: 分析失敗而父層於 error 事件更新畫面(重繪), 設定為字面值時 error 仍恰一次, 不反覆分析
    it('R11 分析失敗而父層以error事件更新次數時, error恰一次', async function() {
        let ctx = await openPage({ initRows: getRowsLiq(), initHost: hostOf(`${LITERALS} :spt-methods-selects="['sptNJRA2017']"`) })
        try {
            let { page } = ctx
            await page.getByRole('alert').waitFor({ state: 'visible', timeout: 10000 })
            await pollUntil('父層已顯示錯誤次數', async () => Number(await page.locator('#err-count').innerText()) > 0, { timeout: 10000, interval: 50 })
            await redraw(page, 2)
            let s = await compState(page)
            assert.strictEqual(s.errs.length, 1, 'error 恰一次')
            assert.strictEqual(await page.locator('#err-count').innerText(), '1', '父層顯示之錯誤次數')
            assert.strictEqual(s.nAna, 1, '分析恰一次')
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-023 R11: 設定綁定父層資料: 就地改內容與整個換新皆重新分析恰一次並反映於畫面; 換成內容相同之新物件不重新分析
    it('R11 設定就地改內容或整個換新時更新, 內容相同之新物件不重新分析', async function() {
        let data = { keysOrder: ['FC'], kpHead: { FC: 'FC(%)', depth: 'depth(m)' }, kpDig: { depth: 3 }, kpTrans: { ...KP_TRANS_ROW_KEY }, unit: 'MPa', title: 'Depth(m)' }
        let ctx = await openPage({ initRows: getRowsLiq(), initHost: hostOf(':keys-order="keysOrder" :kp-head="kpHead" :kp-dig="kpDig" :kp-trans-row-key="kpTrans" :unit-sv-svp="unit" :depth-title="title"', data) })
        try {
            let { page } = ctx
            await waitSelected(page, ['FC(%)', 'N60'], '初始')
            await waitGridIdle(page, { minCells: 1, timeout: 30000 })
            let head = async () => (await headerCell(page, 'depth').innerText()).trim()
            let depth0 = async () => (await cellsByCol(page)).depth[0].trim()
            let keys = () => page.evaluate(() => window.__vm.$children[0].optTable.keys)
            assert.deepStrictEqual([(await plotOrder(page))[0], await head()], ['FC(%)', 'depth(m)'])
            let d0 = await depth0()
            assert.match(d0, /^\d+\.\d{3}$/, '初始取位為3位')

            //[說明, 改變父層資料, 畫面應成立之條件, 分析次數之增量]
            let steps = [
                ['就地改 keysOrder', () => window.__vm.keysOrder.splice(0, 1, 'N60', 'FC'), async () => (await plotOrder(page))[0] === 'N60', 1],
                ['整個換新 keysOrder', () => {
                    window.__vm.keysOrder = ['FC']
                }, async () => (await plotOrder(page))[0] === 'FC(%)', 1],
                ['就地改 kpHead 既有鍵', () => {
                    window.__vm.kpHead.depth = '深度A'
                }, async () => (await head()) === '深度A', 1],
                ['就地增 kpHead 之鍵', () => window.__vm.$set(window.__vm.kpHead, 'N60', 'N60改'), async () => (await plotNames(page)).includes('N60改'), 1],
                ['就地改 kpDig', () => {
                    window.__vm.kpDig.depth = 1
                }, async () => /^\d+\.\d$/.test(await depth0()), 1],
                ['就地增 kpTransRowKey 之鍵', () => window.__vm.$set(window.__vm.kpTrans, 'WC', 'WC2'), async () => (await keys()).includes('WC2') && !(await keys()).includes('WC'), 1],
                ['改 unitSvSvp 與 depthTitle(同一輪)', () => {
                    window.__vm.unit = 'kPa'
                    window.__vm.title = '深度B'
                }, async () => (await page.evaluate(() => window.__vm.$children[0].sts[1].depthTitle)) === '深度B', 1],
                ['各設定換成內容相同之新物件', () => {
                    for (let k of ['keysOrder', 'kpHead', 'kpDig', 'kpTrans']) {
                        window.__vm[k] = JSON.parse(JSON.stringify(window.__vm[k]))
                    }
                }, async () => true, 0],
            ]
            for (let [label, fun, ok, add] of steps) {
                let n0 = (await compState(page)).nAna
                await change(page, fun)
                await pollUntil(label, ok, { timeout: 20000, interval: 100 })
                assert.strictEqual((await compState(page)).nAna - n0, add, `${label}: 分析次數之增量`)
            }
            assert.deepStrictEqual((await compState(page)).errs, [])
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-024 R11、R05: 同一輪改變方法與其他輸入: 以全部新值分析恰一次, 不以舊方法名多分析一次而多發 error
    it('R11 同一輪改變方法與圖序或rows時, 分析恰一次且不多發error', async function() {
        let data = { methods: ['sptNJRA2017'], keysOrder: [] }
        let ctx = await openPage({ initRows: getRowsLiq(), initHost: hostOf(':spt-methods-selects="methods" :keys-order="keysOrder"', data) })
        try {
            let { page } = ctx
            let alert = page.getByRole('alert')
            let bad = async (n) => {
                await alert.waitFor({ state: 'visible', timeout: 10000 })
                await pollUntil(`error 共 ${n} 次`, async () => (await compState(page)).errs.length >= n, { timeout: 10000, interval: 50 })
                await page.waitForTimeout(500)
                assert.strictEqual((await compState(page)).errs.length, n, '舊方法名之 error 次數')
            }
            await bad(1)
            //[說明, 同一輪之改變]
            let steps = [
                ['方法與 keysOrder', () => {
                    window.__vm.keysOrder = ['FC']
                    window.__vm.methods = ['sptJRA2017']
                }],
                ['方法與 rows', () => {
                    window.__vm.rows = JSON.parse(JSON.stringify(window.__vm.rows))
                    window.__vm.methods = ['sptJRA2017']
                }],
                ['方法、rows 與 keysOrder(就地改)', () => {
                    window.__vm.rows.splice(0, 1, JSON.parse(JSON.stringify(window.__vm.rows[0])))
                    window.__vm.keysOrder.push('N60')
                    window.__vm.methods.splice(0, 1, 'sptJRA2017')
                }],
            ]
            let nErr = 1
            for (let [label, fun] of steps) {
                let n0 = (await compState(page)).nAna
                await change(page, fun)
                await waitSelected(page, ofM('sptJRA2017'), label)
                let s = await compState(page)
                assert.strictEqual(await alert.count(), 0, `${label}: 錯誤訊息已清除`)
                assert.strictEqual(s.nAna - n0, 1, `${label}: 分析恰一次`)
                assert.strictEqual(s.errs.length, nErr, `${label}: 不多發 error`)

                //換回舊名, 供下一步
                await change(page, () => {
                    window.__vm.methods = ['sptNJRA2017']
                })
                nErr++
                await bad(nErr)
            }
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-025 R06: 方法勾選寫字面值, 使用者勾選後父層重繪(內容同上次所給)不得清掉使用者之勾選, 亦不重新分析
    it('R06 sptMethodsSelects寫字面值時, 父層重繪不清掉使用者之勾選', async function() {
        let ctx = await openPage({ initRows: getRowsLiq(), initHost: hostOf(`:spt-methods-selects="['sptSeed']"`) })
        try {
            let { page } = ctx
            await waitSelected(page, ofM('sptSeed'), '初始')
            await checkboxLocator(page, 'sptTY').click()
            await waitSelected(page, ofM('sptTY'), '勾選 sptTY')
            await redraw(page, 2)
            let st = await checkboxStates(page)
            assert.deepStrictEqual([st.sptSeed, st.sptTY], [true, true], '重繪後勾選維持')
            assert.ok((await plotNames(page)).includes('sptTY-FS'), '重繪後圖維持')
            assert.strictEqual((await compState(page)).nAna, 2, '首次一次, 勾選一次')

            //取消勾選者重繪後亦維持取消
            await checkboxLocator(page, 'sptSeed').click()
            await waitAbsent(page, ofM('sptSeed'), '取消勾選 sptSeed')
            await redraw(page, 1)
            st = await checkboxStates(page)
            assert.deepStrictEqual([st.sptSeed, st.sptTY], [false, true], '重繪後取消維持')
            assert.strictEqual((await compState(page)).nAna, 3)
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-026 R06: 方法勾選綁定父層資料: .sync 寫回(原陣列、複本、就地改、於分析之後才寫回)皆每次勾選只分析一次; 使用端給予不同內容(整個換新、就地改)即同步, 給予同上次之內容不還原使用者之勾選
    for (let [label, attrs] of [
        ['.sync寫回', ':spt-methods-selects.sync="methods"'],
        ['寫回複本', ':spt-methods-selects="methods" @update:sptMethodsSelects="methods = $event.slice()"'],
        ['就地寫回', ':spt-methods-selects="methods" @update:sptMethodsSelects="methods.splice(0, methods.length, ...$event)"'],
        ['延後寫回', ':spt-methods-selects="methods" @update:sptMethodsSelects="$nextTick(() => { methods = $event.slice() })"'],
    ]) {
        it(`R06 sptMethodsSelects綁定父層資料: 勾選與使用端改變皆同步(${label})`, async function() {
            let ctx = await openPage({ initRows: getRowsLiq(), initHost: hostOf(attrs, { methods: ['sptSeed'] }) })
            try {
                let { page } = ctx
                let methods = () => page.evaluate(() => window.__vm.methods.slice())
                await waitSelected(page, ofM('sptSeed'), '初始')

                //act: 真滑鼠勾選, 父層取得同一內容, 只分析一次
                await checkboxLocator(page, 'sptTY').click()
                await waitSelected(page, ofM('sptTY'), '勾選 sptTY')
                await redraw(page, 1)
                assert.deepStrictEqual(await methods(), ['sptSeed', 'sptTY'])
                assert.strictEqual((await compState(page)).nAna, 2, '勾選一次只分析一次')

                //使用端就地增加一種方法
                await change(page, () => window.__vm.methods.push('sptJRA2017'))
                await waitSelected(page, [...ofM('sptSeed'), ...ofM('sptTY'), ...ofM('sptJRA2017')], '就地增加')
                assert.strictEqual((await compState(page)).nAna, 3, '就地增加只分析一次')
                assert.strictEqual((await checkboxStates(page)).sptJRA2017, true)

                //使用端整個換新
                await change(page, () => {
                    window.__vm.methods = ['sptHBF2017']
                })
                await waitSelected(page, ofM('sptHBF2017'), '整個換新')
                await waitAbsent(page, [...ofM('sptSeed'), ...ofM('sptTY'), ...ofM('sptJRA2017')], '整個換新')
                assert.strictEqual((await compState(page)).nAna, 4, '整個換新只分析一次')

                //act: 再以真滑鼠勾選, 確認換新後仍可由使用者改變
                await checkboxLocator(page, 'sptTY').click()
                await waitSelected(page, [...ofM('sptHBF2017'), ...ofM('sptTY')], '換新後勾選')
                assert.deepStrictEqual(await methods(), ['sptHBF2017', 'sptTY'])
                assert.deepStrictEqual((await compState(page)).errs, [])
            }
            finally {
                await ctx.close()
            }
        })
    }


    //E2E-027 R09: 輸入列之自有欄名與原型成員同名(constructor、toString)者保留原名, 空字串欄名可由對照表指定; 表格欄位、表頭、插槽資料與圖皆同
    it('R09 欄名為constructor、toString或空字串者依原名或對照表成欄', async function() {
        let rows = getRowsLiq()
        rows.forEach((r, i) => {
            Object.assign(r, { 'constructor': 70 + i, 'toString': 80 + i, '': 90 + i })
        })
        let ctx = await openPage({ initHost: hostOf(':kp-trans-row-key="kpTrans" :keys-order="[\'constructor\', \'toString\', \'extra\']" :key-param-selects="[{ keyFull: \'constructor\' }, { keyFull: \'toString\' }, { keyFull: \'extra\' }]"', { kpTrans: { ...KP_TRANS_ROW_KEY, '': 'extra' } }) })
        try {
            let { page } = ctx
            await page.evaluate((s) => {
                window.__vm.rows = JSON.parse(s)
            }, JSON.stringify(rows))
            let ks = ['constructor', 'toString', 'extra']
            await pollUntil('3欄皆出圖', async () => {
                let names = await plotNames(page)
                return ks.every((k) => names.includes(k))
            }, { timeout: 20000, interval: 150 })
            assert.deepStrictEqual((await plotOrder(page)).slice(0, 3), ks)
            let r = JSON.parse(await page.evaluate((ks) => {
                let c = window.__vm.$children[0]
                return JSON.stringify({ keys: c.optTable.keys, vals: ks.map((k) => (Object.hasOwn(c.rowsResult[1], k) ? c.rowsResult[1][k] : null)) })
            }, ks))
            assert.deepStrictEqual(ks.map((k) => r.keys.filter((v) => v === k).length), [1, 1, 1], '各成一欄')
            assert.deepStrictEqual(r.keys.filter((k) => /function/.test(k) || k === ''), [], '不得有其他鍵')
            assert.deepStrictEqual(r.vals, [71, 81, 91], '分析結果列之值')
            await waitGridIdle(page, { minCells: 1, timeout: 30000 })
            //ag-grid 對與原型成員同名之欄位, 其欄識別碼(col-id)加註序號, 欄位與值不受影響
            for (let [i, id] of ['constructor_1', 'toString_1', 'extra'].entries()) {
                await scrollToCol(page, id)
                assert.strictEqual((await headerCell(page, id).innerText()).trim(), ks[i], '表頭為原名')
                assert.strictEqual((await cellsByCol(page))[id][1].trim(), String(71 + 10 * i), '儲存格')
            }
            assert.deepStrictEqual((await compState(page)).errs, [])
        }
        finally {
            await ctx.close()
        }
    })


    //E2E-028 R12: 儲存格之值照原字元顯示, 不解析其中之標籤與實體字樣; 表頭只有上下標標籤與單位生效
    it('R12 儲存格之值照原字元顯示', async function() {
        let rows = getRowsLiq()
        let vals = ['<b>a</b>', 'a &amp; b', 'x<sub>1</sub>', '1 < 2 & 3 > 2']
        vals.forEach((v, i) => {
            rows[i].sampleId = v
        })
        let ctx = await openPage({ rows, initProps: { kpHead: { sampleId: '<b>S</b> &amp; m<sub>1</sub>(kN/m3)' } } })
        try {
            let { page } = ctx
            await scrollToCol(page, 'sampleId')
            assert.deepStrictEqual((await cellsByCol(page)).sampleId.slice(0, vals.length), vals)
            let h = headerCell(page, 'sampleId')
            assert.strictEqual((await h.innerText()).replace(/\s+/g, ' ').trim(), '<b>S</b> &amp; m1(kN/m3)', '表頭可見文字')
            assert.deepStrictEqual([await h.locator('b').count(), await h.locator('sub').count(), await h.locator('sup').count()], [0, 1, 1], '表頭只有上下標標籤生效')
            assert.strictEqual(await page.locator('.ag-center-cols-container b, .ag-center-cols-container sub').count(), 0, '儲存格不得有由資料值產生之標籤')
            assert.deepStrictEqual((await compState(page)).errs, [])
        }
        finally {
            await ctx.close()
        }
    })

})
