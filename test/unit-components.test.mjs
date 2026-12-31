//元件行為之單元測試(不起瀏覽器): 以最小DOM掛載真父元件, 驗父層重繪、就地改動、銷毀後元件算出並傳給子元件之值; 規格為 sgud/rule/rulebook.md R12~R17
import assert from 'assert/strict'
import isEqual from 'lodash-es/isEqual.js'
import getOptReader from 'wsemi/src/getOptReader.mjs'
import loadVue from './tools/loadVue.mjs'
import useMiniDom from './tools/miniDom.mjs'
import { pic } from './tools/picStub.mjs'
import getSoilCodeIcon from '../src/js/getSoilCodeIcon.mjs'
import { getRowsLiq } from './fixtures/rowsLiq.mjs'


const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))


//walk, 走訪元件樹(含子元件)之vnode, 收集符合者
function walk(vn, fun, r = []) {
    if (!vn) {
        return r
    }
    if (fun(vn)) {
        r.push(vn)
    }
    for (let c of vn.children || []) {
        walk(c, fun, r)
    }
    if (vn.componentInstance) {
        walk(vn.componentInstance._vnode, fun, r)
    }
    return r
}


//findStub, 取指定替身元件之vnode; chartOpts, 各圖實際傳給Highcharts元件之設定物件
const findStub = (vm, name) => walk(vm._vnode, (n) => n.componentInstance && n.componentInstance.$options.name === `Stub${name}`)
const chartOpts = (vm) => findStub(vm, 'WHighchartsVue').map((n) => n.data.attrs.options)


//genSt, 一張參數圖之繪圖狀態
const genSt = (key, data = [[1, 2], [3, 4]], ext = {}) => ({ key, valueTitle: key, depthTitle: 'Depth(m)', depthMin: 0, depthMax: 5, item: { name: key, data }, ...ext })
const ST_GEO = { key: 'Geolayer', width: 240, waterLevel: 1, depthTitle: 'Depth(m)', item: { data: [{ depthStart: 0, depthEnd: 5, legendCode: '105', description: 'Fill' }] } }

//NAMES, 易被當成路徑或與物件原型成員同名之欄名
const NAMES = ['a.b', 'N[1]', 'S.G.', 'constructor', 'toString', 'length']


