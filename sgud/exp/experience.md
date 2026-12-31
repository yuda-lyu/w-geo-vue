# 累積經驗

本檔為執行工作時特有之累積經驗,留給後續之嘗試、執行與判斷,由agent自行編列、擴充與維護.

## WSptLiqAnalysis 之表格(2026-10-20,issue #8 修正)

- 依賴鏈:`WSptLiqAnalysis` → `WTableEdit`(w-table-vue)→ `WAggridVue`(w-aggrid-vue).改表格之欄名/儲存格/提示一律用 `WTableEdit` 之 scoped slot(`head-render`、`cell-render`、`cell-tooltip`;`WTableEdit` 以 `v-if="$scopedSlots[…]"` 守衛轉傳);舊 `opt.kpHeadRender/kpCellRender/kpCellTooltip/kpHeadTooltip` 於 w-aggrid-vue 2.0.56 起已移除,只印警告不套用.
- slot 是整表單一份,對每個欄位/儲存格呼叫,須以 `props.key` 分流;一旦提供 `cell-render`,全表儲存格走 `CellSlotRenderer`(Vue vnode),不再是 ag-grid 之字串 innerHTML 路徑,故原本字串即 HTML 之值(`-err`/`-stateFS` 已 `escapeHTML`)須以 `v-html` 才與修前顯示相同.
- `cell-tooltip` slot 回傳空內容不會彈提示(空內容 md5 為空字串,`ttWAggridVue` 之 `isestr(kmsg)` 擋下),用 `v-if` 可逐欄控制.實測推翻了「空內容會退回儲存格文字而全表出現提示」之初判.
- 數值過濾:w-aggrid-vue 預設 'num' 過濾器(`agNumberColumnFilter`)比對文字值得 0 列;浮動過濾列之輸入框為 `type=number`,所以文字欄在 'num' 下根本打不進字.逐欄過濾型別走 `opt.kpHeadFilterType`(`WTableEdit` 會把 opt 其餘鍵轉給 w-aggrid-vue).
- `calcLiquefaction.calc` 對空陣列拋「無有效數據」:宿主以 `rows=[]` 掛載(資料尚未載入)即會拋;修前為 Vue render error 噪音,修後視為尚無數據不計算.計算端對 PGA 非數值、土層深度不連續等亦拋.
- `defCellAlighH: 'left'`(`anaSptLiq` 之 optTable)為 `defCellAlignH` 之拼錯,被依賴套件忽略,畫面實為置中(修前修後皆然).改正會使全表對齊由置中變靠左,屬既有 UI 變更,未擅改,留使用者裁示.
- 專案原始檔為 CRLF(`.editorconfig` end_of_line=crlf);用腳本改檔須保持 CRLF,以 Edit/Write 工具則已維持.

## 繪圖參數自動勾選與 wsemi 有效數字(2026-11-01,issue #34 與 wsemi 1.9.36 連動)

