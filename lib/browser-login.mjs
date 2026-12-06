/**
 * lib/browser-login.mjs —— 用插件自己拉起的 Chrome 登录，登录完直接读 cookie
 *
 * 为什么这样做：
 *   B 站没有给第三方的网页授权（OAuth），登录态只存在于浏览器 cookie 里；
 *   读系统 Chrome 的 cookie 会被 macOS TCC 拦住。所以自己起一个独立的 Chrome
 *   （自己的 user-data-dir），用户在窗口里登录，插件通过 CDP 读它自己的 cookie。
 *
 * 只读 bilibili.com 的四个 cookie，登录成功立刻关掉窗口。
 */
import { execFile, spawn } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
]

let child = null
let port = 0

export function findChrome() {
  for (const p of CANDIDATES) if (existsSync(p)) return p
  return ''
}

export function status() {
  return { running: Boolean(child), port }
}

function killStale(marker) {
  return new Promise((resolve) => execFile('pkill', ['-f', marker], () => resolve()))
}

export async function open(home, { url = 'https://passport.bilibili.com/login' } = {}) {
  const bin = findChrome()
  if (!bin) return { ok: false, error: '没找到 Chrome / Chromium / Edge，先装一个，或用扫码登录' }
  const dir = join(home, 'browser-profile')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  const marker = 'user-data-dir=' + dir
  await killStale(marker)
  if (child) { try { child.kill() } catch { /* ignore */ } child = null }

  port = 9333
  child = spawn(bin, [
    '--user-data-dir=' + dir,
    '--remote-debugging-port=' + port,
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1180,820',
    url,
  ], { stdio: 'ignore' })
  child.on('exit', () => { child = null })

  for (let i = 0; i < 20; i++) {
    try {
      const r = await fetch('http://127.0.0.1:' + port + '/json/version', { signal: AbortSignal.timeout(800) })
      if (r.ok) return { ok: true, port }
    } catch { /* 还没起来 */ }
    await new Promise((r) => setTimeout(r, 400))
  }
  return { ok: false, error: 'Chrome 起来了但调试端口没通，重试一次或改用扫码登录' }
}

const DEFAULT_PORT = 9333

async function cdpCookies(p) {
  // 必须连到 page target：Storage 域只在 page 级可用，/json/version 给的 browser ws 会拒绝
  const list = await fetch('http://127.0.0.1:' + p + '/json/list', { signal: AbortSignal.timeout(1500) }).then((r) => r.json())
  const page = (Array.isArray(list) ? list : []).find((t) => t.type === 'page' && t.webSocketDebuggerUrl)
  if (!page) throw new Error('没有可用的 page target')
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    ws.onopen = resolve
    ws.onerror = reject
  })
  const result = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('CDP 超时')), 4000)
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data)
      if (m.id === 1) { clearTimeout(timer); resolve(m) }
    }
    ws.send(JSON.stringify({ id: 1, method: 'Storage.getCookies', params: {} }))
  })
  ws.close()
  return Array.isArray(result?.result?.cookies) ? result.result.cookies : []
}

/** 读一次 cookie；拿到 SESSDATA 就返回凭证 */
export async function read() {
  const p = port || DEFAULT_PORT
  let cookies = []
  try {
    cookies = await cdpCookies(p)
    port = p
  } catch {
    // 连不上：自己起过就是还在等，没起过就是关闭
    return child ? { state: 'waiting' } : { state: 'closed' }
  }
  const pick = (name) => {
    const hit = cookies.find((c) => c.name === name && String(c.domain || '').includes('bilibili'))
    return hit ? String(hit.value || '') : ''
  }
  const sessdata = pick('SESSDATA')
  if (!sessdata) return { state: 'waiting' }
  const sess = cookies.find((c) => c.name === 'SESSDATA' && String(c.domain || '').includes('bilibili'))
  return {
    state: 'ok',
    credential: {
      sessdata,
      bili_jct: pick('bili_jct'),
      buvid3: pick('buvid3'),
      dedeuserid: pick('DedeUserID'),
      expiresAt: Number(sess?.expires || 0) > 0 ? Number(sess.expires) : 0,
    },
  }
}

export async function close() {
  if (child) {
    try { child.kill() } catch { /* ignore */ }
    child = null
  }
  port = 0
}
