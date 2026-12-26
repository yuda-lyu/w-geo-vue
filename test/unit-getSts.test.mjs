//getSts之圖序(sgud/rule/rulebook.md R08)與取全部列之鍵(R09)之單元測試(純函數, 不起瀏覽器)
import assert from 'assert/strict'
import getSts from '../src/js/getSts.mjs'
import getStCmpFS from '../src/js/getStCmpFS.mjs'
import anaSptLiq from '../src/js/anaSptLiq.mjs'
import cvNumCols from '../src/js/cvNumCols.mjs'
import transRowsKey from '../src/js/transRowsKey.mjs'
import cvRows, { isRow } from '../src/js/cvRows.mjs'
import getltdtkeys from 'wsemi/src/getltdtkeys.mjs'
import { getRowsLiq } from './fixtures/rowsLiq.mjs'


//KEYS_FIXED, R08所定之內建順序(手寫, 不取自實作); 相鄰之兩名為轉換前後之欄名
const KEYS_FIXED = [
    'N60', 'SPTN',
    'GS', 'WC', 'rsat', 'Gt_sat', 'rd', 'Gt_dry',
    'LL', 'PI', 'PL',
    'D10', 'D30', 'D50', 'D60', 'Cu', 'Cc',
    'ctGravel', 'ctSand', 'ctSilt', 'ctClay', 'FC', 'ctFine',
    'n', 'e', 'S',
    'sv', 'svp', 'svpUsual', 'svpDesign',
]

//KP_TRANS, WSptLiqAnalysis之kpTransRowKey預設
const KP_TRANS = { 'SPTN': 'N60', 'Gt_dry': 'rd', 'Gt_sat': 'rsat', 'ctFine': 'FC', 'code': 'legendCode', 'USCS': 'soilClassification' }


//sts, keys, 以固定之其餘參數呼叫getSts
const sts = (rows, opt, kp = {}) => getSts(rows, kp, 'Depth(m)', 240, 1, opt)
const keys = (rows, opt, kp) => sts(rows, opt, kp).map((v) => v.key)

//pick, 依key取一張圖
const pick = (ss, key) => ss.find((v) => v.key === key)

//layer, 第i層之層界與取樣深度
const layer = (i) => ({ depthStart: i, depthEnd: i + 1, depth: i + 0.5 })

//reorder, 依ks之先後重建列(值不變)
const reorder = (row, ks) => Object.fromEntries(ks.map((k) => [k, row[k]]))

//freeze, 深層凍結(被改寫即拋TypeError)
const freeze = (v) => {
    if (typeof v === 'object' && v !== null) {
        Object.values(v).forEach(freeze)
        Object.freeze(v)
    }
    return v
}