- **隱性依賴要先挖出來再動初值**:1.0.56 之「新勾選方法自動勾選其參數」並非明確設計,而是 `sptMethodsSelectsTrans` 初值為 `[]` → `calcLiquefaction` 把空方法陣列當「全部方法」(`w-geo/src/calcLiquefaction.mjs:7980-7984`)→ 首次 `sts` 含 7 法 77 項 → 全部方法之 `-FS/-PL/-stl*` 一次預勾.後來為「首次只分析一次」把初值改成 prop,預勾範圍縮到實際勾選之方法,自動勾選就壞了而無任何測試守住.教訓:改初值/預設前,先查該值為空時下游函數之行為(空 = 全部?),並為「依賴該副作用之功能」補測試.
- 修法選差異式維護(`getKeyStsSelects`:新出現鍵加入、已消失鍵移除、既有鍵維持使用者選擇),不選「把初值改回 `[]`」(違反首次只分析一次),也不選「每次分析結果覆蓋勾選」(丟掉使用者選擇).沒有勾選任何方法時 `calc` 仍以全部方法計算(結果不顯示),此時不可拿 `sts` 判斷新出現,否則全方法之鍵會被視為舊有.
- Vue 2 有副作用之 computed(`changeRows`、`changeRowsTrans`、`changeSptMethodsSelects`、`changeStsAndKeyParamSelects` 以樹根 div 之屬性綁定於同一次渲染依序求值)會有「同一輪渲染內讀到上一輪 `sts`」之過渡態:改 prop 時 `changeSptMethodsSelects` 在 `changeRowsTrans` 之後才求值,所以同一輪 `hasSelects` 已更新而 `sts` 仍舊.讀 `sts` 之邏輯須對「鍵集不變」無副作用(差異式維護天然滿足),寫回須先比對參照,否則 computed 因自身依賴被寫入而反覆觸發.
- 驗 `keyStsSelects` 不夠,要驗使用者看得到的:WCheckbox 之已勾判斷用圖示 `svg path[d=mdiCheckboxMarked]`(未勾為 `mdiCheckboxBlankOutline`,皆 import 自 `@mdi/js`);圖有無用 `.highcharts-container .highcharts-axis-title` 之文字(參數圖之值軸標題即 key,`useHTML:true`);定位 WCheckbox 根節點用 `div[tabindex="0"]` 加全文字錨定正則,不用 `getByText`(同字會命中表頭、軸標題).
- in-DOM 模板(宿主頁 `test/pages/liq-analysis.html`)無法寫 camelCase 事件名,監聽 `update:sptMethodsSelects` 須程式 `$on`;分析次數以全域 `Vue.mixin` 在 `beforeCreate` 包裝 `$options.methods.analysisCore`(須在 `Vue.use` 之前註冊;舊版無 `analysisCore` 則包 `analysis`),空列也會計次(提早返回).
- `WSptLiqAnalysis.vue` 工作樹為 CRLF(索引為 LF,`core.autocrlf=true`),Edit 工具會保留;以腳本做變異/替換多行字串時須先轉 CRLF 再比對.`git ls-files --eol` 可看,不要用 `grep -c $'\r'`(工具引號處理會得 0).
- wsemi 1.9.36 起 `dig` 以 `isenum` 檢測輸入,非有效數字(`'0x10'`、`Infinity`、`'1e400'`、`'-'`、`''`、null)回傳空字串:呼叫 `dig` 前須先確認輸入恆為有限數(如先 `cdbl` 再 `dig`;`cdbl` 為 `isnum` 否則 0,否則 lodash `toFinite`,恆有限),或先以 `isenum` 判斷、不通過者走原樣文字.`dig` 之第二參數 `idig` 亦須為非負整數(`isp0int`),否則回傳空字串——使用端 `kpDig` 給非整數/字串位數會整欄空白(本套件預設值皆整數;未處理,僅記錄).
- 全庫並行時 `quiet-run --lock` 佇列可達 8~10 條、等候 1 小時級;背景指令有 10 分鐘上限,排鎖必須 `nohup` detached;把「單元 + 全 e2e + 修前紅 + 變異 + 全套」寫成單一 session 腳本在一次鎖內序列跑完,可把排隊次數壓到一次(各階段 log 於 `tmp/geo34/log-*.txt`).

## 數值判定改用有效數字(2026-12-22,gv1087)

- `cdbl` 對非數值回 0,缺值因此被畫在深度 0:判定與轉值收斂成 `src/js/getENum.mjs`,直接把 `cdbl` 用在可能缺值之欄即有同樣問題.`getENum` 不給 `def` 預設值:呼叫端傳 `undefined`(表示沿用下游預設)時必須維持 `undefined`.
- Highcharts 自行把 `'0x10'`、`Infinity` 之類轉為圖尺寸,故 `WPlot2d` 須把「像數字但非有效數字」之 `chart.width/height` 移除,`chart.width` 之其餘非有效數字亦移除(Highcharts 之 `width` 不收百分比,`'50%'` 算成 `NaN`;百分比只適用於 `height`);`chart.height` 未給時 Highcharts 取容器高(此元件內為 400),不是組件 `height`——測試以「與未給同結果」比對,不假設尺寸.非首圖之寬另扣深度軸預留之 69px.
- `WLevelGrade` 對 `low/up` 一律 `cdbl`、`value` 為 `null` 當 0:無效門檻另給 `vLow/vUp` 欄(`keyLow/keyUp`),值無效給 `NaN`.
- 元件對拍(改前、改後各建一份 UMD):需正規化 scoped 樣式雜湊 `data-v-<8 碼>`(來源路徑不同)、wsemi 指令之亂數 id、highcharts id;先以同一建置對拍(應 0 差異)驗量法,再以改一個輸入值驗能判為不同.
- 修前紅:`git archive HEAD src` 解到暫存夾,連同 `test/`(含 `tools/`、`pages/`)做一份前綴複本再跑;宿主頁之 `vue` 相對路徑須改深度;修前不存在之模組以暫存 shim(照修前判定式)補上.
- 元件版面之相對比對(無效≡未給、字串≡number)抓不到「有效值被忽略」之改壞(兩側同樣被忽略):另加「有效值版面≠未給」或絕對尺寸斷言;土層測試資料之起深不取 0、訖深不取預設值,否則「取資料極值」與「取回退值」分不出.
- `.vue` 之 mutcheck 以 `--test-cmd` 加 `--grep "<元件名> "`、`--bail` 分元件跑(仍須同時給 `--test-files`,否則拒跑 e2e);指標土柱元件每個變異約 40～70 秒,全檔不及時以 `--max` 抽樣.

