# FORK.md —— 这份 fork 改了什么

上游：[jin-ni/dsh-bili-study](https://github.com/jin-ni/dsh-bili-study) v0.4.1（MIT）
本仓：`dsh-study-desk`，fork 维护者 chaojiwanjia1

## 一句话

只改标识与数据目录，不碰内核逻辑。目的是让这个插件能和原版**同时装在同一台机器上而不互相覆盖**，
同时保住上游 `lib/` 的干净，方便以后 cherry-pick。

## 改动清单（6 个文件）

| 文件 | 改了什么 | 为什么 |
|---|---|---|
| `package.json` | 包名 `dsh-bili-learn` → `dsh-study-desk`；仓库/主页指向本 fork；版本归零 `0.1.0` | 两个同名包在同一个 profile 里会互相顶掉 |
| `cordis.patch.yml` | 挂载 id `bili-study` → `study-desk`，name 同步 | 挂载 id 是 loader 里的唯一键，重复会冲突 |
| `lib/paths.mjs` | `stateDir()` 由 `~/.dsh/bili-study` → `~/.dsh/study-desk` | **数据隔离的关键**，不改就是两个插件写同一份 topics.json |
| `lib/lesson.mjs` | 自动轮 profile 名 `bili-study` → `study-desk`；模板目录同步 | 自动轮会建一个最小权限 profile，同名会复用原插件的 |
| `index.js` | 导出 `name`、配置默认值、run 归属判断、日志前缀 | 与挂载 id 保持一致 |
| `client.js` | 插件 id、设置页默认 `headlessProfile`、CSS 标记 | 前端注册 id 必须与包名一致 |

## 故意没改的（改了只有风险、没有收益）

- **API 路由 `/api/bili-study`**（`index.js:932` 与 `client.js:14`）：内部契约，用户不可见。改名必须两端同时改，漏一处就 404。
- **设置槽位 id `bili-study`**（`client.js:954`）：内部键，不影响外观。
- **LICENSE / NOTICE.md**：MIT 要求保留版权与许可声明；`lib/hostdeps.mjs` 来自 [c1overzz/dsh-bili-scroll](https://github.com/c1overzz/dsh-bili-scroll)，其声明也必须留在 NOTICE 里。

## 上游合并策略

```bash
git remote add upstream https://github.com/jin-ni/dsh-bili-study.git
git fetch upstream
git diff upstream/main -- lib/          # 看上游只改了 lib 的哪些地方
git cherry-pick <sha>                    # 只挑内核修复，不整体 merge
```

整体 merge 必冲突：`client.js` 会被整个重写（6 页 UI），`lib/` 只加 `tags` 字段。

## 接下来要在这份 fork 上做的

1. `lib/desk.mjs`：`tags`、筛选、分页、批量（新文件，不动上游 `lib/`）
2. `client.js` 重写：今日 / 内容库 / 目录 / 学习台 / 运行 / 设置 六页，视觉按 `学习台_交互原型_v1.html` 的 token
3. `lib/store.mjs` 只加一个 `tags: []` 字段与 `status: 'failed'` 枚举
