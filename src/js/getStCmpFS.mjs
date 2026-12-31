import get from 'lodash-es/get.js'
import each from 'lodash-es/each.js'
import filter from 'lodash-es/filter.js'
import map from 'lodash-es/map.js'
import getltdtkeys from 'wsemi/src/getltdtkeys.mjs'
import cvRows from './cvRows.mjs'
import getENum from './getENum.mjs'
import getRowVal from './getRowVal.mjs'
import hasPoint from './hasPoint.mjs'


function getStCmpFS(rows, depthTitle, depthMin, depthMax, depths) {

    //ks, 取自全部列之自有鍵, 第1列缺某方法之-FS者該方法仍列入
    let ks = filter(getltdtkeys(rows), (k) => {
        return k.indexOf('-FS') >= 0
    })

    //rows, 非物件之列視為無任何欄位
    rows = cvRows(rows)

    //ks, 沒有任何一點可畫之方法不列入, 使圖例不出現空線(判準同getSts之各參數圖)
    ks = filter(ks, (k) => {
        return hasPoint(depths, map(rows, (row) => getRowVal(row, k)))
    })

    //ds
    let ds = []
    each(ks, (key) => {

        //data
        let data = []
        each(depths, (depth, k) => {

            //dp, 缺深度或深度無效之列不畫點(不以0代之)
            let dp = getENum(depth, null)
            if (dp === null) {
                return true //跳出換下一個
            }

            //row
            let row = get(rows, k, {})

            //v, 缺鍵或非有效數字則使用null, 使highcharts能略過繪圖點
            let v = getENum(getRowVal(row, key), null)

            //d
            let d = [dp, v]

            //push
            data.push(d)

        })
        // console.log('data', data)

        //d
        let d = {
            name: key,
            data,
        }

        //push
        ds.push(d)

    })
    // console.log('ds', ds)

    //st
    let st = {
        key: 'All-cmpFS',
        // width: 260,
        // height: 550,
        valueTitle: 'FS',
        depthTitle,
        depthMin,
        depthMax,
        item: {
            name: 'All-cmpFS',
            data: ds,
        },
        plotType: 'line+marker',
    }
    // console.log('st', st)

    return st
}


export default getStCmpFS