describe('unit-getSts', function() {

    //列含已列欄位N60、rd、PI、FC, 未列欄位x1, 與兩方法之結果; 鍵序刻意與內建順序不同
    let row = (i) => ({ ...layer(i), 'x1': 9 + i, 'FC': 20 + i, 'rd': 17 + i, 'N60': 8 + i, 'PI': i, 'sptA-FS': 1.1 + i, 'sptA-PL': 2 + i, 'sptB-FS': 1.2 + i })
    let rows = [row(0), row(1)]
    let expect = ['Geolayer', 'N60', 'rd', 'PI', 'FC', 'x1', 'sptA-FS', 'sptA-PL', 'sptB-FS', 'All-cmpFS']

    describe('圖序(R08)', function() {

        it('已列欄位依內建順序, 未列者依首見順序接在其後; 首為土柱, 末為安全係數比較', function() {
            assert.deepEqual(keys(rows), expect)
        })

        it('內建順序之全部欄位: 資料之鍵序正放、倒放、輪轉皆得同一圖序', function() {
            let full = (i) => ({ ...layer(i), ...Object.fromEntries(KEYS_FIXED.map((k, j) => [k, j + i + 1])) })
            let rs = [full(0), full(1)]
            let ks = Object.keys(rs[0])
            let n = ks.length
            let orders = [ks, [...ks].reverse()]
            for (let j = 1; j < n; j += 5) {
                orders.push([...ks.slice(j), ...ks.slice(0, j)])
            }
            orders.forEach((o, j) => {
                assert.deepEqual(keys(rs.map((r) => reorder(r, o))), ['Geolayer', ...KEYS_FIXED, 'All-cmpFS'], `鍵序${j}`)
            })
        })

        it('已列欄位於資料內之先後不影響圖序, 各圖之內容亦不變', function() {
            let base = sts(rows)
            for (let k of ['FC', 'rd', 'N60', 'PI']) {
                let rs = rows.map((r) => ({ [k]: r[k], ...r }))
                assert.deepEqual(sts(rs), base, k)
            }
        })

        it('轉換前之欄名與轉換後者排在同一位置', function() {
            let rs = rows.map(({ N60, FC, rd, ...r }) => ({ ...r, rsat: 19, ctFine: FC, Gt_dry: rd, SPTN: N60 }))
            assert.deepEqual(keys(rs).slice(0, 6), ['Geolayer', 'SPTN', 'rsat', 'Gt_dry', 'PI', 'ctFine'])
        })

        it('比對欄位名稱, 不比對換成之標題', function() {
            let kp = { 'FC': 'FC(%)', 'x1': 'N60', 'N60': 'SPT-N' }
            assert.deepEqual(keys(rows, {}, kp).slice(0, 6), ['Geolayer', 'SPT-N', 'rd', 'PI', 'FC(%)', 'N60'])
            //keysOrder給標題者視為不存在之欄位
            assert.deepEqual(keys(rows, { keysOrder: ['FC(%)'] }, kp), keys(rows, {}, kp))
            assert.deepEqual(keys(rows, { keysOrder: ['FC'] }, kp).slice(0, 3), ['Geolayer', 'FC(%)', 'SPT-N'])
        })

        it('opt.keysOrder優先於內建順序, 可含未列於內建者', function() {
            assert.deepEqual(keys(rows, { keysOrder: ['x1', 'FC', 'sptB-FS'] }), ['Geolayer', 'x1', 'FC', 'sptB-FS', 'N60', 'rd', 'PI', 'sptA-FS', 'sptA-PL', 'All-cmpFS'])
        })

        it('土柱恆在最前, 安全係數比較恆在最後, 列於keysOrder亦同; 深度欄列入亦不出圖', function() {
            assert.deepEqual(keys(rows, { keysOrder: ['All-cmpFS', 'FC', 'depth', 'depthStart', 'depthEnd', 'Geolayer'] }), ['Geolayer', 'FC', 'N60', 'rd', 'PI', 'x1', 'sptA-FS', 'sptA-PL', 'sptB-FS', 'All-cmpFS'])
        })

        it('keysOrder內之非字串、空字串、重複、不存在之欄位略過, 不影響其餘', function() {
            //資料另有名為'5'與''之欄位, 證明數字5與空字串不因轉型或同名而被採用
            let rs = rows.map((r) => ({ ...r, '5': 1, '': 2 }))
            let ko = [5, '', null, undefined, NaN, {}, ['N60'], Symbol('PI'), 'FC', '無此欄', 'x1', 'FC']
            let r = keys(rs, { keysOrder: ko })
            assert.deepEqual(r.slice(0, 6), ['Geolayer', 'FC', 'x1', 'N60', 'rd', 'PI'])
            //'5'為整數型鍵故首見於最前, ''接在其後之各方法結果之後
            assert.deepEqual(r.slice(6), ['5', 'sptA-FS', 'sptA-PL', 'sptB-FS', '', 'All-cmpFS'])
        })

        it('keysOrder給了而不是陣列, 或opt不是一般物件, 取內建順序', function() {
            for (let v of [undefined, null, 'FC', 5, true, { 0: 'FC', length: 1 }, new Set(['FC']), () => ['FC'], []]) {
                assert.deepEqual(keys(rows, { keysOrder: v }), expect, String(v))
            }
            for (let v of [undefined, null, 'FC', 5, ['FC']]) {
                assert.deepEqual(keys(rows, v), expect, String(v))
            }
            //讀取即拋錯者亦同
            assert.deepEqual(keys(rows, {
                get keysOrder() {
                    throw new Error('x')
                }
            }), expect)
        })

        it('keysOrder給了而不是陣列時, 只於debug為true警告, 訊息不含傳入之值; 給陣列者不警告', function() {
            let msgs = []
            let funLog = (msg) => {
                msgs.push(msg)
            }
            keys(rows, { keysOrder: 'secret', funLog })
            keys(rows, { keysOrder: 'secret', funLog, debug: 'true' })
            keys(rows, { keysOrder: ['FC', 5, '', '無此欄'], funLog, debug: true })
            keys(rows, { keysOrder: null, funLog, debug: true })
            assert.deepEqual(msgs, [])
            keys(rows, { keysOrder: 'secret', funLog, debug: true })
            assert.deepEqual(msgs, ['[w-geo-vue getSts] invalid opt.keysOrder: must be an array, using default the built-in order'])
        })

        it('不更改傳入之rows、keysOrder與opt', function() {
            let rs = freeze(rows.map((r) => ({ ...r, 'PGA': 0.3, 'sptA-H1': 1 })))
            let opt = freeze({ keysOrder: ['FC', 'N60'] })
            assert.deepEqual(keys(rs, opt).slice(0, 3), ['Geolayer', 'FC', 'N60'])
            //對照: 不出圖之欄位只於內部排除, 傳入之列仍保有
            assert.equal(rs[0]['sptA-H1'], 1)
            assert.deepEqual(keys(rs, opt).filter((k) => k === 'PGA' || k === 'sptA-H1'), [])
        })

        it('夾具(液化分析輸出)之圖序固定, 打亂輸入列之鍵序亦同', function() {
            let trans = (rs) => rs.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [KP_TRANS[k] || k, v])))
            let run = (rs, o = {}) => anaSptLiq(rs, { unitSvSvp: 'MPa', methods: ['sptHBF2017', 'sptJRA2017'], ...o }).sts.map((v) => v.key)
            let ms = ['sptHBF2017', 'sptJRA2017'].flatMap((m) => ['CRR', 'CSR', 'FS', 'vstrTS', 'vstrIY', 'PL', 'stlTS', 'stlIY'].map((k) => `${m}-${k}`))
            let e = ['Geolayer', 'N60', 'GS', 'WC', 'rsat', 'rd', 'LL', 'PI', 'D10', 'D50', 'ctGravel', 'ctSand', 'ctSilt', 'ctClay', 'FC', 'e', 'sv', 'svpUsual', 'svpDesign', 'legendCode', ...ms, 'All-cmpFS']
            let rs = trans(getRowsLiq())
            assert.deepEqual(run(rs), e)
            assert.deepEqual(run(rs.map((r) => reorder(r, Object.keys(r).reverse()))), e)
            //anaSptLiq之opt.keysOrder傳至getSts
            assert.deepEqual(run(rs, { keysOrder: ['sptJRA2017-FS', 'FC'] }).slice(0, 4), ['Geolayer', 'sptJRA2017-FS', 'FC', 'N60'])
        })

    })

    describe('取全部列之鍵(R09)', function() {

        it('第一列缺某欄而其他列有值者照樣出圖, 缺鍵之列為null', function() {
            let { FC, ...r0 } = rows[0]
            let ss = sts([r0, rows[1]])
            assert.deepEqual(ss.map((v) => v.key), expect)
            assert.deepEqual(pick(ss, 'FC').item.data, [[0.5, null], [1.5, 21]])
            assert.equal(FC, 20)
        })

        it('第一列缺某方法之-FS者, 安全係數比較仍含該方法', function() {
            let { 'sptB-FS': _fs, ...r0 } = rows[0]
            let c = pick(sts([r0, rows[1]]), 'All-cmpFS').item.data
            assert.deepEqual(c, [
                { name: 'sptA-FS', data: [[0.5, 1.1], [1.5, 2.1]] },
                { name: 'sptB-FS', data: [[0.5, null], [1.5, 2.2]] },
            ])
        })

        it('只有末列有之欄位亦出圖, 未列者依全部列之首見順序', function() {
            let rs = [{ ...layer(0), b: 1 }, { ...layer(1), c: 2, b: 3 }, { ...layer(2), a: 4, c: 5 }]
            assert.deepEqual(keys(rs), ['Geolayer', 'b', 'c', 'a', 'All-cmpFS'])
        })

        it('空陣列與非陣列只得土柱與安全係數比較', function() {
            for (let rs of [[], undefined, null, 5, 'ab', { a: rows[0] }]) {
                let ss = sts(rs)
                assert.deepEqual(ss.map((v) => v.key), ['Geolayer', 'All-cmpFS'], String(rs))
                assert.deepEqual(ss.map((v) => v.item.data), [[], []], String(rs))
            }
        })

        it('非物件之列不貢獻鍵、不畫點, 不影響其他列', function() {
            for (let v of [null, undefined, 5, 'abc', ['x', 'y'], () => 1]) {
                let ss = sts([v, rows[0], v, rows[1]])
                assert.deepEqual(ss.map((s) => s.key), expect, String(v))
                assert.deepEqual(pick(ss, 'FC').item.data, [[0.5, 20], [1.5, 21]], String(v))
                assert.deepEqual([pick(ss, 'FC').depthMin, pick(ss, 'FC').depthMax], [0, 2], String(v))
                assert.deepEqual(pick(ss, 'All-cmpFS').item.data.map((d) => d.name), ['sptA-FS', 'sptB-FS'], String(v))
            }
        })

        it('TypedArray、DataView與String物件之列同為非物件之列, 其上另加之屬性亦不取', function() {
            let more = { 'depth': 0.7, 'FC': 99, 'a-FS': 99, '0': 99 }
            for (let v of [Object.assign(Float64Array.of(8), { 'depth': 0.7, 'FC': 99, 'a-FS': 99 }), Object.assign(new DataView(new ArrayBuffer(1)), more), Object.assign(Object('x'), { 'depth': 0.7, 'FC': 99, 'a-FS': 99 })]) {
                let rs = [{ ...layer(0), '0': 7, 'FC': 20, 'a-FS': 1 }, v]
                let name = Object.prototype.toString.call(v)
                let ss = sts(rs)
                assert.deepEqual(ss.map((s) => s.key), ['Geolayer', 'FC', '0', 'a-FS', 'All-cmpFS'], name)
                assert.deepEqual(pick(ss, '0').item.data, [[0.5, 7]], name)
                assert.deepEqual(pick(ss, 'FC').item.data, [[0.5, 20]], name)
                assert.deepEqual(getStCmpFS(rs, 'Depth(m)', 0, 2, [0.5, 1.5]).item.data, [{ name: 'a-FS', data: [[0.5, 1], [1.5, null]] }], name)
                assert.deepEqual(cvNumCols(rs).rows[1], {}, name)
                assert.deepEqual(transRowsKey(rs, {})[1], {}, name)
            }
        })

        it('kpCvKey只取自有鍵: 與原型成員同名之欄以欄名為標題, 空字串欄名可有標題', function() {
            let rs = [{ ...layer(0), 'constructor': 1, 'toString': 2, '': 3, 'FC': 4 }]
            let names = (kp) => sts(rs, undefined, kp).slice(1, -1).map((s) => [s.key, s.valueTitle, s.item.name])
            let same = (k) => [k, k, k]
            assert.deepEqual(names({}), [same('FC'), same('constructor'), same('toString'), same('')])
            assert.deepEqual(names(undefined), [same('FC'), same('constructor'), same('toString'), same('')])
            assert.deepEqual(names({ '': '補充值', 'constructor': '建造' }), [same('FC'), same('建造'), same('toString'), same('補充值')])
            //對照表自原型繼承之標題不取
            assert.deepEqual(names(Object.create({ 'FC': '繼承之標題' }))[0], same('FC'))
            //標題非有效字串者取欄名
            assert.deepEqual(names({ 'FC': '', 'constructor': null, 'toString': 5 }), [same('FC'), same('constructor'), same('toString'), same('')])
        })

        it('沒有任何有效層界時, 參數圖與安全係數比較之depthMin、depthMax為null', function() {
            for (let rs of [[], undefined, [null], [{ 'depthStart': 'NP', 'depthEnd': '0x10', 'depth': 1, 'FC': 2, 'a-FS': 3 }], [{ 'depth': 1, 'FC': 2, 'a-FS': 3 }]]) {
                let ss = sts(rs).slice(1)
                assert.deepEqual(ss.map((s) => [s.depthMin, s.depthMax]), ss.map(() => [null, null]), JSON.stringify(rs))
                assert.equal(ss.length, rs && rs[0] ? 3 : 1)
            }
            //只有一端有效者, 兩者皆取該值
            assert.deepEqual(sts([{ 'depthStart': 'NP', 'depthEnd': '4', 'depth': 1, 'FC': 2 }]).slice(1).map((s) => [s.depthMin, s.depthMax]), [[4, 4], [4, 4]])
        })

        it('只讀自有鍵: 原型鏈上之同名值視為缺鍵', function() {
            let rs = [{ ...layer(0), 'FC': 20, 'a-FS': 1 }, Object.assign(Object.create({ 'FC': 99, 'a-FS': 99, 'zz': 99 }), layer(1))]
            let ss = sts(rs)
            assert.deepEqual(ss.map((v) => v.key), ['Geolayer', 'FC', 'a-FS', 'All-cmpFS'])
            assert.deepEqual(pick(ss, 'FC').item.data, [[0.5, 20], [1.5, null]])
            assert.deepEqual(pick(ss, 'All-cmpFS').item.data, [{ name: 'a-FS', data: [[0.5, 1], [1.5, null]] }])
            //直接呼叫getStCmpFS者亦同
            assert.deepEqual(getStCmpFS([null, ...rs], 'Depth(m)', 0, 2, [null, 0.5, 1.5]).item.data, [{ name: 'a-FS', data: [[0.5, 1], [1.5, null]] }])
        })

        it('欄名為length或含句點者視為一般欄位', function() {
            let rs = [{ ...layer(0), 'length': 3, 'a.b': 1, 'FC': 20 }, { ...layer(1), 'length': 4, 'a.b': 2, 'FC': 21 }]
            let ss = sts(rs)
            assert.deepEqual(ss.map((v) => v.key), ['Geolayer', 'FC', 'length', 'a.b', 'All-cmpFS'])
            assert.deepEqual(pick(ss, 'length').item.data, [[0.5, 3], [1.5, 4]])
            assert.deepEqual(pick(ss, 'a.b').item.data, [[0.5, 1], [1.5, 2]])
        })

        it('anaSptLiq之表格欄位取自全部列, 缺鍵之列不補鍵', function() {
            let rs = getRowsLiq().map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [KP_TRANS[k] || k, v])))
            delete rs[0].FC
            rs[3].remark = '7'
            let r = anaSptLiq(rs, { unitSvSvp: 'MPa', methods: ['sptHBF2017'] })
            assert.ok(r.optTable.keys.includes('FC'), 'keys須含FC')
            assert.ok(r.optTable.keys.includes('remark'), 'keys須含remark')
            assert.equal(new Set(r.optTable.keys).size, r.optTable.keys.length)
            assert.deepEqual([Object.hasOwn(r.optTable.rows[0], 'FC'), Object.hasOwn(r.optTable.rows[1], 'FC')], [false, true])
            assert.deepEqual(r.optTable.rows.map((o) => o.remark), [undefined, undefined, undefined, 7, undefined, undefined, undefined, undefined])
            assert.deepEqual([r.optTable.kpHeadFilterType.FC, r.optTable.kpHeadFilterType.remark], ['num', 'num'])
            assert.ok(r.sts.some((v) => v.key === 'FC'), '須有FC圖')
        })

        it('anaSptLiq之表格每欄皆有自有之標題: 依kpHead, 無對應者(含與原型成員同名者)為欄名', function() {
            let rs = transRowsKey(getRowsLiq(), KP_TRANS).map((r, i) => ({ ...r, 'constructor': i, 'toString': i }))
            for (let [kpHead, fc] of [[{ 'FC': 'FC(%)' }, 'FC(%)'], [undefined, 'FC'], [null, 'FC']]) {
                let { keys, kpHead: kp } = anaSptLiq(rs, { unitSvSvp: 'MPa', methods: ['sptHBF2017'], kpHead }).optTable
                assert.ok(keys.includes('constructor') && keys.includes('toString'))
                assert.deepEqual(kp, Object.fromEntries(keys.map((k) => [k, k === 'FC' ? fc : k])), String(kpHead))
            }
        })

    })

    describe('列之認定(R09)', function() {

        it('是否為物件之列與getltdtkeys取鍵之對象完全一致', function() {
            let add = (v) => Object.assign(v, { zz: 1 })
            class C {}
            let vs = {
                '一般物件': [add({}), true],
                '含整數length者': [{ length: 3, zz: 1 }, true],
                '無原型物件': [add(Object.create(null)), true],
                '類別實例': [add(new C()), true],
                'Date': [add(new Date(0)), true],
                'Map': [add(new Map()), true],
                'Number物件': [add(Object(5)), true],
                '以String.prototype為原型之一般物件': [add(Object.create(String.prototype)), true],
                'Proxy': [new Proxy({ zz: 1 }, {}), true],
                'String物件': [add(Object('ab')), false],
                '改了原型之String物件': [Object.setPrototypeOf(add(Object('ab')), Object.prototype), false],
                '陣列': [add([1]), false],
                'TypedArray': [add(new Uint8Array(1)), false],
                'DataView': [add(new DataView(new ArrayBuffer(1))), false],
                '函數': [add(() => 1), false],
                'null': [null, false],
                'undefined': [undefined, false],
                '數字': [5, false],
                '字串': ['ab', false],
            }
            for (let [name, [v, b]] of Object.entries(vs)) {
                assert.equal(getltdtkeys([v]).length > 0, b, `${name}: getltdtkeys`)
                assert.equal(isRow(v), b, `${name}: isRow`)
                assert.deepEqual(Object.keys(cvRows([v])[0]), b ? Object.keys(v) : [], `${name}: cvRows`)
            }
        })

    })

    describe('輸入列之欄名轉換(R09)', function() {

        it('依對照表改名, 未列者保留原名與先後', function() {
            assert.deepEqual(transRowsKey([{ 'a': 1, 'SPTN': 2, 'b': 3 }, { 'SPTN': 4 }], { 'SPTN': 'N60' }), [{ 'a': 1, 'N60': 2, 'b': 3 }, { 'N60': 4 }])
            assert.deepEqual(Object.keys(transRowsKey([{ 'a': 1, 'SPTN': 2, 'b': 3 }], { 'SPTN': 'N60' })[0]), ['a', 'N60', 'b'])
        })

        it('對照表只取自有鍵: 與原型成員同名之欄保留原名, 空字串欄名可轉換', function() {
            let row = { 'constructor': 7, 'toString': 8, '': 9 }
            assert.deepEqual(Object.entries(transRowsKey([row], KP_TRANS)[0]), [['constructor', 7], ['toString', 8], ['', 9]])
            assert.deepEqual(Object.entries(transRowsKey([row], { '': 'x', 'toString': 'y' })[0]), [['constructor', 7], ['y', 8], ['x', 9]])
        })

        it('列有整數之length欄者不漏其他欄', function() {
            for (let n of [0, 2, 100]) {
                assert.deepEqual(transRowsKey([{ 'depth': 1, 'length': n, 'SPTN': 5 }], KP_TRANS), [{ 'depth': 1, 'length': n, 'N60': 5 }], String(n))
            }
        })

        it('非物件之列為空物件而保留列數; 無對照表者照原名; 不更改輸入', function() {
            assert.deepEqual(transRowsKey([null, 5, 'ab', ['x'], { 'a': 1 }], KP_TRANS), [{}, {}, {}, {}, { 'a': 1 }])
            for (let kp of [undefined, null, [], 5]) {
                assert.deepEqual(transRowsKey([{ 'SPTN': 1, '0': 2 }], kp), [{ 'SPTN': 1, '0': 2 }], String(kp))
            }
            let rs = freeze([{ 'SPTN': 1 }])
            assert.deepEqual(transRowsKey(rs, freeze({ 'SPTN': 'N60' })), [{ 'N60': 1 }])
        })

    })

})
