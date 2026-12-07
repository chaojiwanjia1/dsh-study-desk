/**
 * dsh-study-desk —— 浏览器半端（插件名「B站学习营」）
 * ============================================================================
 * client bundle 是自注册脚本（不是 ESM）：
 *   window.__ModuleLoader__.load({ id: '<包名>', factory: (require) => ({ inject, apply }) })
 * 设置项注册在 `settings.section` 槽位；样式只加一份，卸载时收回。
 * ============================================================================
 */
window.__ModuleLoader__.load({
  id: 'dsh-study-desk',
  factory: (require) => {
    const React = require('react')
    const h = React.createElement
    const API = '/api/bili-study'

    const asJson = async (res) => {
      if (res.ok) return res.json()
      if (res.status === 401) throw new Error('未登录 / 没有权限')
      if (res.status === 403) throw new Error('被宿主拦了（只接受本机同源请求）')
      throw new Error('HTTP ' + res.status)
    }
    const jget = async (p) => asJson(await fetch(API + p, { credentials: 'same-origin' }))
    const jpost = async (p, body) => asJson(await fetch(API + p, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body || {}),
    }))

    const CSS = `
[data-desk-page]{display:flex;flex-direction:column;gap:14px;padding:22px 24px 40px;height:100%;box-sizing:border-box;overflow:auto;}
[data-desk-head]{display:flex;flex-direction:column;gap:3px;}
[data-desk-h1]{font-size:19px;font-weight:650;letter-spacing:-.01em;color:var(--dsw-alias-label-primary,inherit);}
[data-desk-sub]{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary,#8b949e);}
[data-desk-card]{border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:8px;}
[data-desk-label]{font-size:12px;font-weight:600;}
[data-desk-note]{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary,#8b949e);}
[data-desk-shell]{display:flex;flex-direction:column;height:100%;box-sizing:border-box;}
[data-desk-tabs]{display:flex;gap:2px;padding:10px 24px 0;border-bottom:1px solid var(--dsw-alias-bg-layer-3,rgba(128,128,128,.18));flex:0 0 auto;}
[data-desk-tab]{appearance:none;border:0;background:none;padding:7px 10px 9px;border-radius:7px 7px 0 0;font-size:12.5px;color:var(--dsw-alias-label-tertiary,#8b949e);cursor:pointer;}
[data-desk-tab]:hover{background:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.10));color:var(--dsw-alias-label-secondary,inherit);}
[data-desk-tab][data-on="1"]{color:var(--dsw-alias-label-primary,inherit);font-weight:600;background:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.12));}
[data-desk-page]{display:flex;flex-direction:column;gap:14px;padding:18px 24px 40px;flex:1 1 auto;min-height:0;overflow:auto;}
[data-desk-grid]{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:12px;align-items:start;}
[data-desk-grid] > [data-desk-card]:last-child{grid-column:1/-1;}
@media (max-width:1080px){[data-desk-grid]{grid-template-columns:1fr;}[data-desk-grid] > [data-desk-card]:last-child{grid-column:auto;}}
[data-desk-card]{border:1px solid color-mix(in srgb,currentColor 13%,transparent);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:8px;}
[data-desk-card-h]{display:flex;align-items:center;justify-content:space-between;gap:8px;}
[data-desk-big]{font-size:32px;line-height:1.1;font-weight:650;letter-spacing:-.02em;}
[data-desk-row]{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}
[data-desk-line]{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 0;border-top:1px solid color-mix(in srgb,currentColor 10%,transparent);}
[data-desk-line]:first-of-type{border-top:0;}
[data-desk-line-t]{font-size:12.5px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
[data-desk-btn]{white-space:nowrap;appearance:none;border:1px solid var(--dsw-alias-bg-layer-3,rgba(128,128,128,.28));background:var(--dsw-alias-bg-layer-1,transparent);color:var(--dsw-alias-label-primary,inherit);border-radius:8px;padding:5px 10px;font-size:12px;cursor:pointer;}
[data-desk-btn]:hover{background:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.12));}
[data-desk-btn][disabled]{opacity:.45;cursor:not-allowed;}
[data-desk-btn][data-kind="primary"]{background:var(--dsw-alias-label-primary,#1f2328);color:var(--dsw-alias-bg-layer-1,#fff);border-color:transparent;}
[data-desk-btn][data-kind="primary"]:hover{opacity:.9;}
[data-desk-btn][data-kind="danger"]{color:var(--dsw-alias-label-error,#c4342b);border-color:var(--dsw-alias-label-error,rgba(196,52,43,.5));}
[data-desk-chip]{appearance:none;border:1px solid var(--dsw-alias-bg-layer-3,rgba(128,128,128,.24));background:none;color:var(--dsw-alias-label-secondary,inherit);border-radius:999px;padding:3px 9px;font-size:11.5px;cursor:pointer;}
[data-desk-chip][data-on="1"]{background:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.16));color:var(--dsw-alias-label-primary,inherit);font-weight:600;}
[data-desk-tools]{display:flex;flex-direction:column;gap:8px;}
[data-desk-tools] > [data-desk-row]{flex-wrap:nowrap;}
[data-desk-tools] [data-desk-input]{flex:1 1 auto;}
[data-desk-chips]{display:flex;gap:6px;flex-wrap:wrap;}
[data-desk-input]{width:100%;box-sizing:border-box;border:1px solid color-mix(in srgb,currentColor 22%,transparent);background:color-mix(in srgb,currentColor 3%,transparent);color:var(--dsw-alias-label-primary,inherit);border-radius:8px;padding:7px 10px;font-size:12.5px;outline:none;}
[data-desk-input]:focus{border-color:color-mix(in srgb,currentColor 42%,transparent);}
[data-desk-table]{border:1px solid color-mix(in srgb,currentColor 13%,transparent);border-radius:12px;overflow:hidden;}
[data-desk-tr]{display:grid;grid-template-columns:28px minmax(0,1fr) 64px 84px 150px;gap:10px;align-items:center;padding:9px 12px;border-top:1px solid color-mix(in srgb,currentColor 10%,transparent);font-size:12px;}
[data-desk-tr]:first-child{border-top:0;}
[data-desk-tr][data-head="1"]{font-size:11px;color:var(--dsw-alias-label-tertiary,#8b949e);background:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.06));}
[data-desk-check]{display:flex;justify-content:center;}
[data-desk-check] input{accent-color:var(--dsw-alias-label-primary,#1f2328);}
[data-desk-c-title]{display:flex;flex-direction:column;gap:2px;min-width:0;}
[data-desk-mono]{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;color:var(--dsw-alias-label-secondary,inherit);}
[data-desk-status]{font-size:11.5px;padding:2px 7px;border-radius:999px;justify-self:start;background:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.12));color:var(--dsw-alias-label-secondary,inherit);}
[data-desk-status][data-s="done"]{background:rgba(47,107,63,.14);color:#2f6b3f;font-weight:600;}
[data-desk-status][data-s="failed"]{background:rgba(196,52,43,.12);color:#c4342b;font-weight:600;}
[data-desk-tags]{display:flex;gap:4px;align-items:center;flex-wrap:wrap;}
[data-desk-tag]{font-size:10.5px;padding:1px 6px;border-radius:5px;background:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.14));color:var(--dsw-alias-label-secondary,inherit);}
[data-desk-link]{appearance:none;border:0;background:none;color:var(--dsw-alias-label-tertiary,#8b949e);font-size:11px;cursor:pointer;padding:0 2px;}
[data-desk-link]:hover{color:var(--dsw-alias-label-primary,inherit);}
[data-desk-bulk]{display:flex;gap:8px;align-items:center;padding:7px 10px;border-radius:9px;background:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.10));font-size:12px;flex-wrap:wrap;}
[data-desk-editor]{display:flex;flex-direction:column;gap:8px;padding:12px;border:1px solid var(--dsw-alias-bg-layer-3,rgba(128,128,128,.22));border-radius:10px;background:var(--dsw-alias-bg-layer-1,transparent);}
[data-desk-pager]{display:flex;gap:8px;align-items:center;justify-content:flex-end;}
[data-desk-skel]{display:flex;flex-direction:column;gap:8px;}
[data-desk-skel-row]{height:34px;border-radius:8px;background:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.10));}
[data-desk-empty]{display:flex;flex-direction:column;align-items:center;gap:7px;text-align:center;padding:36px 20px;border:1px dashed var(--dsw-alias-bg-layer-3,rgba(128,128,128,.28));border-radius:12px;max-width:520px;margin:20px auto;}
[data-desk-empty-t]{font-size:14px;font-weight:600;}
[data-desk-settings]{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;align-items:start;max-width:1100px;}
[data-desk-settings] > [data-desk-data]{grid-column:1/-1;}
[data-desk-settings] > [data-desk-row]{grid-column:1/-1;}
[data-desk-field]{display:flex;flex-direction:column;gap:4px;}

[data-desk-run]{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:12px;align-items:start;}
[data-desk-run-main]{display:flex;flex-direction:column;gap:12px;}
[data-desk-note][data-ok="1"]{color:#2f6b3f;}
[data-desk-note][data-ok="0"]{color:#c4342b;}
[data-desk-stage]{display:flex;align-items:center;gap:8px;padding:6px 0;}
[data-desk-stage-n]{width:18px;height:18px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:10px;background:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.14));color:var(--dsw-alias-label-tertiary,#8b949e);flex:0 0 auto;}
[data-desk-stage][data-state="doing"] [data-desk-stage-n]{background:color-mix(in srgb,currentColor 22%,transparent);color:var(--dsw-alias-label-primary,inherit);font-weight:700;}
[data-desk-stage][data-state="done"] [data-desk-stage-n]{background:rgba(47,107,63,.16);color:#2f6b3f;font-weight:700;}
[data-desk-stage][data-state="failed"] [data-desk-stage-n]{background:rgba(196,52,43,.16);color:#c4342b;font-weight:700;}
[data-desk-fail]{border:1px solid color-mix(in srgb,currentColor 13%,transparent);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:8px;background:rgba(196,52,43,.06);}
[data-desk-log]{margin:0;max-height:300px;overflow:auto;font-size:11px;line-height:1.65;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-secondary,inherit);}
@media (max-width:1080px){[data-desk-run]{grid-template-columns:1fr;}}
[data-desk-study]{display:grid;grid-template-columns:210px minmax(0,1fr) 320px;gap:12px;align-items:start;}
[data-desk-study-nav]{display:flex;flex-direction:column;gap:1px;border:1px solid color-mix(in srgb,currentColor 12%,transparent);border-radius:10px;padding:6px;max-height:70vh;overflow:auto;}
[data-desk-nav-item]{appearance:none;border:0;background:none;text-align:left;padding:7px 8px;border-radius:6px;cursor:pointer;display:flex;flex-direction:column;gap:2px;color:var(--dsw-alias-label-secondary,inherit);}
[data-desk-nav-item]:hover{background:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.10));}
[data-desk-nav-item][data-on="1"]{background:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.14));color:var(--dsw-alias-label-primary,inherit);font-weight:600;}
[data-desk-nav-t]{font-size:12px;line-height:16px;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;}
[data-desk-player]{border:1px solid color-mix(in srgb,currentColor 12%,transparent);border-radius:12px;overflow:hidden;display:flex;flex-direction:column;}
[data-desk-iframe]{width:100%;aspect-ratio:16/9;border:0;display:block;background:#000;}
[data-desk-video]{width:100%;aspect-ratio:16/9;display:block;background:#000;}
[data-desk-choices]{display:flex;flex-direction:column;gap:6px;max-height:280px;overflow:auto;margin:4px 0}
[data-desk-choices] > [data-desk-btn]{justify-content:flex-start;text-align:left}
[data-desk-unit-items]{display:flex;flex-direction:column;gap:2px;margin-top:4px}
[data-desk-unit][data-drop="1"]{border-color:color-mix(in srgb,currentColor 42%,transparent);background:color-mix(in srgb,currentColor 5%,transparent)}
[data-desk-item]{display:flex;align-items:center;gap:8px;padding:5px 6px;border-radius:6px;font-size:12px}
[data-desk-item]:hover{background:color-mix(in srgb,currentColor 4%,transparent)}
[data-desk-item-t]{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-desk-item][draggable="true"]{cursor:grab}
[data-desk-banner]{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:8px 10px;border:1px solid color-mix(in srgb,currentColor 16%,transparent);border-radius:8px;font-size:12px}
[data-desk-pane]{display:flex;flex-direction:column;gap:8px;flex:1 1 auto;min-height:0}
[data-desk-answer]{flex:1 1 auto;min-height:120px;overflow:auto;white-space:pre-wrap;font-size:12.5px;line-height:1.7;padding:10px;border:1px solid color-mix(in srgb,currentColor 14%,transparent);border-radius:8px;background:color-mix(in srgb,currentColor 2%,transparent)}
[data-desk-qr]{display:flex;gap:12px;align-items:center;margin:8px 0;}
[data-desk-manual]{display:flex;flex-direction:column;gap:6px;padding:8px 0 0;border-top:1px solid color-mix(in srgb,currentColor 10%,transparent);}
[data-desk-grow]{flex:1 1 auto;display:flex;flex-direction:column;gap:6px;align-items:flex-start;}
[data-desk-pane] [data-desk-row] > [data-desk-btn]{flex:0 0 auto;min-width:52px;justify-content:center;}
[data-desk-answer] strong{font-weight:600;}
[data-desk-ok]{color:var(--dsw-alias-label-primary,#1b1b19);}
[data-desk-card-mini]{display:flex;flex-direction:column;gap:5px;padding:9px 10px;border:1px solid color-mix(in srgb,currentColor 14%,transparent);border-radius:8px;font-size:12px}
[data-desk-cover]{aspect-ratio:16/9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:color-mix(in srgb,currentColor 8%,transparent);padding:20px;text-align:center;}
[data-desk-cover-t]{font-size:13px;font-weight:600;}
[data-desk-player-bar]{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;flex-wrap:wrap;}
[data-desk-notes]{border:1px solid color-mix(in srgb,currentColor 12%,transparent);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px;}
[data-desk-textarea]{width:100%;min-height:340px;box-sizing:border-box;resize:vertical;border:1px solid color-mix(in srgb,currentColor 14%,transparent);border-radius:8px;padding:10px;font-size:12.5px;line-height:1.7;background:transparent;color:var(--dsw-alias-label-primary,inherit);outline:none;font-family:inherit;}
[data-desk-textarea]:focus{border-color:color-mix(in srgb,currentColor 34%,transparent);}
[data-desk-note][data-err]{color:var(--dsw-alias-label-error,#c4342b);}
@media (max-width:1180px){[data-desk-study]{grid-template-columns:180px minmax(0,1fr);}[data-desk-notes]{grid-column:1/-1;}}
@media (max-width:900px){[data-desk-study]{grid-template-columns:1fr;}}
[data-desk-mask]{position:fixed;inset:0;background:rgba(20,22,25,.42);display:flex;align-items:center;justify-content:center;z-index:60;}
[data-desk-modal]{width:min(420px,90vw);background:var(--dsw-alias-bg-layer-1,#fff);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:10px;box-shadow:0 12px 32px rgba(0,0,0,.18);}
[data-desk-modal-f]{justify-content:flex-end;}
[data-desk-outline]{display:grid;grid-template-columns:200px minmax(0,1fr);gap:14px;align-items:start;}
[data-desk-topics]{display:flex;flex-direction:column;gap:2px;border:1px solid color-mix(in srgb,currentColor 12%,transparent);border-radius:10px;padding:6px;}
[data-desk-topic]{appearance:none;border:0;background:none;text-align:left;padding:8px 9px;border-radius:7px;cursor:pointer;display:flex;flex-direction:column;gap:2px;color:var(--dsw-alias-label-secondary,inherit);}
[data-desk-topic]:hover{background:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.10));}
[data-desk-topic][data-on="1"]{background:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.14));color:var(--dsw-alias-label-primary,inherit);font-weight:600;}
[data-desk-topic-t]{font-size:12.5px;}
[data-desk-units]{display:flex;flex-direction:column;gap:8px;}
[data-desk-unit][data-fold="1"] > [data-desk-unit-items],
[data-desk-unit][data-fold="1"] > [data-desk-unit][data-child="1"]{display:none;}
[data-desk-fold]{background:none;border:0;color:inherit;cursor:pointer;padding:0 2px;font-size:11px;opacity:.55;}
[data-desk-unit][data-child="1"]{margin-left:20px;border-left:2px solid color-mix(in srgb,currentColor 12%,transparent);}
[data-desk-unit]{border:1px solid color-mix(in srgb,currentColor 12%,transparent);border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:6px;}
[data-desk-unit][data-current="1"]{border-color:color-mix(in srgb,currentColor 34%,transparent);background:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.06));}
[data-desk-unit-h]{display:flex;align-items:center;gap:8px;}
[data-desk-unit-n]{font-size:11px;color:var(--dsw-alias-label-tertiary,#8b949e);min-width:14px;font-variant-numeric:tabular-nums;}
@media (max-width:900px){[data-desk-outline]{grid-template-columns:1fr;}}
[data-desk-pre]{margin:0;font-size:11px;line-height:16px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre-wrap;word-break:break-all;opacity:.72;}
[data-bs-page]{display:flex;flex-direction:column;gap:16px;padding:2px 2px 40px;max-width:780px;}
[data-bs-head]{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;}
[data-bs-h1]{font-size:19px;font-weight:650;letter-spacing:-.01em;}
[data-bs-sub]{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary,#8b949e);}
[data-bs-tabs]{display:flex;gap:2px;flex-wrap:wrap;border-bottom:1px solid var(--dsw-alias-bg-layer-3,rgba(128,128,128,.18));}
[data-bs-tab]{padding:8px 11px;font-size:13px;border:0;background:none;color:inherit;cursor:pointer;opacity:.62;border-bottom:2px solid transparent;font-family:inherit;}
[data-bs-tab][data-on]{opacity:1;border-bottom-color:#3b82f6;font-weight:600;}
[data-bs-card]{border:1px solid var(--dsw-alias-bg-layer-3,rgba(128,128,128,.16));border-radius:12px;padding:14px;
  display:flex;flex-direction:column;gap:10px;background:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.035));}
[data-bs-grid]{display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,1fr));gap:10px;}
[data-bs-stat]{border:1px solid var(--dsw-alias-bg-layer-3,rgba(128,128,128,.16));border-radius:10px;padding:10px 12px;
  display:flex;flex-direction:column;gap:2px;background:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.03));}
[data-bs-num]{font-size:22px;font-weight:650;line-height:26px;font-variant-numeric:tabular-nums;}
[data-bs-k]{font-size:11px;color:var(--dsw-alias-label-tertiary,#8b949e);}
[data-bs-row]{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}
[data-bs-grow]{flex:1;min-width:0;}
[data-bs-btn]{font-family:inherit;font-size:12px;line-height:16px;padding:7px 11px;border-radius:8px;cursor:pointer;
  border:1px solid var(--dsw-alias-bg-layer-3,rgba(128,128,128,.3));background:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.08));color:inherit;}
[data-bs-btn]:hover{border-color:var(--dsw-alias-bg-layer-4,rgba(128,128,128,.5));}
[data-bs-btn]:disabled{opacity:.45;cursor:default;}
[data-bs-btn][data-primary]{background:#3b82f6;border-color:#3b82f6;color:#fff;font-weight:600;}
[data-bs-btn][data-danger]{color:#ef4444;border-color:rgba(239,68,68,.4);}
[data-bs-btn][data-small]{padding:4px 8px;font-size:11px;}
[data-bs-input],[data-bs-area],[data-bs-select]{width:100%;box-sizing:border-box;padding:7px 9px;border-radius:8px;font-size:12px;
  border:1px solid var(--dsw-alias-bg-layer-3,rgba(128,128,128,.22));background:var(--dsw-alias-bg-layer-4,rgba(128,128,128,.1));
  color:inherit;font-family:inherit;}
[data-bs-input]:focus,[data-bs-area]:focus,[data-bs-select]:focus{outline:none;border-color:#3b82f6;}
[data-bs-area]{resize:vertical;min-height:64px;line-height:18px;}
[data-bs-label]{font-size:12px;font-weight:550;}
[data-bs-field]{display:flex;flex-direction:column;gap:5px;}
[data-bs-note]{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary,#8b949e);}
[data-bs-pill]{font-size:11px;padding:2px 7px;border-radius:999px;border:1px solid var(--dsw-alias-bg-layer-3,rgba(128,128,128,.3));
  color:var(--dsw-alias-label-tertiary,#8b949e);white-space:nowrap;}
[data-bs-pill][data-ok]{color:#16a34a;border-color:rgba(22,163,74,.4);}
[data-bs-pill][data-bad]{color:#ef4444;border-color:rgba(239,68,68,.4);}
[data-bs-pill][data-run]{color:#3b82f6;border-color:rgba(59,130,246,.5);}
[data-bs-plan]{display:flex;flex-direction:column;gap:5px;}
[data-bs-unit]{display:flex;align-items:flex-start;gap:7px;font-size:12px;line-height:18px;flex-wrap:wrap;}
[data-bs-dot]{flex:none;width:7px;height:7px;border-radius:50%;margin-top:5px;background:var(--dsw-alias-bg-layer-4,rgba(128,128,128,.5));}
[data-bs-unit][data-done]{opacity:.55;}
[data-bs-unit][data-done] [data-bs-dot]{background:#16a34a;}
[data-bs-unit][data-doing] [data-bs-dot]{background:#3b82f6;box-shadow:0 0 0 3px rgba(59,130,246,.18);}
[data-bs-bar]{height:5px;border-radius:3px;background:var(--dsw-alias-bg-layer-3,rgba(128,128,128,.2));overflow:hidden;}
[data-bs-bar] > i{display:block;height:100%;background:#3b82f6;border-radius:3px;transition:width .3s;}
[data-bs-list]{display:flex;flex-direction:column;gap:2px;}
[data-bs-item]{display:flex;align-items:center;gap:10px;padding:8px 9px;border-radius:8px;cursor:pointer;font-size:12px;}
[data-bs-item]:hover{background:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.08));}
[data-bs-item][data-on]{background:var(--dsw-alias-bg-layer-3,rgba(128,128,128,.14));}
[data-bs-pre]{white-space:pre-wrap;word-break:break-word;font-size:12px;line-height:1.65;margin:0;
  font-family:var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);
  background:var(--dsw-alias-bg-layer-1,rgba(128,128,128,.05));border-radius:10px;padding:12px;max-height:460px;overflow:auto;}
[data-bs-md] > *:first-child{margin-top:0;}
[data-bs-md-h]{font-weight:650;margin:12px 0 4px;}
[data-bs-md-h="1"]{font-size:16px;}
[data-bs-md-h="2"]{font-size:14px;}
[data-bs-md-h="3"]{font-size:13px;}
[data-bs-md-p]{margin:5px 0;font-size:12.5px;line-height:1.7;white-space:pre-wrap;}
[data-bs-md] ul{margin:4px 0;padding-left:18px;}
[data-bs-md] li{font-size:12.5px;line-height:1.7;margin:2px 0;}
[data-bs-code]{font-family:var(--dsw-font-mono,ui-monospace,monospace);font-size:11.5px;padding:1px 5px;border-radius:4px;
  background:var(--dsw-alias-bg-layer-3,rgba(128,128,128,.18));}
[data-bs-note-view]{height:100%;}
[data-bs-split]{display:grid;grid-template-columns:minmax(180px,240px) 1fr;gap:14px;align-items:start;}
@media (max-width:640px){[data-bs-split]{grid-template-columns:1fr;}}
[data-bs-toast]{font-size:12px;padding:8px 10px;border-radius:8px;background:rgba(59,130,246,.12);border:1px solid rgba(59,130,246,.3);}
[data-bs-toast][data-bad]{background:rgba(239,68,68,.1);border-color:rgba(239,68,68,.3);}
[data-bs-empty]{font-size:12px;color:var(--dsw-alias-label-tertiary,#8b949e);padding:12px 0;}
[data-bs-flip] [data-bs-answer]{margin-top:10px;}
`
    const num = (v) => Number(v) || 0
    const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0)
    const fmtDate = (iso) => {
      try {
        const d = new Date(iso)
        return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
      } catch { return '' }
    }
    const fmtMin = (sec) => {
      const s = num(sec)
      return s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
    }

    // ── 极简 Markdown（够看笔记；不引第三方）────────────────────────────
    const renderInline = (text) => {
      const out = []
      const re = /(\*\*[^*]+\*\*|`[^`]+`)/g
      let last = 0
      let m
      let i = 0
      while ((m = re.exec(text))) {
        if (m.index > last) out.push(text.slice(last, m.index))
        const tok = m[0]
        if (tok.startsWith('**')) out.push(h('strong', { key: 'b' + i++ }, tok.slice(2, -2)))
        else out.push(h('code', { key: 'c' + i++, 'data-bs-code': '' }, tok.slice(1, -1)))
        last = m.index + tok.length
      }
      if (last < text.length) out.push(text.slice(last))
      return out
    }

    function Md({ text }) {
      let body = String(text || '')
      const fm = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/.exec(body)
      if (fm) body = body.slice(fm[0].length)
      const out = []
      let list = null
      let code = null
      const flushList = () => {
        if (!list) return
        out.push(h('ul', { key: 'ul' + out.length }, list))
        list = null
      }
      for (const raw of body.split(/\r?\n/)) {
        const line = raw
        if (line.trim().startsWith('```')) {
          if (code) { out.push(h('pre', { key: 'pre' + out.length, 'data-bs-pre': '' }, code.join('\n'))); code = null }
          else { flushList(); code = [] }
          continue
        }
        if (code) { code.push(line); continue }
        const hd = /^(#{1,3})\s+(.*)$/.exec(line)
        if (hd) {
          flushList()
          out.push(h('div', { key: 'h' + out.length, 'data-bs-md-h': String(hd[1].length) }, renderInline(hd[2])))
          continue
        }
        const li = /^\s*[-*]\s+(.*)$/.exec(line) || /^\s*\d+\.\s+(.*)$/.exec(line)
        if (li) {
          if (!list) list = []
          list.push(h('li', { key: 'li' + out.length + '-' + list.length }, renderInline(li[1])))
          continue
        }
        if (!line.trim()) { flushList(); continue }
        flushList()
        out.push(h('p', { key: 'p' + out.length, 'data-bs-md-p': '' }, renderInline(line)))
      }
      flushList()
      if (code) out.push(h('pre', { key: 'pre-end', 'data-bs-pre': '' }, code.join('\n')))
      return h('div', { 'data-bs-md': '' }, out)
    }

    // ── 小部件 ───────────────────────────────────────────────────────────
    // 这些是"直接调用"的小组件（Btn({...}, '文字')），所以第二个参数要接住 children
    const Btn = (props, kids) => {
      const { children, primary, small, danger, ...rest } = props || {}
      return h('button', {
        'data-bs-btn': '',
        ...(primary ? { 'data-primary': '' } : {}),
        ...(small ? { 'data-small': '' } : {}),
        ...(danger ? { 'data-danger': '' } : {}),
        ...rest,
      }, kids !== undefined ? kids : children)
    }

    const Field = (props, kids) => {
      const { label, hint, children } = props || {}
      return h('label', { 'data-bs-field': '' },
        h('span', { 'data-bs-label': '' }, label),
        kids !== undefined ? kids : children,
        hint ? h('span', { 'data-bs-note': '' }, hint) : null,
      )
    }

    const Pill = (props, kids) => {
      const { tone, children } = props || {}
      return h('span', { 'data-bs-pill': '', ...(tone ? { [`data-${tone}`]: '' } : {}) }, kids !== undefined ? kids : children)
    }

    const Toggle = ({ checked, onChange, label, hint }) => h('div', { 'data-bs-row': '' },
      h('input', { type: 'checkbox', checked: Boolean(checked), onChange: (e) => onChange(e.target.checked), style: { width: 16, height: 16 } }),
      h('div', { 'data-bs-grow': '' },
        h('div', { 'data-bs-label': '' }, label),
        hint ? h('div', { 'data-bs-note': '' }, hint) : null),
    )

    // ── 面板 ─────────────────────────────────────────────────────────────
    function Panel() {
      const [st, setSt] = React.useState(null)
      const [tab, setTab] = React.useState('home')
      const [toast, setToast] = React.useState('')
      const [toastBad, setToastBad] = React.useState(false)
      const [busy, setBusy] = React.useState('')
      const [noteId, setNoteId] = React.useState('')
      const [note, setNote] = React.useState(null)
      const [reviewCards, setReviewCards] = React.useState([])
      const [reviewStats, setReviewStats] = React.useState(null)
      const [reveal, setReveal] = React.useState(false)
      const [draft, setDraft] = React.useState({ name: '', keywords: '', goal: '' })
      const [editId, setEditId] = React.useState('')
      const [draftCfg, setDraftCfg] = React.useState(null)
      const [noteList, setNoteList] = React.useState(null)
      const [bvidInput, setBvidInput] = React.useState('')
      const [unitDraft, setUnitDraft] = React.useState({ topicId: '', title: '' })
      const [pickDraft, setPickDraft] = React.useState({ topicId: '', text: '' })
      const [filePath, setFilePath] = React.useState('')
      const [fileTopic, setFileTopic] = React.useState('')
      const [folder, setFolder] = React.useState('')
      const [fileQuery, setFileQuery] = React.useState('')
      const [scanResults, setScanResults] = React.useState([])
      const [scanInfo, setScanInfo] = React.useState('')
      const [login, setLogin] = React.useState(null)

      React.useEffect(() => {
        if (!st || draftCfg) return
        const c = st.config || {}
        setDraftCfg({
          auto: Boolean(c.auto), studyAt: c.studyAt || '21:00', maxPerDay: c.maxPerDay ?? 1,
          minMinutes: c.minMinutes ?? 4, maxMinutes: c.maxMinutes ?? 75, cardsPerNote: c.cardsPerNote ?? 6,
          noteLevel: c.noteLevel || 'standard', runTimeoutMinutes: c.runTimeoutMinutes ?? 12,
          maxTranscriptChars: c.maxTranscriptChars ?? 32000,
          pythonPath: c.pythonPath || '', credentialPath: c.credentialPath || '',
          filesDir: c.filesDir || '',
          modelProvider: c.modelProvider || '', modelName: c.modelName || '',
          dshBin: c.dshBin || '', headlessProfile: c.headlessProfile || 'study-desk',
        })
      }, [st, draftCfg])

      // 扫码登录轮询：2.5 秒一次；扫了/过期/成功都会更新
      React.useEffect(() => {
        if (!login?.key || login.state === 'ok' || login.state === 'expired') return
        let alive = true
        const timer = setInterval(async () => {
          try {
            const r = await jpost('/login/poll', { key: login.key })
            if (!alive) return
            if (r.state === 'ok') {
              setLogin(null)
              say(`登录成功${r.uname ? '：' + r.uname : ''}`)
              load(true)
            } else if (r.state === 'scanned') {
              setLogin((x) => (x ? { ...x, state: 'scanned' } : x))
            } else if (r.state === 'expired' || r.ok === false) {
              setLogin((x) => (x ? { ...x, state: 'expired', error: r.error || '' } : x))
            }
          } catch { /* 下一轮再试 */ }
        }, 2500)
        timer.unref?.()
        return () => { alive = false; clearInterval(timer) }
      }, [login?.key, login?.state])

      // 笔记 tab 要能看到全部笔记（状态里只带最近 8 条）
      React.useEffect(() => {
        if (tab !== 'notes') return
        let alive = true
        jget('/notes?limit=200')
          .then((r) => { if (alive) setNoteList(r.notes || []) })
          .catch(() => {})
        return () => { alive = false }
      }, [tab, st?.notes?.length, st?.run?.finishedAt])

      const say = (msg, bad) => {
        setToast(String(msg || ''))
        setToastBad(Boolean(bad))
        const t = setTimeout(() => setToast(''), 5000)
        t.unref?.()
      }

      const load = React.useCallback(async (silent) => {
        try {
          const next = await jget('/status')
          setSt(next)
          return next
        } catch (e) {
          if (!silent) say('读状态失败：' + (e?.message ?? e), true)
          return null
        }
      }, [])

      React.useEffect(() => { load() }, [load])

      React.useEffect(() => {
        const running = Boolean(st?.running)
        const t = setInterval(() => { load(true) }, running ? 3000 : 15000)
        t.unref?.()
        return () => clearInterval(t)
      }, [load, st?.running])

      React.useEffect(() => {
        if (tab !== 'review' || !st) return
        jget('/review?limit=20').then((r) => { setReviewCards(r.cards || []); setReviewStats(r.stats || null) }).catch(() => {})
      }, [tab, st?.run?.finishedAt, st?.running])

      const startLearn = async (topicId) => {
        setBusy('learn')
        try {
          const r = await jpost('/learn', { topicId: topicId || '' })
          if (r.started) { say('开跑了：找课 → 读字幕 → 写笔记，约 1–4 分钟'); load(true) }
          else say(r.error || '没跑起来', true)
        } catch (e) { say('启动失败：' + (e?.message ?? e), true) }
        setBusy('')
      }

      /** 学指定视频：贴 BV 号 / 链接 */
      const learnVideo = async (topicId, text) => {
        const raw = String(text || '').trim()
        if (!raw) { say('先贴一个 BV 号或视频链接', true); return }
        setBusy('learnVideo')
        try {
          const r = await jpost('/learn', { topicId: topicId || '', bvid: raw })
          if (r.started) { say('开跑了：学你指定的这条视频'); setBvidInput(''); load(true) }
          else say(r.error || '没跑起来', true)
        } catch (e) { say('启动失败：' + (e?.message ?? e), true) }
        setBusy('')
      }

      const addPick = async (topicId, text) => {
        const raw = String(text || '').trim()
        if (!raw) { say('先贴一个 BV 号或链接', true); return }
        setBusy('pick')
        try {
          const r = await jpost('/pick', { action: 'add', topicId, bvid: raw })
          if (r.ok) {
            say(r.hasSubtitle ? '已加入自选：' + (r.pick?.title || '') : (r.warning || '已加入，但这条没有字幕'), !r.hasSubtitle)
            setPickDraft({ topicId: '', text: '' })
            load(true)
          } else say(r.error || '加不进去', true)
        } catch (e) { say('加入失败：' + (e?.message ?? e), true) }
        setBusy('')
      }

      const removePick = async (topicId, bvid) => {
        try {
          await jpost('/pick', { action: 'remove', topicId, bvid })
          say('已移除')
          load(true)
        } catch (e) { say('移除失败：' + (e?.message ?? e), true) }
      }

      const addUnit = async (topicId) => {
        const title = unitDraft.topicId === topicId ? unitDraft.title.trim() : ''
        if (!title) { say('先写单元名', true); return }
        setBusy('unit')
        try {
          await jpost('/plan', { action: 'add', topicId, title })
          setUnitDraft({ topicId: '', title: '' })
          say('单元已加')
          load(true)
        } catch (e) { say('加单元失败：' + (e?.message ?? e), true) }
        setBusy('')
      }

      const setUnit = async (topicId, unitId) => {
        try {
          await jpost('/plan', { action: 'current', topicId, unitId })
          say('已设为下一课')
          load(true)
        } catch (e) { say('设置失败：' + (e?.message ?? e), true) }
      }

      const removeUnit = async (topicId, unitId) => {
        try {
          await jpost('/plan', { action: 'remove', topicId, unitId })
          say('单元已删')
          load(true)
        } catch (e) { say('删除失败：' + (e?.message ?? e), true) }
      }

      // ── 本地资料 ──
      const addMaterialPath = async (p, topicId) => {
        const raw = String(p || '').trim()
        if (!raw) { say('先填文件路径', true); return false }
        setBusy('fileAdd')
        try {
          const r = await jpost('/file', { action: 'add', path: raw, topicId: topicId || '' })
          if (r.ok) { say('资料已加入：' + r.material.name); load(true); return true }
          say(r.error || '加不进去', true)
        } catch (e) { say('加入失败：' + (e?.message ?? e), true) }
        finally { setBusy('') }
        return false
      }

      const removeMaterial = async (id) => {
        try {
          await jpost('/file', { action: 'remove', id })
          say('已移出资料库（笔记和原文件都还在）')
          load(true)
        } catch (e) { say('移除失败：' + (e?.message ?? e), true) }
      }

      const summarizePath = async (p, topicId) => {
        setBusy('fileLearn')
        try {
          const r = await jpost('/file-learn', { path: p, topicId: topicId || '' })
          if (r.started) { say('开始读了：抽取文字 → 写笔记 → 出复习卡，约 1-3 分钟'); load(true) }
          else say(r.error || '没跑起来', true)
        } catch (e) { say('启动失败：' + (e?.message ?? e), true) }
        finally { setBusy('') }
      }

      const scanFolder = async () => {
        const dir = String(folder || st.config?.filesDir || '').trim()
        if (!dir) { say('先填资料文件夹（或去设置里填）', true); return }
        setBusy('scan')
        try {
          const r = await jget('/files/scan?folder=' + encodeURIComponent(dir) + '&limit=200')
          setScanResults(r.files || [])
          setScanInfo(`找到 ${r.count || 0} 个文件（${dir}）`)
        } catch (e) { say('扫描失败：' + (e?.message ?? e), true) }
        finally { setBusy('') }
      }

      const searchFolder = async () => {
        const dir = String(folder || st.config?.filesDir || '').trim()
        const q = String(fileQuery || '').trim()
        if (!dir) { say('先填资料文件夹（或去设置里填）', true); return }
        if (!q) { say('先填要搜的词', true); return }
        setBusy('search')
        try {
          const r = await jget('/files/search?folder=' + encodeURIComponent(dir) + '&query=' + encodeURIComponent(q) + '&limit=20')
          setScanResults(r.results || [])
          setScanInfo(`搜到 ${r.count || 0} 个匹配` + (r.pdfSkipped ? `（${r.pdfSkipped} 个 PDF 没读）` : ''))
        } catch (e) { say('搜索失败：' + (e?.message ?? e), true) }
        finally { setBusy('') }
      }

      const openNote = async (id) => {
        setNoteId(id)
        setTab('notes')
        try { setNote(await jget('/note?id=' + encodeURIComponent(id))) } catch (e) { say('读笔记失败：' + (e?.message ?? e), true) }
      }

      if (!st) {
        return h('div', { 'data-bs-page': '' },
          h('div', { 'data-bs-h1': '' }, 'B站学习营'),
          h('div', { 'data-bs-empty': '' }, '正在读状态…'))
      }

      const env = st.environment || {}
      const topics = st.topics || []
      const run = st.run || {}
      const state = st.state || {}
      const cards = st.cards || {}
      const curTopic = topics[0]
      const materials = st.materials || []
      const mCounts = st.materialCounts || { total: 0, new: 0, summarized: 0, failed: 0 }
      const tabs = [
        ['home', '概览'],
        ['topics', '主题'],
        ['notes', `笔记 ${num(state.totalNotes)}`],
        ['files', `资料${mCounts?.new ? ' ' + mCounts.new : ''}`],
        ['review', `复习 ${num(cards.due)}`],
        ['settings', '设置'],
      ]

      const header = h('div', { 'data-bs-head': '' },
        h('div', { 'data-bs-grow': '' },
          h('div', { 'data-bs-h1': '' }, 'B站学习营'),
          h('div', { 'data-bs-sub': '' },
            `v${st.version} · 自己找课，也能指定视频和单元`,
            env.pythonOk ? '' : ' · ⚠️ 没找到 Python',
            env.credentialOk ? '' : ' · ⚠️ 没有登录凭证')),
        h('div', { 'data-bs-row': '' },
          st.running ? Pill({ tone: 'run' }, `正在学：${run.phase || ''}`) : Pill({ tone: st.config?.auto ? 'ok' : 'bad' }, st.config?.auto ? `自动 ${st.config.studyAt}` : '自动关'),
          h('button', {
            'data-bs-btn': '', 'data-small': '',
            onClick: () => load(),
          }, '刷新')))

      // 概览
      const homeTab = h('div', { 'data-bs-page': '', style: { padding: 0, gap: 14 } },
        h('div', { 'data-bs-grid': '' },
          h('div', { 'data-bs-stat': '' },
            h('div', { 'data-bs-num': '' }, String(num(state.learnedToday))),
            h('div', { 'data-bs-k': '' }, '今天学了几课')),
          h('div', { 'data-bs-stat': '' },
            h('div', { 'data-bs-num': '' }, String(num(state.streak))),
            h('div', { 'data-bs-k': '' }, '连续学习天数')),
          h('div', { 'data-bs-stat': '' },
            h('div', { 'data-bs-num': '' }, String(num(state.totalNotes))),
            h('div', { 'data-bs-k': '' }, '累计笔记')),
          h('div', { 'data-bs-stat': '' },
            h('div', { 'data-bs-num': '' }, String(num(mCounts.total))),
            h('div', { 'data-bs-k': '' }, '份本地资料')),
          h('div', { 'data-bs-stat': '' },
            h('div', { 'data-bs-num': '' }, String(num(cards.due))),
            h('div', { 'data-bs-k': '' }, '待复习卡片'))),

        st.running
          ? h('div', { 'data-bs-card': '' },
            h('div', { 'data-bs-row': '' },
              h('span', { 'data-bs-pill': '', 'data-run': '' }, '进行中'),
              h('div', { 'data-bs-grow': '' }, run.title || run.phase || '正在准备'),
              h('span', { 'data-bs-note': '' }, run.startedAt ? fmtDate(run.startedAt) : '')),
            h('div', { 'data-bs-note': '' }, `当前阶段：${run.phase || '准备'}${run.topicName ? ' · ' + run.topicName : ''}${run.bvid ? ' · ' + run.bvid : ''}`),
            h('div', { 'data-bs-note': '' }, '这一轮会自己找一条有字幕的视频、读字幕、写笔记和复习卡。完成后这里会显示结果。'))
          : h('div', { 'data-bs-card': '' },
            h('div', { 'data-bs-row': '' },
              h('div', { 'data-bs-grow': '' },
                h('div', { 'data-bs-label': '' }, '现在学一课'),
                h('div', { 'data-bs-note': '' }, curTopic ? `主题：${curTopic.name}${curTopic.progress?.current ? ' · 下一单元：' + curTopic.progress.current : ''}` : '还没有主题')),
              Btn({ primary: true, disabled: busy === 'learn' || !curTopic, onClick: () => startLearn('') }, busy === 'learn' ? '正在启动…' : '学一课')),
            run.finishedAt && run.ok === false
              ? h('div', { 'data-bs-note': '' }, `上一课没成：${run.error || '未知原因'}（${fmtDate(run.finishedAt)}）`)
              : run.finishedAt && run.ok
                ? h('div', { 'data-bs-note': '' }, `上一课：${run.result?.title || ''} · 新卡 ${run.result?.cards || 0} 张（${fmtDate(run.finishedAt)}）`)
                : null),

        h('div', { 'data-bs-card': '' },
          h('div', { 'data-bs-label': '' }, '学你指定的视频'),
          h('div', { 'data-bs-note': '' }, '贴 BV 号或 B 站链接，直接学这一条（不受时长范围限制）；没有字幕会明确告诉你。'),
          h('div', { 'data-bs-row': '' },
            h('div', { 'data-bs-grow': '' },
              h('input', {
                'data-bs-input': '', value: bvidInput,
                placeholder: 'BV1xx… 或 https://www.bilibili.com/video/BV…',
                onChange: (e) => setBvidInput(e.target.value),
                onKeyDown: (e) => { if (e.key === 'Enter' && bvidInput.trim()) learnVideo(curTopic?.id, bvidInput) },
              })),
            Btn({
              primary: true,
              disabled: busy === 'learnVideo' || !bvidInput.trim() || !curTopic || st.running,
              onClick: () => learnVideo(curTopic?.id, bvidInput),
            }, busy === 'learnVideo' ? '正在启动…' : '学这条'))),

        curTopic
          ? h('div', { 'data-bs-card': '' },
            h('div', { 'data-bs-row': '' },
              h('div', { 'data-bs-grow': '' }, h('div', { 'data-bs-label': '' }, curTopic.name)),
              h('span', { 'data-bs-note': '' }, `${curTopic.progress.done}/${curTopic.progress.total} 单元`)),
            h('div', { 'data-bs-bar': '' }, h('i', { style: { width: pct(curTopic.progress.done, curTopic.progress.total) + '%' } })),
            h('div', { 'data-bs-plan': '' },
              (curTopic.plan || []).slice(0, 6).map((u) => h('div', {
                key: u.id,
                'data-bs-unit': '',
                ...(u.status === 'done' ? { 'data-done': '' } : {}),
                ...(u.status === 'doing' ? { 'data-doing': '' } : {}),
              }, h('span', { 'data-bs-dot': '' }), h('span', { 'data-bs-grow': '' }, u.title)))))
          : h('div', { 'data-bs-card': '' }, h('div', { 'data-bs-empty': '' }, '还没有学习主题，去「主题」里加一个。')),

        h('div', { 'data-bs-card': '' },
          h('div', { 'data-bs-row': '' },
            h('div', { 'data-bs-grow': '' }, h('div', { 'data-bs-label': '' }, '今天的日报')),
            h('span', { 'data-bs-note': '' }, 'out/' + (st.today || new Date().toISOString().slice(0, 10)) + '.md')),
          st.todayDigest
            ? h('pre', { 'data-bs-pre': '', style: { maxHeight: 260 } }, st.todayDigest)
            : h('div', { 'data-bs-empty': '' }, '今天还没学。到点会自动学，或者点上面的「学一课」。')),

        h('div', { 'data-bs-card': '' },
          h('div', { 'data-bs-label': '' }, '最近的笔记'),
          (st.notes || []).length
            ? h('div', { 'data-bs-list': '' }, (st.notes || []).slice(0, 5).map((n) => h('div', {
              key: n.id, 'data-bs-item': '', onClick: () => openNote(n.id),
            },
              h('span', { 'data-bs-grow': '' }, n.title),
              h('span', { 'data-bs-note': '' }, `${fmtMin(n.duration)} · ${n.cards} 卡`))))
            : h('div', { 'data-bs-empty': '' }, '还没有笔记。')))

      // 主题
      const addTopic = async () => {
        if (!draft.name.trim()) { say('主题名不能为空', true); return }
        setBusy('topic')
        try {
          await jpost('/topic', {
            action: 'add',
            name: draft.name.trim(),
            keywords: draft.keywords.split(/[,，\s]+/).map((s) => s.trim()).filter(Boolean),
            goal: draft.goal.trim(),
          })
          setDraft({ name: '', keywords: '', goal: '' })
          say('主题已加')
          load(true)
        } catch (e) { say('加失败：' + (e?.message ?? e), true) }
        setBusy('')
      }
      const saveTopic = async (id) => {
        setBusy('topic')
        try {
          await jpost('/topic', {
            action: 'update', id,
            name: draft.name.trim(),
            keywords: draft.keywords.split(/[,，\s]+/).map((s) => s.trim()).filter(Boolean),
            goal: draft.goal.trim(),
          })
          setEditId('')
          say('已保存')
          load(true)
        } catch (e) { say('保存失败：' + (e?.message ?? e), true) }
        setBusy('')
      }
      const delTopic = async (t) => {
        if (!window.confirm(`删除主题「${t.name}」？笔记文件保留在磁盘上，但索引和复习卡会移掉。`)) return
        try {
          await jpost('/topic', { action: 'remove', id: t.id })
          say('已删除')
          load(true)
        } catch (e) { say('删除失败：' + (e?.message ?? e), true) }
      }
      const topicsTab = h('div', { 'data-bs-page': '', style: { padding: 0, gap: 12 } },
        topics.length === 0 ? h('div', { 'data-bs-empty': '' }, '还没有主题。') : null,
        topics.map((t) => h('div', { key: t.id, 'data-bs-card': '' },
          editId === t.id
            ? h('div', { 'data-bs-field': '' },
              h('input', { 'data-bs-input': '', value: draft.name, placeholder: '主题名', onChange: (e) => setDraft({ ...draft, name: e.target.value }) }),
              h('input', { 'data-bs-input': '', value: draft.keywords, placeholder: '关键词，用空格或逗号分隔', onChange: (e) => setDraft({ ...draft, keywords: e.target.value }) }),
              h('input', { 'data-bs-input': '', value: draft.goal, placeholder: '学习目标（一句话）', onChange: (e) => setDraft({ ...draft, goal: e.target.value }) }),
              h('div', { 'data-bs-row': '' },
                Btn({ primary: true, onClick: () => saveTopic(t.id), disabled: busy === 'topic' }, '保存'),
                Btn({ onClick: () => setEditId('') }, '取消')))
            : h('div', { 'data-bs-row': '' },
              h('div', { 'data-bs-grow': '' },
                h('div', { 'data-bs-label': '' }, t.name),
                h('div', { 'data-bs-note': '' }, t.goal || '（没写目标）')),
              h('span', { 'data-bs-note': '' }, `${t.progress.done}/${t.progress.total}`),
              Btn({ small: true, onClick: () => { setEditId(t.id); setDraft({ name: t.name, keywords: (t.keywords || []).join(' '), goal: t.goal || '' }) } }, '编辑'),
              Btn({ small: true, danger: true, onClick: () => delTopic(t) }, '删除')),
          h('div', { 'data-bs-bar': '' }, h('i', { style: { width: pct(t.progress.done, t.progress.total) + '%' } })),
          t.progress.current ? h('div', { 'data-bs-note': '' }, '当前单元：' + t.progress.current) : null,
          h('div', { 'data-bs-plan': '' }, (t.plan || []).map((u) => h('div', {
            key: u.id, 'data-bs-unit': '',
            ...(u.status === 'done' ? { 'data-done': '' } : {}),
            ...(u.status === 'doing' ? { 'data-doing': '' } : {}),
          },
          h('span', { 'data-bs-dot': '' }),
          h('span', { 'data-bs-grow': '' }, u.title),
          h('span', { 'data-bs-note': '' }, u.notes ? `${u.notes} 条笔记` : ''),
          u.status === 'doing'
            ? h('span', { 'data-bs-note': '' }, '当前')
            : Btn({ small: true, onClick: () => setUnit(t.id, u.id) }, '设为当前'),
          Btn({ small: true, danger: true, onClick: () => removeUnit(t.id, u.id) }, '×')))),
          h('div', { 'data-bs-row': '' },
            h('div', { 'data-bs-grow': '' },
              h('input', {
                'data-bs-input': '', placeholder: '加一个学习单元，如「频域：Bode 图」',
                value: unitDraft.topicId === t.id ? unitDraft.title : '',
                onChange: (e) => setUnitDraft({ topicId: t.id, title: e.target.value }),
                onKeyDown: (e) => { if (e.key === 'Enter') addUnit(t.id) },
              })),
            Btn({ small: true, disabled: busy === 'unit', onClick: () => addUnit(t.id) }, '加单元')),

          h('div', { 'data-bs-label': '', style: { marginTop: 6 } }, '自选视频（会优先学）'),
          (t.picks || []).length
            ? h('div', { 'data-bs-list': '' }, (t.picks || []).map((p) => h('div', {
              key: p.bvid, 'data-bs-item': '',
            },
            h('span', { 'data-bs-grow': '' }, p.title || p.bvid),
            h('span', { 'data-bs-note': '' }, `${fmtMin(p.duration)} · ${p.bvid}`),
            Btn({ small: true, primary: true, disabled: st.running, onClick: () => learnVideo(t.id, p.bvid) }, '学这条'),
            Btn({ small: true, danger: true, onClick: () => removePick(t.id, p.bvid) }, '移除'))))
            : h('div', { 'data-bs-empty': '' }, '还没有自选视频；下面贴一条 BV 号 / 链接。'),
          h('div', { 'data-bs-row': '' },
            h('div', { 'data-bs-grow': '' },
              h('input', {
                'data-bs-input': '', placeholder: '贴 BV 号 / B站链接，加入自选',
                value: pickDraft.topicId === t.id ? pickDraft.text : '',
                onChange: (e) => setPickDraft({ topicId: t.id, text: e.target.value }),
                onKeyDown: (e) => { if (e.key === 'Enter') addPick(t.id, pickDraft.text) },
              })),
            Btn({ small: true, disabled: busy === 'pick', onClick: () => addPick(t.id, pickDraft.text) }, '加入自选')),

          h('div', { 'data-bs-row': '' },
            Btn({ small: true, primary: true, disabled: busy === 'learn' || st.running, onClick: () => startLearn(t.id) }, '学这个主题'),
            Btn({ small: true, onClick: () => { setBvidInput(''); setTab('home') } }, '去粘贴指定视频')))),
        h('div', { 'data-bs-card': '' },
          h('div', { 'data-bs-label': '' }, '加一个主题'),
          h('input', { 'data-bs-input': '', placeholder: '例如：自动控制原理', value: draft.name, onChange: (e) => setDraft({ ...draft, name: e.target.value }) }),
          h('input', { 'data-bs-input': '', placeholder: '搜课关键词（空格/逗号分隔）', value: draft.keywords, onChange: (e) => setDraft({ ...draft, keywords: e.target.value }) }),
          h('input', { 'data-bs-input': '', placeholder: '目标（一句话，可空）', value: draft.goal, onChange: (e) => setDraft({ ...draft, goal: e.target.value }) }),
          h('div', { 'data-bs-row': '' }, Btn({ primary: true, disabled: busy === 'topic' || !draft.name.trim(), onClick: addTopic }, '添加'))))

      // 笔记
      const shownNotes = noteList || st.notes || []
      const notesTab = h('div', { 'data-bs-page': '', style: { padding: 0, gap: 12 } },
        h('div', { 'data-bs-split': '' },
          h('div', { 'data-bs-card': '', style: { padding: 8 } },
            h('div', { 'data-bs-list': '' },
              shownNotes.length
                ? shownNotes.map((n) => h('div', {
                  key: n.id, 'data-bs-item': '', ...(noteId === n.id ? { 'data-on': '' } : {}),
                  onClick: () => openNote(n.id),
                }, h('span', { 'data-bs-grow': '' }, n.title), h('span', { 'data-bs-note': '' }, n.cards + ' 卡')))
                : h('div', { 'data-bs-empty': '' }, '还没有笔记。'))),
          h('div', { 'data-bs-card': '' },
            note
              ? h('div', {},
                h('div', { 'data-bs-row': '', style: { marginBottom: 8 } },
                  h('div', { 'data-bs-grow': '' }, h('div', { 'data-bs-label': '' }, note.meta.title)),
                  note.meta.kind === 'file'
                    ? h('span', { 'data-bs-note': '', style: { wordBreak: 'break-all' } }, note.meta.path || '')
                    : h('a', {
                      href: `https://www.bilibili.com/video/${note.meta.bvid}`,
                      target: '_blank', rel: 'noreferrer',
                      style: { fontSize: 11 },
                    }, '打开原视频')),
                h('div', { 'data-bs-note': '', style: { marginBottom: 10 } },
                  note.meta.kind === 'file'
                    ? `${note.meta.topicName} · ${note.meta.unitTitle || ''} · 资料 · ${fmtDate(note.meta.createdAt)}`
                    : `${note.meta.topicName} · ${note.meta.unitTitle || ''} · ${fmtMin(note.meta.duration)} · ${fmtDate(note.meta.createdAt)}`),
                Md({ text: note.markdown }))
              : h('div', { 'data-bs-empty': '' }, '左边选一条笔记。'))))

      // 资料（本地文件）
      const filesTab = h('div', { 'data-bs-page': '', style: { padding: 0, gap: 12 } },
        h('div', { 'data-bs-card': '' },
          h('div', { 'data-bs-label': '' }, '添加本地资料'),
          h('div', { 'data-bs-note': '' }, '支持 txt / md / csv / json / 代码 / html / ipynb / docx / pptx / xlsx / epub / pdf（已内置 pypdf；扫描件读不到）。只读，不改原文件。'),
          h('div', { 'data-bs-row': '' },
            h('div', { 'data-bs-grow': '' },
              h('input', {
                'data-bs-input': '', value: filePath,
                placeholder: '文件路径，如 C:\\Users\\…\\资料.docx',
                onChange: (e) => setFilePath(e.target.value),
                onKeyDown: (e) => { if (e.key === 'Enter') addMaterialPath(filePath, fileTopic || curTopic?.id) },
              })),
            h('select', {
              'data-bs-select': '', style: { width: 150, flex: 'none' }, value: fileTopic || curTopic?.id || '',
              onChange: (e) => setFileTopic(e.target.value),
            }, topics.map((t) => h('option', { key: t.id, value: t.id }, t.name))),
            Btn({ primary: true, disabled: busy === 'fileAdd' || !filePath.trim(), onClick: () => addMaterialPath(filePath, fileTopic || curTopic?.id) }, '加入')),
          h('div', { 'data-bs-note': '' }, '加入后不会自动读；点「总结」才会抽文字、写笔记、出复习卡。')),

        h('div', { 'data-bs-card': '' },
          h('div', { 'data-bs-label': '' }, '从文件夹找 / 搜'),
          h('div', { 'data-bs-row': '' },
            h('div', { 'data-bs-grow': '' },
              h('input', {
                'data-bs-input': '', value: folder,
                placeholder: st.config?.filesDir ? `默认：${st.config.filesDir}` : '资料文件夹（可去设置里填默认）',
                onChange: (e) => setFolder(e.target.value),
              }))),
          h('div', { 'data-bs-row': '' },
            h('div', { 'data-bs-grow': '' },
              h('input', {
                'data-bs-input': '', value: fileQuery, placeholder: '搜什么？按文件名和正文搜',
                onChange: (e) => setFileQuery(e.target.value),
                onKeyDown: (e) => { if (e.key === 'Enter') searchFolder() },
              })),
            Btn({ small: true, disabled: busy === 'search', onClick: searchFolder }, busy === 'search' ? '搜…' : '搜索'),
            Btn({ small: true, disabled: busy === 'scan', onClick: scanFolder }, busy === 'scan' ? '扫…' : '扫描全部')),
          scanInfo ? h('div', { 'data-bs-note': '' }, scanInfo) : null,
          scanResults.length
            ? h('div', { 'data-bs-list': '' }, scanResults.slice(0, 15).map((f) => h('div', { key: f.path, 'data-bs-item': '', style: { flexWrap: 'wrap' } },
              h('div', { 'data-bs-grow': '', style: { minWidth: 200 } },
                h('div', {}, f.name),
                h('div', { 'data-bs-note': '' }, (f.ext || '') + ' · ' + Math.round((f.size || 0) / 1024) + ' KB' + (f.snippet ? ' · ' + f.snippet : ''))),
              Btn({ small: true, onClick: () => addMaterialPath(f.path, fileTopic || curTopic?.id) }, '加入'),
              Btn({ small: true, primary: true, disabled: st.running || busy === 'fileLearn', onClick: () => summarizePath(f.path, fileTopic || curTopic?.id) }, '总结'))))
            : h('div', { 'data-bs-empty': '' }, '扫描或搜索后会列在这里。')),

        h('div', { 'data-bs-card': '' },
          h('div', { 'data-bs-row': '' },
            h('div', { 'data-bs-grow': '' }, h('div', { 'data-bs-label': '' }, '资料库')),
            h('span', { 'data-bs-note': '' }, `${mCounts.total} 份 · 待总结 ${mCounts.new}`)),
          materials.length
            ? h('div', { 'data-bs-list': '' }, materials.map((m) => h('div', { key: m.id, 'data-bs-item': '', style: { flexWrap: 'wrap' } },
              h('div', { 'data-bs-grow': '', style: { minWidth: 220 } },
                h('div', {}, m.name),
                h('div', { 'data-bs-note': '', style: { wordBreak: 'break-all' } }, `${m.topicName || ''} · ${Math.round((m.size || 0) / 1024)} KB · ${m.path}`)),
              Pill({ tone: m.status === 'summarized' ? 'ok' : m.status === 'failed' ? 'bad' : '' },
                m.status === 'summarized' ? '已总结' : m.status === 'failed' ? '失败' : '待总结'),
              Btn({ small: true, primary: true, disabled: st.running || busy === 'fileLearn', onClick: () => summarizePath(m.path, m.topicId) }, '总结'),
              Btn({ small: true, danger: true, onClick: () => removeMaterial(m.id) }, '移除'))))
            : h('div', { 'data-bs-empty': '' }, '还没有资料。上面加一个，或从文件夹搜一个。')))

      // 复习
      const current = reviewCards[0]
      const grade = async (g) => {
        if (!current) return
        setBusy('grade')
        try {
          await jpost('/review', { cardId: current.id, grade: g })
          setReviewCards((list) => list.slice(1))
          setReveal(false)
          const r = await jget('/review?limit=20')
          setReviewStats(r.stats || null)
          if (!(r.cards || []).length) setReviewCards([])
        } catch (e) { say('评分失败：' + (e?.message ?? e), true) }
        setBusy('')
      }
      const reviewTab = h('div', { 'data-bs-page': '', style: { padding: 0, gap: 12 } },
        h('div', { 'data-bs-grid': '' },
          h('div', { 'data-bs-stat': '' }, h('div', { 'data-bs-num': '' }, String(num(reviewStats?.due ?? cards.due))), h('div', { 'data-bs-k': '' }, '到期')),
          h('div', { 'data-bs-stat': '' }, h('div', { 'data-bs-num': '' }, String(num(reviewStats?.total ?? cards.total))), h('div', { 'data-bs-k': '' }, '卡片总数')),
          h('div', { 'data-bs-stat': '' }, h('div', { 'data-bs-num': '' }, String(num(reviewStats?.learned ?? cards.learned))), h('div', { 'data-bs-k': '' }, '复习过'))),
        current
          ? h('div', { 'data-bs-card': '', 'data-bs-flip': '' },
            h('div', { 'data-bs-note': '' }, current.title || ''),
            h('div', { 'data-bs-label': '', style: { fontSize: 14, lineHeight: '22px' } }, current.q),
            reveal
              ? h('div', { 'data-bs-answer': '' },
                h('div', { 'data-bs-pre': '', style: { maxHeight: 200 } }, current.a),
                h('div', { 'data-bs-row': '', style: { marginTop: 10 } },
                  Btn({ small: true, danger: true, onClick: () => grade(0), disabled: busy === 'grade' }, '再来一次'),
                  Btn({ small: true, onClick: () => grade(1), disabled: busy === 'grade' }, '困难'),
                  Btn({ small: true, onClick: () => grade(2), disabled: busy === 'grade' }, '一般'),
                  Btn({ small: true, primary: true, onClick: () => grade(3), disabled: busy === 'grade' }, '简单')))
              : h('div', { 'data-bs-row': '' },
                Btn({ primary: true, onClick: () => setReveal(true) }, '看答案'),
                h('span', { 'data-bs-note': '' }, `还剩 ${reviewCards.length} 张`)))
          : h('div', { 'data-bs-card': '' },
            h('div', { 'data-bs-empty': '' }, '今天没有到期的卡。学一课就会自动出新卡。'),
            h('div', { 'data-bs-row': '' }, Btn({ onClick: () => { jget('/review?limit=20').then((r) => { setReviewCards(r.cards || []); setReviewStats(r.stats || {}) }).catch(() => {}) } }, '重新查'))))

      // 设置
      const setC = (k, v) => setDraftCfg((d) => ({ ...(d || {}), [k]: v }))
      const saveCfg = async () => {
        setBusy('cfg')
        try {
          const patch = {}
          for (const k of ['auto', 'studyAt', 'maxPerDay', 'minMinutes', 'maxMinutes', 'cardsPerNote', 'noteLevel', 'runTimeoutMinutes', 'maxTranscriptChars', 'pythonPath', 'credentialPath', 'modelProvider', 'modelName', 'dshBin', 'headlessProfile', 'filesDir']) {
            if (draftCfg && draftCfg[k] !== undefined) patch[k] = draftCfg[k]
          }
          const r = await jpost('/config', { patch })
          say(r.hostOk ? '已保存' : '已保存到插件（宿主设置没同步成功，不影响使用）', !r.hostOk)
          load(true)
        } catch (e) { say('保存失败：' + (e?.message ?? e), true) }
        setBusy('')
      }
      const importCred = async () => {
        setBusy('cred')
        try {
          const r = await jpost('/import-credential', {})
          say('已从「刷B站」导入登录凭证')
          load(true)
        } catch (e) { say('导入失败：' + (e?.message ?? e), true) }
        setBusy('')
      }
      const checkLogin = async () => {
        setBusy('login')
        try {
          const r = await jpost('/check-login', {})
          say(r.loggedIn ? `已登录：${r.uname}（uid ${r.mid}）` : '凭证在，但 B 站说登录失效了', !r.loggedIn)
        } catch (e) { say('检查失败：' + (e?.message ?? e), true) }
        setBusy('')
      }
      useEffect(() => {
        if (!browser.open) return
        let alive = true
        const timer = setInterval(async () => {
          try {
            const r = await jget('/login/browser/status')
            if (!alive) return
            if (r.state === 'ok') {
              setBrowser({ open: false })
              setMsg('登录成功' + (r.uname ? '：' + r.uname : '') + '，窗口已关闭')
              reload()
            } else if (r.state === 'closed') {
              setBrowser({ open: false })
              setErr('登录窗口关掉了，没读到登录态；再点一次就好')
            } else if (r.state === 'invalid' || r.ok === false) {
              setBrowser({ open: false })
              setErr(r.error || '登录态没通过校验')
            }
          } catch { /* 下一轮再试 */ }
        }, 2000)
        return () => { alive = false; clearInterval(timer) }
      }, [browser.open])

      const startLogin = async () => {
        setBusy('login')
        try {
          const r = await jpost('/login/start', {})
          if (r.ok) {
            setLogin({ key: r.key, qr: r.qr, state: 'waiting' })
            say('用 B站 App 扫下面的二维码')
          } else say(r.error || '出码失败', true)
        } catch (e) { say('出码失败：' + (e?.message ?? e), true) }
        setBusy('')
      }
      const cfgTab = h('div', { 'data-bs-page': '', style: { padding: 0, gap: 12 } },
        h('div', { 'data-bs-card': '' },
          h('div', { 'data-bs-label': '' }, '学习节奏'),
          Toggle({ checked: draftCfg?.auto, onChange: (v) => setC('auto', v), label: '到点自动学', hint: '每天到了下面的时间，自己学一课；学完写日报' }),
          h('div', { 'data-bs-grid': '' },
            Field({ label: '每天几点', hint: 'HH:MM' }, h('input', { 'data-bs-input': '', value: draftCfg?.studyAt ?? '', onChange: (e) => setC('studyAt', e.target.value) })),
            Field({ label: '每天最多几课' }, h('input', { 'data-bs-input': '', type: 'number', min: 0, max: 6, value: draftCfg?.maxPerDay ?? 1, onChange: (e) => setC('maxPerDay', Number(e.target.value)) })),
            Field({ label: '视频最短（分钟）' }, h('input', { 'data-bs-input': '', type: 'number', min: 1, max: 120, value: draftCfg?.minMinutes ?? 4, onChange: (e) => setC('minMinutes', Number(e.target.value)) })),
            Field({ label: '视频最长（分钟）' }, h('input', { 'data-bs-input': '', type: 'number', min: 2, max: 300, value: draftCfg?.maxMinutes ?? 75, onChange: (e) => setC('maxMinutes', Number(e.target.value)) })),
            Field({ label: '每条笔记几张卡' }, h('input', { 'data-bs-input': '', type: 'number', min: 0, max: 12, value: draftCfg?.cardsPerNote ?? 6, onChange: (e) => setC('cardsPerNote', Number(e.target.value)) })),
            Field({ label: '笔记详细程度' }, h('select', { 'data-bs-select': '', value: draftCfg?.noteLevel ?? 'standard', onChange: (e) => setC('noteLevel', e.target.value) },
              h('option', { value: 'brief' }, '简略'),
              h('option', { value: 'standard' }, '标准'),
              h('option', { value: 'deep' }, '深入')))),
          Field({ label: '资料文件夹', hint: '「资料」页默认从这里扫描 / 搜索；留空也能在资料页临时填' },
            h('input', { 'data-bs-input': '', placeholder: '例如 D:\\学习资料', value: draftCfg?.filesDir ?? '', onChange: (e) => setC('filesDir', e.target.value) }))),

        h('div', { 'data-bs-card': '' },
          h('div', { 'data-bs-label': '' }, '模型（留空 = 用 profile 默认的 deepseek-account / deepseek-flash）'),
          h('div', { 'data-bs-grid': '' },
            Field({ label: 'provider' }, h('input', { 'data-bs-input': '', placeholder: 'deepseek-account', value: draftCfg?.modelProvider ?? '', onChange: (e) => setC('modelProvider', e.target.value) })),
            Field({ label: 'model' }, h('input', { 'data-bs-input': '', placeholder: 'deepseek-flash', value: draftCfg?.modelName ?? '', onChange: (e) => setC('modelName', e.target.value) })),
            Field({ label: '一课最多跑（分钟）' }, h('input', { 'data-bs-input': '', type: 'number', min: 1, max: 60, value: draftCfg?.runTimeoutMinutes ?? 12, onChange: (e) => setC('runTimeoutMinutes', Number(e.target.value)) })),
            Field({ label: '字幕最多递给模型（字）' }, h('input', { 'data-bs-input': '', type: 'number', min: 4000, max: 60000, value: draftCfg?.maxTranscriptChars ?? 32000, onChange: (e) => setC('maxTranscriptChars', Number(e.target.value)) })))),

        h('div', { 'data-bs-card': '' },
          h('div', { 'data-bs-label': '' }, '环境'),
          h('div', { 'data-bs-row': '' },
            Pill({ tone: env.pythonOk ? 'ok' : 'bad' }, env.pythonOk ? 'Python ✓' : 'Python ✗'),
            Pill({ tone: env.credentialOk ? 'ok' : 'bad' }, env.credentialOk ? '登录凭证 ✓' : '登录凭证 ✗'),
            Pill({ tone: env.profileOk ? 'ok' : 'bad' }, env.profileOk ? '学习 profile ✓' : '学习 profile ✗'),
            Pill({ tone: env.readerOk ? 'ok' : 'bad' }, env.readerOk ? '阅读器 ✓' : '阅读器 ✗')),
          h('div', { 'data-bs-note': '', style: { wordBreak: 'break-all' } }, `Python：${env.python || '没找到'} · 凭证：${env.credentialPath || '没有'}`),
          h('div', { 'data-bs-note': '', style: { wordBreak: 'break-all' } }, `数据目录：${st.home}`),
          h('div', { 'data-bs-row': '' },
            Btn({ small: true, primary: true, onClick: startLogin, disabled: busy === 'login' }, '扫码登录'),
            Btn({ small: true, onClick: importCred, disabled: busy === 'cred' }, '从「刷B站」导入登录'),
            Btn({ small: true, onClick: checkLogin, disabled: busy === 'login' }, '检查登录')),
          login
            ? h('div', { 'data-bs-row': '', style: { alignItems: 'flex-start', gap: 14, marginTop: 6 } },
              login.state === 'expired'
                ? h('div', { 'data-bs-grow': '' },
                  h('div', { 'data-bs-note': '' }, login.error || '二维码过期了'),
                  Btn({ small: true, onClick: startLogin, disabled: busy === 'login' }, '重新出码'))
                : h('div', { 'data-bs-row': '', style: { alignItems: 'flex-start', gap: 14 } },
                  h('img', {
                    src: login.qr, width: 180, height: 180, alt: 'B站登录二维码',
                    style: { borderRadius: 8, background: '#fff', flex: 'none' },
                  }),
                  h('div', { 'data-bs-grow': '' },
                    h('div', { 'data-bs-label': '' }, login.state === 'scanned' ? '已扫码，请在手机上确认' : '用 B站 App 扫一扫'),
                    h('div', { 'data-bs-note': '' }, '二维码约 2 分钟有效；登录成功后凭证会存到插件自己的家目录。'),
                    Btn({ small: true, onClick: () => setLogin(null) }, '取消'))))
            : null,
          h('div', { 'data-bs-grid': '' },
            Field({ label: 'pythonPath（可空）' }, h('input', { 'data-bs-input': '', value: draftCfg?.pythonPath ?? '', onChange: (e) => setC('pythonPath', e.target.value) })),
            Field({ label: 'credentialPath（可空）' }, h('input', { 'data-bs-input': '', value: draftCfg?.credentialPath ?? '', onChange: (e) => setC('credentialPath', e.target.value) })),
            Field({ label: 'headlessProfile' }, h('input', { 'data-bs-input': '', value: draftCfg?.headlessProfile ?? 'study-desk', onChange: (e) => setC('headlessProfile', e.target.value) })),
            Field({ label: 'dshBin（可空）' }, h('input', { 'data-bs-input': '', value: draftCfg?.dshBin ?? '', onChange: (e) => setC('dshBin', e.target.value) }))),
          h('div', { 'data-bs-note': '' }, '凭证用来读 B 站 AI 字幕。没有它，绝大多数视频会被当成「没有字幕」跳过。')),

        h('div', { 'data-bs-row': '' },
          Btn({ primary: true, onClick: saveCfg, disabled: busy === 'cfg' }, busy === 'cfg' ? '保存中…' : '保存设置'),
          Btn({ onClick: () => load(true) }, '重新读状态')))

      return h('div', { 'data-bs-page': '' },
        header,
        toast ? h('div', { 'data-bs-toast': '', ...(toastBad ? { 'data-bad': '' } : {}) }, toast) : null,
        h('div', { 'data-bs-tabs': '' }, tabs.map(([id, label]) => h('button', {
          key: id, 'data-bs-tab': '', ...(tab === id ? { 'data-on': '' } : {}),
          onClick: () => setTab(id),
        }, label))),
        tab === 'home' ? homeTab : tab === 'topics' ? topicsTab : tab === 'notes' ? notesTab : tab === 'files' ? filesTab : tab === 'review' ? reviewTab : cfgTab,
      )
    }

    // ---- 全局面板「B站学习营」：侧栏图标 + main 槽位 ----
    function DeskIcon() {
      return h('svg', {
        width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round',
      },
      h('path', { d: 'M4 5.5A1.5 1.5 0 0 1 5.5 4H9a3 3 0 0 1 3 3v12a1.5 1.5 0 0 0-1.5-1.5H4Z' }),
      h('path', { d: 'M20 5.5A1.5 1.5 0 0 0 18.5 4H15a3 3 0 0 0-3 3v12a1.5 1.5 0 0 1 1.5-1.5H20Z' }))
    }

    // ---- 组件基元（只用宿主 token，不引第三方组件库）----
    const { useState, useEffect, useCallback, useMemo, useRef } = React

    function DBtn({ children, onClick, kind, disabled, title }) {
      return h('button', {
        'data-desk-btn': '', 'data-kind': kind || 'plain', onClick, disabled, title, type: 'button',
      }, children)
    }
    function DChip({ children, active, onClick }) {
      return h('button', { 'data-desk-chip': '', 'data-on': active ? '1' : '0', onClick, type: 'button' }, children)
    }
    function DCard({ title, extra, children }) {
      return h('div', { 'data-desk-card': '' },
        (title || extra) ? h('div', { 'data-desk-card-h': '' }, title ? h('span', { 'data-desk-label': '' }, title) : null, extra || null) : null,
        children)
    }
    function DEmpty({ title, note, action }) {
      return h('div', { 'data-desk-empty': '' },
        h('div', { 'data-desk-empty-t': '' }, title),
        note ? h('div', { 'data-desk-note': '' }, note) : null,
        action || null)
    }
    const dur = (s) => {
      const n = Math.max(0, Math.round(Number(s) || 0))
      const h = Math.floor(n / 3600)
      const m = Math.floor((n % 3600) / 60)
      const sec = n % 60
      return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(sec).padStart(2, '0')
    }
    const STATUS = { done: '已学完', todo: '未开始', failed: '失败', skipped: '已跳过' }

    // Electron 里 window.prompt 不可用，所以自带一个输入/确认弹层
    function AskBox({ ask, setAsk }) {
      const [val, setVal] = useState('')
      useEffect(() => { setVal(ask ? (ask.value || '') : '') }, [ask])
      if (!ask) return null
      const close = () => setAsk(null)
      const ok = () => { const v = ask.type === 'confirm' ? true : val.trim(); if (ask.type !== 'confirm' && !v) return; setAsk(null); ask.onOk(v) }
      return h('div', { 'data-desk-mask': '', onClick: close },
        h('div', { 'data-desk-modal': '', onClick: (e) => e.stopPropagation() },
          h('div', { 'data-desk-label': '' }, ask.title),
          ask.note ? h('div', { 'data-desk-note': '' }, ask.note) : null,
          ask.options && ask.options.length ? h('div', { 'data-desk-choices': '' },
            ask.options.map((o) => h(DBtn, {
              key: String(o.value), onClick: () => { setAsk(null); ask.onOk(o.value) },
            }, o.label))) : null,
          ask.type === 'confirm' || (ask.options && ask.options.length) ? null : h('input', {
            'data-desk-input': '', value: val, placeholder: ask.placeholder || '', autoFocus: true,
            onChange: (e) => setVal(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter') ok() },
          }),
          h('div', { 'data-desk-row': '', 'data-desk-modal-f': '' },
            h(DBtn, { onClick: close }, '取消'),
            ask.options && ask.options.length ? null : h(DBtn, { kind: ask.danger ? 'danger' : 'primary', onClick: ok }, ask.okText || '确定'))))
    }

    // ---- 数据 ----
    let dashPromise = null
    function loadDash() {
      if (window.dashjs) return Promise.resolve()
      if (dashPromise) return dashPromise
      dashPromise = new Promise((resolve, reject) => {
        const el = document.createElement('script')
        el.src = '/api/bili-study/vendor/dash.js'
        el.onload = () => resolve()
        el.onerror = () => { dashPromise = null; reject(new Error('load fail')) }
        document.head.appendChild(el)
      })
      return dashPromise
    }

    function useStatus() {
      const [s, setS] = useState(null)
      const [err, setErr] = useState('')
      const load = useCallback(() => {
        jget('/status').then(setS).catch((e) => setErr(String(e.message || e)))
      }, [])
      useEffect(() => { load() }, [load])
      return { status: s, err, reload: load }
    }

    // ---- 今日 ----
    function TodayPage({ status, reload }) {
      const [notes, setNotes] = useState([])
      useEffect(() => { jget('/notes?limit=3').then((v) => setNotes(v.notes || [])).catch(() => {}) }, [status])
      const st = status ? status.state || {} : {}
      const cards = status ? status.cards || {} : {}
      const topic = status && status.topics && status.topics[0]
      const plan = (topic && topic.plan) || []
      const nextUp = plan.filter((p) => p.status !== 'done').slice(0, 3)
      const todayLearned = st.day === (status && status.today) ? st.learnedToday || 0 : 0

      if (!status) return h(DEmpty, { title: '正在读取状态…' })
      if (!status.topics || !status.topics.length) {
        return h(DEmpty, {
          title: '还没有主题',
          note: '先去「目录」建一个主题，或到「设置」用 AI 生成一份大纲。',
        })
      }
      return h('div', { 'data-desk-grid': '' },
        h(DCard, { title: '今日', extra: h(DBtn, { kind: 'primary', onClick: () => go('study') }, '学一课') },
          h('div', { 'data-desk-big': '' }, todayLearned),
          h('div', { 'data-desk-note': '' }, '今天学了 ' + todayLearned + ' 条 · 近 ' + (st.minutesToday || 0) + ' 分钟 · 连续 ' + (st.streak || 0) + ' 天'),
          h('div', { 'data-desk-row': '' },
            h('span', { 'data-desk-note': '' }, '主题：' + topic.name),
            h('span', { 'data-desk-note': '' }, '笔记 ' + (st.totalNotes || 0) + ' 条 · 待复习 ' + (cards.due || 0) + ' 张'))),
        h(DCard, { title: '接下来' },
          nextUp.length
            ? nextUp.map((u) => h('div', { 'data-desk-line': '', key: u.id },
                h('span', { 'data-desk-line-t': '' }, u.title),
                h('span', { 'data-desk-note': '' }, STATUS[u.status] || u.status)))
            : h('div', { 'data-desk-note': '' }, '这个主题的单元都学完了。到「目录」加新单元，或换一个主题。')),
        h(DCard, { title: '最近笔记' },
          notes.length
            ? notes.map((n) => h('div', { 'data-desk-line': '', key: n.id },
                h('span', { 'data-desk-line-t': '' }, n.title || n.id),
                h('span', { 'data-desk-note': '' }, (n.topicName || '') + ' · ' + (() => { const d = new Date(n.createdAt || ''); return isNaN(d.getTime()) ? '' : String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') })())))
            : h('div', { 'data-desk-note': '' }, '还没有笔记。学完一课会自动生成。')))
    }

    // ---- 内容库 ----
    function LibraryPage({ setAsk, status }) {
      const [q, setQ] = useState('')
      const [kind, setKind] = useState('all')
      const [stat, setStat] = useState('all')
      const [tag, setTag] = useState('')
      const [page, setPage] = useState(1)
      const [data, setData] = useState(null)
      const [loading, setLoading] = useState(false)
      const [err, setErr] = useState('')
      const [sel, setSel] = useState([])
      const [edit, setEdit] = useState(null)
      const [tagsDraft, setTagsDraft] = useState('')
      const [busyAdd, setBusyAdd] = useState(false)
      const [notice, setNotice] = useState('')

      const load = useCallback(() => {
        setLoading(true); setErr('')
        const p = new URLSearchParams({ q, kind, status: stat, tag, page: String(page), pageSize: '8' })
        jget('/content?' + p.toString())
          .then((v) => setData(v))
          .catch((e) => setErr(String(e.message || e)))
          .finally(() => setLoading(false))
      }, [q, kind, stat, tag, page])
      useEffect(() => { load() }, [load])

      const rows = (data && data.rows) || []
      const tags = (data && data.tags) || []
      const toggle = (ref) => setSel((s) => (s.includes(ref) ? s.filter((x) => x !== ref) : s.concat(ref)))
      const kindOfSel = rows.find((r) => sel.includes(r.ref))
      const act = async (op, payload) => {
        try {
          await jpost('/content/bulk', { op, kind: (kindOfSel && kindOfSel.kind) || 'video', refs: sel, ...payload })
          setSel([]); load()
        } catch (e) { setErr(String(e.message || e)) }
      }
      const saveTag = async () => {
        if (!edit) return
        try {
          await jpost('/content/tags', { kind: edit.kind, ref: edit.ref, tags: tagsDraft.split(/[,，\s]+/).filter(Boolean) })
          setEdit(null); load()
        } catch (e) { setErr(String(e.message || e)) }
      }

      const head = h('div', { 'data-desk-head': '' },
        h('div', { 'data-desk-h1': '' }, '内容库'),
        h('div', { 'data-desk-sub': '' }, '视频和本地资料都在这里。一条内容只属于一个单元，未分类的单独列。'))

      const toolbar = h('div', { 'data-desk-tools': '' },
        h('div', { 'data-desk-row': '' },
          h('input', {
            'data-desk-input': '', value: q, placeholder: '搜标题、BV 号、路径、标签',
            onChange: (e) => { setQ(e.target.value); setPage(1) },
          }),
          h(DBtn, { kind: 'primary', onClick: () => setEdit({ kind: 'video', ref: '', tags: [] }) }, '添加内容')),
        h('div', { 'data-desk-chips': '' },
          ['all', 'video', 'file'].map((k) => h(DChip, {
            key: k, active: kind === k, onClick: () => { setKind(k); setPage(1) },
          }, k === 'all' ? '全部' : k === 'video' ? '视频' : '资料')),
          ['all', 'todo', 'done', 'failed'].map((k) => h(DChip, {
            key: k, active: stat === k, onClick: () => { setStat(k); setPage(1) },
          }, k === 'all' ? '全部状态' : STATUS[k]))),
        tags.length ? h('div', { 'data-desk-chips': '' },
          h(DChip, { active: !tag, onClick: () => { setTag(''); setPage(1) } }, '全部标签'),
          tags.slice(0, 12).map((t) => h(DChip, { key: t.tag, active: tag === t.tag, onClick: () => { setTag(t.tag); setPage(1) } }, t.tag + ' ' + t.count))) : null)

      const table = loading && !rows.length
        ? h('div', { 'data-desk-skel': '' }, [0, 1, 2, 3].map((i) => h('div', { key: i, 'data-desk-skel-row': '' })))
        : err
          ? h(DEmpty, { title: '读取失败', note: err, action: h(DBtn, { onClick: load }, '重试') })
          : !rows.length
            ? h(DEmpty, {
                title: q || tag || kind !== 'all' || stat !== 'all' ? '没有匹配的内容' : '还没有任何学习内容',
                note: q || tag || kind !== 'all' || stat !== 'all'
                  ? '换个关键词，或清掉筛选条件。'
                  : '视频从 B站 收藏夹或单条链接进来，资料从本地文件夹进来。',
                action: h(DBtn, { kind: 'primary', onClick: () => setEdit({ kind: 'video', ref: '', tags: [] }) }, '添加内容'),
              })
            : h('div', { 'data-desk-table': '' },
                h('div', { 'data-desk-tr': '', 'data-head': '1' },
                  h('span', { 'data-desk-check': '' }),
                  h('span', {}, '标题'), h('span', {}, '时长'), h('span', {}, '状态'), h('span', {}, '标签')),
                rows.map((r) => h('div', { 'data-desk-tr': '', key: r.kind + ':' + r.ref },
                  h('span', { 'data-desk-check': '' },
                    h('input', { type: 'checkbox', checked: sel.includes(r.ref), onChange: () => toggle(r.ref) })),
                  h('span', { 'data-desk-c-title': '' },
                    h('span', { 'data-desk-line-t': '' }, r.title),
                    h('span', { 'data-desk-note': '' }, r.kind === 'video' ? r.ref : (r.sub || ''))),
                  h('span', { 'data-desk-mono': '' }, r.kind === 'video' ? dur(r.duration) : (r.pages ? r.pages + ' 页' : '—')),
                  h('span', { 'data-desk-status': '', 'data-s': r.status }, STATUS[r.status] || r.status),
                  h('span', { 'data-desk-tags': '' },
                    r.tags.length
                      ? r.tags.map((t) => h('span', { key: t, 'data-desk-tag': '' }, t))
                      : h('span', { 'data-desk-note': '' }, '—'),
                    h('button', {
                      'data-desk-link': '', type: 'button', title: '编辑标签',
                      onClick: () => { setEdit(r); setTagsDraft(r.tags.join(' ')) },
                    }, '改')))))

      const pager = data && data.pages > 1 ? h('div', { 'data-desk-pager': '' },
        h(DBtn, { disabled: page <= 1, onClick: () => setPage(page - 1) }, '上一页'),
        h('span', { 'data-desk-note': '' }, page + ' / ' + data.pages + ' · 共 ' + data.total + ' 条'),
        h(DBtn, { disabled: page >= data.pages, onClick: () => setPage(page + 1) }, '下一页')) : null

      const bulk = sel.length ? h('div', { 'data-desk-bulk': '' },
        h('span', {}, '已选 ' + sel.length + ' 条'),
        h(DBtn, { onClick: () => setAsk({
          title: '给选中的 ' + sel.length + ' 条加标签', placeholder: '空格分隔，例如：易错 高频考点',
          okText: '加上', onOk: (v) => act('tags', { add: v.split(/[,，\s]+/).filter(Boolean) }),
        }) }, '加标签'),
        h(DBtn, { onClick: () => setAsk({
          title: '移除标签', placeholder: '空格分隔', okText: '移除',
          onOk: (v) => act('tags', { remove: v.split(/[,，\s]+/).filter(Boolean) }),
        }) }, '移除标签'),
        h(DBtn, { kind: 'danger', onClick: () => setAsk({
          title: '移除选中的 ' + sel.length + ' 条？', note: '视频移出学习清单，资料移出清单，都不会删原文件。',
          type: 'confirm', danger: true, okText: '移除', onOk: () => act('remove'),
        }) }, '移除'),
        h(DBtn, { onClick: () => setSel([]) }, '取消')) : null

      const addVideo = async () => {
        const topic = (status && status.topics && status.topics[0]) || null
        const raw = String(tagsDraft || '').trim()
        if (!raw) { setErr('先贴上视频链接、分享文案或 BV 号'); return }
        if (!/(BV[0-9A-Za-z]{10})/.test(raw) && !/b23\.tv\/[A-Za-z0-9]+/.test(raw)) {
          setErr('没认出 BV 号：贴完整链接、b23.tv 短链或 BV 号都行'); return
        }
        setBusyAdd(true); setErr('')
        try {
          const r = await jpost('/pick', { topicId: topic ? topic.id : '', bvid: raw })
          if (r && r.ok === false) { setErr(String(r.error || '没抓下来')); return }
          setEdit(null); setTagsDraft(''); setErr('')
          setNotice((r.pick && r.pick.title ? '已加入：' + r.pick.title : '已加入') + (r.warning ? ' · ' + r.warning : ''))
          load()
        } catch (e) { setErr(String(e.message || e)) } finally { setBusyAdd(false) }
      }
      const editor = edit ? h('div', { 'data-desk-editor': '' },
        h('div', { 'data-desk-label': '' }, edit.ref ? '编辑标签：' + (edit.title || edit.ref) : '添加 B站 视频'),
        h('input', {
          'data-desk-input': '', value: tagsDraft,
          placeholder: edit.ref ? '标签，空格分隔，最多 5 个' : '贴视频链接或 BV 号，例如 BV1Gx4y1P7Zk',
          onChange: (e) => setTagsDraft(e.target.value),
        }),
        edit.ref ? null : h('div', { 'data-desk-note': '' }, '只抓公开信息（标题/UP/时长），需要先在设置里登录 B站。'),
        h('div', { 'data-desk-row': '' },
          edit.ref ? h(DBtn, { kind: 'primary', onClick: saveTag }, '保存') : h(DBtn, { kind: 'primary', onClick: addVideo, disabled: busyAdd }, busyAdd ? '抓取中…' : '解析并加入'),
          h(DBtn, { onClick: () => { setEdit(null); setTagsDraft('') } }, '取消'))) : null

      return h('div', { 'data-desk-page': '' }, head, toolbar,
        notice ? h('div', { 'data-desk-note': '', 'data-desk-ok': '' }, notice) : null,
        bulk, editor, table, pager)
    }

    // ---- 设置（面板内）----
    function SettingsPage({ status, reload, setAsk }) {
      const cfg = (status && status.config) || {}
      const env = (status && status.environment) || {}
      const [f, setF] = useState(null)
      const [msg, setMsg] = useState('')
      const [err, setErr] = useState('')
      const [login, setLogin] = useState(null)
      const [loginBusy, setLoginBusy] = useState(false)
      const [manual, setManual] = useState({ open: false, sessdata: '', bili_jct: '', buvid3: '' })
      const [browser, setBrowser] = useState({ open: false })

      useEffect(() => {
        if (!login?.key || login.state === 'ok' || login.state === 'expired') return
        let alive = true
        const timer = setInterval(async () => {
          try {
            const r = await jpost('/login/poll', { key: login.key })
            if (!alive) return
            if (r.state === 'ok') {
              setLogin(null)
              setMsg('登录成功' + (r.uname ? '：' + r.uname : '') + '，现在可以加视频和找课了')
              reload()
            } else if (r.state === 'scanned') {
              setLogin((x) => (x ? { ...x, state: 'scanned' } : x))
            } else if (r.state === 'expired' || r.ok === false) {
              setLogin((x) => (x ? { ...x, state: 'expired', error: r.error || '' } : x))
            }
          } catch { /* 下一轮再试 */ }
        }, 2500)
        return () => { alive = false; clearInterval(timer) }
      }, [login?.key, login?.state])

      const recheck = async () => {
        setMsg('正在重新校验登录态…'); setErr('')
        try {
          await jget('/status?refresh=1')
          reload()
          setMsg('已重新校验')
        } catch (e) { setErr('校验失败：' + (e?.message ?? e)) }
      }
      const resetData = () => {
        if (!setAsk) return
        setAsk({
          type: 'confirm',
          title: '清理演示数据',
          note: '会把 ' + (status.home || '~/.dsh/study-desk') + ' 整个目录改名备份，然后重建空目录（模型与节奏设置会保留）。原始数据不会删，随时可以取回。',
          okText: '备份并清空',
          danger: true,
          onOk: async () => {
            setAsk(null)
            try {
              const r = await jpost('/data/reset', {})
              if (!r.ok) { setErr(r.error || '清空失败'); return }
              setMsg('已清空，备份在 ' + r.backup)
              reload()
            } catch (e) { setErr('清空失败：' + (e?.message ?? e)) }
          },
        })
      }
      const browserLogin = async () => {
        setLoginBusy(true); setErr(''); setMsg('')
        try {
          const r = await jpost('/login/browser/open', {})
          if (r.ok) { setBrowser({ open: true }); setMsg('登录窗口已打开：在里面登录 B站，登录完这里自动完成') }
          else setErr(r.error || '打不开浏览器窗口')
        } catch (e) { setErr('打不开浏览器窗口：' + (e?.message ?? e)) }
        setLoginBusy(false)
      }
      const cancelBrowser = async () => {
        try { await jpost('/login/browser/close', {}) } catch { /* ignore */ }
        setBrowser({ open: false })
      }
      const startLogin = async () => {
        setLoginBusy(true)
        setErr('')
        try {
          const r = await jpost('/login/start', {})
          if (r.ok) setLogin({ key: r.key, qr: r.qr, state: 'waiting' })
          else setErr(r.error || '出码失败')
        } catch (e) { setErr('出码失败：' + (e?.message ?? e)) }
        setLoginBusy(false)
      }
      const openBili = async () => {
        try { await jpost('/open-bili', {}) } catch { /* 打开失败也不挡流程 */ }
      }
      const manualLogin = async () => {
        if (!manual.sessdata.trim()) { setErr('先填 SESSDATA'); return }
        setLoginBusy(true); setErr('')
        try {
          const r = await jpost('/login/manual', {
            sessdata: manual.sessdata.trim(),
            bili_jct: manual.bili_jct.trim(),
            buvid3: manual.buvid3.trim(),
          })
          if (r.ok) {
            setMsg('登录成功' + (r.uname ? '：' + r.uname : '') + '，现在可以加视频和找课了')
            setManual({ open: false, sessdata: '', bili_jct: '', buvid3: '' })
            reload()
          } else setErr(r.error || '这组 cookie 没通过校验')
        } catch (e) { setErr('保存失败：' + (e?.message ?? e)) }
        setLoginBusy(false)
      }
      const importLogin = async () => {
        setLoginBusy(true)
        setErr('')
        try {
          const r = await jpost('/import-credential', {})
          if (r.ok) { setMsg('已从「刷B站」导入凭证'); reload() }
          else setErr(r.error || '导入失败')
        } catch (e) { setErr('导入失败：' + (e?.message ?? e)) }
        setLoginBusy(false)
      }
      useEffect(() => {
        setF({
          modelProvider: cfg.modelProvider || '',
          modelName: cfg.modelName || '',
          headlessProfile: cfg.headlessProfile || 'study-desk',
          maxPerDay: cfg.maxPerDay ?? 1,
          minMinutes: cfg.minMinutes ?? 4,
          maxMinutes: cfg.maxMinutes ?? 75,
          filesDir: cfg.filesDir || '',
        })
      }, [status])
      const stats = {
        topics: (status && status.topics ? status.topics.length : 0),
        items: (status && status.topics ? status.topics.reduce((n, t) => n + (t.picks || []).length, 0) : 0) + ((status && status.materials) ? status.materials.length : 0),
        notes: (status && status.state && status.state.totalNotes) || 0,
        cards: (status && status.cards && status.cards.total) || 0,
      }
      if (!f) return h(DEmpty, { title: '正在读取设置…' })
      const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
      const save = async () => {
        setErr(''); setMsg('')
        try {
          await jpost('/config', { patch: {
            modelProvider: String(f.modelProvider || ''),
            modelName: String(f.modelName || ''),
            headlessProfile: String(f.headlessProfile || 'study-desk'),
            maxPerDay: Number(f.maxPerDay) || 1,
            minMinutes: Number(f.minMinutes) || 4,
            maxMinutes: Number(f.maxMinutes) || 75,
            filesDir: String(f.filesDir || ''),
          } })
          setMsg('已保存'); reload()
        } catch (e) { setErr(String(e.message || e)) }
      }
      const field = (label, note, key, type) => h('div', { 'data-desk-field': '' },
        h('div', { 'data-desk-label': '' }, label),
        note ? h('div', { 'data-desk-note': '' }, note) : null,
        h('input', { 'data-desk-input': '', type: type || 'text', value: f[key], onChange: set(key) }))

      return h('div', { 'data-desk-page': '' },
        h('div', { 'data-desk-head': '' },
          h('div', { 'data-desk-h1': '' }, '设置'),
          h('div', { 'data-desk-sub': '' }, '只放影响「学不学得了、跑得对不对」的开关。')),
        h('div', { 'data-desk-settings': '' },
          h('div', { 'data-desk-card': '' },
            h('div', { 'data-desk-label': '' }, '模型与运行'),
            field('模型（留空 = profile 默认）', '自动学习轮只拿得到模型，拿不到文件/命令/网络', 'modelName'),
            field('Provider', '例如 deepseek-account', 'modelProvider'),
            field('headless profile', '最小权限 profile 名', 'headlessProfile')),
          h('div', { 'data-desk-card': '', 'data-desk-login': '' },
            h('div', { 'data-desk-label': '' }, 'B站 登录'),
            h('div', { 'data-desk-line': '' },
              h('span', { 'data-desk-line-t': '' }, '凭证状态'),
              h('span', { 'data-desk-note': '', style: { marginLeft: 'auto', textAlign: 'right' } }, (() => {
                if (!env.credentialOk) return '没有，只能看已有内容'
                if (!status.credentialVerified) return '文件在，但没通过校验'
                const d = status.credentialDaysLeft
                const base = '有效' + (status.credentialUser ? '：' + status.credentialUser : '')
                if (typeof d === 'number' && d >= 0) return base + ' · 还剩 ' + d + ' 天'
                return base
              })()),
              h(DBtn, { onClick: recheck, title: '重新校验一次（默认 60 秒缓存）' }, '刷新')),
            login ? (login.state === 'expired'
              ? h('div', { 'data-desk-note': '', 'data-err': '1' }, (login.error || '二维码过期了') + '，点「重新出码」')
              : h('div', { 'data-desk-qr': '' },
                h('img', { src: login.qr, width: 148, height: 148, alt: 'B站登录二维码', style: { borderRadius: 8, background: '#fff', flex: 'none' } }),
                h('div', { 'data-desk-grow': '' },
                  h('div', { 'data-desk-note': '' }, login.state === 'scanned' ? '已扫码，在手机上点确认' : '用 B站 App 扫一扫'),
                  h(DBtn, { size: 'sm', onClick: () => setLogin(null) }, '取消')))) : null,
            h('div', { 'data-desk-row': '' },
              h(DBtn, { kind: browser.open ? 'plain' : 'primary', onClick: browserLogin, disabled: loginBusy || browser.open }, browser.open ? '等你在窗口里登录…' : '在浏览器里登录 B站'),
              browser.open ? h(DBtn, { onClick: cancelBrowser }, '取消') : null),
            h('div', { 'data-desk-row': '' },
              h(DBtn, { onClick: login ? startLogin : startLogin, disabled: loginBusy }, login ? '重新出码' : '用手机扫码'),
              h(DBtn, { onClick: importLogin, disabled: loginBusy }, '从「刷B站」导入')),
            browser.open ? h('div', { 'data-desk-note': '', 'data-ok': '1' },
              '已经在另一个 Chrome 窗口打开 B站登录页——不是你现在用的这个浏览器。在那个窗口里扫码或登录，这里会自动完成。') : null,
            h('div', { 'data-desk-note': '' }, '不登录也能看已收录的内容，但加视频、按关键词找课都要读 B站的公开信息。'),
            h('div', { 'data-desk-row': '' },
              h(DBtn, { size: 'sm', onClick: () => setManual((m) => ({ ...m, open: !m.open })) }, manual.open ? '收起「浏览器登录」' : '不用手机？从浏览器登录')),
            manual.open ? h('div', { 'data-desk-manual': '' },
              h('div', { 'data-desk-row': '' },
                h(DBtn, { size: 'sm', onClick: openBili }, '打开 B站 网页'),
                h('span', { 'data-desk-note': '' }, '登录后按 F12 → Application → Cookies → bilibili.com')),
              h('input', { 'data-desk-input': '', placeholder: 'SESSDATA（必填）', value: manual.sessdata, onChange: (e) => setManual((m) => ({ ...m, sessdata: e.target.value })) }),
              h('div', { 'data-desk-row': '' },
                h('input', { 'data-desk-input': '', placeholder: 'bili_jct（选填）', value: manual.bili_jct, onChange: (e) => setManual((m) => ({ ...m, bili_jct: e.target.value })) }),
                h('input', { 'data-desk-input': '', placeholder: 'buvid3（选填）', value: manual.buvid3, onChange: (e) => setManual((m) => ({ ...m, buvid3: e.target.value })) })),
              h('div', { 'data-desk-row': '' },
                h(DBtn, { kind: 'primary', size: 'sm', onClick: manualLogin, disabled: loginBusy }, loginBusy ? '校验中…' : '用这组 cookie 登录')),
              h('div', { 'data-desk-note': '' }, '只保存读字幕要用的四个 cookie，不发评论、不点赞。')) : null),
          h('div', { 'data-desk-card': '' },
            h('div', { 'data-desk-label': '' }, '学习节奏'),
            field('每天最多几课', '默认 1', 'maxPerDay', 'number'),
            field('最短时长（分钟）', '找课时过滤', 'minMinutes', 'number'),
            field('最长时长（分钟）', '找课时过滤', 'maxMinutes', 'number')),
          h('div', { 'data-desk-card': '' },
            h('div', { 'data-desk-label': '' }, '环境状态'),
            h('div', { 'data-desk-line': '' }, h('span', { 'data-desk-line-t': '' }, 'Python'), h('span', { 'data-desk-note': '' }, env.pythonOk ? '可用' : '没找到')),
            h('div', { 'data-desk-line': '' }, h('span', { 'data-desk-line-t': '' }, 'B站 凭证'), h('span', { 'data-desk-note': '' }, env.credentialOk ? '有效' : '没有')),
            h('div', { 'data-desk-line': '' }, h('span', { 'data-desk-line-t': '' }, '数据目录'), h('span', { 'data-desk-note': '' }, (status && status.home) || '')),
            field('资料夹', '扫描/学习本地资料的根目录', 'filesDir')),
          h('div', { 'data-desk-card': '', 'data-desk-data': '' },
            h('div', { 'data-desk-card-h': '' },
              h('span', { 'data-desk-label': '' }, '数据'),
              h('span', { 'data-desk-note': '' }, (stats.topics || 0) + ' 个主题 · ' + (stats.items || 0) + ' 条内容 · ' + (stats.notes || 0) + ' 条笔记 · ' + (stats.cards || 0) + ' 张卡')),
            h('div', { 'data-desk-note': '' }, '清空只动插件自己的数据目录，不碰你磁盘上的课件与 PDF。清空前会整目录改名备份，备份路径会写在下面。'),
            h('div', { 'data-desk-row': '' },
              h(DBtn, { kind: 'danger', onClick: resetData }, '清理演示数据'))),
          h('div', { 'data-desk-row': '' },
            h(DBtn, { kind: 'primary', onClick: save }, '保存'),
            msg ? h('span', { 'data-desk-note': '', 'data-ok': '1' }, msg) : null,
            err ? h('span', { 'data-desk-note': '', 'data-err': '1' }, err) : null)))
    }

    // ---- 运行 ----
    const STAGES = ['准备', '找课', '学习', '归档']
    function RunPage({ status, reload }) {
      const [run, setRun] = useState((status && status.run) || {})
      const [logs, setLogs] = useState([])
      const [busy, setBusy] = useState(false)
      const [msg, setMsg] = useState('')
      const [err, setErr] = useState('')

      const loadRun = useCallback(() => {
        jget('/run').then((v) => setRun(v.run || {})).catch(() => {})
        jget('/log?lines=40').then((v) => setLogs(v.lines || [])).catch(() => {})
      }, [])
      useEffect(() => {
        loadRun()
        const t = setInterval(loadRun, 4000)
        return () => clearInterval(t)
      }, [loadRun])

      const env = (status && status.environment) || {}
      const cfg = (status && status.config) || {}
      const st = (status && status.state) || {}
      const topics = (status && status.topics) || []
      const learnedToday = st.day === (status && status.today) ? st.learnedToday || 0 : 0
      const maxPerDay = Number(cfg.maxPerDay) || 1
      const picks = topics.flatMap((t) => (t.picks || []).map((p) => ({ ...p, topicName: t.name })))

      const cond = [
        ['模型可用', cfg.modelName ? String(cfg.modelProvider || '') + '/' + String(cfg.modelName) : '用 study-desk profile 的默认模型', true],
        ['B站 登录有效', env.credentialOk ? '凭证可用，只读公开信息' : '还没登录，扫码后才能找课', Boolean(env.credentialOk)],
        ['Python 可用', env.pythonOk ? '抽字幕 / 读 PDF 用它' : '没找到 Python，资料读不了', Boolean(env.pythonOk)],
        ['今日额度未用完', '今天就学了 ' + learnedToday + ' / ' + maxPerDay + ' 条', learnedToday < maxPerDay],
        ['上一课没在跑', run.running ? '正在跑：' + (run.phase || '') : '没有并发任务', !run.running],
        ['有可学的条目', picks.length + ' 条候选', picks.length > 0],
      ]
      const okCount = cond.filter((c) => c[2]).length

      const trigger = async (bvid) => {
        setBusy(true); setErr(''); setMsg('')
        try {
          const r = await jpost('/learn', bvid ? { bvid } : {})
          if (r && r.ok === false) setErr(String(r.error || '没能开始'))
          else setMsg('已经开始，进度会在下面刷新')
          loadRun(); reload()
        } catch (e) { setErr(String(e.message || e)) } finally { setBusy(false) }
      }

      const started = run.startedAt ? new Date(run.startedAt) : null
      const failed = run && run.ok === false && !run.running
      const stageIdx = STAGES.indexOf(run.phase || '')

      const head = h('div', { 'data-desk-head': '' },
        h('div', { 'data-desk-h1': '' }, '运行'),
        h('div', { 'data-desk-sub': '' }, '触发、条件、四个阶段、失败与恢复。自动轮也走这条链路。'))

      const condCard = h('div', { 'data-desk-card': '' },
        h('div', { 'data-desk-card-h': '' },
          h('span', { 'data-desk-label': '' }, '启动条件'),
          h('span', { 'data-desk-note': '' }, okCount + ' / ' + cond.length + ' 通过')),
        cond.map(([k, v, ok]) => h('div', { 'data-desk-line': '', key: k },
          h('span', { 'data-desk-line-t': '' }, k),
          h('span', { 'data-desk-note': '', 'data-ok': ok ? '1' : '0' }, ok ? '✓ ' + v : '✕ ' + v))))

      const trigCard = h('div', { 'data-desk-card': '' },
        h('div', { 'data-desk-card-h': '' },
          h('span', { 'data-desk-label': '' }, '手动触发'),
          h('span', { 'data-desk-status': '', 'data-s': run.running ? 'todo' : failed ? 'failed' : 'done' },
            run.running ? (run.phase || '进行中') : failed ? '失败' : '空闲')),
        h('div', { 'data-desk-note': '' }, '「学一课」按当前单元找一条没学过的；「指定视频」直接学选中的那条。'),
        h('div', { 'data-desk-row': '' },
          h(DBtn, { kind: 'primary', onClick: () => trigger(''), disabled: busy || run.running }, run.running ? '正在学…' : '学一课'),
          picks.length ? h('select', {
            'data-desk-input': '', style: { maxWidth: '320px' }, defaultValue: '',
            onChange: (e) => { if (e.target.value) trigger(e.target.value) },
          },
          h('option', { value: '' }, '指定一条视频…'),
          picks.slice(0, 20).map((p) => h('option', { key: p.bvid, value: p.bvid }, (p.title || p.bvid).slice(0, 28)))) : null),
        msg ? h('div', { 'data-desk-note': '' }, msg) : null,
        err ? h('div', { 'data-desk-note': '', 'data-err': '1' }, err) : null)

      const failCard = failed ? h('div', { 'data-desk-fail': '' },
        h('div', { 'data-desk-label': '' }, '上一课失败了'),
        h('div', { 'data-desk-note': '' }, String(run.error || '原因没记下来')),
        h('div', { 'data-desk-row': '' },
          h(DBtn, { kind: 'primary', onClick: () => trigger(run.requestedBvid || '') }, '重试'),
          h(DBtn, { onClick: () => trigger('') }, '换一条'),
          h(DBtn, { onClick: loadRun }, '刷新状态'))) : null

      const stages = h('div', { 'data-desk-card': '' },
        h('div', { 'data-desk-label': '' }, '四个阶段'),
        STAGES.map((s0, i) => h('div', { key: s0, 'data-desk-stage': '', 'data-state': i < stageIdx ? 'done' : i === stageIdx ? (failed ? 'failed' : 'doing') : 'todo' },
          h('span', { 'data-desk-stage-n': '' }, String(i + 1)),
          h('span', { 'data-desk-line-t': '' }, s0),
          h('span', { 'data-desk-note': '' }, i === stageIdx ? (failed ? '卡在这里' : '进行中') : i < stageIdx ? '已过' : '待执行'))))

      const logCard = h('div', { 'data-desk-card': '' },
        h('div', { 'data-desk-card-h': '' },
          h('span', { 'data-desk-label': '' }, '运行日志'),
          h('span', { 'data-desk-note': '' }, 'study.log · 最近 ' + logs.length + ' 行')),
        logs.length
          ? h('pre', { 'data-desk-log': '' }, logs.map((l) => String(l).replace(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})\.\d+Z/, '$1 $2')).join('\n'))
          : h('div', { 'data-desk-note': '' }, '还没有日志。跑一次就有了。'))

      return h('div', { 'data-desk-page': '' }, head,
        h('div', { 'data-desk-run': '' }, h('div', { 'data-desk-run-main': '' }, trigCard, failCard, stages, logCard), condCard))
    }

    // ---- 学习台 ----
    function StudyPage({ status }) {
      const topics = (status && status.topics) || []
      const topic = topics[0]
      const [bvid, setBvid] = useState('')
      const [note, setNote] = useState('')
      const [saved, setSaved] = useState('')
      const [dirty, setDirty] = useState(false)
      const [busy, setBusy] = useState(false)
      const [err, setErr] = useState('')
      const [page, setPage] = useState(1)
      const [loaded, setLoaded] = useState(false)
      const [qn, setQn] = useState(120)
      const vidRef = useRef(null)
      const [vidErr, setVidErr] = useState('')
      const [cardsScope, setCardsScope] = useState('mine')
      const [pane, setPane] = useState('note')
      const [aiMode, setAiMode] = useState('plain')
      const [aiQ, setAiQ] = useState('')
      const [aiA, setAiA] = useState('')
      const [aiBusy, setAiBusy] = useState(false)
      const [aiErr, setAiErr] = useState('')
      const [cards, setCards] = useState([])
      const [cardStats, setCardStats] = useState(null)
      const [reveal, setReveal] = useState({})

      const videos = useMemo(() => {
        const q = []
        for (const t of topics) for (const v of t.picks || []) q.push({ ...v, topicId: t.id })
        return q
      }, [status])

      useEffect(() => {
        if (!bvid && videos[0]) setBvid(videos[0].bvid)
      }, [videos, bvid])

      useEffect(() => {
        if (!bvid) return
        setErr(''); setSaved('')
        jget('/note?bvid=' + encodeURIComponent(bvid))
          .then((v) => { setNote(v.markdown || v.body || ''); setDirty(false) })
          .catch(() => { setNote(''); setDirty(false) })
      }, [bvid])

      const cur = videos.find((v) => v.bvid === bvid)
      const save = async () => {
        if (!cur) return
        setBusy(true); setErr('')
        try {
          const r = await jpost('/note/save', { topicId: cur.topicId, bvid, markdown: note })
          const how = r.cardSource === 'model' ? '（模型出的）' : r.cardSource === 'outline' ? '（按小标题）' : ''
          setSaved('已保存' + (r.cards ? ' · 新卡 ' + r.cards + ' 张' + how : ''))
          if (r.cards) { setCards([]); loadCards() }
          setDirty(false)
        } catch (e) { setErr(String(e.message || e)) } finally { setBusy(false) }
      }
      const done = async () => {
        if (!cur) return
        setBusy(true)
        try {
          const r = await jpost('/note/save', { topicId: cur.topicId, bvid, markdown: note })
          await jpost('/config', { patch: {} }).catch(() => {})
          setSaved('已标记学完' + (r.cards ? ' · 新卡 ' + r.cards + ' 张' : ''))
          if (r.cards) { setCards([]); loadCards() }
          setDirty(false)
        } catch (e) { setErr(String(e.message || e)) } finally { setBusy(false) }
      }

      if (!videos.length) {
        return h(DEmpty, {
          title: '还没有可以学的视频',
          note: '去「内容库」添加 B站 视频，或在「运行」页让 AI 按主题找课。',
        })
      }

      const nav = h('div', { 'data-desk-study-nav': '' },
        videos.map((v) => h('button', {
          key: v.bvid, 'data-desk-nav-item': '', 'data-on': v.bvid === bvid ? '1' : '0', type: 'button',
          onClick: () => { setBvid(v.bvid); setLoaded(false) },
        },
        h('span', { 'data-desk-nav-t': '' }, v.title || v.bvid),
        h('span', { 'data-desk-note': '' }, (v.status === 'watched' ? '已看完 · ' : '') + dur(v.duration)))))

      useEffect(() => {
        const el = vidRef.current
        if (!loaded || !el) return
        let player = null
        let dead = false
        loadDash().then(() => {
          if (dead || !window.dashjs || !vidRef.current) return
          try {
            player = window.dashjs.MediaPlayer().create()
            player.initialize(vidRef.current, '/api/bili-study/mpd?bvid=' + encodeURIComponent(bvid) + '&qn=' + qn, true)
            setVidErr('')
          } catch (e) {
            setVidErr('播放器起不来：' + String(e && e.message || e))
          }
        }).catch(() => setVidErr('dash.js 没加载上，刷新一下再试'))
        return () => {
          dead = true
          try { if (player) player.reset() } catch {}
        }
      }, [loaded, bvid, qn])

      const player = h('div', { 'data-desk-player': '' },
        loaded ? h('video', {
          controls: true,
          playsInline: true,
          ref: vidRef,
          'data-desk-video': '',
        }) : h('div', { 'data-desk-cover': '' },
          h('div', { 'data-desk-cover-t': '' }, cur ? cur.title : ''),
          h('div', { 'data-desk-note': '' }, '播放器来自 B 站官方嵌入，不是搬运的视频。载入后不显示推荐流。'),
          h(DBtn, { kind: 'primary', onClick: () => setLoaded(true) }, '载入 B站 播放器')),
        h('div', { 'data-desk-player-bar': '' },
          h('span', { 'data-desk-line-t': '' }, cur ? cur.title : ''),
          h('div', { 'data-desk-row': '' },
            (cur && cur.parts ? Array.from({ length: cur.parts }, (_, i) => i + 1) : [1]).map((p) => h(DChip, {
              key: p, active: page === p, onClick: () => setPage(p),
            }, 'P' + p)),
            h(DChip, { active: qn === 120, onClick: () => setQn(120) }, '4K'),
            h(DChip, { active: qn === 80, onClick: () => setQn(80) }, '1080P'),
            h(DChip, { active: qn === 64, onClick: () => setQn(64) }, '720P'),
            h(DChip, { active: qn === 16, onClick: () => setQn(16) }, '360P'),
            h(DBtn, { kind: 'primary', onClick: done, disabled: busy }, '标记学完'),
            h(DBtn, { onClick: () => window.open('https://www.bilibili.com/video/' + bvid, '_blank') }, '在 B 站打开'))),
        vidErr ? h('div', { 'data-desk-note': '', 'data-err': '1' }, vidErr) : null,
        h('div', { 'data-desk-note': '', 'data-desk-embed-tip': '' },
          '站内播放用的是你已登录的凭证，切清晰度不会再要求登录；拿不到地址说明这条本身不开放（版权内容 / 大会员画质）。'))

      const ask = async () => {
        if (!bvid) { setAiErr('先选一条视频'); return }
        setAiBusy(true); setAiErr(''); setAiA('')
        try {
          const r = await jpost('/ask', {
            topicId: topic ? topic.id : '', bvid,
            title: cur ? cur.title : '', mode: aiMode, question: aiQ, note,
          })
          if (r && r.ok === false) setAiErr(String(r.error || '没答上来'))
          else setAiA(String((r && r.answer) || ''))
        } catch (e) { setAiErr(String(e.message || e)) } finally { setAiBusy(false) }
      }
      const loadCards = async () => {
        try {
          const r = await jget('/review?limit=20')
          setCards((r && r.cards) || []); setCardStats((r && r.stats) || null)
        } catch (e) { setAiErr(String(e.message || e)) }
      }
      const grade = async (id, g) => {
        try { await jpost('/review', { cardId: id, grade: g }); loadCards() } catch (e) { setAiErr(String(e.message || e)) }
      }

      const paneTabs = h('div', { 'data-desk-row': '', style: { gap: '6px', marginBottom: '8px' } },
        [['note', '笔记'], ['ai', '问 AI'], ['cards', '复习卡' + (cardStats && cardStats.due ? ' ' + cardStats.due : '')]].map(([k, label]) => h(DChip, {
          key: k, active: pane === k, onClick: () => { setPane(k); if (k === 'cards') loadCards() },
        }, label)))

      const notePane = h('div', { 'data-desk-pane': '' },
        h('div', { 'data-desk-row': '' },
          h('span', { 'data-desk-note': '' }, saved || (dirty ? '有未保存的改动' : '自动保存')),
          h('div', { 'data-desk-row': '' },
            h(DBtn, { kind: 'primary', onClick: save, disabled: busy || !dirty }, busy ? '保存中…' : '保存'))),
        h('textarea', {
          'data-desk-textarea': '', value: note, spellCheck: false,
          placeholder: '边看边记。学完点「标记学完」，笔记会存进 notes/。',
          onChange: (e) => { setNote(e.target.value); setDirty(true) },
        }))

  function mdInline(text) {
    const out = []
    String(text).split(/\*\*([^*]+)\*\*/g).forEach((seg, i) => {
      if (!seg) return
      out.push(i % 2 ? h('strong', { key: 'b' + i }, seg) : seg)
    })
    return out
  }

      const aiPane = h('div', { 'data-desk-pane': '' },
        h('div', { 'data-desk-row': '', style: { flexWrap: 'wrap', gap: '6px' } },
          [['plain', '通俗讲解'], ['feyn', '费曼'], ['map', '知识图谱'], ['types', '题型总结'], ['analogy', '类比记忆'], ['expand', '拓展知识']].map(([k, label]) => h(DChip, {
            key: k, active: aiMode === k, onClick: () => setAiMode(k),
          }, label))),
        h('div', { 'data-desk-note': '' }, '用当前视频的标题和你写的笔记回答；字幕没进上下文，笔记没写到的细节它会明说。'),
        h('div', { 'data-desk-row': '' },
          h('input', {
            'data-desk-input': '', value: aiQ, placeholder: '补一句具体问题（可留空）',
            onChange: (e) => setAiQ(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter') ask() },
          }),
          h(DBtn, { kind: 'primary', onClick: ask, disabled: aiBusy }, aiBusy ? '想…' : '问')),
        aiErr ? h('div', { 'data-desk-note': '', 'data-err': '1' }, aiErr) : null,
        h('div', { 'data-desk-answer': '' }, aiBusy ? '正在读你的笔记…' : (aiA ? mdInline(aiA) : '选一种问法，或者直接打字。')))

      const mineAll = cards.filter((c) => !bvid || c.bvid === bvid || c.ref === bvid)
      const mine = cardsScope === 'mine' ? mineAll : cards
      const cardsPane = h('div', { 'data-desk-pane': '' },
        h('div', { 'data-desk-row': '', style: { gap: '6px' } },
          h(DChip, { active: cardsScope === 'mine', onClick: () => setCardsScope('mine') }, '这一条 ' + mineAll.length),
          h(DChip, { active: cardsScope === 'all', onClick: () => setCardsScope('all') }, '全部 ' + cards.length)),
        h('div', { 'data-desk-note': '' }, cards.length
          ? (cardsScope === 'mine' && !mineAll.length
            ? '这条还没卡。保存笔记时会按内容生成；也可以先看「全部」里的 ' + cards.length + ' 张。'
            : '到期 ' + ((cardStats && cardStats.due) || 0) + ' 张 · 已掌握 ' + ((cardStats && cardStats.learned) || 0) + ' 张')
          : '还没有复习卡：保存笔记时按内容自动生成 3–5 张。'),
        mine.length ? mine.map((c) => h('div', { key: c.id, 'data-desk-card-mini': '' },
          h('div', { 'data-desk-line-t': '' }, String(c.q || '').replace(/\$/g, '')),
          reveal[c.id] ? h('div', { 'data-desk-note': '' }, String(c.a || '').replace(/\$/g, '')) : null,
          h('div', { 'data-desk-row': '' },
            h(DBtn, { onClick: () => setReveal({ ...reveal, [c.id]: !reveal[c.id] }) }, reveal[c.id] ? '收起' : '显示答案'),
            reveal[c.id] ? [0, 1, 2, 3].map((g) => h(DBtn, { key: g, onClick: () => grade(c.id, g) }, ['忘记', '模糊', '记得', '熟练'][g])) : null))) : null)

      const right = h('div', { 'data-desk-notes': '' }, paneTabs,
        err ? h('div', { 'data-desk-note': '', 'data-err': '1' }, err) : null,
        pane === 'note' ? notePane : pane === 'ai' ? aiPane : cardsPane,
        pane !== 'note' ? null : h('div', { 'data-desk-row': '' },
          h(DBtn, { onClick: () => { setBvid('') } }, '换一条')))

      return h('div', { 'data-desk-page': '' },
        h('div', { 'data-desk-head': '' },
          h('div', { 'data-desk-h1': '' }, 'B站学习营'),
          h('div', { 'data-desk-sub': '' }, '左边目录、中间播放器、右边笔记。没有推荐流，学完一条再下一条。')),
        h('div', { 'data-desk-study': '' }, nav, player, right))
    }

    // ---- 目录 ----
    const bigrams = (t) => {
      const str = String(t || '').replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, '')
      const out = []
      for (let i = 0; i < str.length - 1; i++) out.push(str.slice(i, i + 2))
      return new Set(out)
    }
    const overlapScore = (a, b) => {
      const A = bigrams(a); const B = bigrams(b)
      if (!A.size || !B.size) return 0
      let n = 0
      for (const x of A) if (B.has(x)) n++
      return n / Math.min(A.size, B.size)
    }

    function OutlinePage({ status, reload, setAsk }) {
      const topics = (status && status.topics) || []
      const [tid, setTid] = useState(topics[0] ? topics[0].id : '')
      const [busy, setBusy] = useState('')
      const [err, setErr] = useState('')
      const [items, setItems] = useState([])
      const [suggest, setSuggest] = useState(null)
      const [picked, setPicked] = useState([])
      const [folded, setFolded] = useState([])
      const [packs, setPacks] = useState([])
      const topic = topics.find((t) => t.id === tid) || topics[0]
      const plan = (topic && topic.plan) || []
      const currentName = (topic && topic.progress && topic.progress.current) || ''

      useEffect(() => {
        if (!tid && topics[0]) setTid(topics[0].id)
      }, [topics, tid])

      const loadItems = async () => {
        try {
          const r = await jget('/content?pageSize=500&kind=all')
          setItems((r && r.rows) || [])
        } catch { /* 静默：条目加载失败不影响单元增删 */ }
      }
      useEffect(() => { loadItems() }, [tid])
      useEffect(() => {
        jget('/curriculum').then((r) => setPacks((r && r.list) || [])).catch(() => {})
      }, [])

      const call = async (body) => {
        setBusy('1'); setErr('')
        try {
          await jpost('/plan', { topicId: topic.id, ...body })
          reload()
        } catch (e) { setErr(String(e.message || e)) } finally { setBusy('') }
      }
      const assign = async (key, unitId) => {
        try {
          await jpost('/content/unit', { topicId: topic.id, key, unitId })
          setSuggest(null)
          await loadItems()
        } catch (e) { setErr(String(e.message || e)) }
      }
      const addUnit = () => setAsk({
        title: '加一个单元', placeholder: '例如：时域分析', okText: '加上',
        onOk: (v) => call({ action: 'add', title: v }),
      })
      if (!topics.length) {
        return h(DEmpty, {
          title: '还没有主题',
          note: '主题是「数学必修一」这一层。建一个主题，AI 才能往里排单元、找课。',
          action: h(DBtn, { kind: 'primary', onClick: () => { window.location.hash = '' } }, '去设置生成大纲'),
        })
      }

      const unitIds = new Set(plan.map((u) => u.id))
      const ofUnit = (uid) => items.filter((x) => x.unitId === uid)
      const loose = items.filter((x) => !x.unitId || !unitIds.has(x.unitId))
      const looseGroups = [
        { key: 'v', label: '视频', rows: loose.filter((x) => x.kind !== 'file') },
        { key: 'f', label: '资料', rows: loose.filter((x) => x.kind === 'file') },
      ].filter((g) => g.rows.length)
      const makeSuggest = async () => {
        try {
          const r = await jpost('/classify', { topicId: topic.id })
          const out = (r && r.suggest) || []
          setSuggest(out)
          if (!out.length) setErr('按关键词没有命中：先「应用教学资源」把单元和关键词建好，或手动归类')
        } catch (e) { setErr(String(e.message || e)) }
      }
      const applyPack = async (id) => {
        try {
          const r = await jpost('/curriculum/apply', { id })
          setErr('')
          await reload()
          await loadItems()
          setPicked([])
          window.setTimeout(() => {}, 0)
          if (r && r.units === 0 && r.materials === 0) setErr('这套资源已经导过了')
        } catch (e) { setErr(String(e.message || e)) }
      }
      const bulkAssign = async (unitId) => {
        if (!picked.length) return
        try {
          const r = await jpost('/content/bulk-unit', { topicId: topic.id, keys: picked, unitId })
          setPicked([])
          setSuggest(null)
          await loadItems()
          if (r && r.missed && r.missed.length) setErr('有 ' + r.missed.length + ' 条没归上，可能已被删除')
        } catch (e) { setErr(String(e.message || e)) }
      }
      const togglePick = (key) => setPicked((p) => (p.includes(key) ? p.filter((x) => x !== key) : p.concat([key])))

      const left = h('div', { 'data-desk-topics': '' },
        topics.map((t) => h('button', {
          key: t.id, 'data-desk-topic': '', 'data-on': t.id === topic.id ? '1' : '0', type: 'button',
          onClick: () => setTid(t.id),
        },
        h('span', { 'data-desk-topic-t': '' }, t.name),
        h('span', { 'data-desk-note': '' }, ((t.progress && t.progress.done) || 0) + '/' + ((t.progress && t.progress.total) || 0)))))

      const dropProps = (uid) => ({
        onDragOver: (e) => { e.preventDefault(); e.currentTarget.setAttribute('data-drop', '1') },
        onDragLeave: (e) => e.currentTarget.removeAttribute('data-drop'),
        onDrop: (e) => {
          e.preventDefault()
          e.currentTarget.removeAttribute('data-drop')
          const key = e.dataTransfer.getData('text/plain')
          if (key) assign(key, uid)
        },
      })

      const itemRow = (it, unitId, selectable) => h('div', { key: it.ref, 'data-desk-item': '', draggable: true,
        onDragStart: (e) => { e.dataTransfer.setData('text/plain', it.ref); e.dataTransfer.effectAllowed = 'move' } },
        selectable ? h('input', {
          type: 'checkbox', 'data-desk-pick': '', checked: picked.includes(it.ref),
          onChange: () => togglePick(it.ref),
        }) : null,
        h('span', { 'data-desk-item-t': '' }, it.title),
        h('span', { 'data-desk-note': '' }, it.kind === 'video' ? '视频' : '资料'),
        suggest && !unitId ? (() => {
          const sg = suggest.find((x) => x.key === it.ref)
          return sg ? h('button', { 'data-desk-link': '', type: 'button', onClick: () => assign(it.ref, sg.unitId) }, '→ ' + sg.unitTitle + (sg.hits ? ' · ' + sg.hits.join('/') : '')) : null
        })() : null,
        h('button', {
          'data-desk-link': '', type: 'button', title: '移到别的单元',
          onClick: () => setAsk({
            title: '把「' + it.title.slice(0, 18) + '」移到',
            options: plan.filter((u) => u.id !== unitId).map((u) => ({ value: u.id, label: u.title }))
              .concat([{ value: '', label: '未分类（不挂单元）' }]),
            onOk: (v) => assign(it.ref, v),
          }),
        }, unitId ? '换' : '归类'))

      const right = h('div', { 'data-desk-units': '' },
        h('div', { 'data-desk-row': '' },
          h('span', { 'data-desk-label': '' }, topic.name + ' · ' + plan.length + ' 个单元 · ' + loose.length + ' 条未归类'),
          h('div', { 'data-desk-row': '' },
            h(DBtn, { onClick: makeSuggest, disabled: !loose.length || !plan.length }, '智能分类'),
            h(DBtn, {
              disabled: !packs.length,
              onClick: () => setAsk({
                title: '应用教学资源',
                note: '会补齐单元树、单元关键词和内置资料；已有的同名单元不会重复建。',
                options: packs.map((k) => ({ value: k.id, label: k.name + '（' + k.units + ' 单元 / ' + k.materials + ' 资料）' })),
                onOk: (v) => applyPack(v),
              }),
            }, '教学资源'),
            h(DBtn, { onClick: addUnit, disabled: !!busy }, '加单元'),
            h(DBtn, { onClick: loadItems }, '刷新'))),
        picked.length ? h('div', { 'data-desk-banner': '' },
          h('span', {}, '已选 ' + picked.length + ' 条未归类条目'),
          h('div', { 'data-desk-row': '' },
            h(DBtn, {
              kind: 'primary',
              onClick: () => setAsk({
                title: '把这 ' + picked.length + ' 条归到',
                options: plan.map((u) => ({ value: u.id, label: (u.parentId ? '　' : '') + u.title })).concat([{ value: '', label: '取消归类（不挂单元）' }]),
                onOk: (v) => bulkAssign(v),
              }),
            }, '归类到…'),
            h(DBtn, { onClick: () => setPicked([]) }, '取消'))) : null,
        err ? h('div', { 'data-desk-note': '', 'data-err': '1' }, err) : null,
        suggest && suggest.length ? h('div', { 'data-desk-banner': '' },
          h('span', {}, '按单元关键词命中给出 ' + suggest.length + ' 条建议（括号里是命中的词），逐条点「→ 单元名」应用。'),
          h('div', { 'data-desk-row': '' },
            h(DBtn, { kind: 'primary', onClick: async () => { for (const sg of suggest) await assign(sg.key, sg.unitId) } }, '全部应用'),
            h(DBtn, { onClick: () => setSuggest(null) }, '收起'))) : null,
        plan.length ? plan.filter((u) => !u.parentId).map((u, i) => h('div', { key: u.id, 'data-desk-unit': '', 'data-current': u.title === currentName ? '1' : '0', 'data-fold': folded.includes(u.id) ? '1' : '0', ...dropProps(u.id) },
          h('div', { 'data-desk-unit-h': '' },
            h('button', {
              'data-desk-fold': '', type: 'button', title: '折叠/展开',
              onClick: () => setFolded((f) => (f.includes(u.id) ? f.filter((x) => x !== u.id) : f.concat([u.id]))),
            }, folded.includes(u.id) ? '▸' : '▾'),
            h('span', { 'data-desk-unit-n': '' }, String(i + 1)),
            h('span', { 'data-desk-line-t': '' }, u.title),
            (u.keywords || []).length ? h('span', { 'data-desk-note': '' }, (u.keywords || []).slice(0, 4).join(' / ')) : null,
            h('span', { 'data-desk-status': '', 'data-s': u.status === 'done' ? 'done' : 'todo' }, u.status === 'done' ? '已学完' : '未开始'),
            h('div', { 'data-desk-row': '' },
              h('button', {
                'data-desk-link': '', type: 'button', title: '设为当前单元',
                onClick: () => call({ action: 'current', unitId: u.id }),
              }, u.title === currentName ? '当前' : '设为当前'),
              h('button', {
                'data-desk-link': '', type: 'button', title: '改名',
                onClick: () => setAsk({
                  title: '改单元名', value: u.title, okText: '保存',
                  onOk: (v) => call({ action: 'update', unitId: u.id, title: v }),
                }),
              }, '改名'),
              h('button', {
                'data-desk-link': '', type: 'button', title: '删除单元',
                onClick: () => setAsk({
                  title: '删除单元「' + u.title + '」？', note: '条目会回到未分类，不会删内容。', type: 'confirm',
                  danger: true, okText: '删除', onOk: () => call({ action: 'remove', unitId: u.id }),
                }),
              }, '删除'))),
          h('div', { 'data-desk-unit-items': '' },
            ofUnit(u.id).length
              ? ofUnit(u.id).map((it) => itemRow(it, u.id))
              : h('div', { 'data-desk-note': '', 'data-desk-drop': '' }, '空：把条目拖进来，或点条目上的「换」')),
          plan.filter((c) => c.parentId === u.id).map((c) => h('div', { key: c.id, 'data-desk-unit': '', 'data-child': '1', ...dropProps(c.id) },
            h('div', { 'data-desk-unit-h': '' },
              h('span', { 'data-desk-unit-n': '' }, '·'),
              h('span', { 'data-desk-line-t': '' }, c.title),
              h('span', { 'data-desk-status': '', 'data-s': c.status === 'done' ? 'done' : 'todo' }, c.status === 'done' ? '已学完' : '未开始'),
              h('div', { 'data-desk-row': '' },
                h('button', {
                  'data-desk-link': '', type: 'button', title: '设为当前单元',
                  onClick: () => call({ action: 'current', unitId: c.id }),
                }, c.title === currentName ? '当前' : '设为当前'),
                h('button', {
                  'data-desk-link': '', type: 'button', title: '改名',
                  onClick: () => setAsk({
                    title: '改单元名', value: c.title, okText: '保存',
                    onOk: (v) => call({ action: 'update', unitId: c.id, title: v }),
                  }),
                }, '改名'))),
            h('div', { 'data-desk-unit-items': '' },
              ofUnit(c.id).length
                ? ofUnit(c.id).map((it) => itemRow(it, c.id))
                : h('div', { 'data-desk-note': '', 'data-desk-drop': '' }, '空：拖进来，或点条目上的「换」'))))
        )) : h(DEmpty, { title: '这个主题还没有单元', note: '单元是「一章」这一层，条目挂在单元下面。', action: h(DBtn, { kind: 'primary', onClick: addUnit }, '加第一个单元') }),
        loose.length ? looseGroups.map((g) => h('div', { key: g.key, 'data-desk-unit': '', 'data-loose': '1', ...dropProps('') },
          h('div', { 'data-desk-unit-h': '' },
            h('span', { 'data-desk-unit-n': '' }, '·'),
            h('span', { 'data-desk-line-t': '' }, '未归类 · ' + g.label),
            h('span', { 'data-desk-note': '' }, g.rows.length + ' 条' + (g.locked ? '，需要先选主题' : '')),
            h('div', { 'data-desk-row': '' },
              h('button', {
                'data-desk-link': '', type: 'button',
                onClick: () => setPicked((p) => (g.rows.every((r) => p.includes(r.ref)) ? p.filter((k) => !g.rows.some((r) => r.ref === k)) : Array.from(new Set(p.concat(g.rows.map((r) => r.ref)))))),
              }, g.rows.every((r) => picked.includes(r.ref)) ? '全不选' : '全选这组'))),
          h('div', { 'data-desk-unit-items': '' }, g.rows.map((it) => itemRow(it, '', true))))) : null)

      return h('div', { 'data-desk-page': '' },
        h('div', { 'data-desk-head': '' },
          h('div', { 'data-desk-h1': '' }, '课程目录'),
          h('div', { 'data-desk-sub': '' }, '主题 → 单元 → 条目。条目拖进单元，顺序就是学习顺序。')),
        h('div', { 'data-desk-outline': '' }, left, right))
    }

    function DeskPage() {
      const [tab, setTab] = useState('today')
      const [ask, setAsk] = useState(null)
      const { status, err, reload } = useStatus()
      const go = (t) => setTab(t)
      if (err) {
        return h('div', { 'data-desk-page': '' },
          h(DEmpty, { title: '连不上插件后端', note: err, action: h(DBtn, { onClick: reload }, '重试') }))
      }
      const tabs = [
        ['today', '今日'], ['library', '内容库'], ['outline', '课程目录'], ['study', '学习台'], ['run', '运行'], ['settings', '设置'],
      ]
      return h('div', { 'data-desk-shell': '' },
        h('div', { 'data-desk-tabs': '' },
          tabs.map(([id, label]) => h('button', {
            key: id, 'data-desk-tab': '', 'data-on': tab === id ? '1' : '0', type: 'button',
            onClick: () => setTab(id),
          }, label))),
        tab === 'today' ? h(TodayPage, { status, reload })
          : tab === 'library' ? h(LibraryPage, { setAsk, status })
            : tab === 'outline' ? h(OutlinePage, { status, reload, setAsk })
              : tab === 'study' ? h(StudyPage, { status })
                : tab === 'run' ? h(RunPage, { status, reload })
                  : h(SettingsPage, { status, reload, setAsk }),
        h(AskBox, { ask, setAsk }))
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        const style = document.createElement('style')
        style.setAttribute('data-plugin-css', 'dsh-study-desk')
        style.textContent = CSS
        document.head.appendChild(style)
        ctx.effect(() => () => style.remove(), 'dsh-study-desk: 设置页样式')

        const slots = (typeof ctx.get === 'function' ? ctx.get('slots') : undefined) || ctx.slots
        if (!slots) return
        slots.inject('settings.section', () => slots.register(
          { name: 'settings.section', id: 'bili-study', order: 31, label: 'B站学习营' },
          () => h(Panel),
        ))

        // 侧栏图标行：panellist 里一个 id，layout 的 main 槽位里同 id 的组件
        slots.inject('sidebar.panellist', () => slots.register(
          { name: 'sidebar.panellist', id: 'study-desk', order: 40, label: 'B站学习营' },
          () => h(DeskIcon),
        ))
        slots.inject('main', () => slots.register(
          { name: 'main', key: 'study-desk' },
          () => h(DeskPage),
        ))
      },
    }
  },
})
