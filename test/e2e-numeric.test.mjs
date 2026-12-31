//各繪圖元件之真瀏覽器渲染與數值判定: 對應 sgud/rule/rulebook.md R07(有效數字; 缺深度之列不畫點; 無效分級值不落級)、R12(資料值以文字顯示)、R17(下載圖片)
//待測物為現況 src/ 建置之 UMD(before 建到 test/_tmp/components/, after 刪除), 以宿主頁 test/pages/components.html 掛載任一元件
import fs from 'fs'
import assert from 'assert'
import { PNG } from 'pngjs'
import getSts from '../src/js/getSts.mjs'
import { getRowsLiq } from './fixtures/rowsLiq.mjs'
import { buildUmd, prepareBrowser, useTmpDir, openCompPage, chartsData } from './tools/e2e-setup.mjs'
import { waitUntilExist, pollUntil, LAUNCH_HOOK_TIMEOUT_MS } from './tools/e2eLib.mjs'


//rowsDepth, 中間列缺深度(depth為'-'), 三列層位與參數皆完整
const rowsDepth = () => [
    { 'depthStart': 0, 'depthEnd': 2, 'depth': 1, 'N60': 10, 'a-PL': 3, 'description': 'Fill', 'legendCode': '106' },
    { 'depthStart': 2, 'depthEnd': 4, 'depth': '-', 'N60': 20, 'a-PL': 4, 'description': 'Clay', 'legendCode': '106' },
    { 'depthStart': 4, 'depthEnd': 6, 'depth': 5, 'N60': 30, 'a-PL': 7, 'description': 'Sand', 'legendCode': '227' },
]


//arrowText, 分級表內有箭頭之列之說明文字(無箭頭回null)
function arrowText(page) {
    return page.evaluate(() => {
        let rows = Array.from(document.querySelectorAll('table tbody tr'))
        let hit = rows.filter((tr) => tr.querySelector('td:first-child svg'))
        return hit.length === 0 ? null : hit.map((tr) => tr.lastElementChild.textContent.trim()).join(',')
    })
}


//layoutSig, 版面簽章: 各圖之寬高、深度軸與資料點, 及圖表外各元素之樣式、文字與 svg 尺寸(不含亂數 id)
function layoutSig(page) {
    return page.evaluate(() => {
        let charts = []
        let walk = (vm) => {
            let c = vm.chart
            if (c && c.series && c.xAxis) {
                charts.push([c.chartWidth, c.chartHeight, c.xAxis[0].min, c.xAxis[0].max, c.series.map((s) => (s.points || []).map((p) => [p.x, p.y]))])
            }
            vm.$children.forEach(walk)
        }
        walk(window.__vm)
        let dom = Array.from(document.querySelectorAll('#app *'))
            .filter((e) => !e.closest('.highcharts-container'))
            .map((e) => [e.tagName, e.getAttribute('style'), e.children.length === 0 ? e.textContent.trim() : '', e.getAttribute('width'), e.getAttribute('height'), e.getAttribute('d')])
        return JSON.stringify([charts, dom])
    })
}


//rowsValid, 三列深度與層位皆有效
const rowsValid = () => rowsDepth().map((r, k) => ({ ...r, depth: 2 * k + 1 }))


