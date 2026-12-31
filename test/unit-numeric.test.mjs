//數值判定之單元測試(純函數, 不起瀏覽器): 規格為 sgud/rule/rulebook.md R07
//「有效數字」=有限數字, 或去頭尾空白後為十進位寫法之數字字串, 通過者轉為number後使用; 無效者沿用各站點「未給」之結果; 缺深度之列不畫點
import assert from 'assert'
import Vue from 'vue'
import cdbl from 'wsemi/src/cdbl.mjs'
import loadVue from './tools/loadVue.mjs'
import getENum from '../src/js/getENum.mjs'
import getSts from '../src/js/getSts.mjs'
import getStParam from '../src/js/getStParam.mjs'
import getStCmpFS from '../src/js/getStCmpFS.mjs'
import setLegendLoc from '../src/js/setLegendLoc.mjs'
import getLevelsAndValue from '../src/js/getLevelsAndValue.mjs'
import cvNumCols from '../src/js/cvNumCols.mjs'
import getCellText from '../src/js/getCellText.mjs'


//VALID, [輸入值, 轉為number後之值]; INVALID, 非有效數字(含未給)
const VALID = [[5, 5], [-2.5, -2.5], [0, 0], ['5', 5], [' 5 ', 5], ['-2.5', -2.5], ['1e1', 10], ['0', 0]]
const INVALID = ['-', 'NP', '', null, undefined, NaN, Infinity, -Infinity, 'Infinity', '0x10', '1e400']

const tag = (v) => (typeof v === 'string' ? `'${v}'` : String(v))


//pick, 依key取sts內之一筆
const pick = (sts, key) => sts.find((s) => s.key === key)


