/**
 * dsh-study-desk —— 「B站学习营」host 半端（fork 自 dsh-bili-study）
 * ============================================================================
 * 它是什么：
 *   1. 设置页「B站学习营」：主题 / 学习计划 / 进度 / 笔记 / 资料 / 复习卡 / 一键「学一课」；
 *   2. 13 个工具：查进度、搜课、读字幕、自选视频、编辑单元、本地资料、存笔记、复习卡；
 *   3. 定时自动学：到点后自己找一条有字幕的视频，读进去、写笔记、出卡、写日报；
 *   4. 本地资料：加文件 / 扫文件夹 / 搜文件 → 抽文字 → 同一套笔记与复习卡；
 *   5. 一个最小权限 profile（study-desk）：自动学习轮只拿得到模型，拿不到文件/命令/网络。
 *
 * 数据都在 $DSH_HOME/study-desk/，绝不写进插件包。
 * ============================================================================
 */
import { loadHostDeps } from './lib/hostdeps.mjs'

const hostDeps = await loadHostDeps()
const z = hostDeps.z
const defineTool = hostDeps.defineTool

import { copyFileSync, existsSync, readFileSync, renameSync, rmSync, statSync, writeFileSync, mkdirSync } from 'node:fs'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { execFile } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as store from './lib/store.mjs'
import * as bili from './lib/bili.mjs'
import * as files from './lib/files.mjs'
import * as lesson from './lib/lesson.mjs'
import * as login from './lib/login.mjs'
import * as browserLogin from './lib/browser-login.mjs'
import * as desk from './lib/desk.mjs'
import { CURRICULA, classifyOne, findCurriculum } from './lib/curriculum.mjs'
import { ASK_MODE_LIST, buildAskPrompt, buildCardsPrompt, deriveCards, parseCards } from './lib/ask.mjs'
import { appendLog, clamp, clockText, dayKey, dshHome, formatDuration, nowIso, parseClock, readJson, stateDir, writeJson } from './lib/paths.mjs'

export const name = 'study-desk'
export const inject = ['webServer', 'tools', 'settings', 'llm']

export const Config = !z ? undefined : z.object({
  /** 到点自动学 */
  auto: z.boolean().default(true).extra('volatile', true),
  /** 每天几点开始学（HH:MM） */
  studyAt: z.string().default('21:00').extra('volatile', true),
  /** 每天最多学几课 */
  maxPerDay: z.natural().default(1).extra('volatile', true),
  /** 只学这个时长区间的视频（分钟） */
  minMinutes: z.natural().default(4).extra('volatile', true),
  maxMinutes: z.natural().default(75).extra('volatile', true),
  /** 每条笔记出几张复习卡 */
  cardsPerNote: z.natural().default(6).extra('volatile', true),
  /** 笔记详细程度：brief / standard / deep */
  noteLevel: z.string().default('standard').extra('volatile', true),
  /** Python（留空 = 自动找「刷B站」的 venv，再退到 PATH） */
  pythonPath: z.string().default('').extra('volatile', true),
  /** 凭证文件（留空 = 自动找自己的，再找「刷B站」的） */
  credentialPath: z.string().default('').extra('volatile', true),
  /** dsh 的 bin.js（留空 = 桌面版自动定位） */
  dshBin: z.string().default('').extra('volatile', true),
  /** 自动学习轮用哪个 profile */
  headlessProfile: z.string().default('study-desk').extra('volatile', true),
  /** 指定模型（留空 = 用 profile 默认的 deepseek-account / deepseek-flash） */
  modelProvider: z.string().default('').extra('volatile', true),
  modelName: z.string().default('').extra('volatile', true),
  /** 一课最多跑多久（分钟） */
  runTimeoutMinutes: z.natural().default(12).extra('volatile', true),
  /** 字幕最多递给模型多少字 */
  maxTranscriptChars: z.natural().default(32000).extra('volatile', true),
  /** 最多试读几条候选视频（找有字幕的） */
  probeCount: z.natural().default(4).extra('volatile', true),
  /** 搜索翻几页 */
  searchPages: z.natural().default(2).extra('volatile', true),
  /** 资料文件夹（「资料」页默认从这里扫描 / 搜索） */
  filesDir: z.string().default('').extra('volatile', true),
})

const DEFAULTS = {
  auto: true,
  studyAt: '21:00',
  maxPerDay: 1,
  minMinutes: 4,
  maxMinutes: 75,
  cardsPerNote: 6,
  noteLevel: 'standard',
  pythonPath: '',
  credentialPath: '',
  dshBin: '',
  headlessProfile: 'study-desk',
  modelProvider: '',
  modelName: '',
  runTimeoutMinutes: 12,
  maxTranscriptChars: 32000,
  probeCount: 4,
  searchPages: 2,
  filesDir: '',
}

