/**
 * 「问 AI」：六种问法的提示词与上下文拼装。
 * 只把给到的上下文交给模型；缺信息就明说，不让它编字幕。
 */

export const ASK_MODES = {
  plain: '用最直白的话把这部分讲一遍：先给结论，再给一个能记住的说法。不要罗列术语。',
  feyn: '我先讲，你找漏洞：指出我理解里不成立、跳步或含混的地方，每条给一句纠正。',
  map: '说明它和前后知识点的关系：前置是什么、这一步解决了什么、后面会用到它的哪里。用三层以内。',
  types: '总结这部分对应的题型：每类给一个识别特征和一个解题第一步。最多四类。',
  analogy: '给一个生活化的类比，然后说明类比的边界（哪一步类比会失效）。',
  expand: '往外延伸一层：它在工程/其他学科里还用来做什么，或者说清它的局限。不要发散太远。',
}

export const ASK_MODE_LIST = Object.entries(ASK_MODES).map(([id, hint]) => ({ id, hint }))

export function buildAskPrompt({ mode, question, title, unit, note }) {
  const hint = ASK_MODES[mode] || ASK_MODES.plain
  const ctx = []
  if (title) ctx.push('视频标题：' + title)
  if (unit) ctx.push('所属单元：' + unit)
  if (note && String(note).trim()) {
    const body = String(note).trim()
    ctx.push('我的笔记：\n' + (body.length > 4000 ? body.slice(0, 4000) + '\n…（后略）' : body))
  }
  const q = String(question || '').trim()
  const lines = [
    '你是学习搭档，正在陪我看一条 B 站课程视频。',
    '下面只有标题、所属单元和我自己的笔记，没有完整字幕。',
    '因此：凡是笔记里没有的细节，不要当作视频内容来陈述；需要时明确说「你的笔记没写到这一点」。',
    '',
    ctx.length ? ctx.join('\n') : '（还没有笔记）',
    '',
    q ? '我的问题：' + q : '',
    '',
    '回答要求：' + hint,
    '用中文，控制在 400 字以内，可以用短列表；不要复述标题，不要写「希望对你有帮助」。',
    '只输出给学员看的正文，不要复述上面这些要求，不要输出思考过程。',
  ]
  return lines.filter((x, i) => x !== '' || i === 0).join('\n')
}
