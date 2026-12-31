import { createRequire } from 'node:module'


let require = createRequire(import.meta.url)


//miniDom: 供Vue於node掛載元件之最小DOM, 只實作Vue執行期更新節點所需之操作, 不做版面與事件傳遞
//- 用途為以真父元件驗「父層重繪、就地改動、元件銷毀」後元件算出並傳給子元件之值; 真正之繪圖由e2e測試以真瀏覽器驗


//genStyle, 樣式物件: 任何樣式名皆視為支援
function genStyle() {
    return new Proxy({}, {
        has: () => true,
        get: (t, k) => {
            if (k === 'setProperty') {
                return (name, v) => {
                    t[name] = v
                }
            }
            return t[k] ?? ''
        },
    })
}


class MiniNode {

    constructor(nodeType, tagName, text = '') {
        this.nodeType = nodeType
        this.tagName = tagName
        this.text = text
        this.parentNode = null
        this.childNodes = []
        this.attrs = {}
        this.style = genStyle()
    }

    get nextSibling() {
        let ns = this.parentNode ? this.parentNode.childNodes : []
        return ns[ns.indexOf(this) + 1] ?? null
    }

    get textContent() {
        if (this.nodeType !== 1) {
            return this.text
        }
        return this.childNodes.filter((n) => n.nodeType !== 8).map((n) => n.textContent).join('')
    }

    set textContent(v) {
        if (this.nodeType !== 1) {
            this.text = String(v)
            return
        }
        this.childNodes = []
        if (v !== '') {
            this.appendChild(new MiniNode(3, undefined, String(v)))
        }
    }

    insertBefore(node, ref) {
        if (node.parentNode) {
            node.parentNode.removeChild(node)
        }
        let i = ref ? this.childNodes.indexOf(ref) : this.childNodes.length
        if (i < 0) {
            throw new Error('can not find the reference node')
        }
        this.childNodes.splice(i, 0, node)
        node.parentNode = this
        return node
    }

    appendChild(node) {
        return this.insertBefore(node, null)
    }

    removeChild(node) {
        let i = this.childNodes.indexOf(node)
        if (i < 0) {
            throw new Error('can not find the child node')
        }
        this.childNodes.splice(i, 1)
        node.parentNode = null
        return node
    }

    setAttribute(k, v) {
        this.attrs[k] = v
    }

    removeAttribute(k) {
        delete this.attrs[k]
    }

    addEventListener() {}

    removeEventListener() {}

}


/**
 * 裝上最小DOM，並於其下另載入一份Vue
 *
 * Vue只於載入當下判定有無DOM，而各測試檔可能共用同一行程(同時執行數小於檔數時)，其他檔可能已於沒有DOM時載入過Vue，故不沿用已載入者；全域物件與模組快取皆可還原，不影響其後之測試檔
 *
 * @returns {Object} 回傳物件，Vue為另載入之Vue，restore為還原window與document之函數
 */
function useMiniDom() {
    let keep = ['window', 'document'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)])
    globalThis.document = {
        createElement: (tag) => new MiniNode(1, String(tag).toUpperCase()),
        createElementNS: (ns, tag) => new MiniNode(1, tag),
        createTextNode: (text) => new MiniNode(3, undefined, String(text)),
        createComment: (text) => new MiniNode(8, undefined, String(text)),
        addEventListener() {},
        removeEventListener() {},
    }
    globalThis.window = {
        navigator: { userAgent: 'node' },
        addEventListener() {},
        removeEventListener() {},
    }

    //Vue, 載入後還原模組快取, 使其他測試檔仍取得原本之Vue
    let fp = require.resolve('vue/dist/vue.runtime.common.dev.js')
    let cached = require.cache[fp]
    delete require.cache[fp]
    let Vue = require(fp)
    delete require.cache[fp]
    if (cached) {
        require.cache[fp] = cached
    }

    let restore = () => {
        for (let [k, d] of keep) {
            if (d) {
                Object.defineProperty(globalThis, k, d)
            }
            else {
                delete globalThis[k]
            }
        }
    }

    return { Vue, restore }
}


export default useMiniDom