describe('unit-components', function() {

    //Vue, 於最小DOM下另載入者, 不受同一行程內其他測試檔影響
    let Vue = null
    let restore = null

    let vms = []
    let errs = []
    let warnHandler = null
    let errorHandler = null

    //mount, 掛載元件; mountHost, 以自訂render之父元件掛載, 子元件之ref為c
    const mount = (cmp, propsData = {}) => {
        let vm = new (Vue.extend(cmp))({ propsData }).$mount()
        vms.push(vm)
        return vm
    }
    const mountHost = (cmp, data, fun) => mount({
        data: () => data,
        render(h) {
            return h('div', [h(cmp, { ref: 'c', ...fun(this) })])
        },
    })

    let WPlot2d, WSoilColumn, WSoilColumnWithAnchors, WSptLiqAnalysis, WSptLiqPlotDepth, WSptLiqPlotDepths, WSptLiqPlotDepthsWithGrades, WSptLiqPlotDepthsWithGradesAndTools, WGeoVue
    before(async function() {
        ({ Vue, restore } = useMiniDom())
        Vue.config.productionTip = false
        Vue.config.devtools = false
        WPlot2d = await loadVue('WPlot2d', 'dom')
        WSoilColumn = await loadVue('WSoilColumn', 'dom')
        WSoilColumnWithAnchors = await loadVue('WSoilColumnWithAnchors', 'dom')
        WSptLiqAnalysis = await loadVue('WSptLiqAnalysis', 'dom')
        WSptLiqPlotDepth = await loadVue('WSptLiqPlotDepth', 'dom')
        WSptLiqPlotDepths = await loadVue('WSptLiqPlotDepths', 'dom')
        WSptLiqPlotDepthsWithGrades = await loadVue('WSptLiqPlotDepthsWithGrades', 'dom')
        WSptLiqPlotDepthsWithGradesAndTools = await loadVue('WSptLiqPlotDepthsWithGradesAndTools', 'dom')
        WGeoVue = await loadVue('WGeoVue', 'dom')
    })
    after(function() {
        restore()
    })

    //渲染期間之拋錯由Vue攔下而不外拋, 故自行收集並於案末斷言為空; 型別警告為本檔刻意給字串數字等所致, 不列
    beforeEach(function() {
        errs = []
        warnHandler = Vue.config.warnHandler
        errorHandler = Vue.config.errorHandler
        Vue.config.warnHandler = () => {}
        Vue.config.errorHandler = (err) => {
            errs.push(String(err))
        }
    })
    afterEach(function() {
        vms.splice(0).forEach((vm) => vm.$destroy())
        Vue.config.warnHandler = warnHandler
        Vue.config.errorHandler = errorHandler
        assert.deepEqual(errs, [])
    })

    describe('註冊標籤與物件預設', function() {

        it('Vue.use註冊之標籤為各元件名稱之連字號寫法, 數字後不另加連字號', function() {
            let tags = []
            WGeoVue.install({ component: (name) => tags.push(name) })
            assert.deepEqual(tags, [
                'w-plot-2d',
                'w-soil-column',
                'w-soil-column-with-anchors',
                'w-spt-liq-analysis',
                'w-spt-liq-plot-depth',
                'w-spt-liq-plot-depths',
                'w-spt-liq-plot-depths-with-grades',
                'w-spt-liq-plot-depths-with-grades-and-tools',
            ])
        })

        it('型別為物件之屬性未給時為空物件, 各實例不共用', function() {
            let n = 0
            for (let cmp of [WSoilColumn, WSoilColumnWithAnchors, WSptLiqAnalysis, WSptLiqPlotDepth, WSptLiqPlotDepths, WSptLiqPlotDepthsWithGrades, WSptLiqPlotDepthsWithGradesAndTools]) {
                for (let [k, p] of Object.entries(cmp.props)) {
                    if (p.type !== Object || typeof p.default !== 'function') {
                        continue
                    }
                    n++
                    let [a, b] = [p.default(), p.default()]
                    assert.equal(Object.prototype.toString.call(a), '[object Object]', k)
                    assert.ok(a !== b, k)
                }
            }
            assert.equal(n, 17)
        })

    })

    describe('WPlot2d', function() {

        it('options未給或為null者不渲染, 給空物件者渲染', function() {
            assert.equal(chartOpts(mount(WPlot2d)).length, 0)
            assert.deepEqual(mount(WPlot2d).options, {})
            assert.equal(chartOpts(mount(WPlot2d, { options: undefined })).length, 0)
            assert.equal(chartOpts(mount(WPlot2d, { options: null })).length, 0)
            assert.equal(chartOpts(mount(WPlot2d, { options: {} })).length, 1)
        })

        it('只給組件height時, 傳給Highcharts之圖高與外框相同, 不改動傳入之設定', function() {
            let options = { series: [{ data: [1] }] }
            let vm = mount(WPlot2d, { options, height: 300 })
            assert.deepEqual([vm.widthInp, vm.heightInp], [400, 300])
            assert.deepEqual(vm.optionsEff.chart, { width: 400, height: 300 })
            assert.deepEqual(vm.optionsEff.series, options.series)
            assert.equal('chart' in options, false)
        })

        it('補上寬高時, 就地改動設定內容後新舊設定之內容不同', async function() {
            let vm = mountHost(WPlot2d, { options: { series: [{ data: [1] }] } }, (vo) => ({ props: { options: vo.options } }))
            let a = chartOpts(vm)[0]
            vm.options.series.push({ data: [2] })
            await vm.$nextTick()
            let b = chartOpts(vm)[0]
            assert.deepEqual([a.series.length, b.series.length], [1, 2])
        })

        it('寬高為0或負數者視同未給, 圖與外框皆取預設', function() {
            for (let v of [0, -5, '0', '-5']) {
                let vm = mount(WPlot2d, { options: { chart: { width: v, height: v } }, height: 250 })
                assert.deepEqual([vm.widthInp, vm.heightInp, vm.optionsEff.chart], [400, 250, { width: 400, height: 250 }], String(v))
                assert.equal(mount(WPlot2d, { options: {}, height: v }).heightInp, 400, String(v))
            }
        })

    })

    describe('WSptLiqPlotDepth', function() {

        const run = (st, optionsPic = {}) => mount(WSptLiqPlotDepth, { st, optionsPic }).opt
        const lineFs = (o) => o.series.filter((s) => s.name === 'FS=1').map((s) => s.data)

        it('寬高為0或負數者取預設', function() {
            for (let v of [0, -5]) {
                let vm = mount(WSptLiqPlotDepth, { st: genSt('a', undefined, { width: v, height: v }) })
                assert.equal(vm.getWidth(vm.opt), 400)
                assert.deepEqual(chartOpts(vm)[0].chart.width, 400)
                assert.deepEqual(chartOpts(vm)[0].chart.height, 400)
            }
            //扣除深度軸寬度後不大於0者亦同
            let vm = mount(WSptLiqPlotDepth, { st: genSt('a', undefined, { width: 60, depthTitle: '' }) })
            assert.equal(vm.getWidth(vm.opt), 400)
        })

        it('FS=1線之起訖: 深度範圍有給者照用', function() {
            let o = run(genSt('m-FS', [[1, 0.5], [4, 1.5]], { depthMin: 0, depthMax: 5 }))
            assert.deepEqual(lineFs(o), [[[0, 1], [5, 1]]])
            //線型: 紅色細虛線, 不畫點
            assert.deepEqual(o.series[1], { type: 'line', name: 'FS=1', data: [[0, 1], [5, 1]], color: '#f26', lineWidth: 1, marker: { enabled: false }, dashStyle: 'LongDash' })
        })

        it('FS=1線之起訖: 缺一端或兩端者以該圖資料之有效深度極值補', function() {
            let data = [[2, 0.5], ['x', 1], ['7', 1.2], [4, 1.5], [null, 3]]
            assert.deepEqual(lineFs(run(genSt('m-FS', data, { depthMin: null, depthMax: undefined }))), [[[2, 1], [7, 1]]])
            assert.deepEqual(lineFs(run(genSt('m-FS', data, { depthMin: 1, depthMax: 'NP' }))), [[[1, 1], [7, 1]]])
            assert.deepEqual(lineFs(run(genSt('m-FS', data, { depthMin: '', depthMax: 9 }))), [[[2, 1], [9, 1]]])
            //多線者取各線之極值
            let multi = [{ name: 'a-FS', data: [[3, 1]] }, { name: 'b-FS', data: [[1, 1], [6, 2]] }]
            assert.deepEqual(lineFs(run(genSt('All-cmpFS', multi, { depthMin: null, depthMax: null }))), [[[1, 1], [6, 1]]])
        })

        it('完全沒有有效深度者不加FS=1線, 值軸仍為0至3', function() {
            for (let data of [[], [[null, 1]], [['x', 1]]]) {
                let o = run(genSt('m-FS', data, { depthMin: null, depthMax: 5 }))
                assert.deepEqual(lineFs(o), [])
                assert.deepEqual([o.yAxis.min, o.yAxis.max], [0, 3])
            }
        })

        it('20萬點之圖缺深度範圍者仍可繪圖', function() {
            let data = Array.from({ length: 200000 }, (_, i) => [i, 1])
            assert.deepEqual(lineFs(run(Object.freeze(genSt('m-FS', Object.freeze(data), { depthMin: null, depthMax: null })))), [[[0, 1], [199999, 1]]])
        })

        it('標題與線名只有上下標標籤與單位生效, 其餘照原字元顯示', function() {
            let o = run(genSt('q', undefined, { valueTitle: '<b>v</b><sub>a</sub>(kN/m2)&lt;', depthTitle: '<i>d</i>(m)', item: { name: 'n<u>z</u><sup>2</sup>', data: [[1, 2]] } }))
            assert.equal(o.yAxis.title.text, '&lt;b&gt;v&lt;/b&gt;<sub>a</sub>(kN/m<sup>2</sup>)&amp;lt;')
            assert.equal(o.xAxis.title.text, '&lt;i&gt;d&lt;/i&gt;(m)')
            assert.equal(o.series[0].name, 'n&lt;u&gt;z&lt;/u&gt;<sup>2</sup>')
        })

    })

    describe('軸標籤函數', function() {

        const getFmts = (opts) => opts.map((o) => [o.xAxis.labels.formatter, o.yAxis.labels.formatter])

        it('只改土柱圖寬時, 其他圖之設定內容不變(不重建)', async function() {
            let vm = mount(WSptLiqPlotDepthsWithGradesAndTools, { sts: [ST_GEO, genSt('N60'), genSt('FC')], keyStsSelects: ['Geolayer', 'N60', 'FC'] })
            let a = chartOpts(vm)
            vm.geocolPlotWidth = 500
            await vm.$nextTick()
            let b = chartOpts(vm)
            assert.equal(a.length, 2)
            assert.equal(findStub(vm, 'WSegmentsVertical')[0].data.attrs.width, 500)
            assert.ok(isEqual(a, b), '設定內容須相同')
            //對照: 改圖寬者設定不同
            vm.plotWidth = 300
            await vm.$nextTick()
            assert.ok(!isEqual(a, chartOpts(vm)), '改圖寬後設定須不同')
        })

        it('有無深度軸標題與各小數位數, 每次產生之函數皆為同一參考', function() {
            let gen = (vDig, depthTitle) => getFmts([mount(WSptLiqPlotDepth, { st: genSt('a', undefined, { depthTitle }), optionsPic: { vDig } }).opt])[0]
            for (let vDig of [undefined, 0, 2]) {
                for (let depthTitle of ['D', '']) {
                    let a = gen(vDig, depthTitle)
                    let b = gen(vDig, depthTitle)
                    assert.ok(a[0] === b[0] && a[1] === b[1], `${vDig} ${depthTitle}`)
                }
            }
            assert.equal(gen(undefined, '')[0].call({ value: 1.25 }), '')
            assert.equal(gen(undefined, 'D')[0].call({ value: 1 }), '1.0')
        })

    })

    describe('WSptLiqPlotDepths', function() {

        const run = (optionsPic) => mount(WSptLiqPlotDepths, { sts: [ST_GEO], optionsPic })

        it('geocolMergeSameLayers非布林值者取預設false', function() {
            for (let v of [undefined, null, 'false', 'true', 0, 1]) {
                assert.equal(run({ geocolMergeSameLayers: v }).geocolMergeSameLayers, false, String(v))
            }
            assert.equal(run({ geocolMergeSameLayers: true }).geocolMergeSameLayers, true)
        })

        it('各欄位鍵給了而非有效字串者取預設', function() {
            let kp = { geocolKeyValueStart: 'depthStart', geocolKeyValueEnd: 'depthEnd', geocolKeyText: 'description', geocolKeyLegendCode: 'legendCode' }
            for (let [k, def] of Object.entries(kp)) {
                for (let v of [undefined, null, '', 5]) {
                    assert.equal(run({ [k]: v })[k], def, `${k} ${v}`)
                }
                assert.equal(run({ [k]: 'my.key' })[k], 'my.key')
            }
        })

        it('土柱各鍵給了而無效者: debug為true時警告, 訊息指出鍵名與應給之值', function() {
            let ks = ['geocolKeyValueStart', 'geocolKeyValueEnd', 'geocolKeyText', 'geocolKeyLegendCode']
            let msgs = []
            getOptReader.resetWarned()
            run({ ...Object.fromEntries([...ks, 'geocolMergeSameLayers'].map((k) => [k, 5])), debug: true, funLog: (msg) => msgs.push(msg) })
            let tag = '[w-geo-vue WSptLiqPlotDepths]'
            let r = [...new Set(msgs.filter((m) => m.startsWith(tag)))].sort()
            assert.deepEqual(r, [
                ...ks.map((k) => `${tag} invalid opt.${k}: must be a non-empty string, using the default`),
                `${tag} invalid opt.geocolMergeSameLayers: must be a boolean, using the default`,
            ].sort())
        })

        it('圖寬未給或無效者以400計', function() {
            let vm = run({})
            assert.deepEqual([{}, { chart: { width: 0 } }, { chart: { width: 'x' } }, { chart: { width: '250' } }].map((o) => vm.getWidth(o)), [400, 400, 400, 250])
        })

        it('土柱圖寬高為0或負數者視同未給', function() {
            for (let v of [0, -5]) {
                let vm = mount(WSptLiqPlotDepths, { sts: [{ ...ST_GEO, width: v, height: v }] })
                assert.deepEqual([vm.geocolWidth, vm.geocolHeight], [undefined, undefined])
            }
            let vm = mount(WSptLiqPlotDepths, { sts: [{ ...ST_GEO, width: '200', height: 300 }] })
            assert.deepEqual([vm.geocolWidth, vm.geocolHeight], [200, 300])
        })

        it('sts內之null略過', function() {
            let vm = mount(WSptLiqPlotDepths, { sts: [genSt('a'), null, genSt('b')] })
            assert.deepEqual(vm.stOthers.map((s) => [s.key, s.depthTitle]), [['a', 'Depth(m)'], ['b', '']])
        })

    })

    describe('WSptLiqPlotDepthsWithGrades', function() {

        const run = (st, optionsPic) => {
            let vm = mount(WSptLiqPlotDepthsWithGrades, { sts: [], optionsPic })
            return { title: vm.getTitle(st), attrs: vm.getAttrs(st), r: vm.parseSt(st) }
        }

        it('取深度最大之有效列, 與列之先後無關, 同深度取後者', function() {
            let data = [[1, 2], [10, 18], ['x', 99], [null, 98], [2, 3]]
            assert.equal(run(genSt('m-PL', data)).title, 'PL = 18.00 ')
            assert.equal(run(genSt('m-PL', [...data].reverse())).title, 'PL = 18.00 ')
            assert.equal(run(genSt('m-PL', [[5, 1], ['5', 7]])).title, 'PL = 7.00 ')
            assert.equal(run(genSt('m-PL', [[-5, 1], [-2, 7], [-3, 4]])).title, 'PL = 7.00 ')
            //最深列之值無效者不改取較淺之列
            assert.equal(run(genSt('m-PL', [[1, 2], [3, null]])).r.value, null)
            assert.equal(run(genSt('m-PL', [])).r.value, null)
        })

        it('valueDig為0時取整數, 非有效位數者不取位', function() {
            let gen = (valueDig) => run(genSt('q', [[1, 2.56]]), { kpGrade: { q: { title: 't', valueDig, n: 0, tv0: 0 } } }).title
            assert.equal(gen(0), 't = 3 ')
            assert.equal(gen('0'), 't = 3 ')
            assert.equal(gen('1'), 't = 2.6 ')
            for (let v of [undefined, null, '', 'abc', -1, 1.5, 101, '0x10']) {
                assert.equal(gen(v), 't = 2.56 ', String(v))
            }
        })

        it('分級對照之鍵可為任何欄名, 其值非物件者視同無此分級', function() {
            for (let k of NAMES) {
                assert.equal(run(genSt(`x${k}`, [[1, 2]]), { kpGrade: { [k]: { title: 't', valueDig: 1, n: 0, tv0: 0 } } }).title, 't = 2.0 ', k)
            }
            for (let v of [null, 5, 'a', {}]) {
                assert.deepEqual(run(genSt('q', [[1, 2]]), { kpGrade: { q: v } }).r, {}, String(v))
            }
            //空字串鍵不算匹配, 亦不使其後之鍵失去匹配
            let g = (title) => ({ title, valueDig: 1, n: 0, tv0: 0 })
            assert.deepEqual(run(genSt('q', [[1, 2]]), { kpGrade: { '': g('e') } }).r, {})
            assert.equal(run(genSt('q', [[1, 2]]), { kpGrade: { '': g('e'), 'q': g('t') } }).title, 't = 2.0 ')
        })

    })

    describe('WSptLiqPlotDepthsWithGradesAndTools 之勾選與工具', function() {

        const run = (propsData) => mount(WSptLiqPlotDepthsWithGradesAndTools, propsData)
        const checked = (vm) => Object.keys(vm.kpPis).filter((k) => vm.kpPis[k])

        it('各參數只歸於最先匹配之群組與過濾項, 不重複出現', function() {
            let keys = ['Geolayer', 'a-N160', 'a-N160cs', 'b-N172cs', 'b-N172', 'N60', 'a-FS', 'a-stress']
            let vm = run({ sts: keys.map((k) => genSt(k)) })
            let r = vm.piss.map((g) => [g.title, g.pis.map((p) => p.key)])
            assert.deepEqual(r, [
                ['Layer', ['Geolayer']],
                ['Basic', ['N60', 'a-N160cs', 'a-N160', 'b-N172cs', 'b-N172']],
                ['Stress', ['a-stress']],
                ['FS', ['a-FS']],
            ])
            //跨群組亦只歸最先者; 同鍵之圖只列一次
            vm = run({ sts: ['a', 'a', 'ab'].map((k) => genSt(k)), groupParams: [{ title: 'G1', flts: [{ keyFull: 'a', text: '{key}' }] }, { title: 'G2', flts: [{ keyPart: 'a', text: 'T' }] }] })
            assert.deepEqual(vm.piss, [{ title: 'G1', pis: [{ key: 'a', text: 'a' }] }, { title: 'G2', pis: [{ key: 'ab', text: 'T' }] }])
        })

        it('勾選與出圖以鍵名直接對照, 鍵名含句點、方括號或與物件成員同名者亦同', function() {
            for (let k of NAMES) {
                let vm = run({ sts: [genSt(k), genSt('other')], keyStsSelects: [k] })
                assert.deepEqual([vm.getParamCheck({ key: k }), vm.getParamCheck({ key: 'other' })], [true, false], k)
                assert.deepEqual(vm.useSts.map((s) => s.key), [k], k)
                //不在圖內之鍵為未勾選
                assert.equal(run({ sts: [genSt('other')] }).getParamCheck({ key: k }), false, k)
            }
            //鍵名a.b不存在而有巢狀同路徑者不誤認
            let vm = run({ sts: [genSt('a')], keyStsSelects: ['a'] })
            vm.kpPis = { a: { b: true } }
            assert.equal(vm.getParamCheck({ key: 'a.b' }), false)
        })

        it('勾選清單只走訪固定次數, 不隨圖數相乘', function() {
            let n = 300
            let c = 0
            let ks = new Proxy(Object.freeze(Array.from({ length: n }, (_, i) => `k${i}`)), {
                get: (t, k, r) => {
                    if (/^\d+$/.test(String(k))) {
                        c++
                    }
                    return Reflect.get(t, k, r)
                },
            })
            let vm = run({ sts: Array.from({ length: n }, (_, i) => ({ key: `k${i}`, item: {} })), keyStsSelects: ks, groupParams: [] })
            assert.equal(checked(vm).length, n)
            assert.ok(c <= n * 5, `讀取${c}次`)
        })

        it('父層於模板寫字面值而重繪時, 不清掉使用者之勾選', async function() {
            let sts = [genSt('N60'), genSt('FC')]
            let vm = mountHost(WSptLiqPlotDepthsWithGradesAndTools, { n: 0, ks: ['N60'] }, (vo) => ({ attrs: { n: vo.n }, props: { sts, keyStsSelects: [...vo.ks] } }))
            let c = vm.$refs.c
            c.modifyParamCheck({ key: 'FC' }, true)
            c.modifyParamCheck({ key: 'N60' }, false)
            await vm.$nextTick()
            vm.n++
            await vm.$nextTick()
            assert.deepEqual([checked(c), c.keyStsSelectsTrans, c.useSts.map((s) => s.key)], [['FC'], ['FC'], ['FC']])
            //所給內容不同者才以所給取代, 其後給回原內容亦同
            vm.ks = ['N60', 'FC']
            await vm.$nextTick()
            assert.deepEqual(checked(c), ['N60', 'FC'])
            vm.ks = ['N60']
            await vm.$nextTick()
            assert.deepEqual(checked(c), ['N60'])
        })

        it('就地改動所給之勾選陣列者照新內容更新', async function() {
            let vm = mountHost(WSptLiqPlotDepthsWithGradesAndTools, { ks: ['N60'] }, (vo) => ({ props: { sts: [genSt('N60'), genSt('FC')], keyStsSelects: vo.ks } }))
            vm.ks.push('FC')
            await vm.$nextTick()
            assert.deepEqual(checked(vm.$refs.c), ['N60', 'FC'])
        })

        it('圖改變時沿用目前之勾選, 新出現之圖依勾選清單判定', async function() {
            let vm = mountHost(WSptLiqPlotDepthsWithGradesAndTools, { sts: [genSt('N60'), genSt('FC')] }, (vo) => ({ props: { sts: vo.sts, keyStsSelects: ['N60', 'late'] } }))
            let c = vm.$refs.c
            vm.sts = [genSt('N60'), genSt('late')]
            await vm.$nextTick()
            assert.deepEqual(c.kpPis, { N60: true, late: true })
            c.modifyParamCheck({ key: 'N60' }, false)
            vm.sts = [genSt('N60'), genSt('late'), genSt('x')]
            await vm.$nextTick()
            assert.deepEqual(c.kpPis, { N60: false, late: true, x: false })
        })

        it('以.sync雙向綁定時, 使用者勾選與父層改值皆生效', async function() {
            let vm = mountHost(WSptLiqPlotDepthsWithGradesAndTools, { ks: ['N60'] }, (vo) => ({
                props: { sts: [genSt('N60'), genSt('FC')], keyStsSelects: vo.ks },
                on: {
                    'update:keyStsSelects': (ks) => {
                        vo.ks = ks
                    },
                },
            }))
            let c = vm.$refs.c
            c.modifyParamCheck({ key: 'FC' }, true)
            await vm.$nextTick()
            assert.deepEqual([vm.ks, checked(c)], [['N60', 'FC'], ['N60', 'FC']])
            vm.ks = ['N60'] //與最初所給相同, 但與上次所給不同
            await vm.$nextTick()
            assert.deepEqual(checked(c), ['N60'])
            c.modifyParamCheck({ key: 'N60' }, false)
            await vm.$nextTick()
            vm.ks = ['N60']
            await vm.$nextTick()
            assert.deepEqual(checked(c), ['N60'])
        })

        it('sts、groupParams與其過濾項內之null略過', function() {
            let vm = run({ sts: [genSt('a'), null], keyStsSelects: ['a'], groupParams: [null, { title: 'G', flts: [null, { keyFull: 'a', text: '{key}' }] }] })
            assert.deepEqual(vm.piss, [{ title: 'G', pis: [{ key: 'a', text: 'a' }] }])
            assert.deepEqual(vm.useSts.map((s) => s.key), ['a'])
            assert.deepEqual(vm.kpPis, { a: true })
        })

        it('鍵非有效字串之圖不列入參數勾選區, 不影響其他圖', function() {
            let vm = run({ sts: [genSt(5), genSt('a'), genSt('')], groupParams: [{ title: 'G', flts: [{ keyPart: 'a', text: '{key}' }] }] })
            assert.deepEqual(vm.piss, [{ title: 'G', pis: [{ key: 'a', text: 'a' }] }])
        })

        it('圖之寬高為0或負數者用工具區之值', function() {
            let vm = run({ sts: [genSt('a', undefined, { width: 0, height: -1 }), genSt('b', undefined, { width: 200, height: '300' })], keyStsSelects: ['a', 'b'] })
            assert.deepEqual(vm.useSts.map((s) => [s.width, s.height]), [[260, 550], [200, 300]])
        })

        it('參數勾選項文字只有上下標標籤與單位生效, 其餘照原字元顯示', function() {
            let vm = run({ sts: [genSt('σ<sub>v</sub>(kN/m2)<b>x</b>')], groupParams: [{ title: 'G', flts: [{ keyPart: 'σ', text: '{key}' }] }] })
            let nd = findStub(vm, 'WCheckbox')[0]
            let span = nd.data.scopedSlots.text({ text: nd.data.attrs.text })
            assert.equal([].concat(span)[0].data.domProps.innerHTML, 'σ<sub>v</sub>(kN/m<sup>2</sup>)&lt;b&gt;x&lt;/b&gt;')
        })

        it('連續調整不同滑桿時各自生效, 同一滑桿只取最後之值', async function() {
            let vm = run({ sts: [] })
            vm.modifyGeocolPlotWidth(400)
            vm.modifyPlotWidth(300)
            vm.modifyPlotHeight(800)
            vm.modifyGeocolPlotWidth(500)
            assert.deepEqual([vm.geocolPlotWidth, vm.plotWidth, vm.plotHeight], [350, 260, 550])
            let end = Date.now() + 5000
            while (Date.now() < end && !(vm.geocolPlotWidth === 500 && vm.plotWidth === 300 && vm.plotHeight === 800)) {
                await sleep(20)
            }
            assert.deepEqual([vm.geocolPlotWidth, vm.plotWidth, vm.plotHeight], [500, 300, 800])
        })

        it('元件銷毀時取消各滑桿尚未生效之調整', async function() {
            let vm = run({ sts: [] })
            let ref = run({ sts: [] }) //對照: 未銷毀者於同一時間後已生效
            for (let v of [vm, ref]) {
                v.modifyGeocolPlotWidth(500)
                v.modifyPlotWidth(300)
                v.modifyPlotHeight(800)
            }
            vm.$destroy()
            let end = Date.now() + 5000
            while (Date.now() < end && !(ref.geocolPlotWidth === 500 && ref.plotWidth === 300 && ref.plotHeight === 800)) {
                await sleep(20)
            }
            await sleep(50)
            assert.deepEqual([ref.geocolPlotWidth, ref.plotWidth, ref.plotHeight], [500, 300, 800])
            assert.deepEqual([vm.geocolPlotWidth, vm.plotWidth, vm.plotHeight], [350, 260, 550])
        })

        it('下載圖片: 轉圖完成後下載並恢復按鈕; 等待期間元件已銷毀者不下載', async function() {
            let vm = run({ sts: [genSt('a')], keyStsSelects: ['a'] })
            pic.files = []
            vm.donwloadPic()
            assert.equal(vm.downloadPicProcessing, true)
            await sleep(0)
            pic.resolve('data-1')
            await sleep(0)
            assert.deepEqual(pic.files, [['plot.png', 'data-1']])
            assert.equal(vm.downloadPicProcessing, false)

            vm.donwloadPic()
            await sleep(0)
            vm.$destroy()
            pic.resolve('data-2')
            await sleep(0)
            assert.deepEqual(pic.files, [['plot.png', 'data-1']])
        })

    })

    describe('WSoilColumn', function() {

        const run = (propsData) => mount(WSoilColumn, propsData)

        it('20萬層仍可取得深度範圍', function() {
            let items = Object.freeze(Array.from({ length: 200000 }, (_, i) => Object.freeze({ depthStart: i, depthEnd: i + 1 })))
            let vm = run({ items })
            assert.deepEqual([vm.depthMinEff, vm.depthMaxEff], [0, 200000])
            vm = mount(WSoilColumnWithAnchors, { items })
            assert.deepEqual([vm.depthMinEff, vm.depthMaxEff], [0, 200000])
            let markers = Object.freeze(Array.from({ length: 200000 }, (_, i) => Object.freeze({ key: `k${i}`, depth: -i })).concat(Object.freeze({ key: 'last', depth: 8 })))
            assert.equal(WSoilColumnWithAnchors.computed.depthMaxEff.call({ depthMax: null, items: [], markers, keyDepthEnd: 'depthEnd' }), 10)
        })

        it('沒有任何有效層界時深度範圍為0至12; 指標土柱另以最深之地下指標放大1.25倍', function() {
            for (let items of [[], [{ depthStart: 'x', depthEnd: null }]]) {
                let vm = run({ items })
                assert.deepEqual([vm.depthMinEff, vm.depthMaxEff], [0, 12])
                //只有地表指標(深度0)者同無指標
                for (let markers of [[], [{ key: 's', depth: 0 }]]) {
                    vm = mount(WSoilColumnWithAnchors, { items, markers })
                    assert.deepEqual([vm.depthMinEff, vm.depthMaxEff], [0, 12])
                }
                vm = mount(WSoilColumnWithAnchors, { items, markers: [{ key: 'a', depth: 4 }, { key: 'b', depth: 8 }] })
                assert.deepEqual([vm.depthMinEff, vm.depthMaxEff], [0, 10])
            }
        })

        it('深度、圖例代碼與說明之欄名可含句點、方括號或與物件成員同名; 無此自有鍵時才依路徑讀取', function() {
            for (let k of NAMES) {
                let items = [{ [k]: 3 }, { [k]: 7 }]
                let vm = run({ items, keyDepthStart: k, keyDepthEnd: k })
                assert.deepEqual([vm.depthMinEff, vm.depthMaxEff], [3, 7], k)
                vm = mount(WSoilColumnWithAnchors, { items, keyDepthStart: k, keyDepthEnd: k })
                assert.deepEqual([vm.depthMinEff, vm.depthMaxEff], [3, 7], k)
                vm = run({ keyLegendCode: k })
                assert.equal(vm.getSegmentBackgroundIcon({ [k]: '105' }), getSoilCodeIcon()['105'], k)
                assert.equal(vm.getSegmentBackgroundIcon({}), '', k)
                assert.equal(vm.getSegmentBackgroundIcon(null), '', k)
            }
            let items = [{ info: { start: 2, end: 4, code: '106' } }]
            let vm = run({ items, keyDepthStart: 'info.start', keyDepthEnd: 'info.end', keyLegendCode: 'info.code' })
            assert.deepEqual([vm.depthMinEff, vm.depthMaxEff], [2, 4])
            assert.equal(vm.getSegmentBackgroundIcon(items[0]), getSoilCodeIcon()['106'])
        })

        it('圖例代碼只對照圖示物件之自有鍵', function() {
            for (let k of NAMES) {
                assert.equal(run({ kpIcon: { [k]: 'IMG' } }).getSegmentBackgroundIcon({ legendCode: k }), 'IMG', k)
                assert.equal(run({}).getSegmentBackgroundIcon({ legendCode: k }), '', k)
            }
            assert.equal(run({ kpIcon: { 105: 'IMG' } }).getSegmentBackgroundIcon({ legendCode: 105 }), 'IMG')
            //沒有代碼之土層以空字串對照, 不取用名為undefined之圖示
            assert.equal(run({ kpIcon: { undefined: 'IMG' } }).getSegmentBackgroundIcon({}), '')
        })

        it('合併同層: items內之null略過, 其前後之土層不因此合併', function() {
            let a = (s, e) => ({ depthStart: s, depthEnd: e, legendCode: '105', description: 'x' })
            assert.deepEqual(run({ items: [a(0, 1), null, a(1, 2), a(2, 3)], mergeSameLayers: true }).useItems, [a(0, 1), a(1, 3)])
            assert.deepEqual(run({ items: [null, a(1, 2)], mergeSameLayers: true }).useItems, [a(1, 2)])
        })

        it('合併同層: 起訖深度有任一無效之土層不與相鄰土層合併', function() {
            let a = (s, e) => ({ depthStart: s, depthEnd: e, legendCode: '105', description: 'x' })
            for (let bad of [a(1, 'x'), a(null, 2)]) {
                for (let items of [[a(0, 1), bad, a(2, 3)], [bad, a(2, 3)], [a(0, 1), bad]]) {
                    assert.deepEqual(run({ items, mergeSameLayers: true }).useItems, items)
                }
            }
        })

        it('合併同層: 以路徑指定之欄位亦依其值判定', function() {
            let a = (start, end, code) => ({ info: { start, end, code }, description: 'x' })
            let vm = run({ items: [a(0, 1, '105'), a(1, 2, '105'), a(2, 3, '106')], mergeSameLayers: true, keyDepthStart: 'info.start', keyDepthEnd: 'info.end', keyLegendCode: 'info.code' })
            assert.equal(vm.useItems.length, 2)
            assert.equal(vm.useItems[0]['info.start'], 0)
        })

        it('刻度文字之小數位數: 0為整數, 非有效位數者取預設1位', function() {
            assert.equal(run({ tickDigits: 0 }).getTickValue(2.56), '3')
            assert.equal(run({ tickDigits: 2 }).getTickValue(2.5), '2.50')
            for (let v of [undefined, null, -1, 1.5, 101, 'abc', NaN]) {
                assert.equal(run({ tickDigits: v }).getTickValue(2.56), '2.6', String(v))
            }
        })

    })

    describe('WSoilColumnWithAnchors', function() {

        //PS, 各值皆異於預設; DEF, 文件所列之預設
        const PS = { width: 230, height: 480, groundY: 60, paddingBottom: 30, paddingLeft: 50, segmentSize: 15, surfaceClearance: 20, markerMinSpacing: 40 }
        const DEF = { width: 191, height: 504, groundY: 90, paddingBottom: 22, paddingLeft: 60, segmentSize: 20, surfaceClearance: 25, markerMinSpacing: 48 }
        const markers = [{ key: 'a', depth: 0.1 }, { key: 'b', depth: 0.2 }, { key: 'c', depth: 8 }]
        const items = [{ depthStart: 0, depthEnd: 10 }]
        const pick = (vm) => ({ colRight: vm.colRight, ys: vm.markersDeep.map((m) => m._y), y: vm.d2y(5), ps: vm.paddingStyle, col: findStub(vm, 'WSegmentsVertical').map((n) => [n.data.attrs.width, n.data.attrs.height, n.data.attrs.segmentSize]) })
        const run = (ps) => pick(mount(WSoilColumnWithAnchors, { items, markers, ...ps }))

        it('尺寸為數字字串者與數字相同', function() {
            let r = run(PS)
            assert.deepEqual([r.colRight, r.ys.slice(0, 2), r.y], [65, [80, 120], 60 + 0.5 * (480 - 30 - 60)])
            assert.deepEqual([r.ps, r.col], [{ top: 60, right: 0, bottom: 30, left: 50 }, [[230, 480, 15]]])
            assert.deepEqual(run(Object.fromEntries(Object.entries(PS).map(([k, v]) => [k, String(v)]))), r)
        })

        it('外框、地表線與地表指標之位置依所給尺寸', function() {
            let vm = mount(WSoilColumnWithAnchors, { items, markers: [{ key: 's', depth: 0 }], ...PS, markerRight: 7 })
            let style = (c) => walk(vm._vnode, (n) => n.data && n.data.staticClass === c).map((n) => n.data.style)
            assert.deepEqual(style('wsca'), ['position:relative; width:100%; height:480px;'])
            assert.equal(style('wscaGround').length, 1)
            assert.ok(style('wscaGround')[0].startsWith('top:60px; left:65px;'), style('wscaGround')[0])
            assert.equal(style('wscaSurf').length, 1)
            assert.ok(style('wscaSurf')[0].startsWith('bottom:428px; right:7px;'), style('wscaSurf')[0])
        })

        it('未給尺寸者, 各屬性與實際使用之值皆為文件所列之預設', function() {
            let vm = mount(WSoilColumnWithAnchors, { items, markers })
            assert.deepEqual(Object.fromEntries(Object.keys(DEF).map((k) => [k, vm[k]])), DEF)
            assert.deepEqual(vm.sizes, DEF)
            vm = mount(WSoilColumnWithAnchors, { items, markers, ...Object.fromEntries(Object.keys(DEF).map((k) => [k, 'abc'])) })
            assert.deepEqual(vm.sizes, DEF)
        })

        it('尺寸非有效數字者取預設', function() {
            let r = run({})
            assert.equal(r.colRight, 80)
            for (let v of [null, 'abc', NaN]) {
                assert.deepEqual(run(Object.fromEntries(Object.keys(PS).map((k) => [k, v]))), r, String(v))
            }
            //寬高為0或負數者亦同
            assert.deepEqual(run({ width: 0, height: -1 }), r)
        })

        it('深度範圍之起訖相同者, 地下指標自地表線下之最小間距起依序排列', function() {
            let r = run({ ...PS, depthMin: 5, depthMax: 5 })
            assert.deepEqual([r.y, r.ys], [60, [80, 120, 160]])
        })

        it('markers內之null略過', function() {
            let vm = mount(WSoilColumnWithAnchors, { items, markers: [null, { key: 's', depth: 0 }, { key: 'd', depth: 2 }] })
            assert.deepEqual([vm.markersSurf.map((m) => m.key), vm.markersDeep.map((m) => m.key)], [['s'], ['d']])
        })

    })

    describe('WSptLiqAnalysis', function() {

        const run = (propsData = {}) => mount(WSptLiqAnalysis, { rows: getRowsLiq(), ...propsData })

        it('方法勾選以方法名直接對照, 與物件成員同名者為未勾選', function() {
            for (let k of NAMES) {
                assert.equal(run({ rows: [], sptMethodsSelects: [] }).getMethodCheck(k), false, k)
                assert.equal(run({ rows: [], sptMethodsSelects: [k] }).getMethodCheck(k), true, k)
            }
        })

        it('應力單位以字面取代標題內之標記, 含$者不展開', function() {
            for (let u of ['$$', '$&', '$`', '$\'', 'kPa']) {
                let vm = run({ rows: [], unitSvSvp: u, kpHead: { sv: 'a({unitSvSvp})b{unitSvSvp}' } })
                assert.equal(vm.useKpHead.sv, `a(${u})b${u}`)
            }
            //單位非字串者標題保留標記
            assert.equal(run({ rows: [], unitSvSvp: null, kpHead: { sv: 'a({unitSvSvp})' } }).useKpHead.sv, 'a({unitSvSvp})')
        })

        it('某欄標題非字串者略過(以欄名顯示), 不影響分析與其他欄; 標題為空字串者維持空白', function() {
            let ref = run()
            for (let v of [null, 5, undefined, {}]) {
                let vm = run({ kpHead: { WC: v, PI: 'PI(%)', length: 3 } })
                assert.equal(vm.errMsg, '', String(v))
                assert.deepEqual(vm.useKpHead, { PI: 'PI(%)' }, String(v))
                assert.equal(vm.optTable.kpHead.WC, 'WC')
                assert.equal(vm.optTable.kpHead.PI, 'PI(%)')
                assert.deepEqual(vm.rowsAna, ref.rowsAna)
            }
            assert.equal(run({ kpHead: { WC: '' } }).optTable.kpHead.WC, '')
        })

        it('分析拋出之錯誤: 有訊息者顯示訊息, 無message之物件顯示其內容, 皆無者顯示Error', function() {
            let msg = (e) => {
                let vm = run({ rows: [] })
                vm.analysisCore = () => {
                    throw e
                }
                vm.analysis()
                return vm.errMsg
            }
            assert.equal(msg(new Error('m1')), 'm1')
            assert.equal(msg('abc'), 'abc')
            assert.equal(msg({ code: 'E1' }), '{"code":"E1"}')
            assert.equal(msg(new Error('')), 'Error')
            assert.equal(msg(undefined), 'Error')
        })

        it('標題文字設定非字串者取預設', function() {
            for (let v of [undefined, null, 5]) {
                let vm = run({ rows: [], optionsMethodData: { textMethods: v, textTable: v } })
                assert.deepEqual([vm.textMethods, vm.textTable], ['Methods', 'Table data'])
            }
            let vm = run({ rows: [], optionsMethodData: { textMethods: 'M', textTable: '' } })
            assert.deepEqual([vm.textMethods, vm.textTable], ['M', ''])
        })

        it('keyParamSelects內之null略過', function() {
            let vm = run({ keyParamSelects: [null, { keyFull: 'Geolayer' }] })
            assert.deepEqual(vm.keyStsSelects, ['Geolayer'])
        })

        it('rows: 就地改既有列之欄位值與以splice、push改變陣列者皆重新分析', async function() {
            let vm = mountHost(WSptLiqAnalysis, { rows: getRowsLiq() }, (vo) => ({ props: { rows: vo.rows } }))
            let c = vm.$refs.c
            let n60 = () => c.rowsAna.map((r) => r.N60)
            vm.rows[1].SPTN = '33'
            await vm.$nextTick()
            assert.equal(n60()[1], '33')
            vm.rows.splice(1, 1, { ...vm.rows[1], SPTN: '44' })
            await vm.$nextTick()
            assert.equal(n60()[1], '44')
            vm.rows = getRowsLiq().slice(0, 3)
            await vm.$nextTick()
            assert.equal(n60().length, 3)
        })

        it('儲存格之值照原字元顯示, 標題只有上下標標籤與單位生效', function() {
            let rows = getRowsLiq()
            rows[1].description = '<b>a</b> &amp; <i>x</i>'
            let vm = run({ rows })
            let slots = findStub(vm, 'WTableEdit')[0].data.scopedSlots
            let html = (name, props) => {
                let nd = [].concat(slots[name](props))[0]
                return nd.data && nd.data.domProps ? { html: nd.data.domProps.innerHTML } : { text: nd.children.map((x) => x.text).join('') }
            }
            let v = vm.optTable.rows[1].description
            assert.equal(v, rows[1].description)
            assert.deepEqual(html('cell-render', { key: 'description', value: v }), { html: '&lt;b&gt;a&lt;/b&gt; &amp;amp; &lt;i&gt;x&lt;/i&gt;' })
            //-err與-stateFS欄之值於分析時已轉為實體字元, 不再轉第二次
            assert.deepEqual(html('cell-render', { key: 'm-err', value: 'a &lt; b' }), { html: 'a &lt; b' })
            assert.deepEqual(html('cell-tooltip', { key: 'm-stateFS', value: 'a &lt; b' }), { html: 'a &lt; b' })
            assert.deepEqual(html('cell-render', { key: 'depth', value: 1.5 }), { html: '1.500' })
            assert.deepEqual(html('head-render', { key: 'sv', value: 'σ<sub>v</sub>(MPa)<b>x</b>' }), { html: 'σ<sub>v</sub>(MPa)&lt;b&gt;x&lt;/b&gt;' })
            assert.deepEqual(html('head-render', { key: 'custom<sup>x</sup>', value: 'custom<sup>x</sup>' }), { text: 'custom<sup>x</sup>' })
        })

        it('kpDig之位數: 0為整數, 非有效位數者不取位', function() {
            let vm = run({ kpDig: { a: 0, b: '2', c: -1, d: null, e: 1.5, f: 'x' } })
            assert.deepEqual(['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((k) => vm.getCellHtml(k, '2.567')), ['3', '2.57', '2.567', '2.567', '2.567', '2.567', '2.567'])
        })

    })

})