## 圖序與取全部列之欄位(2026-12-26)

- 以物件之鍵序當顯示順序,等於把順序交給資料來源:同一批資料換一種組列方式,FC 就排到 N60 之前.順序須由元件之清單決定,資料只決定[有沒有].
- [欄位取自第一列]散在四處(出圖欄、方法比較、表格欄、欄位型別),只改一處會出現[表格有欄而沒有圖].改同類規則時先以同一搜尋指令列出全部站點,並確認該指令在修前之程式碼會命中.
- 列數多時之耗時(1 萬列 × 60 欄):每格呼叫轉換函數並查 Set 即慢近兩成;改為逐欄先決定轉換函數、判型遇第一個不可轉者即停,便回到改前之水準.wsemi `getltdtkeys` 取一次鍵約 40 ms,同一流程只取一次再傳下去.單一行程之量測起伏可達一成,須以多個獨立行程交錯執行取中位與最小值.
- 判斷圖之左右順序用 `plotNames`(圖例文字)時須先去掉空白項與基準線 `FS=1`,且末圖(安全係數比較)之圖例為各方法之 `-FS`.
- 元件庫改為不畫無效項後,本套件之合併同層會把有效土層併入無效層界而一起消失:相依之[無效者怎麼畫]改變時,須查本套件有無把無效值搬到別的項目上.初次只查合併後留用之兩個值,漏了被捨去之另外兩個值(首層訖深無效時,有效土層會往上延伸);合併類之判定須四個端點都查,案例須含首、末、中間各位置.
- 以 `each(row)` 走訪一列時,有整數 `length` 欄之列會被當成陣列;以 `haskey` 查對照表時,欄名 `constructor` 會查到原型成員、空字串欄名查不到.列與對照表之鍵皆由使用端決定,只能用自有鍵.
- 同一判定(哪些值算一列)寫在三處時,各處漏的不一樣(TypedArray、String 物件).收成一個函數,並以[逐一輸入與 `getltdtkeys` 對照]之測試固定,才不會再走散.
- 選[最低級不含 0]之門檻驗[不屬任何級時無箭頭],即使程式把不屬任何級當成 0 也不會紅.驗[空值不得被當成 0]者,案例須使 0 有別的結果.
- w-geo 之方法名清單可由其拒絕訊息取得,測試拿它對照元件之預設清單,日後再更名時即轉紅.

## 輸入更新與父層重繪(2026-12-26)

- 使用端於模板內寫物件或陣列字面值,父層每次重繪都是新參照;computed 以參照判斷有無改變即每次重做.分析失敗時發 `error`、父層於 `error` 更新畫面、又重繪又分析,成為無止盡之迴圈(改前於測試頁連發 27 次,測試頁於第 20 次起不再更新畫面才止住).元件測試只從外部改 `propsData` 驗不出來,須以真父元件之模板掛載並令其重繪.
- 內容比較之三個要點:`cloneDeep` 在 computed 內執行,才會逐層讀取而使就地改內容觸發;上次之值留複本,否則就地改後兩者相同;比對用之紀錄放非響應式屬性,否則 computed 讀了自己寫入之欄位會再次觸發.
- 樹根屬性所綁之 computed 依屬性先後求值:分析排在方法勾選之前時,同一輪改方法與 rows 會先以舊方法分析一次,多發一次 `error`.分析一律排在所有存入之後.
- 方法勾選同時有使用端所給與使用者所點兩個來源:要分別記[上次使用端所給]與[目前勾選],只記其一者,不是父層重繪清掉使用者之勾選,就是 `.sync` 寫回時多分析一次.
- 分析次數要由元件外計(`window.__nAna`),只看畫面最終結果驗不出多做的次數.

## 顯示、選項讀取與元件更新(2026-12-31,gv1711)

