//picStub: 轉圖與下載之替身, 由測試決定轉圖何時完成; 真正之轉圖與下載由e2e測試驗


//pic, resolve與reject為最近一次轉圖之完成與失敗函數, files為已下載之[檔名, 內容]
export let pic = { resolve: null, reject: null, files: [] }


export let domConvertToPic = () => new Promise((resolve, reject) => {
    Object.assign(pic, { resolve, reject })
})


export let downloadFileFromB64 = (name, b64) => {
    pic.files.push([name, b64])
}
