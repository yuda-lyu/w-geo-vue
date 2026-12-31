//繪圖設定鍵、標題轉換與小數位數之單元測試(純函數, 不起瀏覽器): 規格為 sgud/rule/rulebook.md R07、R12~R15
import assert from 'assert/strict'
import getOptReader from 'wsemi/src/getOptReader.mjs'
import getDefAxis from '../src/js/getDefAxis.mjs'
import getDefChart from '../src/js/getDefChart.mjs'
import getDefLegend from '../src/js/getDefLegend.mjs'
import getDefOpt from '../src/js/getDefOpt.mjs'
import setLegendLoc from '../src/js/setLegendLoc.mjs'
import getCellText from '../src/js/getCellText.mjs'
import cvNumCols from '../src/js/cvNumCols.mjs'
import spc2html from '../src/js/spc2html.mjs'
import title2html from '../src/js/title2html.mjs'
import getItemVal from '../src/js/getItemVal.mjs'


const fmt = (opt, value) => getDefAxis(opt).labels.formatter.call({ value })


describe('unit-options', function() {

    describe('繪圖設定鍵', function() {

        //[函數, 鍵, 預設值, 取出該值之函數]
        const KEYS_STR = [
            [getDefAxis, 'titleFontFamily', '微軟正黑體', (o) => o.title.style.fontFamily],
            [getDefAxis, 'titleFontSize', '12pt', (o) => o.title.style.fontSize],
            [getDefAxis, 'titleColor', '#000000', (o) => o.title.style.color],
            [getDefAxis, 'labelFontFamily', '微軟正黑體', (o) => o.labels.style.fontFamily],
            [getDefAxis, 'labelFontSize', '9pt', (o) => o.labels.style.fontSize],
            [getDefAxis, 'labelColor', '#222', (o) => o.labels.style.color],
            [getDefChart, 'plotBorderColor', '#666', (o) => o.plotBorderColor],
            [getDefLegend, 'legendFontFamily', '微軟正黑體', (o) => o.itemStyle.fontFamily],
            [getDefLegend, 'legendFontSize', '9pt', (o) => o.itemStyle.fontSize],
            [getDefLegend, 'legendColor', '#222', (o) => o.itemStyle.color],
            [getDefLegend, 'legendBackgroundColor', 'rgba(255,255,255,0.75)', (o) => o.backgroundColor],
            [getDefLegend, 'legendBorderColor', '#aaa', (o) => o.borderColor],
        ]

        it('字串鍵: 有效字串照用, 未給或非有效字串者取預設', function() {
            for (let [fun, key, def, get] of KEYS_STR) {
                assert.equal(get(fun({ [key]: 'abc' })), 'abc', key)
                assert.equal(get(fun()), def, key)
                for (let v of [undefined, null, '', 5, true, {}, []]) {
                    assert.equal(get(fun({ [key]: v })), def, `${key} ${String(v)}`)
                }
            }
        })

        it('圖例之舊鍵名(legned開頭)不再讀取', function() {
            let o = getDefLegend({ legnedFontFamily: 'a', legnedFontSize: 'b', legnedColor: 'c', legnedBorderColor: 'd' })
            assert.deepEqual(o, getDefLegend())
        })

        it('useTooltip: 只接受布林值, 其餘取預設true', function() {
            assert.equal(getDefOpt({ useTooltip: false }).tooltip.enabled, false)
            for (let v of [undefined, null, 'false', 0, '', true]) {
                assert.equal(getDefOpt({ useTooltip: v }).tooltip.enabled, true, String(v))
            }
        })

        it('softMax: 有效數字轉為數字, 其餘視為未給', function() {
            assert.equal(getDefAxis({ softMax: 5 }).softMax, 5)
            assert.equal(getDefAxis({ softMax: ' 5 ' }).softMax, 5)
            assert.equal(getDefAxis({ softMax: 0 }).softMax, 0)
            for (let v of [undefined, null, '', 'x', NaN, Infinity, '0x10']) {
                assert.equal(getDefAxis({ softMax: v }).softMax, undefined, String(v))
            }
        })

        it('legendPosition: 四個可選值照用, 其餘取預設bottomleft', function() {
            let loc = (v) => {
                let o = setLegendLoc({ chart: { marginLeft: 10, marginRight: 20, marginTop: 30, marginBottom: 40 } }, { legendPosition: v })
                return [o.legend.align, o.legend.verticalAlign, o.legend.x, o.legend.y]
            }
            assert.deepEqual(loc('topleft'), ['left', 'top', 15, 35])
            assert.deepEqual(loc('topright'), ['right', 'top', -25, 35])
            assert.deepEqual(loc('bottomright'), ['right', 'bottom', -25, -45])
            for (let v of ['bottomleft', undefined, null, '', 'abc', 5]) {
                assert.deepEqual(loc(v), ['left', 'bottom', 15, -45], String(v))
            }
        })

        it('給了而無效者: debug為true時各警告一次, 訊息指出函數、鍵名與應給之值, 不含傳入之值', function() {
            let warns = (fun, ks, debug = true) => {
                getOptReader.resetWarned()
                let msgs = []
                fun({ ...Object.fromEntries(ks.map((k) => [k, 98765])), debug, funLog: (msg) => msgs.push(msg) })
                return msgs
            }
            for (let fun of [getDefAxis, getDefChart, getDefLegend]) {
                let ks = KEYS_STR.filter((v) => v[0] === fun).map((v) => v[1])
                assert.ok(ks.length > 0)
                assert.deepEqual(warns(fun, ks), ks.map((k) => `[w-geo-vue ${fun.name}] invalid opt.${k}: must be a non-empty string, using the default`))
                assert.deepEqual(warns(fun, ks, false), [])
            }
            assert.deepEqual(warns(getDefOpt, ['useTooltip']), ['[w-geo-vue getDefOpt] invalid opt.useTooltip: must be a boolean, using the default'])
            assert.deepEqual(warns((o) => setLegendLoc({}, o), ['legendPosition']), ['[w-geo-vue setLegendLoc] invalid opt.legendPosition: must be one of \'topleft\', \'topright\', \'bottomleft\', \'bottomright\', using default \'bottomleft\''])
        })

        it('圖例邊界: 駝峰寫法為有效數字(含0)即採用, 無效時才用連字號寫法', function() {
            let run = (ma, mb) => {
                let o = { 'marginLeft': ma, 'marginTop': ma, 'marginRight': ma, 'marginBottom': ma, 'margin-left': mb, 'margin-top': mb, 'margin-right': mb, 'margin-bottom': mb }
                let a = setLegendLoc({ chart: { ...o } }, { legendPosition: 'topleft' }).legend
                let b = setLegendLoc({ chart: { ...o } }, { legendPosition: 'bottomright' }).legend
                return [a.x - 5, a.y - 5, -5 - b.x, -5 - b.y]
            }
            assert.deepEqual(run(0, 40), [0, 0, 0, 0])
            assert.deepEqual(run('0', 40), [0, 0, 0, 0])
            assert.deepEqual(run(7, 40), [7, 7, 7, 7])
            assert.deepEqual(run(undefined, 40), [40, 40, 40, 40])
            assert.deepEqual(run('x', 'y'), [0, 0, 0, 0])
        })

    })

    describe('小數位數', function() {

        //非有效位數: 視為未給
        const INVALID = [undefined, null, '', 'abc', -1, 1.5, 101, NaN, Infinity, '0x10', true]

        it('軸標籤vDig: 0為整數, 非有效位數者顯示原值', function() {
            assert.deepEqual([fmt({ vDig: 0 }, 1.5), fmt({ vDig: '0' }, 1.4), fmt({ vDig: 2 }, 1.5), fmt({ vDig: '1' }, 1.25), fmt({ vDig: 100 }, 1).length], ['2', '1', '1.50', '1.3', 102])
            for (let v of INVALID) {
                assert.equal(fmt({ vDig: v }, 1.5), 1.5, String(v))
            }
        })

        it('儲存格取位: 0為整數, 非有效位數者照原值', function() {
            assert.deepEqual([getCellText('2.56', 0), getCellText('2.56', '1'), getCellText(2.5, 2)], ['3', '2.6', '2.50'])
            for (let v of INVALID) {
                assert.equal(getCellText('2.560', v), '2.560', String(v))
            }
        })

        it('表格數值欄之轉型以同一判定比對顯示文字', function() {
            //位數有效者取位後相同故轉數值; 無效者不取位, 尾零會消失故維持文字
            let rows = [{ a: '2.50' }]
            assert.deepEqual(cvNumCols(rows, { a: 1 }).rows, [{ a: 2.5 }])
            for (let v of [null, -1, 1.5, 'abc']) {
                assert.deepEqual(cvNumCols(rows, { a: v }).rows, [{ a: '2.50' }], String(v))
            }
        })

    })

    describe('spc2html(單位之平方與立方)', function() {

        it('作為單位者轉為上標', function() {
            let kp = {
                'm2': 'm<sup>2</sup>',
                'm3': 'm<sup>3</sup>',
                't/m3': 't/m<sup>3</sup>',
                'γ(kN/m2)': 'γ(kN/m<sup>2</sup>)',
                '(cm2)': '(cm<sup>2</sup>)',
                'cm3': 'cm<sup>3</sup>',
                'km2': 'km<sup>2</sup>',
                'mm2': 'mm<sup>2</sup>',
                '10m3': '10m<sup>3</sup>',
                'm2 m3': 'm<sup>2</sup> m<sup>3</sup>',
                'm2/m3': 'm<sup>2</sup>/m<sup>3</sup>',
                'γ<sub>dry</sub>(kN/m3)': 'γ<sub>dry</sub>(kN/m<sup>3</sup>)',
            }
            for (let [k, v] of Object.entries(kp)) {
                assert.equal(spc2html(k), v)
                assert.equal(spc2html(v), v)
            }
        })

        it('名稱或數字之一部份者不轉', function() {
            for (let c of ['param2', 'item2', 'depth(m20)', 'm2a', 'acm2', 'xkm3', 'PGA(g)', 'depth(m)', 'cm', 'M2', 'm4']) {
                assert.equal(spc2html(c), c)
            }
        })

        it('非字串或空字串回傳空字串', function() {
            for (let c of [undefined, null, 5, '', {}]) {
                assert.equal(spc2html(c), '')
            }
        })

    })

    describe('title2html(標題之顯示)', function() {

        it('只有上下標標籤與單位生效, 其餘照原字元', function() {
            assert.equal(title2html(`σ'<sub>v,usual</sub>(kN/m2)`), `σ'<sub>v,usual</sub>(kN/m<sup>2</sup>)`)
            assert.equal(title2html('a<sup>2</sup>'), 'a<sup>2</sup>')
            assert.equal(title2html('<b>a</b>'), '&lt;b&gt;a&lt;/b&gt;')
            assert.equal(title2html('<sub x=1>a</sub>'), '&lt;sub x=1&gt;a</sub>')
            assert.equal(title2html('a &amp; b &lt;sub&gt;'), 'a &amp;amp; b &amp;lt;sub&amp;gt;')
            assert.equal(title2html('x<y>z & m2'), 'x&lt;y&gt;z &amp; m<sup>2</sup>')
        })

        it('非字串或空字串回傳空字串', function() {
            for (let c of [undefined, null, 5, '']) {
                assert.equal(title2html(c), '')
            }
        })

    })

    describe('getItemVal(以使用端給之欄名讀值)', function() {

        it('自有鍵優先, 無自有鍵者才依路徑, 皆無者回傳預設', function() {
            assert.equal(getItemVal({ 'a.b': 1, 'a': { b: 2 } }, 'a.b', 'def'), 1)
            assert.equal(getItemVal({ a: { b: 2 } }, 'a.b', 'def'), 2)
            assert.equal(getItemVal({ a: [5] }, 'a[0]', 'def'), 5)
            assert.equal(getItemVal({ a: 1 }, 'b', 'def'), 'def')
            assert.equal(getItemVal({ a: undefined }, 'a', 'def'), 'def')
            assert.equal(getItemVal({ a: null }, 'a', 'def'), null)
            assert.equal(getItemVal({ a: 0 }, 'a', 'def'), 0)
        })

        it('與物件成員同名而無自有鍵者為缺鍵, 有自有鍵者照取', function() {
            for (let k of ['constructor', 'toString', 'valueOf', 'hasOwnProperty']) {
                assert.equal(getItemVal({}, k, 'def'), 'def', k)
                assert.equal(getItemVal({ [k]: 3 }, k, 'def'), 3, k)
            }
        })

        it('類別實例之取值子可讀', function() {
            class Layer {

                get depthStart() {
                    return 7
                }

            }
            assert.equal(getItemVal(new Layer(), 'depthStart', 'def'), 7)
        })

        it('項目為null或undefined者回傳預設', function() {
            assert.equal(getItemVal(null, 'a', 'def'), 'def')
            assert.equal(getItemVal(undefined, 'a', 'def'), 'def')
        })

    })

})