export function apply(ctx, config) {
  const home = stateDir()
  store.ensureSeeded(home)

  let myVer = ''
  const version = () => {
    if (myVer) return myVer
    try { myVer = String(JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'package.json'), 'utf8')).version || '') } catch { myVer = '0.0.0' }
    return myVer
  }

  const log = (msg) => {
    appendLog(home, msg)
    try { ctx.logger?.info?.(`[study-desk] ${msg}`) } catch { /* 没有 logger 就算了 */ }
  }
  for (const n of hostDeps.notes) log(n)

  // ── 配置 ────────────────────────────────────────────────────────────────
  const normalize = (src, base) => {
    const out = { ...base }
    for (const k of Object.keys(base)) {
      const v = src?.[k]
      if (v === undefined || v === null) continue
      if (typeof base[k] === 'boolean') { if (typeof v === 'boolean') out[k] = v }
      else if (typeof base[k] === 'number') { const n = Number(v); if (Number.isFinite(n)) out[k] = n }
      else if (typeof base[k] === 'string') { if (typeof v === 'string') out[k] = v }
    }
    return out
  }
  const clampPatch = (p) => {
    const out = { ...p }
    if ('maxPerDay' in out) out.maxPerDay = clamp(out.maxPerDay, 0, 6)
    if ('minMinutes' in out) out.minMinutes = clamp(out.minMinutes, 1, 120)
    if ('maxMinutes' in out) out.maxMinutes = clamp(out.maxMinutes, 2, 300)
    if ('cardsPerNote' in out) out.cardsPerNote = clamp(out.cardsPerNote, 0, 12)
    if ('runTimeoutMinutes' in out) out.runTimeoutMinutes = clamp(out.runTimeoutMinutes, 1, 60)
    if ('maxTranscriptChars' in out) out.maxTranscriptChars = clamp(out.maxTranscriptChars, 4000, 60000)
    if ('probeCount' in out) out.probeCount = clamp(out.probeCount, 1, 6)
    if ('searchPages' in out) out.searchPages = clamp(out.searchPages, 1, 5)
    if ('noteLevel' in out && !['brief', 'standard', 'deep'].includes(String(out.noteLevel))) out.noteLevel = 'standard'
    if ('studyAt' in out) {
      const s = String(out.studyAt || '').trim()
      out.studyAt = /^\d{1,2}:\d{2}$/.test(s) ? s : '21:00'
    }
    if ('minMinutes' in out && 'maxMinutes' in out && out.maxMinutes <= out.minMinutes) out.maxMinutes = out.minMinutes + 10
    return out
  }

  const cfgFile = join(home, 'config.json')
  let touched = new Set()
  const settingsRows = () => {
    try { return ctx.settings?.describe?.() || [] } catch { return [] }
  }
  const settingsRow = () => settingsRows().find((r) => r && (
    r.ns === 'study-desk' || r.id === 'study-desk' || String(r.ns || '').endsWith(':study-desk')
  ))
  const loadCfg = () => {
    const local = readJson(cfgFile, {}) || {}
    const row = settingsRow()
    let out = normalize(row?.value && typeof row.value === 'object' ? row.value : config, { ...DEFAULTS })
    out = normalize(local, out)
    out = normalize(row?.user || {}, out)
    for (const k of touched) if (k in local) out[k] = local[k]
    return clampPatch(out)
  }
  const cfg = loadCfg()
  const refreshCfg = () => Object.assign(cfg, loadCfg())

  const persistCfg = async (patch) => {
    const clean = clampPatch(patch)
    Object.assign(cfg, clean)
    for (const k of Object.keys(clean)) if (k in DEFAULTS) touched.add(k)
    writeJson(cfgFile, { ...readJson(cfgFile, {}), ...clean })
    let hostOk = true
    try {
      const row = settingsRow()
      if (row?.ns && typeof ctx.settings?.update === 'function') {
        await ctx.settings.update(row.ns, clean, row.revision)
      }
    } catch (e) {
      hostOk = false
      log('写 DSH 原生设置失败（本地已保存）：' + String(e?.message ?? e))
    }
    return { ok: true, hostOk, cfg: { ...cfg } }
  }

  // ── 运行（同一时间只跑一课）─────────────────────────────────────────────
  let activeRun = null
  const pendingLogins = new Map()
  const startLesson = ({ topicKey = '', source = 'manual', bvid = '' } = {}) => {
    if (activeRun) return { started: false, busy: true, error: '上一课还没跑完' }
    if (store.readRun(home).running) return { started: false, busy: true, error: '上一课还没跑完' }
    refreshCfg()
    const opts = { cfg: { ...cfg }, home, topicKey, source, bvid: String(bvid || ''), log: (m) => log(m) }
    const run = lesson.runLesson(opts)
      .then((r) => {
        log(r.ok ? `学完一课：${r.title || r.bvid}（${r.cards} 张卡）` : `这一课没成：${r.error || r.busy}`)
        return r
      })
      .catch((e) => ({ ok: false, error: String(e?.message ?? e) }))
      .finally(() => { activeRun = null })
    activeRun = run
    return { started: true, hint: '已经开跑。用 bili_study_status 看进度，或等它自己写进日报。' }
  }

  /** 总结一份本地资料；也可以给 query + folder 让它先自己搜一条 */
  const startFileLesson = async ({ topicKey = '', source = 'manual', path = '', materialId = '', query = '', folder = '' } = {}) => {
    if (activeRun) return { started: false, busy: true, error: '上一课还没跑完' }
    if (store.readRun(home).running) return { started: false, busy: true, error: '上一课还没跑完' }
    refreshCfg()
    let usePath = String(path || '')
    if (!usePath && !materialId && String(query || '').trim()) {
      const dir = String(folder || cfg.filesDir || '').trim()
      if (!dir) return { started: false, error: '还没有设置资料文件夹：去「设置 → 资料文件夹」填一个，或直接给文件路径' }
      const found = await files.search(cfg, dir, String(query).trim(), 5)
      if (!found.ok) return { started: false, error: found.error || '搜索失败' }
      const hit = (found.results || [])[0]
      if (!hit) return { started: false, error: `在 ${dir} 里没搜到「${query}」` }
      usePath = hit.path
    }
    if (!usePath && !materialId) return { started: false, error: '给一个文件路径 / 资料 id，或 query + folder' }
    const opts = { cfg: { ...cfg }, home, topicKey, path: usePath, materialId, source, log: (m) => log(m) }
    const run = lesson.runFileLesson(opts)
      .then((r) => {
        log(r.ok ? `总结完资料：${r.title}（${r.cards} 张卡）` : `这份资料没成：${r.error || r.busy}`)
        return r
      })
      .catch((e) => ({ ok: false, error: String(e?.message ?? e) }))
      .finally(() => { activeRun = null })
    activeRun = run
    return { started: true, path: usePath, hint: '正在读文件、写笔记，约 1-3 分钟。' }
  }

  // ── 状态汇总 ────────────────────────────────────────────────────────────
  const topicBrief = (t) => {
    const plan = Array.isArray(t.plan) ? t.plan : []
    const done = plan.filter((u) => u.status === 'done').length
    const cur = store.currentUnit(t)
    // 学习台要能连下去：手动挑中的 + 队列里还没学的；看完和跳过的都不再占位
    // 学习台要能连下去，也要能回看：跳过的才不占位
    const picks = store.queueFor(home, t.id)
      .filter((q) => q && q.bvid && q.status !== 'skipped')
      .map((q) => ({
        bvid: q.bvid, title: q.title, up: q.up, duration: q.duration, status: q.status, unitId: q.unitId || '',
      }))
    return {
      id: t.id,
      name: t.name,
      keywords: t.keywords || [],
      goal: t.goal || '',
      stats: t.stats || {},
      progress: { done, total: plan.length, current: cur ? cur.title : '' },
      plan,
      picks,
    }
  }

  let credCheck = { at: 0, ok: false, uname: '' }
  /** 真实校验一次凭证（60 秒缓存），「文件在」不等于「能登录」 */
  async function credentialState() {
    const now = Date.now()
    // 到期时间从文件里读，很便宜；不要跟着 whoami 的缓存一起被跳过
    let expiresAt = ''
    try {
      const f = bili.resolveCredPath(cfg, home)
      if (f) expiresAt = String(JSON.parse(readFileSync(f, 'utf8')).expiresAt || '')
    } catch { /* 没写过期时间就算了 */ }
    const daysLeft = expiresAt ? Math.floor((new Date(expiresAt).getTime() - Date.now()) / 86400000) : null
    if (credCheck.at && now - credCheck.at < 60_000) {
      return { verified: Boolean(credCheck.ok), uname: credCheck.uname || '', expiresAt, daysLeft }
    }
    const who = await bili.whoami(cfg, home).catch(() => null)
    credCheck = { at: now, ok: Boolean(who && who.loggedIn), uname: who?.uname || '' }
    return { verified: Boolean(credCheck.ok), uname: credCheck.uname || '', expiresAt, daysLeft }
  }

  const status = () => {
    const sum = store.summary(home)
    const run = sum.run
    return {
      ok: true,
      version: version(),
      now: nowIso(),
      today: dayKey(),
      home,
      run,
      running: Boolean(run.running),
      state: sum.state,
      cards: sum.cards,
      topics: sum.topics.map(topicBrief),
      notes: sum.notes.slice(0, 8),
      materials: store.listMaterials(home, { limit: 50 }),
      materialCounts: (() => {
        const list = store.listMaterials(home, { limit: 100000 })
        return {
          total: list.length,
          new: list.filter((m) => m.status === 'new').length,
          summarized: list.filter((m) => m.status === 'summarized').length,
          failed: list.filter((m) => m.status === 'failed').length,
        }
      })(),
      due: store.dueCards(home, 3),
      config: { ...cfg },
      environment: lesson.environment(cfg),
      todayDigest: sum.today,
    }
  }

  // ── 工具 ────────────────────────────────────────────────────────────────
  const textOutput = {
    schema: { type: 'object', properties: {}, additionalProperties: true },
    render: (_args, value) => [{
      type: 'text',
      text: typeof value === 'string' ? value : JSON.stringify(value, null, 2),
    }],
  }
  const safe = (v) => {
    if (v === undefined || v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return v
    try { return JSON.parse(JSON.stringify(v)) } catch { return String(v) }
  }
  const tool = (spec) => ctx.tools.register(defineTool({
    ...spec,
    output: spec.output || textOutput,
    async execute(args, exec) {
      try {
        return safe(await spec.execute(args || {}, exec))
      } catch (e) {
        return { ok: false, error: String(e?.message ?? e) }
      }
    },
  }))

  tool({
    name: 'bili_study_status',
    description: '看「B站学习营」的进度：今天学了几课、连续天数、待复习卡、各主题与单元进度、下一课学什么。'
      + '学完一课 / 想知道有没有在跑时，先看它。',
    parameters: {},
    execute() { return status() },
  })

  tool({
    name: 'bili_study_topics',
    description: '管理学习主题：action=list（默认）/ add（name, keywords[], goal）/ update（id, name?）/ remove（id）。',
    parameters: {
      action: { type: 'string', description: 'list / add / update / remove' },
      id: { type: 'string', description: '主题 id（update / remove 用）' },
      name: { type: 'string', description: '主题名，如「自动控制原理」' },
      keywords: { type: 'array', items: { type: 'string' }, description: '搜课关键词' },
      goal: { type: 'string', description: '学习目标（一句话）' },
    },
    execute(args) {
      const action = String(args.action || 'list')
      if (action === 'add') {
        const t = store.addTopic(home, { name: args.name, keywords: args.keywords || [], goal: args.goal || '' })
        return { ok: true, topic: topicBrief(t) }
      }
      if (action === 'update') {
        const t = store.updateTopic(home, String(args.id || ''), { name: args.name, keywords: args.keywords, goal: args.goal })
        return { ok: true, topic: topicBrief(t) }
      }
      if (action === 'remove') {
        store.removeTopic(home, String(args.id || ''))
        return { ok: true, removed: String(args.id || '') }
      }
      return { ok: true, topics: store.loadTopics(home).map(topicBrief) }
    },
  })

  tool({
    name: 'bili_study_search',
    description: '按关键词搜 B 站视频（不下载、不判断值不值得）。返回 bvid / 标题 / UP / 时长 / 播放量。'
      + '想看某个视频的内容用 bili_study_watch。',
    parameters: {
      keyword: { type: 'string', description: '搜索关键词' },
      limit: { type: 'number', description: '返回几条（默认 15，最大 40）' },
      order: { type: 'string', description: 'click=播放 / pubdate=最新 / totalrank=综合' },
    },
    async execute(args) {
      const r = await bili.search(cfg, home, String(args.keyword || ''), {
        pages: 1,
        order: String(args.order || 'click'),
        limit: clamp(args.limit || 15, 1, 40),
      })
      return r
    },
  })

  tool({
    name: 'bili_study_watch',
    description: '「看」一条视频：取回标题 / UP / 时长 / 简介 + 完整字幕原文（带时间轴）。'
      + '这是学习素材；读完后用 bili_study_note_save 把笔记存进学习库。没有字幕会明确告诉你。',
    parameters: {
      bvid: { type: 'string', description: 'BV 号' },
      maxChars: { type: 'number', description: '字幕最多返回多少字（默认 30000）' },
    },
    async execute(args) {
      const r = await bili.material(cfg, home, String(args.bvid || '').trim(), clamp(args.maxChars || 30000, 4000, 60000))
      if (r && r.lines) delete r.lines   // 正文已经含时间戳，别把 lines 再发一遍
      return r
    },
  })

  tool({
    name: 'bili_study_note_save',
    description: '把一份学习笔记存进学习库（对话里学完就用它）。需要 bvid + summary；markdown 是你写的正文（可空）；'
      + 'cards 是复习卡数组，每项 "问题||答案"。笔记会写进 notes/<主题>/<bvid>.md，并生成复习卡。',
    parameters: {
      bvid: { type: 'string', description: 'BV 号' },
      topicId: { type: 'string', description: '主题 id（留空 = 第一个主题）' },
      summary: { type: 'string', description: '一句话总结' },
      markdown: { type: 'string', description: '笔记正文（Markdown）' },
      cards: { type: 'array', items: { type: 'string' }, description: '"问题||答案" 的数组' },
    },
    async execute(args) {
      const info = await bili.videoInfo(cfg, home, String(args.bvid || '').trim())
      if (!info.ok) return info
      refreshCfg()
      const topic = store.findTopic(home, String(args.topicId || ''))
      if (!topic) return { ok: false, error: '没有这个主题' }
      const unit = store.currentUnit(topic)
      const cards = (Array.isArray(args.cards) ? args.cards : [])
        .map((s) => String(s || '').split('||'))
        .map(([q, a]) => ({ q: String(q || '').trim(), a: String(a || '').trim() }))
        .filter((c) => c.q && c.a)
      const saved = store.saveNote(home, {
        topic,
        unit,
        info,
        source: 'chat',
        markdown: String(args.markdown || ''),
        lesson: { summary: String(args.summary || ''), cards },
      })
      store.writeDigest(home, {
        time: clockText(),
        title: `《${info.title}》`,
        lines: [
          `主题：${topic.name}${unit ? ' · 单元：' + unit.title : ''}`,
          args.summary ? `一句话：${args.summary}` : '',
          `视频：${info.up || '未知 UP'} · ${formatDuration(info.duration)} · https://www.bilibili.com/video/${info.bvid}`,
          `笔记：notes/${topic.id}/${info.bvid}.md · 新复习卡 ${saved.cards.length} 张`,
        ],
      })
      return { ok: true, note: saved.note, cards: saved.cards.length, file: saved.file }
    },
  })

  tool({
    name: 'bili_study_notes',
    description: '看学习笔记：给 bvid 或 noteId 读全文；否则列最近的笔记。',
    parameters: {
      bvid: { type: 'string', description: 'BV 号（可选）' },
      topicId: { type: 'string', description: '只看某个主题（可选）' },
      limit: { type: 'number', description: '列几条（默认 10）' },
    },
    execute(args) {
      const key = String(args.bvid || args.noteId || '').trim()
      if (key) {
        const n = store.readNote(home, key)
        return n ? { ok: true, ...n } : { ok: false, error: '没有这条笔记：' + key }
      }
      return {
        ok: true,
        notes: store.listNotes(home, { topicId: String(args.topicId || ''), limit: clamp(args.limit || 10, 1, 100) }),
      }
    },
  })

  tool({
    name: 'bili_study_review',
    description: '复习卡：action=due（默认，取到期卡片）/ grade（cardId, grade：0=再来一次 1=困难 2=一般 3=简单）。',
    parameters: {
      action: { type: 'string', description: 'due / grade' },
      cardId: { type: 'string', description: '卡片 id' },
      grade: { type: 'number', description: '0-3' },
      limit: { type: 'number', description: '取几张（默认 5）' },
    },
    execute(args) {
      const action = String(args.action || 'due')
      if (action === 'grade') {
        const r = store.gradeCard(home, String(args.cardId || ''), clamp(args.grade ?? 2, 0, 3))
        return { ok: true, ...r }
      }
      const cards = store.dueCards(home, clamp(args.limit || 5, 1, 30))
      return { ok: true, count: cards.length, cards, stats: store.cardStats(home) }
    },
  })

  tool({
    name: 'bili_study_learn',
    description: '立刻学一课：自己找一条有字幕的 B 站视频 → 读字幕 → 写笔记 → 出复习卡 → 写日报。'
      + '在后台跑（约 1-4 分钟）。传 bvid 就学这条指定视频（不受时长范围限制）。',
    parameters: {
      topicId: { type: 'string', description: '学哪个主题（留空 = 第一个）' },
      bvid: { type: 'string', description: '指定要学的 BV 号（可留空，留空则自动找课）' },
    },
    execute(args) {
      refreshCfg()
      return startLesson({ topicKey: String(args.topicId || ''), source: 'manual', bvid: String(args.bvid || '') })
    },
  })

  tool({
    name: 'bili_study_pick',
    description: '自选视频：action=list（默认）/ add / remove。add 时给 bvid 或 B 站链接（可带 topicId），'
      + '加进「自选视频」后自动课时会优先学它；也可以直接 bili_study_learn 指定这条。',
    parameters: {
      action: { type: 'string', description: 'list / add / remove' },
      topicId: { type: 'string', description: '主题 id（留空 = 第一个）' },
      bvid: { type: 'string', description: 'BV 号或 B 站视频链接' },
      url: { type: 'string', description: 'B 站视频链接（bvid 的别名）' },
    },
    async execute(args) {
      refreshCfg()
      const topic = store.findTopic(home, String(args.topicId || ''))
      if (!topic) return { ok: false, error: '没有这个主题' }
      const action = String(args.action || 'list')
      if (action === 'list') {
        return { ok: true, topic: { id: topic.id, name: topic.name }, picks: store.selectedVideos(home, topic.id) }
      }
      const raw = String(args.bvid || args.url || '')
      const m = /(BV[0-9A-Za-z]{10})/.exec(raw)
      if (!m) return { ok: false, error: '没认出 BV 号：贴 BV 号或完整视频链接都行' }
      const bvid = m[1]
      if (action === 'remove') {
        const removed = store.unpinVideo(home, topic.id, bvid)
        return { ok: removed, removed: bvid }
      }
      const mat = await bili.material(cfg, home, bvid, 4000)
      if (!mat.ok) return mat
      const hasSubtitle = Boolean(mat.subtitle?.ok && mat.subtitle?.text)
      store.pinVideo(home, topic.id, {
        bvid: mat.info.bvid, title: mat.info.title, up: mat.info.up, duration: mat.info.duration,
      })
      return {
        ok: true,
        pick: { bvid: mat.info.bvid, title: mat.info.title, up: mat.info.up, duration: mat.info.duration },
        hasSubtitle,
        warning: hasSubtitle ? '' : '这条视频没有字幕，学的时候会失败；建议换一条有 AI 字幕的。',
      }
    },
  })

  tool({
    name: 'bili_study_plan',
    description: '编辑学习内容（单元）：action=list / add（title）/ update（title 或 status）/ remove / current（设为下一课）。'
      + '学习内容完全由你定，不再只吃默认路线。',
    parameters: {
      action: { type: 'string', description: 'list / add / update / remove / current' },
      topicId: { type: 'string', description: '主题 id（留空 = 第一个）' },
      unitId: { type: 'string', description: '单元 id（update/remove/current 用）' },
      title: { type: 'string', description: '单元名' },
      status: { type: 'string', description: 'todo / doing / done' },
    },
    execute(args) {
      refreshCfg()
      const topic = store.findTopic(home, String(args.topicId || ''))
      if (!topic) return { ok: false, error: '没有这个主题' }
      const action = String(args.action || 'list')
      try {
        if (action === 'add') store.addPlanUnit(home, topic.id, String(args.title || ''))
        else if (action === 'update') store.updatePlanUnit(home, topic.id, String(args.unitId || ''), { title: args.title, status: args.status })
        else if (action === 'remove') store.removePlanUnit(home, topic.id, String(args.unitId || ''))
        else if (action === 'current') store.setCurrentUnit(home, topic.id, String(args.unitId || ''))
        const fresh = store.findTopic(home, topic.id)
        return { ok: true, topic: topicBrief(fresh) }
      } catch (e) {
        return { ok: false, error: String(e?.message ?? e) }
      }
    },
  })

  tool({
    name: 'bili_study_files',
    description: '本地资料库：action=list（默认）/ add（path，可带 topicId）/ remove（id）/ read（path 或 id，返回抽出的文字）。'
      + '支持 txt/md/csv/json/代码/html/ipynb/docx/pptx/xlsx/epub/pdf（PDF 已内置 pypdf；扫描件会明确报读不到）。',
    parameters: {
      action: { type: 'string', description: 'list / add / remove / read' },
      path: { type: 'string', description: '文件路径' },
      id: { type: 'string', description: '资料 id' },
      topicId: { type: 'string', description: '归属主题（留空 = 第一个）' },
      maxChars: { type: 'number', description: 'read 时最多返回多少字（默认 30000）' },
    },
    async execute(args) {
      refreshCfg()
      const action = String(args.action || 'list')
      if (action === 'list') {
        const list = store.listMaterials(home, { limit: 300 })
        return { ok: true, count: list.length, materials: list, filesDir: cfg.filesDir || '' }
      }
      if (action === 'remove') {
        const m = store.findMaterial(home, String(args.id || args.path || ''))
        if (!m) return { ok: false, error: '资料库里没有这条' }
        store.removeMaterial(home, m.id)
        return { ok: true, removed: m.id, name: m.name }
      }
      if (action === 'read') {
        let p = String(args.path || '')
        if (!p && args.id) p = store.findMaterial(home, String(args.id))?.path || ''
        if (!p) return { ok: false, error: '给 path 或 id' }
        const r = await files.read(cfg, p, clamp(args.maxChars || 30000, 2000, 60000))
        return r
      }
      // add
      const topic = store.findTopic(home, String(args.topicId || ''))
      if (!topic) return { ok: false, error: '没有这个主题' }
      const p = String(args.path || '').trim()
      if (!p) return { ok: false, error: '给文件路径' }
      const info = await files.info(cfg, p)
      if (!info.ok) return info
      if (!info.supported) return { ok: false, error: `暂不支持这个格式：${info.ext}` }
      const rec = store.addMaterial(home, {
        id: files.idForPath(info.path),
        topicId: topic.id,
        path: info.path,
        name: info.name,
        ext: info.ext,
        size: info.size,
        mtime: info.mtime,
      })
      return { ok: true, material: rec, topic: { id: topic.id, name: topic.name } }
    },
  })

  tool({
    name: 'bili_study_file_search',
    description: '在资料文件夹里搜文件（文件名 + 正文）。给 query；folder 留空就用设置里的「资料文件夹」。'
      + '返回匹配的文件与片段，之后可以用 bili_study_file_learn 总结。',
    parameters: {
      query: { type: 'string', description: '搜索词' },
      folder: { type: 'string', description: '在哪个文件夹里搜（留空 = 设置里的资料文件夹）' },
      limit: { type: 'number', description: '返回几条（默认 10）' },
    },
    async execute(args) {
      refreshCfg()
      const dir = String(args.folder || cfg.filesDir || '').trim()
      if (!dir) return { ok: false, error: '还没有资料文件夹：在设置里填「资料文件夹」，或传 folder' }
      const q = String(args.query || '').trim()
      if (!q) return { ok: false, error: 'query 不能为空' }
      return files.search(cfg, dir, q, clamp(args.limit || 10, 1, 50))
    },
  })

  tool({
    name: 'bili_study_file_learn',
    description: '总结一份本地资料：给 path 或 id 直接总结；也可以给 query + folder，让它自己搜一条再总结。'
      + '在后台跑（约 1-3 分钟），笔记和复习卡会进学习库。',
    parameters: {
      path: { type: 'string', description: '文件路径' },
      id: { type: 'string', description: '资料 id' },
      query: { type: 'string', description: '没给 path 时：先按这个搜索资料文件夹' },
      folder: { type: 'string', description: '搜索用的文件夹（留空 = 设置里的资料文件夹）' },
      topicId: { type: 'string', description: '归到哪个主题（留空 = 第一个）' },
    },
    async execute(args) {
      return startFileLesson({
        topicKey: String(args.topicId || ''),
        source: 'manual',
        path: String(args.path || ''),
        materialId: String(args.id || ''),
        query: String(args.query || ''),
        folder: String(args.folder || ''),
      })
    },
  })

  // ── HTTP API ────────────────────────────────────────────────────────────
  const sendJson = (res, code, obj) => {
    try {
      const body = JSON.stringify(obj)
      res.statusCode = code
      res.setHeader('content-type', 'application/json; charset=utf-8')
      res.setHeader('cache-control', 'no-store')
      res.end(body)
    } catch { try { res.end() } catch { /* 忽略 */ } }
  }
  const readBody = (req) => new Promise((resolve) => {
    let raw = ''
    req.on('data', (c) => { raw += c; if (raw.length > 4_000_000) { try { req.destroy() } catch { /* 忽略 */ } } })
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}) } catch { resolve({}) }
    })
    req.on('error', () => resolve({}))
  })

  const sameOriginOk = (req) => {
    try {
      const host = String(req.headers.host || '')
      if (!host) return true
      if (!/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i.test(host)) return false
      const pick = String(req.headers.origin || req.headers.referer || '')
      if (!pick) return true
      try {
        const u = new URL(pick)
        return String(u.host || '').toLowerCase() === host.toLowerCase()
      } catch { return false }
    } catch { return false }
  }
  const getConnection = () => {
    for (const fn of [
      () => (typeof ctx.get === 'function' ? ctx.get('connection') : null),
      () => Reflect.get(ctx, 'connection'),
    ]) {
      try {
        const c = fn()
        if (c && typeof c.requestRejection === 'function') return c
      } catch { /* 换下一个 */ }
    }
    return null
  }
  const fenceReject = (req, res) => {
    const conn = getConnection()
    if (!conn) return false
    try {
      const rejection = conn.requestRejection({ headers: req.headers })
      if (rejection === undefined) return false
      res.statusCode = typeof rejection === 'number' ? rejection : 403
      try { res.end() } catch { /* 忽略 */ }
      return true
    } catch {
      res.statusCode = 403
      try { res.end() } catch { /* 忽略 */ }
      return true
    }
  }

  const handle = async (req, res, url) => {
    const path = url.pathname.replace(/^\/api\/bili-study/, '') || '/'
    refreshCfg()

    if (req.method === 'POST' && path === '/data/reset') {
      // 先把整个目录改名备份，再把 config.json 放回，其余数据清空
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
      const bak = join(dirname(home), 'study-desk.bak-' + stamp)
      // 保留设置与登录态，其余（主题/内容/笔记/卡片/运行记录/日志）都清掉
      const keep = {}
      for (const name of ['config.json', 'bili_credential.json']) {
        try {
          const fp = join(home, name)
          if (existsSync(fp)) keep[name] = readFileSync(fp, 'utf8')
        } catch { /* 读不到就不保留 */ }
      }
      try {
        if (existsSync(home)) renameSync(home, bak)
        // 登录用的 Chrome profile 有几百 MB，且清空后要重建，不留在备份里
        const bprof = join(bak, 'browser-profile')
        if (existsSync(bprof)) rmSync(bprof, { recursive: true, force: true })
      } catch (e) {
        return sendJson(res, 500, { ok: false, error: '备份失败，未清空：' + String(e && e.message || e) })
      }
      try {
        mkdirSync(home, { recursive: true })
        for (const [name, text] of Object.entries(keep)) writeFileSync(join(home, name), text)
        // 空 topics.json = 明确「清空过」，阻止首启种子重建默认主题
        writeFileSync(join(home, 'topics.json'), JSON.stringify({ version: 1, topics: [] }))
      } catch (e) {
        return sendJson(res, 500, { ok: false, error: '目录重建失败：' + String(e && e.message || e), backup: bak })
      }
      log('数据已清空，备份在 ' + bak)
      return sendJson(res, 200, { ok: true, backup: bak })
    }

    if (req.method === 'GET' && path === '/status') {
      if (url.searchParams.get('refresh') === '1') credCheck = { at: 0 }
      const base = status()
      const cred = await credentialState()
      return sendJson(res, 200, { ...base, credentialVerified: cred.verified, credentialUser: cred.uname, credentialExpiresAt: cred.expiresAt || '', credentialDaysLeft: cred.daysLeft })
    }

    if (req.method === 'GET' && path === '/content') {
      const q = (k, d = '') => String(url.searchParams.get(k) || d)
      const r = desk.query(home, {
        q: q('q'),
        kind: q('kind', 'all'),
        status: q('status', 'all'),
        tag: q('tag'),
        sort: q('sort', 'recent'),
        page: clamp(Number(url.searchParams.get('page')) || 1, 1, 9999),
        pageSize: clamp(Number(url.searchParams.get('pageSize')) || 8, 1, 100),
      })
      return sendJson(res, 200, { ok: true, ...r, tags: desk.allTags(home) })
    }

    if (req.method === 'POST' && path === '/ask') {
      const body = await readBody(req)
      if (!body) return sendJson(res, 400, { ok: false, error: '缺参数' })
      let provider = String(cfg.modelProvider || '').trim()
      let model = String(cfg.modelName || '').trim()
      if (!provider) {
        try {
          const ps = ctx.llm.listProviders()
          const p0 = Array.isArray(ps) ? ps[0] : null
          const pid = typeof p0 === 'string' ? p0 : (p0 && (p0.provider || p0.id || p0.name))
          if (pid) provider = String(pid)
        } catch { /* 没配就后面报错 */ }
      }
      if (provider && !model) {
        try {
          const ms = await ctx.llm.listModels(provider)
          const m0 = Array.isArray(ms) ? ms[0] : null
          const mid = typeof m0 === 'string' ? m0 : (m0 && (m0.id || m0.model))
          if (mid) model = String(mid)
        } catch { /* 拿不到就让下面报错 */ }
      }
      if (!provider || !model) return sendJson(res, 400, { ok: false, error: '还没选模型：在设置页填 Provider 与模型，或留空用宿主默认' })
      const topicId = String(body.topicId || '')
      const bvid = String(body.bvid || '')
      let title = String(body.title || '')
      let unitName = ''
      try {
        const t = store.loadTopics(home).find((x) => x.id === topicId)
        const v = t ? store.queueFor(home, t.id).find((q) => q.bvid === bvid) : null
        if (v && v.title) title = v.title
        if (v && v.unitId) {
          const u = (t.plan || []).find((x) => x.id === v.unitId)
          if (u) unitName = u.title
        }
      } catch { /* 上下文拿不到就用传进来的标题 */ }
      let noteMd = ''
      try {
        const n = bvid ? store.readNote(home, bvid) : null
        noteMd = (n && n.markdown) || String(body.note || '')
      } catch { noteMd = String(body.note || '') }
      const prompt = buildAskPrompt({
        mode: String(body.mode || 'plain'),
        question: String(body.question || ''),
        title, unit: unitName, note: noteMd,
      })
      let answer = ''
      let failure = ''
      try {
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), 90000)
        try {
          for await (const chunk of ctx.llm.stream({
            provider, model,
            messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }],
            signal: controller.signal,
          })) {
            if (!chunk) continue
            const kind = String(chunk.type || chunk.kind || '')
            if (/reason|think/i.test(kind)) continue
            if (chunk.block && /reason|think/i.test(String(chunk.block.type || ''))) continue
            const t = chunk.text ?? chunk.delta?.text ?? chunk.delta
            if (typeof t === 'string') answer += t
            if (chunk.kind === 'error' || chunk.type === 'error') {
              failure = String(chunk.failure?.code || chunk.failure?.message || '模型报错')
              break
            }
            if (chunk.kind === 'finish' || chunk.type === 'finish') break
          }
        } finally { clearTimeout(timer) }
      } catch (err) {
        failure = String(err && err.message || err)
      }
      if (!answer.trim() && failure) return sendJson(res, 502, { ok: false, error: '模型没答上来：' + failure })
      if (!answer.trim()) return sendJson(res, 502, { ok: false, error: '模型返回了空内容，重试一次' })
      return sendJson(res, 200, { ok: true, answer: answer.trim(), modes: ASK_MODE_LIST })
    }

    if (req.method === 'POST' && path === '/content/unit') {
      const body = await readBody(req)
      if (!body || !body.key) return sendJson(res, 400, { ok: false, error: '缺 key' })
      try {
        const r = store.assignItemToUnit(home, String(body.topicId || ''), String(body.key), String(body.unitId || ''))
        return sendJson(res, 200, { ok: true, ...r })
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: String(err && err.message || err) })
      }
    }

    if (req.method === 'POST' && path === '/content/tags') {
      const body = await readBody(req)
      try {
        const out = desk.setTags(home, body || {})
        return sendJson(res, 200, { ok: true, ...out })
      } catch (e) {
        return sendJson(res, 400, { ok: false, error: String(e?.message ?? e) })
      }
    }

    if (req.method === 'POST' && path === '/content/bulk-unit') {
      const body = await readBody(req)
      const topicId = String(body?.topicId || '')
      const keys = Array.isArray(body?.keys) ? body.keys.map(String) : []
      const unitId = String(body?.unitId || '')
      if (!topicId) return fail(res, 400, '没有指定主题')
      if (!keys.length) return fail(res, 400, '没有选中任何条目')
      const done = []
      const missed = []
      for (const key of keys) {
        try {
          store.assignItemToUnit(home, topicId, key, unitId)
          done.push(key)
        } catch {
          missed.push(key)
        }
      }
      return sendJson(res, 200, { ok: true, moved: done.length, missed })
    }

    if (req.method === 'POST' && path === '/curriculum/apply') {
      const body = await readBody(req)
      const c = findCurriculum(body?.id || body?.name || '')
      if (!c) return fail(res, 400, '没有这套教学资源')
      const r = store.applyCurriculum(home, c)
      return sendJson(res, 200, { ok: true, ...r })
    }

    if (req.method === 'GET' && path === '/curriculum') {
      return sendJson(res, 200, {
        ok: true,
        list: CURRICULA.map((c) => ({ id: c.id, name: c.name, subject: c.subject, stage: c.stage, units: c.units.length, materials: (c.materials || []).length })),
      })
    }

    if (req.method === 'POST' && path === '/classify') {
      const body = await readBody(req)
      const topic = store.loadTopics(home).find((t) => t.id === String(body?.topicId || ''))
      if (!topic) return fail(res, 404, '没有这个主题')
      const c = findCurriculum(topic.name) || CURRICULA[0]
      const unitIds = new Set((topic.plan || []).map((u) => u.id))
      const rows = desk.listContent(home).filter((r) => !r.unitId || !unitIds.has(r.unitId))
      const suggest = []
      for (const r of rows) {
        const hit = classifyOne(r.title || r.name || '', c, { kind: r.kind === 'file' ? 'file' : 'video' })
        if (hit) suggest.push({ key: r.ref || r.bvid || r.id, title: r.title || r.name, ...hit })
      }
      return sendJson(res, 200, { ok: true, suggest })
    }

    if (req.method === 'POST' && path === '/content/bulk') {
      const body = await readBody(req)
      try {
        const kind = body && body.op === 'remove' ? 'remove' : 'tags'
        const out = kind === 'remove' ? desk.bulkRemove(home, body || {}) : desk.bulkSetTags(home, body || {})
        return sendJson(res, 200, { ok: true, ...out })
      } catch (e) {
        return sendJson(res, 400, { ok: false, error: String(e?.message ?? e) })
      }
    }


    // 站内播放：代理 B 站 的 durl / DASH 分轨直链，注入 UA/Referer（浏览器自己发会被 403）
    const mediaCache = new Map()
    const dashOf = async (bvid, qn) => {
      const key = bvid + ':' + qn
      const hit = mediaCache.get(key)
      if (hit && Date.now() - hit.at < 60_000) return hit.data
      const r = await bili.playurl(cfg, home, bvid, qn, 'dash')
      mediaCache.set(key, { at: Date.now(), data: r })
      return r
    }

    if (req.method === 'GET' && path === '/vendor/dash.js') {
      const file = join(import.meta.dirname || '', 'vendor', 'dash.all.min.js')
      let body = ''
      try { body = readFileSync(file, 'utf8') } catch { body = '' }
      if (!body) return sendJson(res, 404, { ok: false, error: '没找到 dash.js' })
      res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'public, max-age=86400' })
      return res.end(body)
    }

    if (req.method === 'GET' && path === '/mpd') {
      const bvid = String(url.searchParams.get('bvid') || '').trim()
      const qn = Number(url.searchParams.get('qn') || 80)
      if (!bvid) return sendJson(res, 400, { ok: false, error: '缺 bvid' })
      const r = await dashOf(bvid, qn)
      if (!r || r.ok === false || !r.video) return sendJson(res, 502, { ok: false, error: (r && r.error) || '没取到 DASH 流' })
      const esc = (v) => String(v || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
      const vurl = '/api/bili-study/media?bvid=' + encodeURIComponent(bvid) + '&qn=' + qn + '&track=video'
      const aurl = '/api/bili-study/media?bvid=' + encodeURIComponent(bvid) + '&qn=' + qn + '&track=audio'
      const v = r.video
      const a = r.audio
      const xml = '<?xml version="1.0" encoding="UTF-8"?>' +
        '<MPD xmlns="urn:mpeg:dash:schema:mpd:2011" profiles="urn:mpeg:dash:profile:isoff-on-demand:2011" type="static" mediaPresentationDuration="PT' + r.duration + 'S" minBufferTime="PT2S">' +
        '<Period start="PT0S">' +
        '<AdaptationSet mimeType="video/mp4" segmentAlignment="true" startWithSAP="1" subsegmentAlignment="true" subsegmentStartsWithSAP="1">' +
        '<Representation id="' + v.id + '" codecs="' + esc(v.codecs) + '" bandwidth="' + (v.bandwidth || 0) + '" width="' + v.width + '" height="' + v.height + '">' +
        '<BaseURL>' + esc(vurl) + '</BaseURL>' +
        '<SegmentBase indexRange="' + esc(v.index) + '"><Initialization range="' + esc(v.init) + '"/></SegmentBase>' +
        '</Representation></AdaptationSet>' +
        (a
          ? '<AdaptationSet mimeType="audio/mp4" segmentAlignment="true" startWithSAP="1">' +
            '<Representation id="' + a.id + '" codecs="' + esc(a.codecs) + '" bandwidth="' + (a.bandwidth || 0) + '">' +
            '<BaseURL>' + esc(aurl) + '</BaseURL>' +
            '<SegmentBase indexRange="' + esc(a.index) + '"><Initialization range="' + esc(a.init) + '"/></SegmentBase>' +
            '</Representation></AdaptationSet>'
          : '') +
        '</Period></MPD>'
      res.writeHead(200, { 'content-type': 'application/dash+xml; charset=utf-8', 'cache-control': 'no-store' })
      return res.end(xml)
    }

    if (req.method === 'GET' && path === '/media') {
      const bvid0 = String(url.searchParams.get('bvid') || '').trim()
      const qn0 = Number(url.searchParams.get('qn') || 80)
      if (!bvid0) return sendJson(res, 400, { ok: false, error: '缺 bvid' })
      const track = String(url.searchParams.get('track') || '')
      let target = ''
      if (track) {
        const r = await dashOf(bvid0, qn0)
        const one = track === 'audio' ? r && r.audio : r && r.video
        if (!one || !one.url) return sendJson(res, 502, { ok: false, error: '这条没有 ' + track + ' 流' })
        target = one.url
      }
      const headers = {
        'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',
        referer: 'https://www.bilibili.com/',
      }
      if (req.headers.range) headers.range = req.headers.range
      if (!target) {
        const r = await bili.playurl(cfg, home, bvid0, qn0)
        if (!r || r.ok === false || !(r.urls || []).length) {
          return sendJson(res, 502, { ok: false, error: (r && r.error) || '没取到播放地址' })
        }
        target = r.urls[0]
      }
      let upstream
      try {
        upstream = await fetch(target, { headers })
      } catch (e) {
        return sendJson(res, 502, { ok: false, error: '连不上视频源：' + String(e && e.message || e) })
      }
      if (!upstream.ok || !upstream.body) {
        return sendJson(res, 502, { ok: false, error: '视频源返回 ' + upstream.status })
      }
      const pass = ['content-type', 'content-length', 'content-range', 'accept-ranges', 'last-modified', 'etag']
      const out = {}
      for (const k of pass) { const v2 = upstream.headers.get(k); if (v2) out[k] = v2 }
      if (!out['accept-ranges']) out['accept-ranges'] = 'bytes'
      res.writeHead(upstream.status === 206 ? 206 : 200, out)
      pipeline(Readable.fromWeb(upstream.body), res).catch(() => {})
      return
    }

    if (false) {
      const bvid = String(url.searchParams.get('bvid') || '').trim()
      const qn = Number(url.searchParams.get('qn') || 80)
      if (!bvid) return sendJson(res, 400, { ok: false, error: '缺 bvid' })
      const r = await bili.playurl(cfg, home, bvid, qn)
      if (!r || r.ok === false || !(r.urls || []).length) {
        return sendJson(res, 502, { ok: false, error: (r && r.error) || '没取到播放地址' })
      }
      const target = r.urls[0]
      const headers = {
        'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',
        referer: 'https://www.bilibili.com/',
      }
      if (req.headers.range) headers.range = req.headers.range
      let upstream
      try {
        upstream = await fetch(target, { headers })
      } catch (e) {
        return sendJson(res, 502, { ok: false, error: '连不上视频源：' + String(e && e.message || e) })
      }
      if (!upstream.ok || !upstream.body) {
        return sendJson(res, 502, { ok: false, error: '视频源返回 ' + upstream.status })
      }
      const pass = ['content-type', 'content-length', 'content-range', 'accept-ranges', 'last-modified', 'etag']
      const out = {}
      for (const k of pass) { const v = upstream.headers.get(k); if (v) out[k] = v }
      if (!out['accept-ranges']) out['accept-ranges'] = 'bytes'
      res.writeHead(upstream.status === 206 ? 206 : 200, out)
      // 用 pipeline 管销毁：手写 cancel 会撞上 ReadableStream is locked 并把进程带崩
      pipeline(Readable.fromWeb(upstream.body), res).catch(() => {})
      return
    }

    if (req.method === 'GET' && path === '/log') {
      const n = clamp(Number(url.searchParams.get('lines')) || 40, 1, 400)
      const file = join(home, 'study.log')
      let text = ''
      try { text = readFileSync(file, 'utf8') } catch { text = '' }
      const lines = text.split('\n').filter(Boolean).slice(-n)
      return sendJson(res, 200, { ok: true, lines })
    }

    if (req.method === 'GET' && path === '/run') return sendJson(res, 200, { ok: true, run: store.readRun(home) })

    if (req.method === 'GET' && path === '/environment') {
      return sendJson(res, 200, { ok: true, environment: lesson.environment(cfg), config: { ...cfg } })
    }

    if (req.method === 'GET' && path === '/notes') {
      const topicId = String(url.searchParams.get('topic') || '')
      const limit = clamp(Number(url.searchParams.get('limit')) || 20, 1, 200)
      return sendJson(res, 200, { ok: true, notes: store.listNotes(home, { topicId, limit }) })
    }

    if (req.method === 'GET' && path === '/note') {
      const id = String(url.searchParams.get('id') || url.searchParams.get('bvid') || '')
      const n = store.readNote(home, id)
      return n ? sendJson(res, 200, { ok: true, ...n }) : sendJson(res, 404, { ok: false, error: '没有这条笔记' })
    }

    if (req.method === 'POST' && path === '/note/save') {
      const body = await readBody(req)
      try {
        const topic = store.findTopic(home, String(body.topicId || ''))
        if (!topic) return sendJson(res, 400, { ok: false, error: '没有这个主题' })
        const bvid = String(body.bvid || '').trim()
        const rec = store.queueFor(home, topic.id).find((v) => v && v.bvid === bvid)
        if (!rec) return sendJson(res, 404, { ok: false, error: '这个主题里没有这条视频' })
        const unit = store.currentUnit(topic)
        const markdown = String(body.markdown || '')
        let cards = []
        let cardSource = 'none'
        // 笔记够长就先让模型出卡；模型不可用或格式坏了，按小标题兜底
        if (markdown.trim().length >= 60) {
          let provider = String(cfg.modelProvider || '').trim()
          let model = String(cfg.modelName || '').trim()
          if (!provider) {
            try {
              const ps = ctx.llm.listProviders()
              const p0 = Array.isArray(ps) ? ps[0] : null
              const pid = typeof p0 === 'string' ? p0 : (p0 && (p0.provider || p0.id || p0.name))
              if (pid) provider = String(pid)
            } catch { /* 交给兜底 */ }
          }
          if (provider && !model) {
            try {
              const ms = await ctx.llm.listModels(provider)
              const m0 = Array.isArray(ms) ? ms[0] : null
              const mid = typeof m0 === 'string' ? m0 : (m0 && (m0.id || m0.model))
              if (mid) model = String(mid)
            } catch { /* 交给兜底 */ }
          }
          if (provider && model) {
            try {
              const prompt = buildCardsPrompt({ title: rec.title || bvid, unit: unit && unit.title, note: markdown })
              let text = ''
              const controller = new AbortController()
              const timer = setTimeout(() => controller.abort(), 60000)
              try {
                for await (const chunk of ctx.llm.stream({
                  provider, model,
                  messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }],
                  signal: controller.signal,
                })) {
                  if (!chunk) continue
                  const kind = String(chunk.type || chunk.kind || '')
                  if (/reason|think/i.test(kind)) continue
                  if (chunk.block && /reason|think/i.test(String(chunk.block.type || ''))) continue
                  const t = chunk.text ?? chunk.delta?.text ?? chunk.delta
                  if (typeof t === 'string') text += t
                  if (chunk.kind === 'finish' || chunk.type === 'finish') break
                }
              } finally { clearTimeout(timer) }
              cards = parseCards(text)
              if (cards.length) cardSource = 'model'
            } catch { cards = [] }
          }
        }
        if (!cards.length) {
          cards = deriveCards(markdown)
          if (cards.length) cardSource = 'outline'
        }
        const saved = store.saveNote(home, {
          topic,
          unit,
          info: { bvid, title: rec.title || bvid, up: rec.up || '', duration: rec.duration || 0 },
          source: 'desk',
          markdown,
          lesson: { summary: String(body.summary || ''), cards },
        })
        return sendJson(res, 200, { ok: true, file: saved.file, note: saved.note, cards: saved.cards.length, cardSource })
      } catch (e) {
        return sendJson(res, 400, { ok: false, error: String(e?.message ?? e) })
      }
    }

    if (req.method === 'POST' && path === '/config') {
      const body = await readBody(req)
      const r = await persistCfg(body.patch || {})
      return sendJson(res, 200, r)
    }

    if (req.method === 'POST' && path === '/topic') {
      const body = await readBody(req)
      try {
        let out
        if (body.action === 'add') out = store.addTopic(home, body)
        else if (body.action === 'update') out = store.updateTopic(home, String(body.id || ''), body)
        else if (body.action === 'remove') { store.removeTopic(home, String(body.id || '')); out = { ok: true } }
        else throw new Error('未知 action')
        return sendJson(res, 200, { ok: true, topic: out.id ? topicBrief(out) : out })
      } catch (e) {
        return sendJson(res, 400, { ok: false, error: String(e?.message ?? e) })
      }
    }

    if (req.method === 'POST' && path === '/learn') {
      const body = await readBody(req)
      return sendJson(res, 200, startLesson({ topicKey: String(body.topicId || ''), source: 'manual', bvid: String(body.bvid || '') }))
    }

    if (req.method === 'POST' && path === '/pick') {
      const body = await readBody(req)
      const text = String(body.bvid || body.url || '')
      // 分享文案常是「【标题】 https://b23.tv/xxxx」，先把短链换成真实地址再认 BV
      let bvid = (/(BV[0-9A-Za-z]{10})/.exec(text) || [])[1] || ''
      if (!bvid) {
        const short = (/https?:\/\/b23\.tv\/[A-Za-z0-9]+/.exec(text) || [])[0]
        if (short) {
          try {
            const r = await fetch(short, { redirect: 'manual', headers: { 'user-agent': 'Mozilla/5.0' } })
            const loc = r.headers.get('location') || ''
            bvid = (/(BV[0-9A-Za-z]{10})/.exec(loc) || [])[1] || ''
          } catch { /* 解析失败走下面的提示 */ }
        }
      }
      if (!bvid) return sendJson(res, 400, { ok: false, error: '没认出 BV 号：贴完整链接、b23.tv 短链或 BV 号都行' })
      let topic = store.findTopic(home, String(body.topicId || ''))
      // 还没有主题就顺手建一个，别让用户先跑一趟目录页
      if (!topic) topic = store.addTopic(home, { name: '我的学习', keywords: [] })
      if (body.action === 'remove') {
        return sendJson(res, 200, { ok: store.unpinVideo(home, topic.id, String(body.bvid || '')) })
      }
      const mat = await bili.material(cfg, home, bvid, 4000)
      if (!mat.ok) return sendJson(res, 200, mat)
      const hasSubtitle = Boolean(mat.subtitle?.ok && mat.subtitle?.text)
      store.pinVideo(home, topic.id, {
        bvid: mat.info.bvid, title: mat.info.title, up: mat.info.up, duration: mat.info.duration,
      })
      return sendJson(res, 200, {
        ok: true,
        pick: { bvid: mat.info.bvid, title: mat.info.title, up: mat.info.up, duration: mat.info.duration },
        hasSubtitle,
        warning: hasSubtitle ? '' : '这条视频没有字幕，学的时候会失败',
      })
    }

    if (req.method === 'POST' && path === '/plan') {
      const body = await readBody(req)
      const topic = store.findTopic(home, String(body.topicId || ''))
      if (!topic) return sendJson(res, 400, { ok: false, error: '没有这个主题' })
      try {
        if (body.action === 'add') store.addPlanUnit(home, topic.id, String(body.title || ''))
        else if (body.action === 'update') store.updatePlanUnit(home, topic.id, String(body.unitId || ''), { title: body.title, status: body.status })
        else if (body.action === 'remove') store.removePlanUnit(home, topic.id, String(body.unitId || ''))
        else if (body.action === 'current') store.setCurrentUnit(home, topic.id, String(body.unitId || ''))
        return sendJson(res, 200, { ok: true, topic: topicBrief(store.findTopic(home, topic.id)) })
      } catch (e) {
        return sendJson(res, 400, { ok: false, error: String(e?.message ?? e) })
      }
    }

    if (req.method === 'GET' && path === '/files') {
      const topicId = String(url.searchParams.get('topic') || '')
      const list = store.listMaterials(home, { topicId, limit: 300 })
      return sendJson(res, 200, { ok: true, materials: list, count: list.length, filesDir: cfg.filesDir || '' })
    }

    if (req.method === 'POST' && path === '/file') {
      const body = await readBody(req)
      try {
        if (body.action === 'remove') {
          const m = store.findMaterial(home, String(body.id || body.path || ''))
          if (!m) return sendJson(res, 404, { ok: false, error: '资料库里没有这条' })
          store.removeMaterial(home, m.id)
          return sendJson(res, 200, { ok: true, removed: m.id })
        }
        const topic = store.findTopic(home, String(body.topicId || ''))
        if (!topic) return sendJson(res, 400, { ok: false, error: '没有这个主题' })
        const p = String(body.path || '').trim()
        if (!p) return sendJson(res, 400, { ok: false, error: '给文件路径' })
        const info = await files.info(cfg, p)
        if (!info.ok) return sendJson(res, 200, info)
        if (!info.supported) return sendJson(res, 200, { ok: false, error: `暂不支持这个格式：${info.ext}` })
        const rec = store.addMaterial(home, {
          id: files.idForPath(info.path),
          topicId: topic.id,
          path: info.path,
          name: info.name,
          ext: info.ext,
          size: info.size,
          mtime: info.mtime,
        })
        return sendJson(res, 200, { ok: true, material: rec })
      } catch (e) {
        return sendJson(res, 400, { ok: false, error: String(e?.message ?? e) })
      }
    }

    if (req.method === 'GET' && path === '/files/scan') {
      const dir = String(url.searchParams.get('folder') || cfg.filesDir || '').trim()
      if (!dir) return sendJson(res, 400, { ok: false, error: '先设置资料文件夹，或传 folder' })
      const limit = clamp(Number(url.searchParams.get('limit')) || 200, 1, 500)
      return sendJson(res, 200, await files.scan(cfg, dir, limit))
    }

    if (req.method === 'GET' && path === '/files/search') {
      const dir = String(url.searchParams.get('folder') || cfg.filesDir || '').trim()
      const q = String(url.searchParams.get('query') || '').trim()
      if (!dir) return sendJson(res, 400, { ok: false, error: '先设置资料文件夹，或传 folder' })
      if (!q) return sendJson(res, 400, { ok: false, error: 'query 不能为空' })
      const limit = clamp(Number(url.searchParams.get('limit')) || 10, 1, 50)
      return sendJson(res, 200, await files.search(cfg, dir, q, limit))
    }

    if (req.method === 'POST' && path === '/file-learn') {
      const body = await readBody(req)
      const r = await startFileLesson({
        topicKey: String(body.topicId || ''),
        source: 'manual',
        path: String(body.path || ''),
        materialId: String(body.id || ''),
        query: String(body.query || ''),
        folder: String(body.folder || ''),
      })
      return sendJson(res, 200, r)
    }

    if (req.method === 'GET' && path === '/review') {
      const limit = clamp(Number(url.searchParams.get('limit')) || 10, 1, 50)
      return sendJson(res, 200, { ok: true, cards: store.dueCards(home, limit), stats: store.cardStats(home) })
    }

    if (req.method === 'POST' && path === '/review') {
      const body = await readBody(req)
      try {
        const r = store.gradeCard(home, String(body.cardId || ''), clamp(body.grade ?? 2, 0, 3))
        return sendJson(res, 200, { ok: true, ...r })
      } catch (e) {
        return sendJson(res, 400, { ok: false, error: String(e?.message ?? e) })
      }
    }

    // 浏览器里登录过 B 站的人，直接把 cookie 贴进来，不必用手机扫码
    if (req.method === 'POST' && path === '/login/manual') {
      const body = await readBody(req)
      const sessdata = String(body.sessdata || '').trim()
      const bili_jct = String(body.bili_jct || '').trim()
      const buvid3 = String(body.buvid3 || '').trim()
      const dedeuserid = String(body.dedeuserid || '').trim()
      if (!sessdata) return sendJson(res, 400, { ok: false, error: 'SESSDATA 不能为空' })
      try {
        // 先写临时文件校验，通过了才覆盖正式凭证，避免贴错一串就把原来的登录态冲掉
        const tmp = join(home, 'bili_credential.pending.json')
        const write = login.saveCredential
        const pending = { sessdata, bili_jct, buvid3, dedeuserid }
        const tmpFile = join(home, 'bili_credential.pending.json')
        const fs = await import('node:fs')
        fs.writeFileSync(tmpFile, JSON.stringify(pending))
        const who = await bili.whoami({ ...cfg, credentialPath: tmpFile }, home).catch(() => null)
        if (!who || who.loggedIn === false) {
          try { fs.unlinkSync(tmpFile) } catch { /* ignore */ }
          return sendJson(res, 200, { ok: false, error: '这串 SESSDATA 无效或已过期，重新登录后再复制一次' })
        }
        const file = write(home, pending)
        try { fs.unlinkSync(tmpFile) } catch { /* ignore */ }
        await persistCfg({ credentialPath: file })
        credCheck = { at: 0 }
        log('粘贴登录成功：' + file)
        return sendJson(res, 200, { ok: true, file, uname: who?.uname || '' })
      } catch (e) {
        return sendJson(res, 200, { ok: false, error: '保存失败：' + String(e?.message ?? e) })
      }
    }

    // 插件自己起一个 Chrome 让用户登录，登录完直接读 cookie（不碰系统 Chrome）
    if (req.method === 'POST' && path === '/login/browser/open') {
      const r = await browserLogin.open(home)
      return sendJson(res, 200, r.ok ? { ok: true, port: r.port } : { ok: false, error: r.error })
    }

    if (req.method === 'GET' && path === '/login/browser/status') {
      const r = await browserLogin.read()
      if (r.state !== 'ok') return sendJson(res, 200, { ok: true, state: r.state })
      try {
        const file = login.saveCredential(home, r.credential)
        await persistCfg({ credentialPath: file })
        await browserLogin.close()
        const who = await bili.whoami({ ...cfg, credentialPath: file }, home).catch(() => null)
        if (who && who.loggedIn === false) {
          return sendJson(res, 200, { ok: false, state: 'invalid', error: '读到了 cookie 但校验没过，重新登录一次' })
        }
        credCheck = { at: 0 }
        log('浏览器登录成功：' + file)
        return sendJson(res, 200, { ok: true, state: 'ok', uname: who?.uname || '' })
      } catch (e) {
        return sendJson(res, 200, { ok: false, state: 'error', error: '保存失败：' + String(e?.message ?? e) })
      }
    }

    if (req.method === 'POST' && path === '/login/browser/close') {
      await browserLogin.close()
      return sendJson(res, 200, { ok: true })
    }

    // 用系统浏览器打开 B 站，让用户在浏览器里登录
    if (req.method === 'POST' && path === '/open-bili') {
      execFile('open', ['https://www.bilibili.com'], () => {})
      return sendJson(res, 200, { ok: true })
    }

    if (req.method === 'POST' && path === '/login/start') {
      try {
        const r = await login.start()
        if (!r.ok) return sendJson(res, 200, r)
        const now = Date.now()
        for (const [k, v] of pendingLogins) if (now - v.at > 10 * 60_000) pendingLogins.delete(k)
        pendingLogins.set(r.key, { at: now })
        return sendJson(res, 200, { ok: true, key: r.key, url: r.url, qr: r.qr })
      } catch (e) {
        return sendJson(res, 200, { ok: false, error: '出码失败：' + String(e?.message ?? e) })
      }
    }

    if (req.method === 'POST' && path === '/login/poll') {
      const body = await readBody(req)
      const key = String(body.key || '')
      if (!key) return sendJson(res, 400, { ok: false, state: 'error', error: '缺少 key' })
      if (!pendingLogins.has(key)) return sendJson(res, 200, { ok: false, state: 'expired', error: '二维码已失效，请重新出码' })
      try {
        const r = await login.poll(key)
        if (r.state === 'ok') {
          const file = login.saveCredential(home, r.credential)
          pendingLogins.delete(key)
          await persistCfg({ credentialPath: file })
          const who = await bili.whoami({ ...cfg, credentialPath: file }, home).catch(() => ({}))
          credCheck = { at: 0 }
          log('扫码登录成功：' + file)
          return sendJson(res, 200, { ok: true, state: 'ok', file, uname: who?.uname || '', loggedIn: who?.loggedIn !== false })
        }
        if (r.state === 'expired' || !r.ok) pendingLogins.delete(key)
        return sendJson(res, 200, r)
      } catch (e) {
        return sendJson(res, 200, { ok: false, state: 'error', error: '轮询失败：' + String(e?.message ?? e) })
      }
    }

    if (req.method === 'POST' && path === '/import-credential') {
      try {
        const src = join(dshHome(), 'bili-duty', 'bili_credential.json')
        if (!existsSync(src)) return sendJson(res, 200, { ok: false, error: '没找到「刷B站」的凭证。它没装或没登录的话，用下面的扫码或粘贴方式登录。' })
        const dst = join(home, 'bili_credential.json')
        copyFileSync(src, dst)
        await persistCfg({ credentialPath: dst })
        return sendJson(res, 200, { ok: true, file: dst })
      } catch (e) {
        return sendJson(res, 500, { ok: false, error: String(e?.message ?? e) })
      }
    }

    if (req.method === 'POST' && path === '/check-login') {
      const r = await bili.whoami(cfg, home)
      return sendJson(res, 200, r)
    }

    if (req.method === 'GET' && path === '/search') {
      const keyword = String(url.searchParams.get('keyword') || '').trim()
      if (!keyword) return sendJson(res, 400, { ok: false, error: 'keyword 不能为空' })
      const r = await bili.search(cfg, home, keyword, { pages: 1, order: 'click', limit: 12 })
      return sendJson(res, 200, r)
    }

    if (req.method === 'GET' && path === '/digest') {
      const day = String(url.searchParams.get('day') || '').trim() || dayKey()
      return sendJson(res, 200, { ok: true, day, text: store.readDigest(home, day) })
    }

    return sendJson(res, 404, { ok: false, error: `unknown ${req.method} ${path}` })
  }

  try {
    ctx.effect(() => ctx.webServer.register({
      kind: 'prefix',
      path: '/api/bili-study',
      handler: async (req, res) => {
        if (fenceReject(req, res)) return
        if (!sameOriginOk(req)) { sendJson(res, 403, { ok: false, error: '只接受本机同源请求' }); return }
        try {
          await handle(req, res, new URL(req.url, 'http://127.0.0.1'))
        } catch (e) {
          sendJson(res, 500, { ok: false, error: String(e?.message ?? e) })
        }
      },
    }), 'study-desk: /api/bili-study 路由')
  } catch (e) {
    log('HTTP 路由没挂上：' + String(e?.message ?? e))
  }

  // ── 定时自动学 ──────────────────────────────────────────────────────────
  const tick = async () => {
    try {
      refreshCfg()
      if (!cfg.auto) return
      if (activeRun || store.readRun(home).running) return
      const now = new Date()
      const minutes = now.getHours() * 60 + now.getMinutes()
      if (minutes < parseClock(cfg.studyAt)) return
      const st = store.getState(home)
      const max = Math.max(0, Number(cfg.maxPerDay) || 0)
      if (max === 0) return
      if (st.day === dayKey(now) && Number(st.learnedToday || 0) >= max) return
      // 两课之间至少隔 45 分钟；上一课失败也要歇 30 分钟再试，别每分钟烧一次
      const run = store.readRun(home)
      const last = Date.parse(run.finishedAt || run.startedAt || '')
      if (Number.isFinite(last)) {
        const gap = run.ok === false ? 30 * 60_000 : 45 * 60_000
        if (Date.now() - last < gap) return
      }
      log(`到点自动学（${cfg.studyAt}，今天已学 ${st.learnedToday} 课）`)
      startLesson({ topicKey: '', source: 'auto' })
    } catch (e) {
      log('定时器异常（已兜住）：' + String(e?.message ?? e))
    }
  }
  const timer = setInterval(() => { tick() }, 60_000)
  timer.unref?.()
  ctx.effect(() => () => clearInterval(timer), 'study-desk: 定时器')
  setTimeout(() => { tick() }, 8000).unref?.()

  // 铺好最小权限 profile（失败只记日志，不影响插件本身）
  try {
    const prof = lesson.ensureProfile(cfg)
    if (prof.ok) log(`自动学习轮 profile：${prof.dir}${prof.created ? '（新建）' : ''}`)
    else log('⚠️ 自动学习轮 profile 铺不上：' + prof.error)
  } catch { /* 已在上面记过 */ }

  log(`已挂载（家=${home}，自动=${cfg.auto ? cfg.studyAt : '关'}，python=${bili.resolvePython(cfg) || '没找到'}，凭证=${bili.resolveCredPath(cfg) || '没有'}）`)
}
