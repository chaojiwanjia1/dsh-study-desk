/**
 * 内置教学资源：两套课程包（单元树 + 关键词规则 + 内置资料）。
 * 规则排序按「单元声明顺序」，同一层里越靠前的越优先；子单元优先于父单元。
 */
export const CURRICULA = [
  {
    id: 't-calculus',
    name: '高等数学',
    subject: '数学',
    stage: '大一上',
    keywords: ['高数', '高等数学', '微积分', '数学分析'],
    units: [
      {
        id: 'u-calc-1',
        title: '函数与极限',
        keywords: ['函数', '极限', '连续', '无穷小', '数列', '夹逼', '洛必达'],
        children: [
          { id: 'u-calc-1-1', title: '数列与极限定义', keywords: ['数列', '收敛', '夹逼', 'ε'], accepts: ['video'] },
          { id: 'u-calc-1-2', title: '连续与间断', keywords: ['连续', '间断点', '介值', '零点'], accepts: ['video', 'file'] },
        ],
      },
      {
        id: 'u-calc-2',
        title: '导数与微分',
        keywords: ['导数', '微分', '求导', '中值定理', '洛必达'],
        children: [{ id: 'u-calc-2-1', title: '求导法则与高阶导', keywords: ['求导', '链式', '高阶导', '隐函数'], accepts: ['video'] }],
      },
      { id: 'u-calc-3', title: '积分', keywords: ['积分', '原函数', '定积分', '换元', '分部'], accepts: ['video'] },
      { id: 'u-calc-4', title: '讲义与习题（资料）', keywords: ['讲义', '习题', '真题', '答案', '笔记'], accepts: ['file'] },
    ],
    materials: [
      {
        name: '高数 第一章 函数与极限 · 讲义.pdf',
        pages: 14,
        unitId: 'u-calc-4',
        preview:
          '一、极限的定义\n设函数 f(x) 在点 x0 的某去心邻域内有定义。若对任意 ε>0，存在 δ>0，使得当 0<|x−x0|<δ 时，恒有 |f(x)−A|<ε，就称 x→x0 时 f(x) 的极限为 A。\n\n二、两个重要极限\nlim(x→0) sinx/x = 1；lim(x→∞)(1+1/x)^x = e。这两个是本册所有极限题的母题。\n\n三、连续\nf 在 x0 连续 ⇔ lim(x→x0)f(x)=f(x0)。间断点分三类：可去、跳跃、第二类（无穷/振荡）。',
      },
    ],
  },
  {
    id: 't-auto-control',
    name: '自动控制原理',
    subject: '自动化',
    stage: '大三上',
    keywords: ['自控', '自动控制', '控制原理', '控制系统'],
    units: [
      {
        id: 'u-ctrl-1',
        title: '绪论与数学模型',
        keywords: ['绪论', '开环', '闭环', '反馈', '传递函数', '微分方程', '结构图', '建模'],
        children: [
          { id: 'u-ctrl-1-1', title: '开环与闭环', keywords: ['开环', '闭环', '反馈', '扰动'], accepts: ['video'] },
          { id: 'u-ctrl-1-2', title: '传递函数与结构图', keywords: ['传递函数', '结构图', '方块图', '拉氏变换'], accepts: ['video', 'file'] },
        ],
      },
      {
        id: 'u-ctrl-2',
        title: '时域分析',
        keywords: ['时域', '一阶', '二阶', '响应', '超调', '阻尼', '稳态误差'],
        children: [{ id: 'u-ctrl-2-1', title: '一阶/二阶响应', keywords: ['一阶', '二阶', '超调', '调节时间'], accepts: ['video'] }],
      },
      { id: 'u-ctrl-3', title: '根轨迹', keywords: ['根轨迹', '主导极点', '分离点', '渐近线'], accepts: ['video'] },
      { id: 'u-ctrl-4', title: '频域分析', keywords: ['频域', 'bode', 'nyquist', '奈奎斯特', '稳定裕度'], accepts: ['video'] },
      { id: 'u-ctrl-5', title: '校正与 PID', keywords: ['校正', 'pid', '超前', '滞后', '串联'], accepts: ['video'] },
      { id: 'u-ctrl-6', title: '课件与习题（资料）', keywords: ['课件', '讲义', '习题', '真题', '答案'], accepts: ['file'] },
    ],
    materials: [
      {
        name: '第三章 时域分析 课件.pdf',
        pages: 22,
        unitId: 'u-ctrl-6',
        preview:
          '一、典型输入\n阶跃、斜坡、加速度、脉冲。时域指标都在阶跃响应上定义。\n\n二、二阶系统指标\n阻尼比 ζ<1 时欠阻尼，超调量 σ% = e^(−πζ/√(1−ζ²)) ×100%；调节时间 ts≈4/(ζωn)。\n\n三、稳态误差\ness = lim(s→0) s·E(s)。0 型系统对阶跃有差、对斜坡无穷；I 型对阶跃无差、对斜坡有差。',
      },
    ],
  },
]

/** 把单元树拍平成 [{...unit, parentId, depth}]。 */
export function flattenUnits(curriculum) {
  const out = []
  const walk = (list, parentId, depth) => {
    for (const u of list || []) {
      out.push({ ...u, parentId: parentId || '', depth })
      if (u.children) walk(u.children, u.id, depth + 1)
    }
  }
  walk(curriculum.units, '', 0)
  return out
}

/** 按关键词给一条内容找单元：命中越多、关键词越长、层级越深，得分越高。 */
export function classifyOne(title, curriculum, opts = {}) {
  const text = String(title || '')
  if (!text) return null
  const kind = opts.kind === 'file' ? 'file' : 'video'
  let best = null
  for (const u of flattenUnits(curriculum)) {
    const accepts = u.accepts || ['video', 'file']
    if (!accepts.includes(kind)) continue
    const hits = (u.keywords || []).filter((k) => text.includes(k))
    if (!hits.length) continue
    const fileOnly = accepts.length === 1 && accepts[0] === 'file'
    // 资料优先落到「只收资料」的单元，避免被同名的视频单元抢走
    const score = hits.reduce((n, k) => n + k.length, 0) + u.depth * 2 + hits.length + (kind === 'file' && fileOnly ? 6 : 0)
    if (!best || score > best.score) best = { unitId: u.id, unitTitle: u.title, score, hits }
  }
  return best
}

export function findCurriculum(idOrName) {
  const key = String(idOrName || '')
  return CURRICULA.find((c) => c.id === key || c.name === key) || null
}
