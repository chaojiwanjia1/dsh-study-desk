import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as desk from '../lib/desk.mjs'

function fixture() {
  const home = mkdtempSync(join(tmpdir(), 'desk-'))
  mkdirSync(join(home, 'notes'), { recursive: true })
  const now = new Date().toISOString()
  writeFileSync(join(home, 'queue.json'), JSON.stringify({
    version: 1,
    topics: {
      t1: [
        { bvid: 'BV1xx411c7mD', title: '函数的单调性', up: '一数', duration: 1836, addedAt: now, status: 'selected' },
        { bvid: 'BV1yy411c7mE', title: '函数的奇偶性', up: '一数', duration: 1318, addedAt: now, status: 'skipped' },
      ],
    },
  }))
  writeFileSync(join(home, 'materials.json'), JSON.stringify({
    version: 1,
    materials: [
      { id: 'mat1', topicId: 't1', name: '错题本 2026-11', path: '/tmp/a.docx', ext: 'docx', chars: 3200, addedAt: now, status: 'new' },
      { id: 'mat2', topicId: 't1', name: '扫描件', path: '/tmp/b.pdf', ext: 'pdf', chars: 0, addedAt: now, status: 'error' },
    ],
  }))
  writeFileSync(join(home, 'notes', 'index.json'), JSON.stringify({
    version: 1,
    notes: [{ id: 'n1', topicId: 't1', ref: 'BV1xx411c7mD', bvid: 'BV1xx411c7mD', createdAt: now }],
  }))
  return home
}

test('listContent 合成视频与资料，并推导状态', () => {
  const home = fixture()
  const rows = desk.listContent(home)
  assert.equal(rows.length, 4)
  const byRef = Object.fromEntries(rows.map((r) => [r.ref, r]))
  assert.equal(byRef.BV1xx411c7mD.status, 'done', '有笔记 → done')
  assert.equal(byRef.BV1yy411c7mE.status, 'skipped', '被跳过 → skipped')
  assert.equal(byRef.mat1.status, 'todo')
  assert.equal(byRef.mat2.status, 'failed', 'error → failed')
  assert.equal(byRef.mat1.kind, 'file')
  rmSync(home, { recursive: true, force: true })
})

test('normalizeTags 去重、限长、限个数', () => {
  assert.deepEqual(desk.normalizeTags([' 计算 ', '计算', '', '函数']), ['计算', '函数'])
  assert.deepEqual(desk.normalizeTags('a,b，c、d'), ['a', 'b', 'c', 'd'])
  assert.equal(desk.normalizeTags(['1', '2', '3', '4', '5', '6']).length, 5)
  assert.equal(desk.normalizeTags(['x'.repeat(30)])[0].length, 12)
})

test('setTags 写回文件并在 listContent 中生效', () => {
  const home = fixture()
  desk.setTags(home, { kind: 'video', ref: 'BV1xx411c7mD', tags: ['计算', '高频考点'] })
  const saved = JSON.parse(readFileSync(join(home, 'queue.json'), 'utf8'))
  const v = saved.topics.t1.find((x) => x.bvid === 'BV1xx411c7mD')
  assert.deepEqual(v.tags, ['计算', '高频考点'])
  const row = desk.listContent(home).find((r) => r.ref === 'BV1xx411c7mD')
  assert.deepEqual(row.tags, ['计算', '高频考点'])
  rmSync(home, { recursive: true, force: true })
})

test('query 支持关键词、类型、状态、标签与分页', () => {
  const home = fixture()
  desk.setTags(home, { kind: 'video', ref: 'BV1xx411c7mD', tags: ['计算'] })

  assert.equal(desk.query(home, { q: '单调' }).total, 1)
  assert.equal(desk.query(home, { q: 'BV1yy' }).total, 1)
  assert.equal(desk.query(home, { kind: 'file' }).total, 2)
  assert.equal(desk.query(home, { status: 'done' }).total, 1)
  assert.equal(desk.query(home, { tag: '计算' }).total, 1)
  assert.equal(desk.query(home, { tag: '不存在的' }).total, 0)

  const p1 = desk.query(home, { pageSize: 2, page: 1 })
  assert.equal(p1.pages, 2)
  assert.equal(p1.rows.length, 2)
  const p9 = desk.query(home, { pageSize: 2, page: 99 })
  assert.equal(p9.page, 2, '越界页夹到最后一页')

  const byTitle = desk.query(home, { sort: 'title' })
  assert.equal(byTitle.rows.length, 4)
  rmSync(home, { recursive: true, force: true })
})

test('bulkSetTags 只作用于指定 refs，且不改未选中的行', () => {
  const home = fixture()
  const n = desk.bulkSetTags(home, { kind: 'video', refs: ['BV1xx411c7mD'], add: ['函数'] })
  assert.equal(n, 1)
  const rows = desk.listContent(home)
  assert.deepEqual(rows.find((r) => r.ref === 'BV1xx411c7mD').tags, ['函数'])
  assert.deepEqual(rows.find((r) => r.ref === 'BV1yy411c7mE').tags, [])

  desk.bulkSetTags(home, { kind: 'video', refs: ['BV1xx411c7mD'], remove: ['函数'] })
  assert.deepEqual(desk.listContent(home).find((r) => r.ref === 'BV1xx411c7mD').tags, [])
  rmSync(home, { recursive: true, force: true })
})

test('bulkRemove 视频从队列移除，资料从清单移除', () => {
  const home = fixture()
  assert.deepEqual(desk.bulkRemove(home, { kind: 'video', refs: ['BV1yy411c7mE'] }), { removed: 1 })
  assert.equal(desk.listContent(home).filter((r) => r.kind === 'video').length, 1)

  assert.deepEqual(desk.bulkRemove(home, { kind: 'file', refs: ['mat2'] }), { removed: 1 })
  assert.equal(desk.listContent(home).filter((r) => r.kind === 'file').length, 1)
  rmSync(home, { recursive: true, force: true })
})

test('allTags 聚合计数并按次数排序', () => {
  const home = fixture()
  desk.setTags(home, { kind: 'video', ref: 'BV1xx411c7mD', tags: ['计算', '函数'] })
  desk.setTags(home, { kind: 'file', ref: 'mat1', tags: ['计算'] })
  const tags = desk.allTags(home)
  assert.deepEqual(tags[0], { tag: '计算', count: 2 })
  assert.equal(tags.length, 2)
  rmSync(home, { recursive: true, force: true })
})

test('addMaterial 重新登记时保留已有标签', async () => {
  const home = fixture()
  const store = await import('../lib/store.mjs')
  store.addMaterial(home, { id: 'mat1', topicId: 't1', path: '/tmp/a.docx', name: '错题本 2026-11', ext: 'docx' , tags: ['函数'] })
  const rows = desk.listContent(home)
  assert.deepEqual(rows.find((r) => r.ref === 'mat1').tags, ['函数'])
  store.addMaterial(home, { id: 'mat1', topicId: 't1', path: '/tmp/a.docx', name: '错题本 2026-11', ext: 'docx' })
  assert.deepEqual(desk.listContent(home).find((r) => r.ref === 'mat1').tags, ['函数'], '不传 tags 时沿用旧值')
  rmSync(home, { recursive: true, force: true })
})
