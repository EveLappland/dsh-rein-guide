window.__ModuleLoader__.load({
  id: 'dsh-rein-guide',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState } = React
    const NS = 'reinGuide'
    const FEATURES = ['injection', 'update']

    const COMMON_CSS = `
      .rg-settings, .rg-usage {
        display: flex; flex-direction: column; gap: 16px; width: 100%; min-width: 0;
        color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 22px;
      }
      .rg-settings { max-width: 720px; padding: 8px 0; }
      .rg-usage { padding: 8px 0; }
      .rg-settings h2, .rg-usage h2 {
        margin: 0; font-size: 16px; line-height: 24px; font-weight: 500;
        color: var(--dsw-alias-label-primary);
      }
      .rg-settings p, .rg-usage p { margin: 0; }
      .rg-muted { color: var(--dsw-alias-label-secondary); }
      .rg-hint { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
      .rg-error { color: var(--dsw-alias-state-error-primary); font-size: 13px; line-height: 20px; white-space: pre-wrap; }
      .rg-card {
        display: flex; flex-direction: column; gap: 12px; padding: 14px 16px;
        border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 12px;
        background: var(--dsw-alias-bg-layer-1);
      }
      .rg-card-title { margin: 0; font-size: 14px; line-height: 22px; font-weight: 500; }
      .rg-card-desc { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
      .rg-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
      .rg-row + .rg-row { border-top: 0.5px solid var(--dsw-alias-border-l1); padding-top: 12px; }
      .rg-row-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
      .rg-label { font-size: 13px; line-height: 20px; font-weight: 500; }
      .rg-help { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
      .rg-switch {
        box-sizing: border-box; position: relative; flex: 0 0 auto; width: 36px; height: 20px;
        padding: 2px; border: 0; border-radius: 999px; corner-shape: round;
        background: var(--dsw-alias-border-l3); cursor: pointer;
      }
      .rg-switch[aria-checked='true'] { background: var(--dsw-alias-brand-primary); }
      .rg-switch:disabled { cursor: default; opacity: 0.5; }
      .rg-switch:focus-visible {
        outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
        outline-offset: 2px;
      }
      .rg-switch-thumb {
        display: block; width: 16px; height: 16px; border-radius: 50%;
        corner-shape: round;
        background: var(--dsw-alias-label-primary-foreground); transition: transform 120ms ease;
      }
      .rg-switch[aria-checked='false'] .rg-switch-thumb { background: var(--dsw-alias-switch-thumb); }
      .rg-switch[aria-checked='true'] .rg-switch-thumb { transform: translateX(16px); }
      .rg-button {
        display: inline-flex; align-items: center; justify-content: center; min-height: 28px;
        padding: 0 10px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px;
        background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary);
        font: inherit; font-size: 12px; line-height: 18px; cursor: pointer;
      }
      .rg-button:disabled { cursor: default; opacity: 0.5; }
      .rg-button:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
      .rg-button-primary {
        border-color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-brand-primary);
        color: var(--dsw-alias-label-primary-foreground);
      }
      .rg-button-primary:hover:not(:disabled) { background: var(--dsw-alias-brand-primary); filter: brightness(1.05); }
      .rg-button:focus-visible, .rg-select:focus-visible, .rg-input:focus-visible,
      .rg-check input:focus-visible, .rg-reset:focus-visible, .rg-modal-close:focus-visible {
        outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
        outline-offset: 2px;
      }
      .rg-reset {
        align-self: flex-start; padding: 0; border: 0; background: transparent;
        color: var(--dsw-alias-brand-primary); font: inherit; font-size: 12px; line-height: 18px;
        cursor: pointer; text-decoration: underline;
      }
      .rg-reset:disabled { cursor: default; opacity: 0.5; }
      .rg-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
      .rg-field-label { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
      .rg-select, .rg-input {
        box-sizing: border-box; min-width: 0; min-height: 28px; padding: 2px 8px;
        border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px;
        background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary);
        font: inherit; font-size: 12px; line-height: 18px;
      }
      .rg-check {
        display: inline-flex; align-items: center; gap: 6px; font-size: 12px; line-height: 18px;
        color: var(--dsw-alias-label-primary); cursor: pointer;
      }
      .rg-section-title { margin: 0; font-size: 14px; line-height: 22px; font-weight: 500; }
      .rg-header-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
      .rg-header-copy { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
      .rg-section { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
    `

    const MODAL_CSS = `
      .rg-modal-root {
        pointer-events: auto; position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center;
        justify-content: center; padding: max(24px, var(--dsh-frame-overlay-top, 24px)) 24px; box-sizing: border-box;
      }
      .rg-modal-mask {
        position: absolute; inset: var(--dsh-frame-chrome-top, 0px) 0 0; background: var(--dsw-alias-bg-mask-1);
        backdrop-filter: var(--dsw-mask-blur);
      }
      .rg-modal-card {
        position: relative; z-index: 1; box-sizing: border-box; display: flex; flex-direction: column;
        gap: 16px; width: min(420px, 100%); max-height: 100%;
        overflow: auto; padding: 20px 20px 16px; border-radius: var(--dsw-radius-panel, 12px);
        background: var(--dsw-alias-bg-layer-2); box-shadow: var(--dsw-elevation-prominent);
        color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 20px;
      }
      .rg-modal-card:focus { outline: none; }
      .rg-modal-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
      .rg-modal-title { margin: 0; font-size: 16px; line-height: 24px; font-weight: 500; }
      .rg-modal-close {
        flex: none; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 8px;
        background: transparent; color: var(--dsw-alias-label-secondary);
        font-size: 20px; line-height: 20px; cursor: pointer;
      }
      .rg-modal-close:hover { background: var(--dsw-alias-bg-layer-1); }
      .rg-modal-target { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
      .rg-feature-list { display: flex; flex-direction: column; gap: 10px; }
      .rg-feature {
        display: flex; flex-direction: column; gap: 8px; padding: 12px 14px;
        border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 12px;
        background: var(--dsw-alias-bg-layer-1);
      }
      .rg-feature-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
      .rg-feature-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
      .rg-feature-title { margin: 0; font-size: 13px; line-height: 20px; font-weight: 500; }
      .rg-feature-desc { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
      .rg-feature-status { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
      .rg-modal-footer { display: flex; justify-content: flex-end; gap: 8px; }
    `

    const USAGE_CSS = `
      .rg-usage { max-width: 960px; }
      .rg-usage-toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
      .rg-totals {
        display: flex; flex-wrap: wrap; gap: 6px 16px; padding: 10px 12px;
        border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 10px;
        background: var(--dsw-alias-bg-layer-1);
      }
      .rg-total { display: flex; gap: 4px; align-items: baseline; font-size: 12px; }
      .rg-total-label { color: var(--dsw-alias-label-secondary); }
      .rg-total-value { font-variant-numeric: tabular-nums; }
      .rg-profile-grid { display: flex; flex-direction: column; gap: 10px; }
      .rg-profile-block {
        display: flex; flex-direction: column; gap: 6px; padding: 12px 14px;
        border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 12px;
        background: var(--dsw-alias-bg-layer-1);
      }
      .rg-profile-line { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
      .rg-table-wrap {
        overflow-x: auto; border: 0.5px solid var(--dsw-alias-border-l1);
        border-radius: 10px; background: var(--dsw-alias-bg-layer-1);
      }
      .rg-table { border-collapse: collapse; width: 100%; min-width: 640px; font-size: 12px; line-height: 18px; }
      .rg-table th, .rg-table td {
        padding: 7px 10px; border-bottom: 0.5px solid var(--dsw-alias-border-l1);
        text-align: left; vertical-align: top; white-space: nowrap;
      }
      .rg-table tr:last-child td { border-bottom: 0; }
      .rg-table th { font-weight: 500; color: var(--dsw-alias-label-secondary); }
      .rg-table td.rg-num, .rg-table th.rg-num { text-align: right; font-variant-numeric: tabular-nums; }
      .rg-table td.rg-wrap { white-space: normal; max-width: 260px; overflow-wrap: anywhere; }
      .rg-table-error { color: var(--dsw-alias-state-error-primary); font-size: 11px; line-height: 16px; white-space: normal; }
      .rg-filters {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
        gap: 10px; align-items: end; padding: 12px 14px;
        border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 12px;
        background: var(--dsw-alias-bg-layer-1);
      }
      .rg-filters .rg-checks { display: flex; flex-direction: column; gap: 6px; }
      .rg-usage-note { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
    `

    const ZH = {
      'nav.global': 'ReinGuide',
      'nav.usage': 'ReinGuide 用量',
      'menu.open': 'ReinGuide 偏好…',
      'common.close': '关闭',
      'common.loading': '加载中…',
      'common.refresh': '刷新',
      'common.retry': '重试',
      'common.saving': '保存中…',
      'common.on': '开启',
      'common.off': '关闭',
      'source.session': '本会话设置',
      'source.workspace': '本工作区设置',
      'source.default': '全局默认',
      'source.locked': '全局总开关已关闭',
      'feature.injection.title': '画像注入',
      'feature.injection.desc': '将当前生效的画像内容注入本会话的提示。',
      'feature.update.title': '画像更新',
      'feature.update.desc': '允许代理根据对话隐式更新画像。',
      'modal.title.session': '本会话的 ReinGuide 偏好',
      'modal.title.workspace': '本工作区的 ReinGuide 默认',
      'modal.untitledSession': '未命名会话',
      'modal.error': '读取失败：',
      'modal.notEligible': 'ReinGuide 在此会话中未启用（仅 standard、ptc、cordis 的非子代理会话可用）。',
      'modal.notFound': '找不到目标会话或工作区。',
      'modal.locked': '全局总开关已关闭，局部设置不能修改。',
      'modal.effective': '当前生效',
      'modal.source': '来源',
      'modal.reset': '恢复跟随上层',
      'modal.hint': '局部开关会覆盖上层设置；恢复跟随上层可清除本层覆盖。',
      'modal.saveFailed': '保存失败：',
      'global.title': 'ReinGuide 约束与指引',
      'global.intro': '常驻行为规则对所有 standard、ptc、cordis 会话生效。画像保存在 $DSH_HOME/rein-guide/ 下，可直接查看和编辑 Markdown；画像更新由代理根据对话隐式完成，不会询问偏好。',
      'global.master': '全局总开关',
      'global.masterHelp': '关闭后该功能在所有工作区和会话中停用，局部开关不能开启；已有局部覆盖会保留。',
      'global.default': '默认启用',
      'global.defaultHelp': '没有本层覆盖时，工作区和会话是否默认启用。',
      'global.loadFailed': '读取设置失败：',
      'usage.title': 'ReinGuide 用量',
      'usage.intro': '用量来自 DSH 会话日志中提供商上报的数据。画像注入 token 为启发式估算；无法从日志拆出模型内部用于偏好判断的 token，因此不显示偏好推理占比。',
      'usage.profile': '画像概况',
      'usage.globalProfile': '全局画像',
      'usage.projectProfile': '项目画像',
      'usage.preferences': '偏好',
      'usage.rules': '规则',
      'usage.globalTokens': '全局注入估算',
      'usage.mergedTokens': '合并注入估算',
      'usage.updatedAt': '最近更新',
      'usage.noProfile': '暂无画像内容。',
      'usage.filters': '筛选',
      'usage.time': '会话创建时间',
      'usage.timeAll': '全部',
      'usage.time30': '最近 30 天',
      'usage.time7': '最近 7 天',
      'usage.workspace': '工作区',
      'usage.allWorkspaces': '全部工作区',
      'usage.noWorkspace': '未归属工作区',
      'usage.kind': '会话类型',
      'usage.kindAll': '全部',
      'usage.kindMain': '主会话',
      'usage.kindSubagent': '子代理',
      'usage.onlyActive': '仅启用 ReinGuide 的会话',
      'usage.includeArchived': '包含归档会话',
      'usage.search': '搜索会话标题',
      'usage.totalSessions': '会话数',
      'usage.total': '合计',
      'usage.uncachedInput': '未缓存输入',
      'usage.output': '输出',
      'usage.cacheRead': '缓存读取',
      'usage.cacheWrite': '缓存写入',
      'usage.updates': '画像更新',
      'usage.workspaceSummary': '按工作区汇总',
      'usage.sessionList': '按会话',
      'usage.session': '会话',
      'usage.created': '创建时间',
      'usage.type': '类型',
      'usage.preset': '预设',
      'usage.noData': '没有符合条件的会话。',
      'usage.logError': '会话日志读取失败',
      'usage.untitled': '未命名会话',
      'usage.estimateNote': '画像注入为启发式估算，不是计费数据；模型内部偏好推理的 token 无法从 DSH usage 中拆分。',
      'usage.loadFailed': '读取用量失败：',
      'usage.refresh': '刷新',
    }

    const EN = {
      'nav.global': 'ReinGuide',
      'nav.usage': 'ReinGuide usage',
      'menu.open': 'ReinGuide preferences…',
      'common.close': 'Close',
      'common.loading': 'Loading…',
      'common.refresh': 'Refresh',
      'common.retry': 'Retry',
      'common.saving': 'Saving…',
      'common.on': 'On',
      'common.off': 'Off',
      'source.session': 'This session',
      'source.workspace': 'This workspace',
      'source.default': 'Global default',
      'source.locked': 'Global master switch is off',
      'feature.injection.title': 'Profile injection',
      'feature.injection.desc': 'Adds the effective profile content to this session’s prompt.',
      'feature.update.title': 'Profile updates',
      'feature.update.desc': 'Lets the agent update the profile implicitly from the conversation.',
      'modal.title.session': 'ReinGuide preferences for this session',
      'modal.title.workspace': 'ReinGuide defaults for this workspace',
      'modal.untitledSession': 'Untitled session',
      'modal.error': 'Could not load: ',
      'modal.notEligible': 'ReinGuide is not enabled for this session (available in standard, ptc, and cordis non-subagent sessions).',
      'modal.notFound': 'The session or workspace was not found.',
      'modal.locked': 'The global master switch is off; local settings cannot be changed.',
      'modal.effective': 'Effective',
      'modal.source': 'Source',
      'modal.reset': 'Follow upper level',
      'modal.hint': 'Local switches override upper levels; Follow upper level clears this level’s override.',
      'modal.saveFailed': 'Could not save: ',
      'global.title': 'ReinGuide constraint and guidance',
      'global.intro': 'Always-on rules apply to every standard, ptc, and cordis session. The profile is stored as Markdown under $DSH_HOME/rein-guide/ and can be viewed or edited directly; the agent updates it implicitly without asking about preferences.',
      'global.master': 'Global master switch',
      'global.masterHelp': 'When off, this feature is disabled in all workspaces and sessions and local switches cannot enable it; existing local overrides are kept.',
      'global.default': 'Enabled by default',
      'global.defaultHelp': 'Whether workspaces and sessions enable it when they have no override.',
      'global.loadFailed': 'Could not load settings: ',
      'usage.title': 'ReinGuide usage',
      'usage.intro': 'Usage comes from provider-reported data in DSH session logs. Profile injection tokens are a heuristic estimate; tokens spent on internal preference reasoning cannot be separated from DSH usage, so no reasoning share is shown.',
      'usage.profile': 'Profile overview',
      'usage.globalProfile': 'Global profile',
      'usage.projectProfile': 'Project profiles',
      'usage.preferences': 'Preferences',
      'usage.rules': 'Rules',
      'usage.globalTokens': 'Global injection estimate',
      'usage.mergedTokens': 'Merged injection estimate',
      'usage.updatedAt': 'Updated',
      'usage.noProfile': 'No profile content yet.',
      'usage.filters': 'Filters',
      'usage.time': 'Session created',
      'usage.timeAll': 'All time',
      'usage.time30': 'Last 30 days',
      'usage.time7': 'Last 7 days',
      'usage.workspace': 'Workspace',
      'usage.allWorkspaces': 'All workspaces',
      'usage.noWorkspace': 'No workspace',
      'usage.kind': 'Session type',
      'usage.kindAll': 'All',
      'usage.kindMain': 'Main',
      'usage.kindSubagent': 'Subagent',
      'usage.onlyActive': 'Only ReinGuide-enabled sessions',
      'usage.includeArchived': 'Include archived sessions',
      'usage.search': 'Search session titles',
      'usage.totalSessions': 'Sessions',
      'usage.total': 'Total',
      'usage.uncachedInput': 'Uncached input',
      'usage.output': 'Output',
      'usage.cacheRead': 'Cache read',
      'usage.cacheWrite': 'Cache write',
      'usage.updates': 'Profile updates',
      'usage.workspaceSummary': 'By workspace',
      'usage.sessionList': 'Sessions',
      'usage.session': 'Session',
      'usage.created': 'Created',
      'usage.type': 'Type',
      'usage.preset': 'Preset',
      'usage.noData': 'No matching sessions.',
      'usage.logError': 'Could not read session log',
      'usage.untitled': 'Untitled session',
      'usage.estimateNote': 'Profile injection is a heuristic estimate, not billing data; tokens spent on internal preference reasoning cannot be separated from DSH usage.',
      'usage.loadFailed': 'Could not load usage: ',
      'usage.refresh': 'Refresh',
    }

    const DICTS = {
      zh: ZH,
      en: EN,
      de: EN,
      es: EN,
      fr: EN,
      ja: EN,
      pt: EN,
      ru: EN,
    }

    function numberText(value) {
      const number = Number(value || 0)
      return Number.isFinite(number) ? number.toLocaleString() : '0'
    }

    function dateText(value) {
      if (value === null || value === undefined) return '—'
      const date = new Date(value)
      return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString()
    }

    function createController(ctx) {
      async function call(method, request, signal) {
        let outer
        try {
          outer = await ctx.connection.rpc.call(
            '/api',
            `reinGuide/${method}`,
            { args: { request } },
            signal,
          )
        } catch (error) {
          return { ok: false, code: 'network', message: String(error?.message ?? error) }
        }
        if (outer === null || typeof outer !== 'object' || outer.ok !== true) {
          return {
            ok: false,
            code: outer?.error?.code ?? 'rpc',
            message: outer?.error?.message ?? 'ReinGuide request failed',
          }
        }
        if (outer.value === undefined) return { ok: false, code: 'empty', message: 'ReinGuide returned no data' }
        return outer.value
      }
      return {
        state: (request, signal) => call('state', request, signal),
        setFeature: request => call('setFeature', request),
        globalSettings: request => call('globalSettings', request),
        usage: request => call('usage', request),
      }
    }

    function createModalStore() {
      let snapshot = { open: false, kind: null, id: null, title: '', seq: 0 }
      const listeners = new Set()
      const publish = () => {
        for (const listener of [...listeners]) listener()
      }
      return {
        getSnapshot: () => snapshot,
        subscribe(listener) {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        open(target) {
          snapshot = {
            open: true,
            kind: target.kind,
            id: target.id,
            title: target.title || '',
            seq: snapshot.seq + 1,
          }
          publish()
        },
        close() {
          if (!snapshot.open) return
          snapshot = { ...snapshot, open: false }
          publish()
        },
      }
    }

    function Style({ css }) {
      return h('style', null, css)
    }

    function RgSwitch({ checked, onChange, label, disabled, autoFocus }) {
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': checked,
        'aria-label': label,
        'data-autofocus': autoFocus === true ? '' : undefined,
        autoFocus: autoFocus === true ? true : undefined,
        disabled: disabled === true ? true : undefined,
        className: 'rg-switch',
        onClick: () => { if (disabled !== true) onChange(!checked) },
      }, h('span', { className: 'rg-switch-thumb' }))
    }

    function sourceLabel(t, source) {
      if (source === 'session') return t('source.session')
      if (source === 'workspace') return t('source.workspace')
      if (source === 'locked') return t('source.locked')
      return t('source.default')
    }

    function saveErrorText(t, result) {
      if (result === null || result === undefined) return t('modal.saveFailed')
      if (result.code === 'locked') return t('modal.locked')
      if (result.code === 'not-found') return t('modal.notFound')
      if (result.code === 'not-eligible') return t('modal.notEligible')
      return t('modal.saveFailed') + (result.message || result.code || '')
    }

    function ModalFeatureRow({ name, feature, t, pending, onSet, autoFocus }) {
      const title = t(`feature.${name}.title`)
      const disabled = pending !== null || feature.locked === true
      const status = `${t('modal.effective')}: ${feature.effective ? t('common.on') : t('common.off')} · ${t('modal.source')}: ${sourceLabel(t, feature.source)}`
      return h('div', { className: 'rg-feature' },
        h('div', { className: 'rg-feature-head' },
          h('div', { className: 'rg-feature-copy' },
            h('h3', { className: 'rg-feature-title' }, title),
            h('p', { className: 'rg-feature-desc' }, t(`feature.${name}.desc`)),
          ),
          h(RgSwitch, {
            checked: feature.effective === true,
            onChange: next => onSet(name, next ? 'on' : 'off'),
            label: title,
            disabled,
            autoFocus,
          }),
        ),
        h('p', { className: 'rg-feature-status' }, status),
        feature.locked === true ? h('p', { className: 'rg-feature-status' }, t('modal.locked')) : null,
        feature.override !== 'inherit' ? h('button', {
          type: 'button',
          className: 'rg-reset',
          disabled: pending !== null || feature.locked === true,
          onClick: () => onSet(name, 'inherit'),
        }, t('modal.reset')) : null,
      )
    }

    function SessionWorkspaceModal({ target, controller, t, onClose }) {
      const [state, setState] = useState(null)
      const [loading, setLoading] = useState(true)
      const [loadError, setLoadError] = useState(null)
      const [actionError, setActionError] = useState(null)
      const [pending, setPending] = useState(null)
      const [retryToken, setRetryToken] = useState(0)
      const dialogRef = useRef(null)

      useEffect(() => {
        let active = true
        setLoading(true)
        setLoadError(null)
        controller.state({
          kind: target.kind,
          id: target.id,
          title: target.title,
          withTitle: target.title ? false : true,
        })
          .then((result) => {
            if (!active) return
            if (result && result.ok === true) {
              setState(result)
            } else {
              setLoadError(result || { code: 'empty', message: '' })
            }
            setLoading(false)
          })
          .catch((error) => {
            if (!active) return
            setLoadError({ code: 'network', message: String(error?.message ?? error) })
            setLoading(false)
          })
        return () => { active = false }
      }, [controller, retryToken, target.id, target.kind, target.title])

      useEffect(() => {
        const element = dialogRef.current
        if (element === null) return undefined
        const previous = document.activeElement
        const focusableSelector = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex="0"]'
        const initial = element.querySelector('[data-autofocus]')
          || element.querySelector(focusableSelector)
          || element
        try { initial.focus({ preventScroll: true }) } catch { /* A disconnected trigger is harmless. */ }
        function onKeyDown(event) {
          if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return
          if (event.key === 'Escape' && !event.shiftKey) {
            event.preventDefault()
            event.stopPropagation()
            onClose()
            return
          }
          if (event.key !== 'Tab') return
          const items = [...element.querySelectorAll(focusableSelector)]
            .filter(item => item.closest('[inert], [hidden]') === null)
          if (items.length === 0) {
            event.preventDefault()
            element.focus()
            return
          }
          const first = items[0]
          const last = items[items.length - 1]
          const current = document.activeElement
          if (event.shiftKey) {
            if (current === first || !element.contains(current)) {
              event.preventDefault()
              last.focus()
            }
          } else if (current === last || !element.contains(current)) {
            event.preventDefault()
            first.focus()
          }
        }
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('keydown', onKeyDown, true)
          if (previous && previous.isConnected) {
            try { previous.focus({ preventScroll: true }) } catch { /* Best-effort focus restoration. */ }
          }
        }
      }, [onClose])

      async function applyOverride(name, value) {
        setPending(name)
        setActionError(null)
        try {
          const result = await controller.setFeature({
            kind: target.kind,
            id: target.id,
            title: target.title,
            feature: name,
            value,
          })
          if (result && result.ok === true && result.state) {
            setState(result.state)
          } else {
            setActionError(result || { code: 'empty', message: '' })
          }
        } catch (error) {
          setActionError({ code: 'network', message: String(error?.message ?? error) })
        } finally {
          setPending(null)
        }
      }

      const title = target.kind === 'workspace'
        ? t('modal.title.workspace')
        : t('modal.title.session')
      const targetLabel = target.kind === 'workspace'
        ? (target.title || state?.workspaceTitle || t('modal.untitledSession'))
        : (target.title || state?.title || t('modal.untitledSession'))

      let body
      if (loading) {
        body = h('p', { className: 'rg-muted' }, t('common.loading'))
      } else if (loadError !== null) {
        body = h(React.Fragment, null,
          h('p', { className: 'rg-error' },
            loadError.code === 'not-eligible' ? t('modal.notEligible')
              : loadError.code === 'not-found' ? t('modal.notFound')
                : t('modal.error') + (loadError.message || loadError.code || '')),
          h('div', null, h('button', {
            type: 'button',
            className: 'rg-button',
            onClick: () => setRetryToken(token => token + 1),
          }, t('common.retry'))),
        )
      } else if (state === null || state.ok !== true) {
        body = h('p', { className: 'rg-error' }, t('modal.error'))
      } else if (state.eligible !== true) {
        body = h('p', { className: 'rg-muted' }, t('modal.notEligible'))
      } else {
        body = h(React.Fragment, null,
          h('div', { className: 'rg-feature-list' },
            FEATURES.map((name, index) => h(ModalFeatureRow, {
              key: name,
              name,
              feature: state.features[name],
              t,
              pending,
              onSet: applyOverride,
              autoFocus: index === 0 && pending === null && state.features[name].locked !== true,
            }))),
          h('p', { className: 'rg-hint' }, t('modal.hint')),
          pending !== null ? h('p', { className: 'rg-hint' }, t('common.saving')) : null,
        )
      }

      return h('div', { className: 'rg-modal-root' },
        h(Style, { css: COMMON_CSS + MODAL_CSS }),
        h('div', { className: 'rg-modal-mask', 'aria-hidden': true, onClick: onClose }),
        h('div', {
          ref: dialogRef,
          className: 'rg-modal-card',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': title,
          tabIndex: -1,
        },
          h('div', { className: 'rg-modal-header' },
            h('h2', { className: 'rg-modal-title' }, title),
            h('button', {
              type: 'button',
              className: 'rg-modal-close',
              'aria-label': t('common.close'),
              onClick: onClose,
            }, '×'),
          ),
          h('p', { className: 'rg-modal-target' }, targetLabel),
          body,
          actionError !== null
            ? h('p', { className: 'rg-error' }, saveErrorText(t, actionError))
            : null,
          h('div', { className: 'rg-modal-footer' },
            h('button', { type: 'button', className: 'rg-button', onClick: onClose }, t('common.close')),
          ),
        ),
      )
    }

    function ModalHost(props) {
      const { store, controller, t } = props
      const [snapshot, setSnapshot] = useState(() => store.getSnapshot())
      useEffect(() => {
        setSnapshot(store.getSnapshot())
        return store.subscribe(() => setSnapshot(store.getSnapshot()))
      }, [store])
      if (!snapshot.open) return null
      return h(SessionWorkspaceModal, {
        key: snapshot.seq,
        target: snapshot,
        controller,
        t,
        onClose: store.close,
      })
    }

    function GlobalSettingsSection(props) {
      const { t, controller } = props
      const [global, setGlobal] = useState(null)
      const [loading, setLoading] = useState(true)
      const [loadError, setLoadError] = useState(null)
      const [pending, setPending] = useState(null)
      const [saveError, setSaveError] = useState(null)

      const load = useCallback(async () => {
        setLoading(true)
        setLoadError(null)
        try {
          const result = await controller.globalSettings({ action: 'get' })
          if (result && result.ok === true) {
            setGlobal(result.global)
          } else {
            setLoadError(result || { code: 'empty', message: '' })
          }
        } catch (error) {
          setLoadError({ code: 'network', message: String(error?.message ?? error) })
        } finally {
          setLoading(false)
        }
      }, [controller])

      useEffect(() => { void load() }, [load])

      async function update(feature, field, value) {
        setPending(`${feature}:${field}`)
        setSaveError(null)
        try {
          const result = await controller.globalSettings({ action: 'set', feature, field, value })
          if (result && result.ok === true) {
            setGlobal(result.global)
          } else {
            setSaveError(result || { code: 'empty', message: '' })
          }
        } catch (error) {
          setSaveError({ code: 'network', message: String(error?.message ?? error) })
        } finally {
          setPending(null)
        }
      }

      const style = h(Style, { css: COMMON_CSS })
      const heading = h('h2', null, t('global.title'))
      if (loading && global === null) {
        return h('div', { className: 'rg-settings' }, style, heading, h('p', { className: 'rg-muted' }, t('common.loading')))
      }
      if (loadError !== null && global === null) {
        return h('div', { className: 'rg-settings' }, style, heading,
          h('p', { className: 'rg-error' }, t('global.loadFailed') + (loadError.message || loadError.code || '')),
          h('div', null, h('button', {
            type: 'button',
            className: 'rg-button',
            onClick: () => { void load() },
          }, t('common.retry'))))
      }
      if (global === null) {
        return h('div', { className: 'rg-settings' }, style, heading)
      }
      return h('div', { className: 'rg-settings' }, style,
        h('div', { className: 'rg-header-row' },
          h('div', { className: 'rg-header-copy' },
            heading,
            h('p', { className: 'rg-muted' }, t('global.intro')),
          ),
        ),
        FEATURES.map(feature => h('div', { key: feature, className: 'rg-card' },
          h('h3', { className: 'rg-card-title' }, t(`feature.${feature}.title`)),
          h('p', { className: 'rg-card-desc' }, t(`feature.${feature}.desc`)),
          h('div', { className: 'rg-row' },
            h('div', { className: 'rg-row-copy' },
              h('span', { className: 'rg-label' }, t('global.master')),
              h('span', { className: 'rg-help' }, t('global.masterHelp')),
            ),
            h(RgSwitch, {
              checked: global[feature].master === true,
              onChange: next => { void update(feature, 'master', next) },
              label: `${t(`feature.${feature}.title`)} — ${t('global.master')}`,
              disabled: pending !== null,
            }),
          ),
          h('div', { className: 'rg-row' },
            h('div', { className: 'rg-row-copy' },
              h('span', { className: 'rg-label' }, t('global.default')),
              h('span', { className: 'rg-help' }, t('global.defaultHelp')),
            ),
            h(RgSwitch, {
              checked: global[feature].default === true,
              onChange: next => { void update(feature, 'default', next) },
              label: `${t(`feature.${feature}.title`)} — ${t('global.default')}`,
              disabled: pending !== null,
            }),
          ),
        )),
        pending !== null ? h('p', { className: 'rg-hint' }, t('common.saving')) : null,
        saveError !== null
          ? h('p', { className: 'rg-error' }, t('modal.saveFailed') + (saveError.message || saveError.code || ''))
          : null,
      )
    }

    function profileOverview(profile, t) {
      if (profile === null || profile === undefined) return null
      const globalProfile = profile.global
      const projects = Array.isArray(profile.projects) ? profile.projects : []
      const globalEmpty = !globalProfile || (globalProfile.preferences === 0 && globalProfile.rules === 0)
      if (globalEmpty && projects.length === 0) {
        return h('p', { className: 'rg-muted' }, t('usage.noProfile'))
      }
      const globalLine = globalProfile
        ? `${t('usage.preferences')} ${globalProfile.preferences} · ${t('usage.rules')} ${globalProfile.rules} · ${t('usage.globalTokens')} ≈ ${numberText(globalProfile.tokens)}`
          + (globalProfile.updatedAt ? ` · ${t('usage.updatedAt')} ${globalProfile.updatedAt}` : '')
        : ''
      return h('div', { className: 'rg-profile-grid' },
        h('div', { className: 'rg-profile-block' },
          h('h3', { className: 'rg-card-title' }, t('usage.globalProfile')),
          h('p', { className: 'rg-profile-line' }, globalLine),
        ),
        projects.length > 0
          ? h('div', { className: 'rg-profile-block' },
            h('h3', { className: 'rg-card-title' }, t('usage.projectProfile')),
            projects.map(project => h('p', { key: project.workspaceId, className: 'rg-profile-line' },
              `${project.workspaceTitle || project.workspaceId}: ${t('usage.preferences')} ${project.preferences} · ${t('usage.rules')} ${project.rules} · ${t('usage.mergedTokens')} ≈ ${numberText(project.tokens)}`
              + (project.updatedAt ? ` · ${t('usage.updatedAt')} ${project.updatedAt}` : ''),
            )))
          : null,
      )
    }

    function sessionTitle(session, t) {
      return session.title || t('usage.untitled')
    }

    function UsageSectionBody(props) {
      const { t, controller, archivedIds } = props
      const [data, setData] = useState(null)
      const [loading, setLoading] = useState(true)
      const [refreshing, setRefreshing] = useState(false)
      const [error, setError] = useState(null)
      const [filters, setFilters] = useState({
        timeRange: 'all',
        workspace: '__all__',
        kind: 'all',
        onlyActive: false,
        includeArchived: true,
        search: '',
      })

      const load = useCallback(async (force) => {
        if (force) setRefreshing(true)
        else setLoading(true)
        setError(null)
        try {
          const result = await controller.usage({ force })
          if (result && result.ok === true) {
            setData(result.data)
          } else {
            setError(result || { code: 'empty', message: '' })
          }
        } catch (failure) {
          setError({ code: 'network', message: String(failure?.message ?? failure) })
        } finally {
          setLoading(false)
          setRefreshing(false)
        }
      }, [controller])

      useEffect(() => { void load(false) }, [load])

      const archivedSet = useMemo(() => new Set(Array.isArray(archivedIds) ? archivedIds : []), [archivedIds])

      const workspaceTitles = useMemo(() => {
        const map = new Map()
        if (data) {
          for (const workspace of data.workspaces || []) map.set(workspace.workspaceId, workspace.title)
          for (const session of data.sessions || []) {
            if (session.workspaceId !== null && !map.has(session.workspaceId)) {
              map.set(session.workspaceId, session.workspaceTitle || session.workspaceId)
            }
          }
        }
        return map
      }, [data])

      const filtered = useMemo(() => {
        if (!data) return []
        const now = Date.now()
        const cutoff = filters.timeRange === 'all'
          ? null
          : now - Number(filters.timeRange) * 86_400_000
        const query = filters.search.trim().toLowerCase()
        return (data.sessions || []).filter((session) => {
          if (!filters.includeArchived && archivedSet.has(session.id)) return false
          if (filters.workspace !== '__all__') {
            const key = session.workspaceId === null ? '__none__' : session.workspaceId
            if (key !== filters.workspace) return false
          }
          if (filters.kind !== 'all' && (filters.kind === 'subagent') !== session.isSubagent) return false
          if (filters.onlyActive && !session.reinGuideActive) return false
          if (cutoff !== null && (typeof session.createdAt !== 'number' || session.createdAt < cutoff)) return false
          if (query.length > 0) {
            const haystack = `${session.title || ''} ${session.id || ''}`.toLowerCase()
            if (!haystack.includes(query)) return false
          }
          return true
        })
      }, [archivedSet, data, filters])

      const totals = useMemo(() => {
        const result = { sessions: filtered.length, uncachedInput: 0, output: 0, cacheRead: 0, cacheWrite: 0, updates: 0 }
        for (const session of filtered) {
          result.uncachedInput += Number(session.usage?.uncachedInputTokens || 0)
          result.output += Number(session.usage?.outputTokens || 0)
          result.cacheRead += Number(session.usage?.cacheReadTokens || 0)
          result.cacheWrite += Number(session.usage?.cacheWriteTokens || 0)
          result.updates += Number(session.updates || 0)
        }
        return result
      }, [filtered])

      const byWorkspace = useMemo(() => {
        const map = new Map()
        for (const session of filtered) {
          const key = session.workspaceId === null ? '__none__' : session.workspaceId
          let row = map.get(key)
          if (row === undefined) {
            row = {
              key,
              title: key === '__none__' ? t('usage.noWorkspace') : (workspaceTitles.get(key) || key),
              sessions: 0,
              uncachedInput: 0,
              output: 0,
              cacheRead: 0,
              cacheWrite: 0,
              updates: 0,
            }
            map.set(key, row)
          }
          row.sessions += 1
          row.uncachedInput += Number(session.usage?.uncachedInputTokens || 0)
          row.output += Number(session.usage?.outputTokens || 0)
          row.cacheRead += Number(session.usage?.cacheReadTokens || 0)
          row.cacheWrite += Number(session.usage?.cacheWriteTokens || 0)
          row.updates += Number(session.updates || 0)
        }
        return [...map.values()].sort((left, right) => left.title.localeCompare(right.title))
      }, [filtered, t, workspaceTitles])

      const setFilter = patch => setFilters(previous => ({ ...previous, ...patch }))

      const style = h(Style, { css: COMMON_CSS + USAGE_CSS })
      const heading = h('h2', null, t('usage.title'))
      const intro = h('p', { className: 'rg-muted' }, t('usage.intro'))
      const refreshButton = h('button', {
        type: 'button',
        className: 'rg-button',
        disabled: loading || refreshing,
        onClick: () => { void load(true) },
      }, loading || refreshing ? t('common.loading') : t('usage.refresh'))

      if (data === null && loading) {
        return h('div', { className: 'rg-usage' }, style, heading, intro, h('p', { className: 'rg-muted' }, t('common.loading')))
      }
      if (data === null && error !== null) {
        return h('div', { className: 'rg-usage' }, style, heading, intro,
          h('p', { className: 'rg-error' }, t('usage.loadFailed') + (error.message || error.code || '')),
          h('div', null, h('button', {
            type: 'button',
            className: 'rg-button',
            onClick: () => { void load(false) },
          }, t('common.retry'))))
      }
      if (data === null) {
        return h('div', { className: 'rg-usage' }, style, heading, intro)
      }

      const profileSection = h('div', { className: 'rg-section' },
        h('h3', { className: 'rg-section-title' }, t('usage.profile')),
        profileOverview(data.profile, t),
      )

      const filtersSection = h('div', { className: 'rg-section' },
        h('h3', { className: 'rg-section-title' }, t('usage.filters')),
        h('div', { className: 'rg-filters' },
          h('label', { className: 'rg-field' },
            h('span', { className: 'rg-field-label' }, t('usage.time')),
            h('select', {
              className: 'rg-select',
              value: filters.timeRange,
              onChange: event => setFilter({ timeRange: event.target.value }),
            },
              h('option', { value: 'all' }, t('usage.timeAll')),
              h('option', { value: '30' }, t('usage.time30')),
              h('option', { value: '7' }, t('usage.time7')),
            ),
          ),
          h('label', { className: 'rg-field' },
            h('span', { className: 'rg-field-label' }, t('usage.workspace')),
            h('select', {
              className: 'rg-select',
              value: filters.workspace,
              onChange: event => setFilter({ workspace: event.target.value }),
            },
              h('option', { value: '__all__' }, t('usage.allWorkspaces')),
              h('option', { value: '__none__' }, t('usage.noWorkspace')),
              (data.workspaces || []).map(workspace => h('option', {
                key: workspace.workspaceId,
                value: workspace.workspaceId,
              }, workspace.title)),
            ),
          ),
          h('label', { className: 'rg-field' },
            h('span', { className: 'rg-field-label' }, t('usage.kind')),
            h('select', {
              className: 'rg-select',
              value: filters.kind,
              onChange: event => setFilter({ kind: event.target.value }),
            },
              h('option', { value: 'all' }, t('usage.kindAll')),
              h('option', { value: 'main' }, t('usage.kindMain')),
              h('option', { value: 'subagent' }, t('usage.kindSubagent')),
            ),
          ),
          h('label', { className: 'rg-field' },
            h('span', { className: 'rg-field-label' }, t('usage.search')),
            h('input', {
              className: 'rg-input',
              type: 'search',
              value: filters.search,
              placeholder: t('usage.search'),
              onChange: event => setFilter({ search: event.target.value }),
            }),
          ),
          h('div', { className: 'rg-field' },
            h('span', { className: 'rg-field-label' }, t('usage.filters')),
            h('div', { className: 'rg-checks' },
              h('label', { className: 'rg-check' },
                h('input', {
                  type: 'checkbox',
                  checked: filters.onlyActive,
                  onChange: event => setFilter({ onlyActive: event.target.checked }),
                }),
                t('usage.onlyActive'),
              ),
              h('label', { className: 'rg-check' },
                h('input', {
                  type: 'checkbox',
                  checked: filters.includeArchived,
                  onChange: event => setFilter({ includeArchived: event.target.checked }),
                }),
                t('usage.includeArchived'),
              ),
            ),
          ),
        ),
      )

      const totalNodes = h('div', { className: 'rg-totals' },
        h('span', { className: 'rg-total' }, h('span', { className: 'rg-total-label' }, t('usage.totalSessions')), h('span', { className: 'rg-total-value' }, numberText(totals.sessions))),
        h('span', { className: 'rg-total' }, h('span', { className: 'rg-total-label' }, t('usage.uncachedInput')), h('span', { className: 'rg-total-value' }, numberText(totals.uncachedInput))),
        h('span', { className: 'rg-total' }, h('span', { className: 'rg-total-label' }, t('usage.output')), h('span', { className: 'rg-total-value' }, numberText(totals.output))),
        h('span', { className: 'rg-total' }, h('span', { className: 'rg-total-label' }, t('usage.cacheRead')), h('span', { className: 'rg-total-value' }, numberText(totals.cacheRead))),
        h('span', { className: 'rg-total' }, h('span', { className: 'rg-total-label' }, t('usage.cacheWrite')), h('span', { className: 'rg-total-value' }, numberText(totals.cacheWrite))),
        h('span', { className: 'rg-total' }, h('span', { className: 'rg-total-label' }, t('usage.updates')), h('span', { className: 'rg-total-value' }, numberText(totals.updates))),
      )

      const workspaceHeaders = [t('usage.workspace'), t('usage.totalSessions'), t('usage.uncachedInput'), t('usage.output'), t('usage.cacheRead'), t('usage.cacheWrite'), t('usage.updates')]
      const workspaceTable = byWorkspace.length === 0 ? null : h('div', { className: 'rg-section' },
        h('h3', { className: 'rg-section-title' }, t('usage.workspaceSummary')),
        h('div', { className: 'rg-table-wrap' },
          h('table', { className: 'rg-table' },
            h('thead', null, h('tr', null, workspaceHeaders.map((label, index) => h('th', {
              key: label + index,
              className: index === 0 ? '' : 'rg-num',
            }, label)))),
            h('tbody', null, byWorkspace.map(row => h('tr', { key: row.key },
              h('td', { className: 'rg-wrap' }, row.title),
              h('td', { className: 'rg-num' }, numberText(row.sessions)),
              h('td', { className: 'rg-num' }, numberText(row.uncachedInput)),
              h('td', { className: 'rg-num' }, numberText(row.output)),
              h('td', { className: 'rg-num' }, numberText(row.cacheRead)),
              h('td', { className: 'rg-num' }, numberText(row.cacheWrite)),
              h('td', { className: 'rg-num' }, numberText(row.updates)),
            ))),
          ),
        ),
      )

      const sessionHeaders = [t('usage.session'), t('usage.workspace'), t('usage.type'), t('usage.preset'), t('usage.created'), t('usage.uncachedInput'), t('usage.output'), t('usage.cacheRead'), t('usage.cacheWrite'), t('usage.updates')]
      const sessionTable = h('div', { className: 'rg-section' },
        h('h3', { className: 'rg-section-title' }, t('usage.sessionList')),
        filtered.length === 0
          ? h('p', { className: 'rg-muted' }, t('usage.noData'))
          : h('div', { className: 'rg-table-wrap' },
            h('table', { className: 'rg-table' },
              h('thead', null, h('tr', null, sessionHeaders.map((label, index) => h('th', {
                key: label + index,
                className: index < 5 ? '' : 'rg-num',
              }, label)))),
              h('tbody', null, filtered.map(session => {
                const workspaceTitle = session.workspaceId === null
                  ? t('usage.noWorkspace')
                  : (workspaceTitles.get(session.workspaceId) || session.workspaceTitle || session.workspaceId)
                return h('tr', { key: session.id, title: session.error ? session.error : undefined },
                  h('td', { className: 'rg-wrap' },
                    sessionTitle(session, t),
                    session.error ? h('div', { className: 'rg-table-error' }, t('usage.logError')) : null,
                  ),
                  h('td', { className: 'rg-wrap' }, workspaceTitle),
                  h('td', null, session.isSubagent ? t('usage.kindSubagent') : t('usage.kindMain')),
                  h('td', null, session.preset || '—'),
                  h('td', null, dateText(session.createdAt)),
                  h('td', { className: 'rg-num' }, numberText(session.usage?.uncachedInputTokens)),
                  h('td', { className: 'rg-num' }, numberText(session.usage?.outputTokens)),
                  h('td', { className: 'rg-num' }, numberText(session.usage?.cacheReadTokens)),
                  h('td', { className: 'rg-num' }, numberText(session.usage?.cacheWriteTokens)),
                  h('td', { className: 'rg-num' }, numberText(session.updates)),
                )
              })),
            ),
          ),
      )

      return h('div', { className: 'rg-usage' }, style,
        h('div', { className: 'rg-usage-toolbar' },
          h('div', { className: 'rg-header-copy', style: { flex: '1 1 320px' } },
            heading,
            intro,
          ),
          refreshButton,
        ),
        error !== null
          ? h('p', { className: 'rg-error' }, t('usage.loadFailed') + (error.message || error.code || ''))
          : null,
        profileSection,
        filtersSection,
        totalNodes,
        workspaceTable,
        sessionTable,
        h('p', { className: 'rg-usage-note' }, t('usage.estimateNote')),
      )
    }

    function UsageSection(props) {
      if (typeof props.useWorkspaces === 'function') {
        return h(UsageSectionWithWorkspaces, props)
      }
      return h(UsageSectionBody, { ...props, archivedIds: [] })
    }

    function UsageSectionWithWorkspaces(props) {
      const archivedIds = props.useWorkspaces(snapshot => snapshot.archivedSessionIds)
      return h(UsageSectionBody, { ...props, archivedIds })
    }

    function apply(ctx) {
      const controller = createController(ctx)
      const modalStore = createModalStore()

      ctx.effect(() => ctx.locale.register(NS, DICTS), 'rein-guide: locale')
      const t = ctx.locale.bind(NS)

      ctx.slots.inject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay',
        id: 'rein-guide.modal',
        order: 80,
        locale: NS,
        inject: () => ({ store: modalStore, controller }),
      }, ModalHost))

      ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section',
        id: 'rein-guide',
        order: 30,
        label: () => t('nav.global'),
        locale: NS,
        inject: () => ({ controller }),
      }, GlobalSettingsSection))

      ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section',
        id: 'rein-guide-usage',
        order: 31,
        label: () => t('nav.usage'),
        locale: NS,
        inject: () => ({ controller }),
      }, UsageSection))

      const openWorkspace = target => modalStore.open({
        kind: 'workspace',
        id: target.workspaceId,
        title: target.displayTitle || '',
      })

      async function sessionMenuResolve(target, signal, title) {
        let result = null
        try {
          result = await controller.state({
            kind: 'session',
            id: target.sessionId,
            title: title || '',
            quickPreset: true,
          }, signal)
        } catch {
          result = null
        }
        if (result && result.ok === true && result.eligible === false) return []
        if (result && result.ok === false && (result.code === 'not-found' || result.code === 'not-eligible')) return []
        return [{
          id: 'open',
          label: t('menu.open'),
          run: () => modalStore.open({
            kind: 'session',
            id: target.sessionId,
            title: title || '',
          }),
        }]
      }

      const sessionMenuContribution = target => ({
        id: target === 'session' ? 'rein-guide.session.open' : 'rein-guide.session-header.open',
        target,
        order: 550,
        resolve: (menuTarget, signal) => sessionMenuResolve(menuTarget, signal, menuTarget.displayTitle || ''),
      })

      ctx.effect(() => ctx.contextMenus.register(sessionMenuContribution('session')), 'rein-guide: session menu')
      ctx.effect(() => ctx.contextMenus.register(sessionMenuContribution('sessionHeader')), 'rein-guide: session header menu')

      ctx.effect(() => ctx.contextMenus.register({
        id: 'rein-guide.workspace.open',
        target: 'workspace',
        order: 230,
        resolve: target => [{
          id: 'open',
          label: t('menu.open'),
          run: () => openWorkspace(target),
        }],
      }), 'rein-guide: workspace menu')
    }

    return {
      inject: ['slots', 'contextMenus', 'locale', 'connection'],
      apply,
    }
  },
})