describe('unit-numeric', function() {

    describe('getENum', function() {

        it('有效數字轉為number回傳', function() {
            for (let [v, n] of VALID) {
                assert.strictEqual(getENum(v, null), n, tag(v))
            }
        })

        it('非有效數字(含未給)回傳def', function() {
            for (let v of INVALID) {
                assert.strictEqual(getENum(v, 'def'), 'def', tag(v))
                assert.strictEqual(getENum(v, undefined), undefined, tag(v))
            }
        })

    })

    describe('getSts', function() {

        const run = (rows) => getSts(rows, {}, 'Depth(m)', 240, 1)
        //row2, 固定之有效列, 使參數圖恆有資料
        const row2 = { 'depthStart': 8, 'depthEnd': 9, 'depth': 8.5, 'N60': 3, 'a-FS': 1.5 }

        it('深度有效之列畫在轉為number後之深度', function() {
            for (let [v, n] of VALID) {
                let sts = run([{ 'depthStart': 0, 'depthEnd': 1, 'depth': v, 'N60': 7, 'a-FS': 0.5 }, row2])
                assert.deepStrictEqual(pick(sts, 'N60').item.data, [[n, 7], [8.5, 3]], tag(v))
                assert.deepStrictEqual(pick(sts, 'All-cmpFS').item.data[0].data, [[n, 0.5], [8.5, 1.5]], tag(v))
            }
        })

        it('缺深度或深度無效之列不畫點, 不影響其他列', function() {
            for (let v of INVALID) {
                let sts = run([{ 'depthStart': 0, 'depthEnd': 1, 'depth': v, 'N60': 7, 'a-FS': 0.5 }, row2])
                assert.deepStrictEqual(pick(sts, 'N60').item.data, [[8.5, 3]], tag(v))
                assert.deepStrictEqual(pick(sts, 'All-cmpFS').item.data[0].data, [[8.5, 1.5]], tag(v))
            }
            //整列沒有depth鍵
            let sts = run([{ depthStart: 0, depthEnd: 1, N60: 7 }, row2])
            assert.deepStrictEqual(pick(sts, 'N60').item.data, [[8.5, 3]])
        })

        it('參數值有效者轉number, 無效者為null使該點略過', function() {
            for (let [v, n] of VALID) {
                let sts = run([{ 'depthStart': 0, 'depthEnd': 1, 'depth': 0.5, 'N60': v, 'a-FS': v }, row2])
                assert.deepStrictEqual(pick(sts, 'N60').item.data, [[0.5, n], [8.5, 3]], tag(v))
                assert.deepStrictEqual(pick(sts, 'All-cmpFS').item.data[0].data, [[0.5, n], [8.5, 1.5]], tag(v))
            }
            for (let v of INVALID) {
                let sts = run([{ 'depthStart': 0, 'depthEnd': 1, 'depth': 0.5, 'N60': v, 'a-FS': v }, row2])
                assert.deepStrictEqual(pick(sts, 'N60').item.data, [[0.5, null], [8.5, 3]], tag(v))
                assert.deepStrictEqual(pick(sts, 'All-cmpFS').item.data[0].data, [[0.5, null], [8.5, 1.5]], tag(v))
            }
        })

        it('有效值只出現在缺深度之列時, 該參數不出圖', function() {
            let rows = [{ depthStart: 0, depthEnd: 1, depth: '-', N60: 7, b: 1 }, { depthStart: 1, depthEnd: 2, depth: 1.5, N60: 'NP', b: 2 }]
            let sts = run(rows)
            assert.strictEqual(pick(sts, 'N60'), undefined)
            assert.deepStrictEqual(pick(sts, 'b').item.data, [[1.5, 2]])
        })

        it('缺取樣深度之列只要層界有效, 仍納入深度範圍(與土柱圖一致), 但不畫點', function() {
            let rows = [
                { depthStart: 0, depthEnd: 1, depth: 0.5, N60: 1 },
                { depthStart: 1, depthEnd: 2, depth: 1.5, N60: 2 },
                { depthStart: 2, depthEnd: 40, depth: 'NP', N60: 3 },
            ]
            for (let rs of [rows, [...rows].reverse()]) {
                let st = pick(run(rs), 'N60')
                assert.deepStrictEqual([st.depthMin, st.depthMax], [0, 40])
                assert.strictEqual(st.item.data.length, 2)
            }
            //首列缺取樣深度: 範圍之起點仍為首層之頂
            let st = pick(run([{ depthStart: 0, depthEnd: 2, depth: '', N60: 1 }, { depthStart: 2, depthEnd: 6, depth: 4, N60: 2 }]), 'N60')
            assert.deepStrictEqual([st.depthMin, st.depthMax], [0, 6])
        })

        it('層界無效之列不納入深度範圍', function() {
            let st = pick(run([{ depthStart: 0, depthEnd: 2, depth: 1, N60: 1 }, { depthStart: '0x10', depthEnd: 'NP', depth: 3, N60: 2 }]), 'N60')
            assert.deepStrictEqual([st.depthMin, st.depthMax], [0, 2])
        })

        it('缺深度之列之後的列仍納入深度範圍', function() {
            let rows = [
                { 'depthStart': 0, 'depthEnd': 2, 'depth': 1, 'N60': 1 },
                { 'depthStart': 2, 'depthEnd': 4, 'depth': '', 'N60': 2 },
                { 'depthStart': 4, 'depthEnd': 6, 'depth': 5, 'N60': 3 },
            ]
            let st = pick(run(rows), 'N60')
            assert.deepStrictEqual([st.depthMin, st.depthMax], [0, 6])
        })

        it('depthStart與depthEnd各自判定, 一端無效不使另一端失效', function() {
            for (let [v, n] of VALID) {
                let st = pick(run([{ depthStart: v, depthEnd: 'NP', depth: 0.5, N60: 1 }]), 'N60')
                assert.strictEqual(st.depthMin, n, tag(v))
                assert.strictEqual(st.depthMax, n, tag(v))
            }
            for (let v of INVALID) {
                let st = pick(run([{ depthStart: v, depthEnd: 7, depth: 0.5, N60: 1 }]), 'N60')
                assert.strictEqual(st.depthMin, 7, tag(v))
                assert.strictEqual(st.depthMax, 7, tag(v))
                st = pick(run([{ depthStart: 3, depthEnd: v, depth: 0.5, N60: 1 }]), 'N60')
                assert.strictEqual(st.depthMin, 3, tag(v))
                assert.strictEqual(st.depthMax, 3, tag(v))
            }
        })

    })

    describe('getStParam', function() {

        const run = (depths, params) => getStParam('k', 'v', 'd', 0, 10, depths, params).item.data

        it('深度軸: 有效者轉number, 無效者該點不畫', function() {
            for (let [v, n] of VALID) {
                assert.deepStrictEqual(run([v, 2], [1, 3]), [[n, 1], [2, 3]], tag(v))
            }
            for (let v of INVALID) {
                assert.deepStrictEqual(run([v, 2], [1, 3]), [[2, 3]], tag(v))
            }
        })

        it('參數軸: 有效者轉number, 無效者為null', function() {
            for (let [v, n] of VALID) {
                assert.deepStrictEqual(run([1], [v]), [[1, n]], tag(v))
            }
            for (let v of INVALID) {
                assert.deepStrictEqual(run([1], [v]), [[1, null]], tag(v))
            }
        })

    })

    describe('getStCmpFS', function() {

        const run = (depths, vs) => getStCmpFS(vs.map((v) => ({ 'a-FS': v })), 'd', 0, 10, depths).item.data[0].data

        it('深度軸: 有效者轉number, 無效者該點不畫且其後之列仍對到自己的值', function() {
            for (let [v, n] of VALID) {
                assert.deepStrictEqual(run([v, 2], [1, 3]), [[n, 1], [2, 3]], tag(v))
            }
            for (let v of INVALID) {
                assert.deepStrictEqual(run([v, 2], [1, 3]), [[2, 3]], tag(v))
            }
        })

        it('FS值: 有效者轉number, 無效者為null', function() {
            for (let [v, n] of VALID) {
                assert.deepStrictEqual(run([1], [v]), [[1, n]], tag(v))
            }
            for (let v of INVALID) {
                assert.deepStrictEqual(run([1, 2], [v, 3]), [[1, null], [2, 3]], tag(v))
            }
        })

        it('沒有任何一點可畫(深度與值皆有效)之方法不列入, 其餘方法之順序不變', function() {
            const names = (rows, depths) => getStCmpFS(rows, 'd', 0, 10, depths).item.data.map((d) => d.name)
            for (let v of INVALID) {
                assert.deepStrictEqual(names([{ 'a-FS': 1, 'b-FS': v, 'c-FS': 2 }, { 'a-FS': 1, 'b-FS': v, 'c-FS': 2 }], [1, 2]), ['a-FS', 'c-FS'], tag(v))
                //有效值只在深度無效之列者亦同
                assert.deepStrictEqual(names([{ 'a-FS': 1, 'b-FS': 5 }, { 'a-FS': 1, 'b-FS': 'NP' }], [v, 2]), ['a-FS'], tag(v))
            }
            assert.deepStrictEqual(names([{ 'a-FS': 'NP' }], [1]), [])
            assert.deepStrictEqual(names([], []), [])
        })

    })

    describe('setLegendLoc', function() {

        //bottomleft: x=marginLeft+5, y=-marginBottom-5; topright: x=-marginRight-5, y=marginTop+5
        const run = (chart, legendPosition) => setLegendLoc({ chart }, { legendPosition }).legend

        it('邊界值有效者轉number參與圖例位置', function() {
            for (let [v, n] of VALID) {
                let lg = run({ marginLeft: v, marginBottom: v }, 'bottomleft')
                assert.strictEqual(lg.x, n + 5, tag(v))
                assert.strictEqual(lg.y, -n - 5, tag(v))
                lg = run({ marginRight: v, marginTop: v }, 'topright')
                assert.strictEqual(lg.x, -n - 5, tag(v))
                assert.strictEqual(lg.y, n + 5, tag(v))
            }
        })

        it('邊界值無效者視為0', function() {
            for (let v of INVALID) {
                let lg = run({ marginLeft: v, marginBottom: v }, 'bottomleft')
                assert.strictEqual(lg.x, 5, tag(v))
                assert.strictEqual(lg.y, -5, tag(v))
                lg = run({ marginRight: v, marginTop: v }, 'topright')
                assert.strictEqual(lg.x, -5, tag(v))
                assert.strictEqual(lg.y, 5, tag(v))
            }
        })

        it('駝峰寫法無效時沿用連字號寫法', function() {
            let lg = run({ 'marginLeft': '0x10', 'margin-left': '40', 'marginBottom': 'NP', 'margin-bottom': 12 }, 'bottomleft')
            assert.strictEqual(lg.x, 45)
            assert.strictEqual(lg.y, -17)
            lg = run({ 'marginRight': null, 'margin-right': 7, 'marginTop': '', 'margin-top': ' 9 ' }, 'topright')
            assert.strictEqual(lg.x, -12)
            assert.strictEqual(lg.y, 14)
        })

    })

    describe('getLevelsAndValue', function() {

        //mark, 依WLevelGrade之判定式(low<=value<=up, 取第一個符合者)回傳箭頭所指級之l文字, 未指向任何級回null
        //元件以keyLow='vLow'、keyUp='vUp'傳入; 無該欄者(修前版)即元件庫預設之low、up
        const mark = (r) => {
            let lv = r.levels.find((l) => cdbl('vLow' in l ? l.vLow : l.low) <= r.value && r.value <= cdbl('vUp' in l ? l.vUp : l.up))
            return lv ? lv.text : null
        }
        const g = (tvs) => {
            let grade = { n: tvs.length - 1 }
            tvs.forEach((t, i) => {
                grade[`tv${i}`] = t
                grade[`l${i}`] = `L${i}`
                grade[`c${i}`] = 'red'
            })
            return grade
        }

        it('字串門檻以數值取中點(GV2)', function() {
            let r = getLevelsAndValue(g(['5', '15']), 7)
            assert.strictEqual(r.value, 10)
            assert.strictEqual(mark(r), 'L0')
            r = getLevelsAndValue(g(['5', '15']), 20)
            assert.strictEqual(mark(r), 'L1')
        })

        it('range與low、up照原輸入值顯示, 不改寫', function() {
            let r = getLevelsAndValue(g([' 5 ', '15.0', '0x10']), 7)
            assert.deepStrictEqual(r.levels.map((l) => l.range), ['>0x10', '>15.0', ' 5 ~15.0'])
            assert.deepStrictEqual([r.levels[2].low, r.levels[2].up], [' 5 ', '15.0'])
        })

        it('數值門檻之落級與中點', function() {
            let grade = g([0, 5, 10, 15])
            let cases = [[0, 'L0', 2.5], [4.9, 'L0', 2.5], [5, 'L1', 7.5], [14, 'L2', 12.5], [15, 'L3', 15], [99, 'L3', 15], [1e20, 'L3', 15], [1e300, 'L3', 15]]
            for (let [v, l, value] of cases) {
                let r = getLevelsAndValue(grade, v)
                assert.strictEqual(r.value, value, `v=${v}`)
                assert.strictEqual(mark(r), l, `v=${v}`)
            }
            //低於最低門檻: 不取任何中點
            assert.strictEqual(getLevelsAndValue(grade, -1).value, null)
        })

        it('門檻極大時中點仍為有限值且落於該級', function() {
            let r = getLevelsAndValue(g([1e308, 1.5e308, 1.7e308]), 1.6e308)
            assert.strictEqual(Number.isFinite(r.value), true)
            assert.strictEqual(mark(r), 'L1')
        })

        it('分級數須為大於等於0之整數(可為數字字串), 無效者沒有任何級', function() {
            const n = (v) => getLevelsAndValue({ n: v, tv0: 0, tv1: 5, tv2: 10 }, 7).levels.length
            assert.deepStrictEqual([0, 1, 2, '2'].map(n), [1, 2, 3, 3])
            for (let v of [...INVALID, -1, 1.5, '1.5', 'abc', true, {}]) {
                let r = getLevelsAndValue({ n: v, tv0: 0 }, 7)
                assert.deepStrictEqual(r, { levels: [], value: null }, tag(v))
            }
        })

        it('上限無效者該級為開放區間, 箭頭不落到更高級', function() {
            for (let t of INVALID) {
                let r = getLevelsAndValue(g([0, t, 10, 15]), 3)
                assert.strictEqual(mark(r), 'L0', tag(t))
                assert.strictEqual(r.levels[3].outer, true, tag(t))
            }
        })

        it('下限無效者該級不落入任何值', function() {
            for (let t of INVALID) {
                let r = getLevelsAndValue(g([t, 5, 10]), 3)
                assert.strictEqual(mark(r), null, tag(t))
                r = getLevelsAndValue(g([t, 5, 10]), 7)
                assert.strictEqual(mark(r), 'L1', tag(t))
            }
        })

        it('v有效數字字串與number落同一級', function() {
            let grade = g([0, 5, 10, 15])
            for (let v of ['7', ' 7 ']) {
                assert.strictEqual(mark(getLevelsAndValue(grade, v)), 'L1', tag(v))
            }
        })

        it('v無效時不落入任何級', function() {
            for (let v of INVALID) {
                let r = getLevelsAndValue(g([0, 5, 10, 15]), v)
                assert.strictEqual(Number.isNaN(r.value), true, tag(v))
                assert.strictEqual(mark(r), null, tag(v))
            }
        })

        it('各級之顏色、文字、分隔字與箭頭定位值由高至低, 未給者為空字串', function() {
            let r = getLevelsAndValue({ n: 2, tv0: '0', tv1: 5, tv2: 10, c0: 'green', c1: 'yellow', l0: 'A', l1: 'B' }, 7)
            assert.deepStrictEqual(r.levels.map((l) => [l.color, l.text]), [['', ''], ['yellow', 'B'], ['green', 'A']])
            assert.deepStrictEqual(r.levels.map((l) => l.delimiter), ['~', '~', '~'])
            assert.deepStrictEqual(r.levels.map((l) => [l.vLow, l.vUp]), [[10, Infinity], [5, 10], [0, 5]])
            assert.deepStrictEqual(r.levels.map((l) => l.up), [Infinity, 10, 5])
        })

        it('門檻缺漏之級顯示為開放區間且不落入任何值', function() {
            let r = getLevelsAndValue({ n: 1, tv0: 5 }, 100)
            assert.deepStrictEqual(r.levels.map((l) => l.range), ['>', '>5'])
            assert.strictEqual(r.value, 5)
        })

        it('區間含下限不含上限', function() {
            let grade = { n: 1, tv0: 0, tv1: 5, tv2: 10 }
            assert.strictEqual(getLevelsAndValue(grade, 5).value, 7.5)
            assert.strictEqual(getLevelsAndValue(grade, 10).value, null)
        })

    })

    describe('WPlot2d(傳給Highcharts之圖寬高)', function() {

        let WPlot2d = null
        let WSptLiqPlotDepth = null

        before(async function() {
            WPlot2d = await loadVue('WPlot2d')
            WSptLiqPlotDepth = await loadVue('WSptLiqPlotDepth')
        })

        //mk, 以真Vue建立元件實例(不掛載), 回傳實例與其vnode
        const mk = (cmp, propsData) => {
            let vm = new (Vue.extend(cmp))({ propsData })
            return { vm, vn: vm._render() }
        }

        //findOne, 走訪vnode取唯一之指定子元件
        const findOne = (vn, tagName) => {
            let rs = []
            let run = (v) => {
                if (v.componentOptions && v.componentOptions.tag === tagName) {
                    rs.push(v)
                }
                for (let c of v.children || []) {
                    run(c)
                }
            }
            run(vn)
            assert.strictEqual(rs.length, 1, tagName)
            return rs[0]
        }

        //getHc, 給WPlot2d設定物件, 回傳外框寬高與傳給Highcharts之設定物件
        const getHc = (options, height) => {
            let { vm, vn } = mk(WPlot2d, { options, height })
            return { box: [vm.widthInp, vm.heightInp], r: findOne(vn, 'WHighchartsVue').data.attrs.options }
        }

        //SIZE_VALID, 大於0之有效數字; SIZE_BAD, 不可作為寬高者: 除INVALID與0、負數外另含Highcharts會算成NaN、1或其他尺寸者
        const SIZE_VALID = VALID.filter(([, n]) => n > 0)
        const SIZE_BAD = [...INVALID, ...VALID.filter(([, n]) => n <= 0).map(([v]) => v), 'abc', '500px', '  ', true, false, [70], {}]

        it('前提: 可用與不可用之寬高皆有案例', function() {
            assert.ok(SIZE_VALID.length === 4 && SIZE_BAD.length === 22, `${SIZE_VALID.length}, ${SIZE_BAD.length}`)
        })

        it('chart.width未給、為0或負數、非有效數字者, 圖與外框皆為400', function() {
            for (let v of [...SIZE_BAD, '50%']) {
                let options = { chart: { type: 'column', width: v, height: 300 }, series: [] }
                let { box, r } = getHc(options, 320)
                assert.deepStrictEqual(r, { chart: { type: 'column', width: 400, height: 300 }, series: [] }, tag(v))
                assert.deepStrictEqual(box, [400, 300], tag(v))
                assert.ok(Object.is(options.chart.width, v), `不得改動使用端給予之物件 ${tag(v)}`)
            }
        })

        it('chart.height未給、為0或負數、非有效數字者, 圖與外框皆為組件height; 組件height亦不可用者為400', function() {
            for (let v of SIZE_BAD) {
                let { box, r } = getHc({ chart: { width: 500, height: v } }, 320)
                assert.deepStrictEqual(r, { chart: { width: 500, height: 320 } }, tag(v))
                assert.deepStrictEqual(box, [500, 320], tag(v))
                ;({ box, r } = getHc({ chart: { width: 500 } }, v))
                assert.deepStrictEqual(r, { chart: { width: 500, height: 400 } }, tag(v))
                assert.deepStrictEqual(box, [500, 400], tag(v))
            }
        })

        it('只給組件height者, 傳給Highcharts之圖高與外框相同', function() {
            for (let options of [{}, { chart: {} }, { chart: { width: undefined } }, { chart: null }]) {
                let { box, r } = getHc(options, 320)
                assert.deepStrictEqual(r, { chart: { width: 400, height: 320 } })
                assert.deepStrictEqual(box, [400, 320])
            }
        })

        it('寬高皆可用者設定物件原樣傳遞', function() {
            for (let [v, n] of SIZE_VALID) {
                let options = { chart: { width: v, height: v } }
                let { box, r } = getHc(options, 320)
                assert.ok(r === options, tag(v))
                assert.deepStrictEqual(box, [n, n], tag(v))
            }
        })

        it('chart.height為大於0之百分比者保留, 外框用組件height', function() {
            let options = { chart: { width: 500, height: '50%' } }
            let { box, r } = getHc(options, 320)
            assert.ok(r === options)
            assert.deepStrictEqual(box, [500, 320])
            //寬不可用者仍補寬
            for (let v of ['12.5%', '5%']) {
                assert.deepStrictEqual(getHc({ chart: { height: v } }, 320), { box: [400, 320], r: { chart: { width: 400, height: v } } }, v)
            }
            //0%、負百分比與非數字百分比視為未給
            for (let v of ['0%', '-5%', 'a%', '%', '50 % x']) {
                assert.deepStrictEqual(getHc({ chart: { width: 500, height: v } }, 320).r, { chart: { width: 500, height: 320 } }, v)
            }
        })

        it('補值時傳出複本, 就地改動內層後得到內容不同之新設定, 使用端之物件不變', function() {
            let options = Vue.observable({ chart: {}, series: [{ data: [1] }] })
            let vm = new (Vue.extend(WPlot2d))({ propsData: { options, height: 320 } })
            let a = vm.optionsEff
            options.series.push({ data: [2] })
            let b = vm.optionsEff
            assert.deepStrictEqual([a.series.length, b.series.length], [1, 2])
            assert.deepStrictEqual(Object.keys(options.chart), [])
        })

        it('未給options或給null者不渲染, 給空物件者渲染', function() {
            const has = (propsData) => mk(WPlot2d, propsData).vn.tag === 'div'
            assert.deepStrictEqual([has({}), has({ options: undefined }), has({ options: null }), has({ options: {} })], [false, false, false, true])
        })

        it('WSptLiqPlotDepth未給寬(無深度軸標題者算出NaN)時, 傳給Highcharts之寬為400', function() {
            let st = { key: 'N60', valueTitle: 'N60', depthTitle: '', depthMin: 0, depthMax: 10, height: 300, plotType: 'line+marker', item: { name: 'N60', data: [[1, 10], [5, 30]] } }
            let getOptions = (o) => findOne(mk(WSptLiqPlotDepth, { st: { ...st, ...o } }).vn, 'WPlot2d').componentOptions.propsData.options
            let options = getOptions({})
            assert.ok(Number.isNaN(options.chart.width), '前提: 未給寬時算出NaN')
            let { box, r } = getHc(options, 320)
            assert.deepStrictEqual(box, [400, 300])
            assert.deepStrictEqual([r.chart.width, r.chart.height], [400, 300])
            assert.deepStrictEqual(r.series, options.series)
            //有給寬者照用
            let given = getOptions({ width: 500 })
            assert.ok(getHc(given, 320).r === given)
            assert.ok(given.chart.width > 0)
        })

        it('WSptLiqPlotDepth未給plotType或非有效字串者, 與給line+marker相同', function() {
            let st = { key: 'N60', valueTitle: 'N60', depthTitle: '', depthMin: 0, depthMax: 10, width: 500, height: 300, item: { name: 'N60', data: [[1, 10], [5, 30]] } }
            let getSeries = (o) => findOne(mk(WSptLiqPlotDepth, { st: { ...st, ...o } }).vn, 'WPlot2d').componentOptions.propsData.options.series
            let exp = JSON.stringify(getSeries({ plotType: 'line+marker' }))
            assert.notStrictEqual(exp, JSON.stringify(getSeries({ plotType: 'marker' })), '前提: 不同繪圖型態之輸出不同')
            assert.strictEqual(JSON.stringify(getSeries({})), exp)
            for (let v of [undefined, null, '', 1, true, {}, []]) {
                assert.strictEqual(JSON.stringify(getSeries({ plotType: v })), exp, tag(v))
            }
        })

    })

    describe('cvNumCols與getCellText(數值欄之轉型與顯示)', function() {

        it('有效數字字串欄轉number, 非有效數字欄維持原字串', function() {
            let r = cvNumCols([{ a: '5', b: '0x10', c: 'Infinity', d: '1e400', e: '-' }], {})
            assert.deepStrictEqual(r.rows, [{ a: 5, b: '0x10', c: 'Infinity', d: '1e400', e: '-' }])
            assert.deepStrictEqual(r.kpHeadFilterType, { a: 'num', b: 'text', c: 'text', d: 'text', e: 'text' })
        })

        it('取位只對有效數字, 其餘原樣顯示', function() {
            for (let v of ['5', ' 5 ', 5]) {
                assert.strictEqual(getCellText(v, 1), '5.0', tag(v))
            }
            for (let v of ['-', 'NP', 'Infinity', '0x10', '1e400', '']) {
                assert.strictEqual(getCellText(v, 1), v, tag(v))
            }
            assert.strictEqual(getCellText(null, 1), '')
            assert.strictEqual(getCellText(undefined, 1), '')
        })

    })

})