- 審查意見所述之成因要先實跑:[欄名含句點、方括號者讀不到]不成立,lodash `get` 先認自有鍵;真正有問題者是**沒有**該自有鍵而與物件成員同名、或可拆成路徑之鍵.修法因此是[缺鍵時不再往下找],而不是[改掉全部 `get`].
- 圖設定內每次新建一個格式函數,即使內容相同也會重建整張圖:`WHighchartsVue` 比內容,而函數只能比參考.改固定參考後,以[只改一項無關之屬性,其他圖之設定須與前次相等]驗,不看畫面.
- `getOptReader` 之讀取器會留存讀過之值:放在模組層或 `data` 共用時,就地改動選項後仍讀到舊值.計算屬性內各自建立.
- 只換 `chart` 一層而共用其餘內層之淺複本,就地 `series.push` 後新舊設定內容相同而圖不更新;補寬高須用深複本.
- 下載圖片之寬為**繪圖內容之寬**,不是外框之寬(轉圖用之複本以絕對定位收縮).以外框寬 3 倍斷言會紅,而那是案例寫錯.
- e2e 之 `before` 只放寬時限而不真的啟動瀏覽器,時限不起作用:首次安裝仍落在第一個案例之時限內.須於 `before` 先啟動並關閉一次.
- `afterEach` 放[不得有 Vue 錯誤]之守門時,以修前版跑同一組測試會因 mocha 於掛鉤失敗後略過其餘案例而看不到後面之紅綠;修前版之複本須把該斷言改為只清除紀錄.
- 新舊建置對拍須正規化 `data-v-<8 碼>` 與元件庫指令之亂數屬性(`ev-*`);採信 0 差異之前先植入一個線色與一個間距之改動,確認兩者皆判為不同.
- 規則帳本曾把 `tickDigits`、`valueDig` 記為[轉傳給元件庫之屬性]而列入刻意不套,實際由本套件自己取位:列入刻意不套者須附程式出處,否則其後各輪盤點都會略過該站.
- 於 node 掛載元件之測試檔,單獨跑或各檔各佔一個行程時全綠,限制同時執行數(`--jobs 2`)之全套卻有 13 案失敗:同一行程先跑之測試檔已於沒有 DOM 時載入 Vue,而 Vue 只於載入當下判定有無 DOM;`Vue.extend` 又把建構函數存於元件設定物件,且不分是哪一份 Vue.作法為測試檔於 `before` 裝上最小 DOM 並另載入一份 Vue(`test/tools/miniDom.mjs`)、以 `loadVue(名稱, 組名)` 取得不共用之元件,`after` 還原全域物件.驗法:以 `--no-parallel` 按名稱序、反序、先載入 Vue 三種次序各跑一次單元測試.
- 變異檢查之抽樣數小於改動行數時,摘要仍可全為被殺而漏驗整行.先以試跑列出全部候選,扣除已驗之行,再只對其餘各行補驗;本輪補驗 129 行得 4 項存活,皆為測試未涵蓋之分支(深度範圍起訖相同、沒有圖例代碼、一位數百分比、鍵非字串).

## e2e(`test/e2e-liq-analysis.test.mjs`)

- 建置待測物:`test/tools/e2e-setup.mjs` 之 `buildUmd` 以 rollup 建 `WGeoVue.vue` 到 `test/_tmp/liq-analysis/`(約 15~20 秒,不覆寫版控 `dist/`);環境變數 `E2E_SRC_COMPONENTS` 指向另一份 components 資料夾可測副本(變異驗證/修前紅;副本須在專案根之下以解析 node_modules,如 `tmp/mut-xxx/src/components`,其 `../js` 一併複製).
- ag-grid 浮動過濾格無 `col-id`,以與表頭相同之 `aria-colindex` 對應;欄寬固定 200px 且欄位虛擬化,表頭欄位須以真滑鼠滾輪水平捲動(`scrollToCol`)才渲染.
- `waitRowCount` 若沿用前一個過濾之結果會立即成立而假綠:換過濾值前先清空並等回全列數.
- 讀下載之 xlsx:`getDataFromExcelFileU8Arr` 預設 `valueToString:true` 一律字串,要分辨數值/文字須傳 `valueToString:false`.
- 同時多 agent 共用 web 測試鎖(`quiet-run --lock`)會等 20~80 秒;外審與變異驗證可與 e2e 並行(外審不用鎖).
- 變異驗證腳本放 `tmp/`(非版控);13 個變異(各修正拿掉)全數轉紅,見修正報告.
