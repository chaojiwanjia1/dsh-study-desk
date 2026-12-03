/**
 * lib/desk.mjs —— 内容库视图层（标签 / 搜索 / 筛选 / 分页 / 批量）
 *
 * 为什么单独一个文件：上游 store.mjs 管「学习流程要用的数据」，这里管「用户翻库时要用的视图」。
 * 两边共用同一份 queue.json / materials.json，本文件只碰 tags 这一个字段，其余原样写回。
 *
 * 三条约束：
 *   1. 不 import store.mjs（避免循环依赖），只读写这两个 JSON。
 *   2. 写回一律原子写（paths.writeJson），且保留未识别字段。
 *   3. 纯函数，不依赖 DSH 宿主，可以单独跑测试。
 */
import { join } from 'node:path'
import { readJson, writeJson } from './paths.mjs'

const F = {
  queue: 'queue.json',
  materials: 'materials.json',
  notes: 'notes/index.json',
}

const MAX_TAGS = 5
const MAX_TAG_LEN = 12

/** 标签清洗：去空白、去空串、去重、限长限个数；不转小写（中文标签不适用） */
export function normalizeTags(input) {
  const list = Array.isArray(input) ? input : String(input ?? '').split(/[,，、\s]+/)
  const out = []
  for (const raw of list) {
    const t = String(raw ?? '').trim().slice(0, MAX_TAG_LEN)
    if (!t) continue
    if (out.includes(t)) continue
    out.push(t)
    if (out.length >= MAX_TAGS) break
  }
  return out
}

function loadQueue(home) {
  const j = readJson(join(home, F.queue), { version: 1, topics: {} })
  j.topics = j.topics && typeof j.topics === 'object' ? j.topics : {}
  return j
}

function saveQueue(home, j) {
  writeJson(join(home, F.queue), { version: 1, topics: j.topics })
}

function loadMaterials(home) {
  const j = readJson(join(home, F.materials), { version: 1, materials: [] })
  j.materials = Array.isArray(j.materials) ? j.materials : []
  return j
}

function saveMaterials(home, j) {
  writeJson(join(home, F.materials), { version: 1, materials: j.materials })
}

function loadNotes(home) {
  const j = readJson(join(home, F.notes), { version: 1, notes: [] })
  return Array.isArray(j.notes) ? j.notes : []
}

/**
 * 把视频与资料合成一张表。
 * 状态推导：有笔记 → done；视频被跳过 → skipped；否则 todo。
 * @returns {Array<object>}
 */
export function listContent(home) {
  const queue = loadQueue(home)
  const mats = loadMaterials(home).materials
  const notes = loadNotes(home)
  const noteOf = new Map()
  for (const n of notes) {
    const key = n.ref || n.bvid
    if (key) noteOf.set(String(key), n)
  }
  const rows = []

  for (const [topicId, list] of Object.entries(queue.topics)) {
    if (!Array.isArray(list)) continue
    for (const v of list) {
      if (!v || !v.bvid) continue
      const note = noteOf.get(String(v.bvid))
      rows.push({
        kind: 'video',
        ref: String(v.bvid),
        title: String(v.title || v.bvid),
        sub: String(v.up || ''),
        topicId,
        unitId: String(v.unitId || ''),
        tags: normalizeTags(v.tags),
        status: note ? 'done' : v.status === 'skipped' ? 'skipped' : 'todo',
        duration: Number(v.duration) || 0,
        addedAt: String(v.addedAt || ''),
        noteId: note?.id || '',
      })
    }
  }

  for (const m of mats) {
    if (!m || !m.id) continue
    const note = noteOf.get(String(m.id))
    rows.push({
      kind: 'file',
      ref: String(m.id),
      title: String(m.name || m.path || m.id),
      sub: String(m.path || String(m.preview || '').replace(/\s+/g, ' ').slice(0, 80) || ''),
      topicId: String(m.topicId || ''),
      unitId: String(m.unitId || ''),
      tags: normalizeTags(m.tags),
      status: m.status === 'error' ? 'failed' : note ? 'done' : 'todo',
      duration: 0,
      chars: Number(m.chars) || 0,
      addedAt: String(m.addedAt || ''),
      noteId: note?.id || '',
    })
  }

  return rows.sort((a, b) => String(b.addedAt).localeCompare(String(a.addedAt)))
}

/** 标签聚合，按出现次数降序；次数相同按名称 */
export function allTags(home) {
  const count = new Map()
  for (const row of listContent(home)) {
    for (const t of row.tags) count.set(t, (count.get(t) || 0) + 1)
  }
  return [...count.entries()]
    .map(([tag, n]) => ({ tag, count: n }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'zh'))
}