describe('e2e-numeric', function() {
    this.timeout(180000)

    let tmp = useTmpDir('components')

    before(async function() {
        this.timeout(LAUNCH_HOOK_TIMEOUT_MS)
        await prepareBrowser()
        await buildUmd(tmp.dir)
    })

    after(function() {
        tmp.clean()
    })


    //mount, 掛載元件, 等一個偵測條件成立後交給 fn 斷言; 頁面不得有錯誤或外連
    async function mount(tagName, props, ready, fn, opt) {
        let ctx = await openCompPage(tmp.dir, tagName, props, opt)
        try {
            await waitUntilExist(ctx.page, `${tagName} 已渲染`, ready, { timeout: 60000 })
            await fn(ctx)
            assert.deepStrictEqual(ctx.pageErrors, [], '頁面不得有例外')
            assert.deepStrictEqual(await ctx.page.evaluate(() => window.__errs), [], 'Vue 不得有錯誤')
            assert.deepStrictEqual(ctx.net, [], '頁面不得連網')
        }
        finally {
            await ctx.close()
        }
    }

    const hasChart = () => !!document.querySelector('.highcharts-container .highcharts-series-group')

    const hasDiv = () => !!document.querySelector('#app div')


    //sigOf, 掛載後等版面連續兩次相同, 回傳版面簽章
    async function sigOf(tagName, props, ready) {
        let prev = null
        await mount(tagName, props, ready, async ({ page }) => {
            await pollUntil('版面穩定', async () => {
                let cur = await layoutSig(page)
                let same = cur === prev
                prev = cur
                return same
            }, { timeout: 20000, interval: 300 })
        })
        return prev
    }


    //sameLayout, 各組 props 之版面須與第一組相同
    async function sameLayout(tagName, ready, list) {
        let base = await sigOf(tagName, list[0][1], ready)
        for (let [label, props] of list.slice(1)) {
            assert.ok(await sigOf(tagName, props, ready) === base, `${label} 應與 ${list[0][0]} 同版面`)
        }
    }


    //otherLayouts, 各組 props 之版面須與第一組不同(有效值確被採用, 而非兩者皆被忽略)
    async function otherLayouts(tagName, ready, list) {
        let base = await sigOf(tagName, list[0][1], ready)
        for (let [label, props] of list.slice(1)) {
            assert.ok(await sigOf(tagName, props, ready) !== base, `${label} 應與 ${list[0][0]} 版面不同`)
        }
    }


    //rowsSoil, 土層起訖深度含非有效值: 有效起深最小2、有效訖深最大8
    const rowsSoil = () => [
        { depthStart: 2, depthEnd: 6, description: 'Fill', legendCode: '106' },
        { depthStart: '0x10', depthEnd: 8, description: 'Sand', legendCode: '227' },
        { depthStart: 8, depthEnd: 'NP', description: 'Clay', legendCode: '106' },
    ]


    //E2E-101 R07、R15: WPlot2d chart.width/height 未給、為0、負數或非有效數字('0x10')時同結果(寬400、高取組件height), 圖與外框同尺寸, 有效字串照用
    it('WPlot2d 寬高非有效數字沿用未給之結果, 圖與外框同尺寸', async function() {
        //boxAndChart, 外框之樣式寬高與圖表實際寬高
        const boxAndChart = async (chart, props = {}) => {
            let r = null
            await mount('w-plot-2d', { options: { chart: { type: 'column', ...chart }, series: [{ data: [1, 3, 2] }] }, height: 320, ...props }, hasChart, async ({ page }) => {
                let box = await page.evaluate(() => [window.__vm.$children[0].$el.style.width, window.__vm.$children[0].$el.style.height])
                let type = await page.evaluate(() => {
                    let find = (vm) => (vm.chart && vm.chart.series ? vm.chart : vm.$children.map(find).find(Boolean))
                    return find(window.__vm).series[0].type
                })
                let [c] = await chartsData(page)
                r = { box, chart: [c.w, c.h], points: c.series[0].points, type }
            })
            return r
        }
        let notGiven = await boxAndChart({})
        assert.deepStrictEqual(notGiven.box, ['400px', '320px'])
        assert.deepStrictEqual(notGiven.chart, [400, 320], '圖與外框同尺寸')
        assert.strictEqual(notGiven.type, 'column')
        assert.deepStrictEqual(await boxAndChart({ width: '0x10', height: 'Infinity' }), notGiven, '無效者與未給同結果')
        assert.deepStrictEqual(await boxAndChart({ width: 0, height: -5 }), notGiven, '0與負數視同未給')
        assert.deepStrictEqual(await boxAndChart({ width: '0x10' }), notGiven, '只有寬無效亦同未給')
        assert.deepStrictEqual(await boxAndChart({ width: '320', height: ' 260 ' }), { ...notGiven, box: ['320px', '260px'], chart: [320, 260] }, '有效字串照用')
        assert.deepStrictEqual(await boxAndChart({}, { height: null }), { ...notGiven, box: ['400px', '400px'], chart: [400, 400] }, 'height屬性非有效數字時取400')
    })


    //E2E-102 R07: WSoilColumn 深度軸範圍只取有效之起訖深度
    it('WSoilColumn 深度軸範圍不取非有效數字', async function() {
        let items = [
            { depthStart: '0', depthEnd: '5', description: 'Fill', legendCode: '106' },
            { depthStart: '5', depthEnd: '10', description: 'Sand', legendCode: '227' },
        ]
        await mount('w-soil-column', { items, depthMax: '0x10' }, () => !!document.querySelector('#app div'), async ({ page }) => {
            let ticks = await page.evaluate(() => Array.from(document.querySelectorAll('#app div')).filter((e) => e.children.length === 0).map((e) => e.textContent.trim()).filter((t) => t !== ''))
            assert.ok(ticks.includes('10.0'), `刻度含最深之 10: ${ticks}`)
            assert.ok(!ticks.includes('16.0'), `刻度不含 16: ${ticks}`)
        })
    })


    //E2E-116 R07: 起訖深度無效之土層不畫; mergeSameLayers 不得把有效土層併入無效之層界而一起消失
    it('WSoilColumn 層界無效之土層不畫, 合併同層時不影響相鄰之有效土層', async function() {
        const layer = (depthStart, depthEnd, legendCode) => ({ depthStart, depthEnd, description: `L${legendCode}`, legendCode })
        //繪圖高400對深度0~8, 每單位深度50px; 土層區塊為有背景圖之元素
        const blocksOf = async (items, mergeSameLayers) => {
            let r = null
            await mount('w-soil-column', { items, mergeSameLayers, depthMin: 0, depthMax: 8, height: 400, paddingStyle: { top: 0, right: 0, bottom: 0, left: 60 } }, hasDiv, async ({ page }) => {
                r = await page.evaluate(() => {
                    let top = document.querySelector('#app').getBoundingClientRect().top
                    return Array.from(document.querySelectorAll('#app div'))
                        .filter((e) => e.style.backgroundImage.includes('data:image'))
                        .map((e) => e.getBoundingClientRect())
                        .map((b) => [Math.round((b.top - top) / 50), Math.round((b.bottom - top) / 50)])
                })
            })
            return r
        }
        let top = layer(0, 2, '106')
        let bottom = layer(6, 8, '105')
        //[說明, 各層, 不合併時畫出之區塊, 合併時畫出之區塊]
        let cases = [
            ['皆有效', [top, layer(2, 4, '227'), layer('4', '6', '227'), bottom], [[0, 2], [2, 4], [4, 6], [6, 8]], [[0, 2], [2, 6], [6, 8]]],
            ['前層起深無效', [top, layer('NP', 4, '227'), layer(4, 6, '227'), bottom], [[0, 2], [4, 6], [6, 8]], [[0, 2], [4, 6], [6, 8]]],
            ['後層訖深無效', [top, layer(2, 4, '227'), layer(4, '0x10', '227'), bottom], [[0, 2], [2, 4], [6, 8]], [[0, 2], [2, 4], [6, 8]]],
            //無效層界在兩層相接之內側: 併入會使有效土層延伸到無效層之範圍
            ['首層訖深無效', [layer(0, 'NP', '227'), layer(2, 4, '227')], [[2, 4]], [[2, 4]]],
            ['末層起深無效', [layer(4, 6, '227'), layer('NP', 8, '227')], [[4, 6]], [[4, 6]]],
            ['中間整層無效', [layer(0, 2, '227'), layer('NP', 'NP', '227'), layer(4, 6, '227')], [[0, 2], [4, 6]], [[0, 2], [4, 6]]],
            ['中間兩層內側無效', [layer(0, 2, '227'), layer('NP', 3, '227'), layer(3, 'NP', '227'), layer(6, 8, '227')], [[0, 2], [6, 8]], [[0, 2], [6, 8]]],
        ]
        let real = []
        for (let [label, items] of cases) real.push([label, await blocksOf(items, false), await blocksOf(items, true)])
        assert.deepStrictEqual(real, cases.map(([label, , plain, merged]) => [label, plain, merged])) //一次比對, 失敗時各案皆列出
    })


    //E2E-103 R07: WSoilColumnWithAnchors 指標深度非有效數字者視為地表指標, 有效字串依深度定位
    it('WSoilColumnWithAnchors 指標深度判定', async function() {
        let items = [{ depthStart: 0, depthEnd: 20, description: 'Clay', legendCode: '106' }]
        let markers = [
            { key: 'a', depth: '0x10', text: 'HEX', subText: '' },
            { key: 'b', depth: '-', text: 'DASH', subText: '' },
            { key: 'c', depth: '6', text: 'SIX', subText: '' },
        ]
        await mount('w-soil-column-with-anchors', { items, markers }, () => !!document.querySelector('.wscaMk'), async ({ page }) => {
            let r = await page.evaluate(() => ({
                surf: Array.from(document.querySelectorAll('.wscaSurf .wscaMk1')).map((e) => e.textContent),
                deep: Array.from(document.querySelectorAll('.wsca > .wscaMk.tipLeft .wscaMk1')).map((e) => e.textContent),
            }))
            assert.deepStrictEqual(r, { surf: ['HEX', 'DASH'], deep: ['SIX'] })
        })
    })


    //E2E-104 R07: WSptLiqPlotDepth 依st之寬高與深度範圍繪圖, 非有效數字者視為未給
    it('WSptLiqPlotDepth 寬高與深度範圍判定', async function() {
        let st = { key: 'N60', valueTitle: 'N60', depthTitle: 'Depth(m)', depthMin: '0', depthMax: '0x10', width: '320', height: 'NP', plotType: 'line+marker', item: { name: 'N60', data: [[1, 10], [5, 30]] } }
        await mount('w-spt-liq-plot-depth', { st }, hasChart, async ({ page }) => {
            let [c] = await chartsData(page)
            assert.strictEqual(c.w, 320, '寬320(有效字串)')
            assert.strictEqual(c.h, 400, '高取預設(height為NP)')
            assert.strictEqual(c.xMin, 0)
            assert.ok(c.xMax < 16, `depthMax非有效數字時不取16: ${c.xMax}`)
            assert.deepStrictEqual(c.series[0].points, [[1, 10], [5, 30]])
            let ws = await page.evaluate(() => Array.from(document.querySelectorAll('#app div')).filter((e) => e.style.overflowX === 'auto' && e.style.maxWidth).map((e) => [e.style.width, e.style.maxWidth]))
            assert.deepStrictEqual(ws, [['320px', '320px'], ['320px', '320px']], '上下插槽外框與圖同寬')
        })
    })


    //E2E-105 R07(GV1): 缺深度之列不在深度0出現點; 地下水位非有效數字顯示0m
    it('WSptLiqPlotDepths 缺深度之列不畫點', async function() {
        let sts = getSts(rowsDepth(), {}, 'Depth(m)', 240, '0x10')
        await mount('w-spt-liq-plot-depths', { sts }, hasChart, async ({ page }) => {
            let charts = await chartsData(page)
            for (let key of ['N60', 'a-PL']) {
                let s = charts.flatMap((c) => c.series).find((s) => s.name === key)
                assert.deepStrictEqual(s.points.map((p) => p[0]), [1, 5], `${key} 只畫深度有效之兩點, 無深度0之點`)
            }
            let text = await page.evaluate(() => document.querySelector('#app').innerText)
            assert.match(text, /(^|\s)0m(\s|$)/, '水位非有效數字顯示0m')
            assert.doesNotMatch(text, /0x10/)
        })
    })


    //E2E-106 R07(GV2): 字串分級門檻落在正確之級; 最後一列深度或值無效者不取
    it('WSptLiqPlotDepthsWithGrades 字串門檻落級', async function() {
        let kpGrade = { '-PL': { title: 'PL', valueDig: 2, n: 2, tv0: '0', tv1: '5', tv2: '15', c0: 'green', c1: 'yellow', c2: 'red', l0: '(A)', l1: '(B)', l2: '(C)' } }
        let rows = [
            { 'depthStart': 0, 'depthEnd': 2, 'depth': 1, 'a-PL': 7 },
            { 'depthStart': 2, 'depthEnd': 4, 'depth': '', 'a-PL': 30 },
        ]
        let sts = getSts(rows, {}, 'Depth(m)', 240, 1)
        await mount('w-spt-liq-plot-depths-with-grades', { sts, optionsPic: { kpGrade } }, () => !!document.querySelector('table tbody tr'), async ({ page }) => {
            assert.strictEqual(await arrowText(page), '(B)', 'PL=7落在5~15之級')
            let text = await page.evaluate(() => document.querySelector('#app').innerText)
            assert.match(text, /PL = 7\.00/, '取深度有效之最後一列之值')
            assert.match(text, /5\s*~\s*15/, '門檻照原輸入值顯示')
        })
        //直接給圖資料(末列深度為null)且分級未給valueDig: 仍取深度有效之列, 值照原樣顯示
        let { valueDig, ...noDig } = kpGrade['-PL']
        let st = { key: 'a-PL', valueTitle: 'PL', depthTitle: 'Depth(m)', depthMin: 0, depthMax: 4, plotType: 'line+marker', item: { name: 'a-PL', data: [[1, 7.456], [null, 30]] } }
        await mount('w-spt-liq-plot-depths-with-grades', { sts: [st], optionsPic: { kpGrade: { '-PL': noDig } } }, () => !!document.querySelector('table tbody tr'), async ({ page }) => {
            assert.strictEqual(await arrowText(page), '(B)', `末列深度無效不取其值(valueDig=${valueDig}未給)`)
            let text = await page.evaluate(() => document.querySelector('#app').innerText)
            assert.match(text, /PL = 7\.456(\s|$)/, '未給位數時照原值顯示')
        })
    })


    //E2E-107 R07: 分級取用之值無效時不落入任何級
    it('WSptLiqPlotDepthsWithGrades 值無效不落級', async function() {
        let kpGrade = { '-PL': { title: 'PL', valueDig: 2, n: 1, tv0: 0, tv1: 5, c0: 'green', c1: 'red', l0: '(A)', l1: '(B)' } }
        let sts = [{ key: 'a-PL', valueTitle: 'PL', depthTitle: 'Depth(m)', depthMin: 0, depthMax: 4, plotType: 'line+marker', item: { name: 'a-PL', data: [[1, 3], [3, null]] } }]
        await mount('w-spt-liq-plot-depths-with-grades', { sts, optionsPic: { kpGrade } }, () => !!document.querySelector('table tbody tr'), async ({ page }) => {
            assert.strictEqual(await arrowText(page), null, '無箭頭')
            let text = await page.evaluate(() => document.querySelector('#app').innerText)
            assert.match(text, /PL =\s*(\n|$)/, '標題之值為空')
        })
    })


    //E2E-117 R07: 值有效而低於全部門檻時不屬任何級, 不得指到最低級; 最低級含 0, 使「不屬任何級」被當成 0 之缺陷得以轉紅
    it('WSptLiqPlotDepthsWithGrades 值低於全部門檻時無箭頭', async function() {
        let kpGrade = { '-PL': { title: 'PL', valueDig: 2, n: 1, tv0: 0, tv1: 5, c0: 'green', c1: 'red', l0: '(A)', l1: '(B)' } }
        const arrowOf = async (v) => {
            let r = null
            let sts = [{ key: 'a-PL', valueTitle: 'PL', depthTitle: 'Depth(m)', depthMin: 0, depthMax: 4, plotType: 'line+marker', item: { name: 'a-PL', data: [[1, v]] } }]
            await mount('w-spt-liq-plot-depths-with-grades', { sts, optionsPic: { kpGrade } }, () => !!document.querySelector('table tbody tr'), async ({ page }) => {
                assert.match(await page.evaluate(() => document.querySelector('#app').innerText), new RegExp(`PL = ${v}\\.00`), '標題照顯示其值')
                r = await arrowText(page)
            })
            return r
        }
        assert.strictEqual(await arrowOf(3), '(A)')
        assert.strictEqual(await arrowOf(0), '(A)')
        assert.strictEqual(await arrowOf(-1), null)
        assert.strictEqual(await arrowOf(-20), null)
    })


    //E2E-118 R07: 全部列皆無有效層界時, getSts 之 depthMin、depthMax 為 null, 圖與未給者相同(深度軸由資料自動決定)
    it('WSptLiqPlotDepths 無有效層界時深度軸同未給', async function() {
        let sts = getSts(rowsValid().map((r) => ({ ...r, 'depthStart': 'NP', 'depthEnd': '', 'a-FS': 1.5 })), {}, 'Depth(m)', 240, 1)
        assert.deepStrictEqual(sts.map((s) => [s.key, s.depthMin, s.depthMax]), [['Geolayer', undefined, undefined], ['N60', null, null], ['a-PL', null, null], ['legendCode', null, null], ['a-FS', null, null], ['All-cmpFS', null, null]])
        await mount('w-spt-liq-plot-depths', { sts }, hasChart, async ({ page }) => {
            let charts = await chartsData(page)
            assert.strictEqual(charts.length, 5)
            for (let c of charts) {
                assert.ok(c.xMin >= -5 && c.xMin <= 1 && c.xMax >= 5 && c.xMax <= 10, `深度軸 ${c.xMin}~${c.xMax} 須由資料(深度1~5)自動決定`)
                assert.deepStrictEqual(c.series[0].points.map((p) => p[0]), [1, 3, 5])
            }
        })
        await sameLayout('w-spt-liq-plot-depths', hasChart, [
            ['getSts之輸出', { sts }],
            ['未給', { sts: sts.map(({ depthMin, depthMax, ...s }) => s) }],
        ])
    })


    //E2E-108 R07(GV4): AndTools 之 st.width/height 為NaN時用工具區之寬高, 有效字串照用
    it('WSptLiqPlotDepthsWithGradesAndTools 圖寬高判定', async function() {
        let sts = getSts(rowsDepth(), {}, 'Depth(m)', 240, 1).map((s) => {
            if (s.key === 'N60') {
                return { ...s, width: NaN, height: Infinity }
            }
            if (s.key === 'a-PL') {
                return { ...s, width: '300', height: '420' }
            }
            return s
        })
        await mount('w-spt-liq-plot-depths-with-grades-and-tools', { sts, keyStsSelects: ['N60', 'a-PL'] }, hasChart, async ({ page }) => {
            await pollUntil('兩圖', async () => (await chartsData(page)).length === 2, { timeout: 20000, interval: 150 })
            let charts = await chartsData(page)
            let sizeOf = (key) => {
                let c = charts.find((c) => c.series.some((s) => s.name === key))
                return [c.w, c.h]
            }
            assert.deepStrictEqual(sizeOf('N60'), [260, 550], 'NaN與Infinity用工具區之260x550')
            assert.deepStrictEqual(sizeOf('a-PL'), [231, 420], '有效字串照用(非首圖寬扣深度軸預留之69px)')
        })
    })


    //E2E-109 R07: WSoilColumn 深度軸: 無效與未給同結果, 未給等同資料極值(無資料為0與12), 數字字串同number
    it('WSoilColumn 深度軸無效、未給與字串同結果', async function() {
        let items = [
            { depthStart: 0, depthEnd: 5, description: 'Fill', legendCode: '106' },
            { depthStart: 5, depthEnd: 10, description: 'Sand', legendCode: '227' },
        ]
        let itemsStr = items.map((v) => ({ ...v, depthStart: `${v.depthStart}`, depthEnd: ` ${v.depthEnd} ` }))
        await sameLayout('w-soil-column', hasDiv, [
            ['未給', { items }],
            ['無效', { items, depthMin: 'NP', depthMax: '0x10' }],
            ['極值', { items, depthMin: 0, depthMax: 10 }],
        ])
        await sameLayout('w-soil-column', hasDiv, [
            ['number', { items, depthMin: 1, depthMax: 12 }],
            ['字串', { items: itemsStr, depthMin: '1', depthMax: ' 12 ' }],
        ])
        await sameLayout('w-soil-column', hasDiv, [
            ['無資料未給', { items: [] }],
            ['0與12', { items: [], depthMin: 0, depthMax: 12 }],
        ])
        await sameLayout('w-soil-column', hasDiv, [
            ['層深度含無效值', { items: rowsSoil() }],
            ['有效起訖深度之極值', { items: rowsSoil(), depthMin: 2, depthMax: 8 }],
        ])
        await otherLayouts('w-soil-column', hasDiv, [
            ['未給', { items }],
            ['起始深度1', { items, depthMin: 1 }],
            ['結束深度12', { items, depthMax: 12 }],
        ])
    })


    //E2E-110 R07: WSoilColumnWithAnchors 深度軸與指標深度: 無效與未給同結果, 無土層時由有效指標深度決定範圍
    it('WSoilColumnWithAnchors 深度軸與指標無效、未給與字串同結果', async function() {
        let items = [{ depthStart: 0, depthEnd: 20, description: 'Clay', legendCode: '106' }]
        let mk = (d) => [{ key: 'a', depth: d, text: 'A', subText: '' }, { key: 's', depth: 0, text: 'S', subText: '' }]
        await sameLayout('w-soil-column-with-anchors', hasDiv, [
            ['未給', { items, markers: mk(6) }],
            ['無效', { items, markers: mk(6), depthMin: '-', depthMax: '0x10' }],
            ['極值', { items, markers: mk(6), depthMin: 0, depthMax: 20 }],
        ])
        await sameLayout('w-soil-column-with-anchors', hasDiv, [
            ['number', { items, markers: mk(6), depthMin: 1, depthMax: 25 }],
            ['字串', { items: [{ ...items[0], depthStart: '0', depthEnd: '20' }], markers: mk(' 6 '), depthMin: '1', depthMax: '25' }],
        ])
        await sameLayout('w-soil-column-with-anchors', hasDiv, [
            ['指標深度未給', { items, markers: mk(undefined) }],
            ['指標深度無效', { items, markers: mk('0x10') }],
        ])
        await sameLayout('w-soil-column-with-anchors', hasDiv, [
            ['無土層', { items: [], markers: mk(8) }],
            ['指標最深之1.25倍', { items: [], markers: mk('8'), depthMin: 0, depthMax: 10 }],
        ])
        await sameLayout('w-soil-column-with-anchors', hasDiv, [
            ['無土層無指標', { items: [], markers: [] }],
            ['0與12', { items: [], markers: [], depthMin: 0, depthMax: 12 }],
        ])
        await sameLayout('w-soil-column-with-anchors', hasDiv, [
            ['層深度含無效值', { items: rowsSoil(), markers: mk(6) }],
            ['有效起訖深度之極值', { items: rowsSoil(), markers: mk(6), depthMin: 2, depthMax: 8 }],
        ])
        await otherLayouts('w-soil-column-with-anchors', hasDiv, [
            ['未給', { items, markers: mk(6) }],
            ['起始深度1', { items, markers: mk(6), depthMin: 1 }],
            ['結束深度25', { items, markers: mk(6), depthMax: 25 }],
            ['指標深度12', { items, markers: mk(12) }],
        ])
        let two = [{ key: 'a', depth: '6', text: 'A', subText: '' }, { key: 'b', depth: 12, text: 'B', subText: '' }]
        await sameLayout('w-soil-column-with-anchors', hasDiv, [
            ['淺指標在前', { items, markers: two }],
            ['深指標在前', { items, markers: [two[1], two[0]] }],
        ])
    })


    //E2E-111 R07: WSptLiqPlotDepth 寬高與深度範圍: 無效與未給同結果, 數字字串同number
    it('WSptLiqPlotDepth 寬高與深度範圍無效、未給與字串同結果', async function() {
        let st = { key: 'N60', valueTitle: 'N60', depthTitle: 'Depth(m)', plotType: 'line+marker', item: { name: 'N60', data: [[1, 10], [5, 30]] } }
        await sameLayout('w-spt-liq-plot-depth', hasChart, [
            ['未給', { st }],
            ['無效', { st: { ...st, width: '0x10', height: 'NP', depthMin: '-', depthMax: 'Infinity' } }],
            ['深度範圍為null', { st: { ...st, depthMin: null, depthMax: null } }],
            ['寬400', { st: { ...st, width: 400 } }],
        ])
        await sameLayout('w-spt-liq-plot-depth', hasChart, [
            ['number', { st: { ...st, width: 320, height: 300, depthMin: 0, depthMax: 8 } }],
            ['字串', { st: { ...st, width: '320', height: ' 300 ', depthMin: '0', depthMax: '8' } }],
        ])
        await otherLayouts('w-spt-liq-plot-depth', hasChart, [
            ['未給', { st }],
            ['寬320', { st: { ...st, width: 320 } }],
            ['高300', { st: { ...st, height: 300 } }],
            ['起始深度2', { st: { ...st, depthMin: 2 } }],
            ['結束深度8', { st: { ...st, depthMax: 8 } }],
        ])
    })


    //E2E-112 R07: WSptLiqPlotDepths 土柱寬高、水位、區塊高與間距: 無效與未給同結果, 未給等同預設值, 數字字串同number
    it('WSptLiqPlotDepths 水位、寬高與間距無效、未給與字串同結果', async function() {
        let [gl, ...others] = getSts(rowsValid(), {}, 'Depth(m)', 240, 1)
        let { width, waterLevel, height, ...glBare } = gl
        let props = (stGl, optionsPic = {}) => ({ sts: [{ ...glBare, ...stGl }, ...others], optionsPic })
        await sameLayout('w-spt-liq-plot-depths', hasChart, [
            ['未給', props({})],
            ['無效', props({ width: '0x10', height: 'NaN', waterLevel: 'Infinity' }, { zoneTopHeight: 'x', zoneBottomHeight: '0x10', spaceGeolayer: '', spacePlot: '-' })],
            ['預設值', props({ waterLevel: 0 }, { zoneTopHeight: 0, zoneBottomHeight: 0, spaceGeolayer: 10, spacePlot: 0 })],
        ])
        await sameLayout('w-spt-liq-plot-depths', hasChart, [
            ['number', props({ width: 150, height: 300, waterLevel: 2 }, { zoneTopHeight: 30, zoneBottomHeight: 20, spaceGeolayer: 14, spacePlot: 3 })],
            ['字串', props({ width: '150', height: ' 300 ', waterLevel: '2' }, { zoneTopHeight: '30', zoneBottomHeight: '20', spaceGeolayer: '14', spacePlot: '3' })],
        ])
        await otherLayouts('w-spt-liq-plot-depths', hasChart, [
            ['未給', props({})],
            ['土柱寬150', props({ width: 150 })],
            ['土柱高300', props({ height: 300 })],
            ['水位2', props({ waterLevel: 2 })],
            ['上區30', props({}, { zoneTopHeight: 30 })],
            ['下區20', props({}, { zoneBottomHeight: 20 })],
            ['土柱間距14', props({}, { spaceGeolayer: 14 })],
            ['圖間距3', props({}, { spacePlot: 3 })],
        ])
        //各參數圖區塊之寬須依圖寬(st.width=320, 非首圖扣深度軸69px為251)而非預設400
        let narrow = [{ ...glBare }, ...others.map((s) => ({ ...s, width: 320 }))]
        await mount('w-spt-liq-plot-depths', { sts: narrow }, hasChart, async ({ page }) => {
            let ws = await page.evaluate(() => Array.from(document.querySelectorAll('#app div')).filter((e) => e.style.overflow === 'auto' && e.style.height).map((e) => e.style.width))
            assert.ok(ws.includes('251px') && !ws.includes('400px'), `區塊寬依圖寬: ${ws}`)
        })
    })


    //E2E-115 R07: WSptLiqPlotDepths 之區塊 slot 取得之寬高與土柱欄寬依 stGl 與 optionsPic 之有效值; 未給圖寬時各區塊寬400
    it('WSptLiqPlotDepths 土柱區塊slot與尺寸', async function() {
        let [gl, ...others] = getSts(rowsValid(), {}, 'Depth(m)', 240, 1)
        let { width, height, ...glBare } = gl
        let props = { sts: [{ ...gl, width: '150', height: '300' }, ...others], optionsPic: { zoneTopHeight: '30', zoneBottomHeight: '20' } }
        let slots = ['zone-top-geolayer', 'zone-bottom-geolayer']
        await mount('w-spt-liq-plot-depths', props, hasChart, async ({ page }) => {
            let r = await page.evaluate(() => {
                let list = Array.from(document.querySelectorAll('[data-slot]'))
                return {
                    texts: list.map((e) => e.textContent),
                    wraps: list.map((e) => [e.parentElement.style.width, e.parentElement.style.height]),
                    colW: list[0].parentElement.parentElement.offsetWidth,
                }
            })
            assert.deepStrictEqual(r.texts, ['150x30', '150x20'], 'slot取得有效之寬高')
            assert.deepStrictEqual(r.wraps, [['150px', '30px'], ['150px', '20px']])
            assert.strictEqual(r.colW, 160, `土柱欄寬=土柱寬150+間距10(glBare=${Object.keys(glBare).length}鍵, ${width}x${height})`)
        }, { slots })
        await mount('w-spt-liq-plot-depths', { sts: [gl, ...others] }, hasChart, async ({ page }) => {
            let ws = await page.evaluate(() => Array.from(document.querySelectorAll('#app div')).filter((e) => e.style.overflow === 'auto' && e.style.height).map((e) => e.style.width))
            assert.ok(ws.includes('400px'), `未給圖寬時區塊寬400: ${ws}`)
        })
    })


    //E2E-113 R07: WSptLiqPlotDepthsWithGrades 上下區塊高: 無效與未給同結果(分級顯示時上區115), 數字字串同number
    it('WSptLiqPlotDepthsWithGrades 區塊高無效、未給與字串同結果', async function() {
        let sts = getSts(rowsValid(), {}, 'Depth(m)', 240, 1)
        let ready = () => !!document.querySelector('table tbody tr')
        await sameLayout('w-spt-liq-plot-depths-with-grades', ready, [
            ['未給', { sts }],
            ['無效', { sts, optionsPic: { zoneTopHeight: 'x', zoneBottomHeight: '0x10' } }],
            ['預設值', { sts, optionsPic: { zoneTopHeight: 115, zoneBottomHeight: 0 } }],
        ])
        await sameLayout('w-spt-liq-plot-depths-with-grades', ready, [
            ['number', { sts, optionsPic: { zoneTopHeight: 130, zoneBottomHeight: 20 } }],
            ['字串', { sts, optionsPic: { zoneTopHeight: '130', zoneBottomHeight: ' 20 ' } }],
        ])
        await sameLayout('w-spt-liq-plot-depths-with-grades', hasChart, [
            ['不分級未給', { sts, withGrade: false }],
            ['上區0', { sts, withGrade: false, optionsPic: { zoneTopHeight: 0 } }],
        ])
        await otherLayouts('w-spt-liq-plot-depths-with-grades', ready, [
            ['未給', { sts }],
            ['上區130', { sts, optionsPic: { zoneTopHeight: 130 } }],
            ['下區20', { sts, optionsPic: { zoneBottomHeight: 20 } }],
        ])
    })


    //E2E-114 R07: WSptLiqAnalysis 顯示之水位依 waterLevel、waterLevelUsual、waterLevelDesign 之有效值覆蓋, 皆無效為0
    it('WSptLiqAnalysis 地下水位只取有效值', async function() {
        let rowsW = (a, b, c) => {
            let rows = getRowsLiq()
            rows[0] = { ...rows[0], waterLevel: a, waterLevelUsual: b, waterLevelDesign: c }
            return rows
        }
        let cases = [
            [rowsW('0x10', 'Infinity', 'NP'), '0m'],
            [rowsW('2.5', 'NP', '-'), '2.5m'],
            [rowsW(1, ' 3 ', '0x10'), '3m'],
            [rowsW(1, 2, '4'), '4m'],
        ]
        for (let [rows, label] of cases) {
            await mount('w-spt-liq-analysis', { rows }, () => !!document.querySelector('.highcharts-container'), async ({ page }) => {
                await pollUntil(`水位顯示${label}`, async () => {
                    let text = await page.evaluate(() => document.querySelector('#app').innerText)
                    return text.split(/\s+/).includes(label)
                }, { timeout: 20000, interval: 200 })
            })
        }
    })


    //E2E-119 R12: 資料值與標題於圖例、軸標題、提示框、勾選項、分級表與土柱說明一律照原字元顯示, 只有標題內之上下標標籤生效
    it('圖例、軸標題、提示框、勾選項、分級表與土柱說明照原字元顯示', async function() {
        let raw = '<b>a</b> &amp; b'
        let st = (key) => ({ key, valueTitle: `${raw} m<sup>2</sup>`, depthTitle: `D ${raw}`, depthMin: 0, depthMax: 6, width: 400, height: 400, plotType: 'line+marker', item: { name: `${raw} C<sub>1</sub>`, data: [[1, 10], [3, 20], [5, 30]] } })
        const noBold = (page) => page.evaluate(() => document.querySelectorAll('#app b').length)
        await mount('w-spt-liq-plot-depth', { st: st('x') }, hasChart, async ({ page }) => {
            let r = await page.evaluate(() => {
                let of = (sel) => Array.from(document.querySelectorAll(sel)).map((e) => [e.textContent.trim(), e.querySelectorAll('sub,sup').length])
                return { legend: of('.highcharts-legend-item > span'), axis: of('span.highcharts-axis-title') }
            })
            assert.deepStrictEqual(r.legend, [[`${raw} C1`, 1]], '圖例')
            assert.deepStrictEqual(r.axis.sort(), [[`${raw} m2`, 1], [`D ${raw}`, 0]].sort(), '軸標題')
            assert.strictEqual(await noBold(page), 0)

            //act: 以真滑鼠移到中間之資料點
            let pt = await page.evaluate(() => {
                let find = (vm) => (vm.chart && vm.chart.series ? vm.chart : vm.$children.map(find).find(Boolean))
                let c = find(window.__vm)
                let b = c.series[0].points[1].graphic.element.getBoundingClientRect()
                return [b.left + b.width / 2, b.top + b.height / 2]
            })
            await page.mouse.move(pt[0] + 3, pt[1] + 3)
            await page.mouse.move(pt[0], pt[1], { steps: 3 })
            await waitUntilExist(page, '提示框', () => Array.from(document.querySelectorAll('.highcharts-tooltip')).some((e) => e.textContent.includes('20')), { timeout: 15000 })
            let tip = await page.evaluate(() => Array.from(document.querySelectorAll('div.highcharts-tooltip, .highcharts-tooltip')).map((e) => e.textContent).find((t) => t.includes('20')))
            assert.ok(tip.includes(`${raw} C1`), `提示框之線名照原字元: ${tip}`)
        })

        //勾選項, 其文字取自參數之對照文字
        let groupParams = [{ title: raw, flts: [{ keyFull: 'x', text: `${raw} C<sub>1</sub>` }] }]
        let kpGrade = { x: { title: raw, valueDig: 1, n: 1, tv0: 0, tv1: 15, c0: 'green', c1: 'red', l0: raw, l1: `${raw}2` } }
        let geo = { key: 'Geolayer', width: 240, item: { data: [{ depthStart: 0, depthEnd: 6, description: raw, legendCode: '106' }] } }
        await mount('w-spt-liq-plot-depths-with-grades-and-tools', { sts: [geo, st('x')], keyStsSelects: ['Geolayer', 'x'], groupParams, optionsPic: { kpGrade } }, () => !!document.querySelector('table tbody tr') && !!document.querySelector('.highcharts-container'), async ({ page }) => {
            let text = await page.evaluate(() => document.querySelector('#app').innerText)
            let n = text.split(raw).length - 1
            assert.strictEqual(n, 9, `群組名、勾選項、分級標題、兩級說明、圖例、兩軸標題與土柱說明各一次照原字元: ${text}`)
            assert.match(await arrowText(page), /^<b>a<\/b> &amp; b2$/, '分級說明')
            assert.strictEqual(await noBold(page), 0)
        })
    })


    //E2E-120 R17: 點下載鈕得到一個PNG檔: 寬高為繪圖區之3倍, 內容非空白; 完成後按鈕文字恢復
    it('下載圖片為繪圖區3倍寬高之PNG且非空白', async function() {
        let sts = getSts(rowsValid(), {}, 'Depth(m)', 240, 1)
        await mount('w-spt-liq-plot-depths-with-grades-and-tools', { sts, keyStsSelects: ['Geolayer', 'N60'] }, hasChart, async ({ page }) => {
            let size = await page.evaluate(() => {
                //圖檔之寬為內容之寬(外框寬隨頁面), 即各元素之右緣最大者
                let find = (vm) => (vm.$refs && vm.$refs.rpl ? vm.$refs.rpl : vm.$children.map(find).find(Boolean))
                let ele = find(window.__vm)
                let b = ele.getBoundingClientRect()
                let rights = Array.from(ele.querySelectorAll('.highcharts-container')).map((e) => e.getBoundingClientRect().right)
                return [Math.max(...rights) - b.left, b.height]
            })
            assert.ok(size[0] > 300 && size[1] > 300, `繪圖區尺寸: ${size}`)

            //act: 真滑鼠點下載鈕
            let btn = page.getByText('Download image', { exact: true })
            let dlP = page.waitForEvent('download', { timeout: 60000 })
            await btn.click()
            let dl = await dlP
            assert.strictEqual(dl.suggestedFilename(), 'plot.png')
            let fp = tmp.file('plot.png')
            await dl.saveAs(fp)
            let buf = fs.readFileSync(fp)
            fs.rmSync(fp, { force: true })

            //PNG檔頭: 簽章8位元組後為IHDR, 寬高各為4位元組大端序整數
            assert.strictEqual(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'PNG簽章')
            assert.strictEqual(buf.subarray(12, 16).toString('latin1'), 'IHDR')
            let wh = [buf.readUInt32BE(16), buf.readUInt32BE(20)]
            assert.ok(Math.abs(wh[0] - size[0] * 3) <= 3 && Math.abs(wh[1] - size[1] * 3) <= 3, `寬高${wh}須為繪圖區${size}之3倍`)

            //非空白: 不透明且非白之像素須分布於左右兩側(土柱與圖)
            let png = PNG.sync.read(buf)
            let ink = [0, 0]
            for (let i = 0; i < png.data.length; i += 4) {
                if (png.data[i + 3] > 0 && png.data[i] + png.data[i + 1] + png.data[i + 2] < 600) {
                    ink[(i / 4) % png.width < 250 * 3 ? 0 : 1]++
                }
            }
            assert.ok(ink[0] > 1000 && ink[1] > 1000, `左(土柱)右(圖)兩側之非白像素數: ${ink}`)
            await pollUntil('按鈕文字恢復', async () => (await btn.count()) === 1, { timeout: 15000, interval: 100 })
        })
    })


})