/**
 * 搜索 + 筛选 + 排序 + 分页。
 * @param {object} opts
 * @param {string} [opts.q]        关键词，匹配标题/UP/路径/BV/标签
 * @param {'all'|'video'|'file'} [opts.kind]
 * @param {'all'|'todo'|'done'|'skipped'|'failed'} [opts.status]
 * @param {string} [opts.tag]
 * @param {'recent'|'oldest'|'title'|'duration'} [opts.sort]
 * @param {number} [opts.page]      从 1 开始
 * @param {number} [opts.pageSize]  默认 8
 */
export function query(home, opts = {}) {
  const { q = '', kind = 'all', status = 'all', tag = '', sort = 'recent', page = 1, pageSize = 8 } = opts
  const kw = String(q).trim().toLowerCase()

  let rows = listContent(home)

  if (kind !== 'all') rows = rows.filter((r) => r.kind === kind)
  if (status !== 'all') rows = rows.filter((r) => r.status === status)
  if (tag) rows = rows.filter((r) => r.tags.includes(tag))
  if (kw) {
    rows = rows.filter((r) =>
      [r.title, r.sub, r.ref, ...r.tags].some((f) => String(f || '').toLowerCase().includes(kw)))
  }

  if (sort === 'title') rows.sort((a, b) => a.title.localeCompare(b.title, 'zh'))
  else if (sort === 'duration') rows.sort((a, b) => b.duration - a.duration)
  else if (sort === 'oldest') rows.sort((a, b) => String(a.addedAt).localeCompare(String(b.addedAt)))

  const total = rows.length
  const size = Math.max(1, Number(pageSize) || 8)
  const pages = Math.max(1, Math.ceil(total / size))
  const p = Math.min(Math.max(1, Number(page) || 1), pages)
  return { rows: rows.slice((p - 1) * size, p * size), total, page: p, pages, pageSize: size }
}

function eachTarget(home, kind, fn) {
  if (kind === 'video') {
    const j = loadQueue(home)
    let n = 0
    for (const list of Object.values(j.topics)) {
      if (!Array.isArray(list)) continue
      for (const v of list) if (fn(v)) n++
    }
    if (n) saveQueue(home, j)
    return n
  }
  const j = loadMaterials(home)
  let n = 0
  for (const m of j.materials) if (fn(m)) n++
  if (n) saveMaterials(home, j)
  return n
}

/** 给单条内容设标签（覆盖） */
export function setTags(home, { kind, ref, tags }) {
  const next = normalizeTags(tags)
  let hit = null
  eachTarget(home, kind, (x) => {
    const key = kind === 'video' ? x.bvid : x.id
    if (String(key) !== String(ref)) return false
    x.tags = next
    hit = { kind, ref: String(ref), tags: next }
    return true
  })
  return hit
}

/** 批量加/减标签；refs 为空则作用于当前筛选结果（由调用方决定） */
export function bulkSetTags(home, { kind, refs = [], add = [], remove = [] }) {
  const addList = normalizeTags(add)
  const rmList = normalizeTags(remove)
  const want = new Set(refs.map(String))
  let n = 0
  eachTarget(home, kind, (x) => {
    const key = String(kind === 'video' ? x.bvid : x.id)
    if (want.size && !want.has(key)) return false
    const cur = normalizeTags(x.tags)
    const merged = normalizeTags([...cur.filter((t) => !rmList.includes(t)), ...addList])
    if (JSON.stringify(merged) === JSON.stringify(cur)) return false
    x.tags = merged
    n++
    return true
  })
  return n
}

/**
 * 批量移除：视频标记为 skipped（不物理删除，学过的笔记还引用 BV 号），资料直接移出清单。
 * @returns {{removed:number}}
 */
export function bulkRemove(home, { kind, refs = [] }) {
  const want = new Set(refs.map(String))
  let removed = 0
  if (kind === 'video') {
    const j = loadQueue(home)
    for (const [topicId, list] of Object.entries(j.topics)) {
      if (!Array.isArray(list)) continue
      j.topics[topicId] = list.filter((v) => {
        const key = String(v?.bvid || '')
        if (want.size && !want.has(key)) return true
        removed++
        return false
      })
    }
    if (removed) saveQueue(home, j)
    return { removed }
  }
  const j = loadMaterials(home)
  const before = j.materials.length
  j.materials = j.materials.filter((m) => !(want.size === 0 || want.has(String(m.id))))
  removed = before - j.materials.length
  if (removed) saveMaterials(home, j)
  return { removed }
}
