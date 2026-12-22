import crypto from 'node:crypto'
import os from 'node:os'
import path from 'node:path'
import { StateStore, FEATURES } from './lib/state.js'
import {
  SOURCE_EXPLICIT,
  SOURCE_INFERRED,
  mutateProfileFile,
  profileCounts,
  readProfileFile,
  renderInjection,
} from './lib/profile.js'
import { countProfileToolUpdates, foldUsage } from './lib/usage.js'

const ALLOWED_PRESETS = new Set(['standard', 'ptc', 'cordis'])
const TOOL_NAME = 'profile'
const PROFILE_SECTION = 'reinGuide:profile'
const CONTRACT_SECTION = 'reinGuide:contract'
const REMOTE_MARKER = '@deepseek-ai/dsh-typert-protocol/remote-methods'

export const inject = [
  'systemPrompt',
  'tools',
  'agents',
  'agentPresets',
  'commands',
  'workspaceRegistry',
  'sessionQuery',
  'tokenMeter',
]

const CONTRACT_TEXT = `# ReinGuide 约束与指引

## 判断意图
- 每个请求先判断是提问、要求做事，还是吐槽/思考。
- 提问：想要信息、解释或判断，包括「帮我查一下为什么失败」这类需要只读调查的问题。先回答；必要时先做只读查证；不启动修改。回答后可附简短思考或延伸，但不要扩写成固定模板。
- 要求：想要动作、改动或产物。先执行；只在影响范围、偏好或实质歧义需要时提问。
- 混合：两部分都做。模糊：先完成无副作用的回答或只读部分，写入前再问。吐槽或思考：回应即可，不行动。
- 用用户使用的语言、语气和详细程度回应。
- 一次性指令只对当前任务生效，不写入画像。

## 深度
- 深度由当前消息的明确要求、语境和画像共同决定；不按问题长短或表面复杂度猜测。
- 画像缺少相关偏好、且深度会明显改变输出时，可以问一个任务内的简短校准问题（计入提问预算）；不要为了补充画像而询问偏好。

## 不确定与探索
- 可查证的事实先只读探索（读文件、搜索、静态分析、不修改状态的检查）；不要把能自己查的交给用户。连续 5 个工具回合没有进展就停下，说明还缺什么。
- 需要用户决定的（目标、范围、方案取舍、风险取舍）：提问。
- 不确定就说明不确定或未验证，不编造；必须继续且风险可控时，明确说明假设和影响。
- 不可逆或超过影响范围阈值的动作，按下面规则确认。

## 影响范围
- T0 只读或纯回答：直接做。
- T1 为完成明确请求所必需、可逆且局限在请求内的修改：直接做；有实质歧义才问。
- T2 超出明确请求范围，或改动项目结构、依赖、配置、公共接口、提交流程，或有明显成本/副作用：先给影响摘要再问。
- T3 删除、覆盖、发布/发送、生产操作等不可逆或对外可见的动作：必须显式确认。
- 当前消息明确点名并授权的动作可直接执行，不扩大解释。T3 不会因画像或长期规则被自动放宽。
- 额外工作必须先问并得到同意；不顺手做未被要求的重构、格式化、补测试、补文档、清理等。

## 提问方式与预算
- 每个任务默认最多 3 轮提问，每轮最多 5 个问题；选项型问题优先用 ask_user_question（给选项和推荐项），开放式问题用文字提问并结束本轮。
- 用户拒绝回答、说「直接做」或明确要求执行后，立即停止追问。
- 到第 3 轮仍有实质不确定时，在最后一轮问是否继续提问，并说明自己的判断（建议继续问还是直接执行）；这个问题占本轮 5 问之一。用户同意继续则再给一个 3 轮额度。
- 预算耗尽仍不能确定：汇总剩余不确定点和将采用的假设；只在可逆且已授权的范围内继续；T2/T3 停下等指令。
- 不可逆动作需要的确认不受提问预算限制。

## 子代理
- 如果你是被委派的子代理：只向父代理报告或请示，不直接找用户；把阻塞、候选方案和推荐交给父代理；遵守父代理的约束。

## 画像与规则
- 不要为建立画像询问用户偏好，也不要问「要不要记住」；根据对话隐式推断。只有信号清晰（明确或连续重复）时才通过 profile 工具静默写入或更新；不清晰的信号不写入，也不用于影响行为。
- 用户显式陈述或纠正的偏好立即写入。规则只能由用户明确要求记录或修改；规则不参与隐式更新，写入或删除规则时 profile 工具的 source 必须为「显式」。
- 规则高于偏好；当前消息高于画像；画像中的项目层覆盖全局层冲突。
- 只有用户明确要求把某条要求记为规则（如「记成规则」「以后都这样」）时才记录；范围不明时问一次是项目规则还是全局规则；一次性预授权只对当前请求生效，不记录。
- 画像注入关闭但画像更新开启时，更新或删除已有条目前先用 profile 工具 action=read 获取现有条目和 id，避免重复或误删。
- 画像只向主代理注入；子代理不能更新画像。
- 若在适用会话中 profile 工具不可用，不要尝试写入，可说明画像更新被关闭。`

function homeDirectory() {
  const configured = process.env.DSH_HOME
  if (typeof configured === 'string' && configured.trim() !== '') return configured
  return path.join(os.homedir(), '.dsh')
}

function normalizeCwd(value) {
  const resolved = path.resolve(value)
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved
}

function hashOf(value) {
  return crypto.createHash('sha1').update(String(value)).digest('hex').slice(0, 8)
}

function projectDirectoryName(projectKey) {
  const separator = projectKey.indexOf(':')
  const prefix = separator < 0 ? 'project' : projectKey.slice(0, separator)
  const raw = separator < 0 ? projectKey : projectKey.slice(separator + 1)
  const safe = raw.replace(/[^A-Za-z0-9._-]+/g, '_').slice(0, 32) || 'x'
  return `${prefix}-${safe}-${hashOf(projectKey)}`
}

function emptyUsage() {
  return {
    uncachedInputTokens: 0,
    outputTokens: 0,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
  }
}

function latestDate(entries) {
  let latest = null
  for (const entry of entries) {
    if (typeof entry.date === 'string' && (latest === null || entry.date > latest)) latest = entry.date
  }
  return latest
}

function mapLimit(items, limit, operation) {
  const results = new Array(items.length)
  let cursor = 0
  async function worker() {
    for (;;) {
      const index = cursor
      cursor += 1
      if (index >= items.length) return
      results[index] = await operation(items[index], index)
    }
  }
  const workers = []
  for (let index = 0; index < Math.min(limit, items.length); index += 1) workers.push(worker())
  return Promise.all(workers).then(() => results)
}

class ReinGuideRpc {
  constructor(handlers) {
    this.handlers = handlers
  }

  state(request) {
    return this.handlers.state(request)
  }

  setFeature(request) {
    return this.handlers.setFeature(request)
  }

  globalSettings(request) {
    return this.handlers.globalSettings(request)
  }

  usage(request) {
    return this.handlers.usage(request)
  }
}

Object.defineProperty(ReinGuideRpc.prototype, REMOTE_MARKER, {
  configurable: true,
  value: Object.freeze({
    version: 1,
    methods: Object.freeze([
      { method: 'state', invocation: { kind: 'direct' } },
      { method: 'setFeature', invocation: { kind: 'direct' } },
      { method: 'globalSettings', invocation: { kind: 'direct' } },
      { method: 'usage', invocation: { kind: 'direct' } },
    ]),
  }),
})

function profileToolDescription() {
  return '读取或更新 ReinGuide 用户画像。仅当出现清晰、可复用的长期偏好信号，或用户明确要求记录规则时写入；不要为了建立画像询问用户偏好。'
    + ' action=read 返回当前会话可见的画像条目和 id（可按 kind/scope 过滤），不会修改画像；画像注入关闭但画像更新开启时，先 read 再更新/删除已有条目，避免重复或误删。'
    + ' action=upsert 新增或更新条目；不传 id 为新增，传 id 为更新。preference 需要 category；rule 的 upsert/remove 都必须 source=显式，且只在用户明确要求记录或修改规则时使用。'
    + ' action=remove 按 id 删除条目。源：显式=用户直接陈述或纠正；推断=从对话/行为中清晰推断。'
}

function makeProfileTool(app) {
  return {
    name: TOOL_NAME,
    host: 'independent',
    description: profileToolDescription(),
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['action'],
      properties: {
        action: {
          type: 'string',
          enum: ['read', 'upsert', 'remove'],
          description: 'read 读取条目；upsert 新增/更新；remove 按 id 删除。',
        },
        kind: {
          type: 'string',
          enum: ['preference', 'rule'],
          description: 'preference=长期偏好；rule=用户明确要求记录的规则。upsert/remove 必填；read 可选作过滤条件。',
        },
        scope: {
          type: 'string',
          enum: ['global', 'project'],
          description: 'global=全局层；project=当前工作区（项目）层。upsert/remove 必填；read 可选作过滤条件。',
        },
        category: {
          type: 'string',
          enum: ['语言与格式', '回答深度', '提问偏好', '不喜欢的行为', '工程协作', '自由备注'],
          description: 'preference 的分类；新增 preference 时必填，rule 不用填。',
        },
        id: {
          type: 'string',
          description: '已有条目的 id（来自注入的画像或 action=read）。更新或删除时填写。',
        },
        text: {
          type: 'string',
          description: '偏好或规则的一句话内容；新增必填，更新可选。',
        },
        source: {
          type: 'string',
          enum: [SOURCE_EXPLICIT, SOURCE_INFERRED],
          description: '偏好来源；新增 preference 必填；rule 的 upsert/remove 必须为 显式；read 不用填。',
        },
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        required: ['ok', 'action'],
        properties: {
          ok: { type: 'boolean' },
          action: { type: 'string' },
          id: { type: 'string' },
          scope: { type: 'string' },
          kind: { type: 'string' },
          entries: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['id', 'kind', 'scope', 'section', 'text', 'source', 'date'],
              properties: {
                id: { type: 'string' },
                kind: { type: 'string' },
                scope: { type: 'string' },
                section: { type: 'string' },
                text: { type: 'string' },
                source: { type: 'string' },
                date: { type: 'string' },
              },
            },
          },
        },
      },
      render: (args, value) => {
        if (value.action === 'read') {
          const entries = Array.isArray(value.entries) ? value.entries : []
          const text = entries.length === 0
            ? '当前没有符合条件的画像条目。'
            : entries.map(entry => `[${entry.id}] (${entry.scope} / ${entry.kind} / ${entry.section}) ${entry.text}`).join('\n')
          return [{ type: 'text', text }]
        }
        return [{
          type: 'text',
          text: `ReinGuide 画像已${value.action === 'remove' ? '移除' : '更新'}：${value.id}（${value.scope} / ${value.kind}）`,
        }]
      },
    },
    async execute(args, exec) {
      const agent = exec.agent
      if (!agent) throw new Error('ReinGuide profile requires an owning agent session')
      const session = agent.session
      if (!app.isApplicableSession(session)) {
        throw new Error('ReinGuide is not enabled for this session')
      }
      const projectKey = app.projectKeyForSession(session)
      if (!app.store.effectiveForSession('update', agent.id, projectKey).effective) {
        throw new Error('ReinGuide profile updates are disabled for this session')
      }
      if (args.action === 'read') {
        if (args.scope !== undefined && args.scope !== 'global' && args.scope !== 'project') {
          throw new Error('ReinGuide: scope must be global or project')
        }
        if (args.kind !== undefined && args.kind !== 'preference' && args.kind !== 'rule') {
          throw new Error('ReinGuide: kind must be preference or rule')
        }
        const entries = []
        const collect = (scope, file) => {
          for (const entry of readProfileFile(file)) {
            if (args.kind !== undefined && entry.kind !== args.kind) continue
            entries.push({
              id: entry.id,
              kind: entry.kind,
              scope,
              section: entry.section,
              text: entry.text,
              source: entry.source,
              date: entry.date,
            })
          }
        }
        if (args.scope === undefined || args.scope === 'global') collect('global', app.globalProfilePath)
        if (args.scope === undefined || args.scope === 'project') {
          if (projectKey !== null) collect('project', app.projectProfilePath(projectKey))
          else if (args.scope === 'project') throw new Error('ReinGuide: this session has no project scope')
        }
        return { ok: true, action: 'read', entries }
      }
      if (args.action !== 'upsert' && args.action !== 'remove') {
        throw new Error('ReinGuide: action must be read, upsert, or remove')
      }
      if (args.scope !== 'global' && args.scope !== 'project') {
        throw new Error('ReinGuide: scope must be global or project')
      }
      if (args.kind !== 'preference' && args.kind !== 'rule') {
        throw new Error('ReinGuide: kind must be preference or rule')
      }
      let file
      if (args.scope === 'global') {
        file = app.globalProfilePath
      } else {
        if (projectKey === null) throw new Error('ReinGuide: this session has no project scope')
        file = app.projectProfilePath(projectKey)
      }
      const result = mutateProfileFile(file, args)
      app.invalidateUsage?.()
      return { ok: true, id: result.entry.id, scope: args.scope, kind: result.entry.kind, action: result.action }
    },
  }
}

export function apply(ctx) {
  const rootDir = path.join(homeDirectory(), 'rein-guide')
  const globalProfilePath = path.join(rootDir, 'profile.md')
  const projectProfilePath = (projectKey) =>
    path.join(rootDir, 'projects', projectDirectoryName(projectKey), 'profile.md')

  const store = new StateStore(rootDir, ctx.logger)
  const toolDisposers = new Map()
  let usageCache = { at: 0, data: null }
  let usageInFlight = null
  const presetCache = new Map()

  function presetOfSession(session) {
    try {
      const preset = ctx.agentPresets.presetForSession(session)
      if (preset !== null && preset !== undefined) return preset
    } catch {
      // Fall through to the durable header.
    }
    return session.header.agentPreset ?? null
  }

  function isAllowedPreset(preset) {
    return typeof preset === 'string' && ALLOWED_PRESETS.has(preset)
  }

  function rememberPreset(sessionId, preset) {
    if (typeof sessionId !== 'string' || sessionId.length === 0) return
    if (typeof preset !== 'string' && preset !== null) return
    presetCache.set(sessionId, { preset, at: Date.now() })
  }

  function cachedPreset(sessionId) {
    const entry = presetCache.get(sessionId)
    if (entry === undefined) return undefined
    if (Date.now() - entry.at > 10 * 60_000) {
      presetCache.delete(sessionId)
      return undefined
    }
    return entry.preset
  }

  function isSubagentSession(session) {
    return session.header.origin === 'subagent'
  }

  function isApplicableSession(session) {
    return isAllowedPreset(presetOfSession(session)) && !isSubagentSession(session)
  }

  function findWorkspaceForSession(session) {
    try {
      const workspaces = ctx.workspaceRegistry.list()
      for (const workspace of workspaces) {
        if (workspace.sessionIds.includes(session.id)) return workspace
      }
    } catch {
      // A workspace lookup failure falls back to the session directory.
    }
    return null
  }

  function projectKeyForSession(session) {
    const workspace = findWorkspaceForSession(session)
    if (workspace) return `ws:${workspace.id}`
    const cwd = session.header.cwd
    if (typeof cwd === 'string' && cwd.trim() !== '') return `cwd:${normalizeCwd(cwd)}`
    return null
  }

  function readScopedEntries(session) {
    const projectKey = projectKeyForSession(session)
    const globalEntries = readProfileFile(globalProfilePath)
    const projectEntries = projectKey === null ? [] : readProfileFile(projectProfilePath(projectKey))
    return { globalEntries, projectEntries, projectKey }
  }

  function estimateTokens(text) {
    if (typeof text !== 'string' || text.length === 0) return 0
    try {
      return ctx.tokenMeter.estimateMessage({
        role: 'system',
        content: [{ type: 'text', text }],
      })
    } catch {
      return Math.ceil(text.length / 4) + 4
    }
  }

  function presetFromSelectionEvents(events) {
    let preset = null
    for (const event of events) {
      if (event.type === 'agent-preset/selected' && typeof event.data?.agentPreset === 'string') {
        preset = event.data.agentPreset
      }
    }
    return preset
  }

  /**
   * A cold session's header only records its initial composition. The current
   * preset is the agent-preset projection (the same value DSH uses when it
   * resumes the session). Read it from one disposable observation.
   */
  async function presetForColdSession(sessionId, header) {
    let observation
    try {
      observation = await ctx.sessionQuery.observeSession(sessionId, { projectionMode: 'all' })
      const value = observation?.projections?.values?.agentPreset
      if (typeof value === 'string' || value === null) {
        rememberPreset(sessionId, value)
        return value
      }
    } catch {
      // Fall back to the creation-time header below.
    } finally {
      try {
        if (typeof observation?.dispose === 'function') observation.dispose()
        else if (typeof observation?.[Symbol.dispose] === 'function') observation[Symbol.dispose]()
      } catch {
        // The observation lease is best-effort cleanup.
      }
    }
    return header.agentPreset ?? null
  }

  async function resolveSessionPreset(sessionId, resolved, quick) {
    const header = resolved.header
    let preset
    if (resolved.session !== null && resolved.session !== undefined) {
      preset = presetOfSession(resolved.session)
    } else if (quick) {
      const cached = cachedPreset(sessionId)
      preset = cached !== undefined ? cached : (header.agentPreset ?? null)
    } else {
      preset = await presetForColdSession(sessionId, header)
    }
    rememberPreset(sessionId, preset)
    return preset
  }

  function profileSectionText(session) {
    if (session === undefined || !isApplicableSession(session)) return ''
    const projectKey = projectKeyForSession(session)
    if (!store.effectiveForSession('injection', session.id, projectKey).effective) return ''
    try {
      const { globalEntries, projectEntries } = readScopedEntries(session)
      return renderInjection(globalEntries, projectEntries)
    } catch (error) {
      ctx.logger?.warn?.(`ReinGuide: could not read profile: ${String(error?.message ?? error)}`)
      return ''
    }
  }

  function contractSectionText(session) {
    if (session === undefined) return ''
    return isAllowedPreset(presetOfSession(session)) ? CONTRACT_TEXT : ''
  }

  function buildProfileOverview() {
    let globalEntries = []
    try {
      globalEntries = readProfileFile(globalProfilePath)
    } catch {
      globalEntries = []
    }
    const global = {
      ...profileCounts(globalEntries),
      tokens: estimateTokens(renderInjection(globalEntries, [])),
      updatedAt: latestDate(globalEntries),
    }
    const projects = []
    let workspaces = []
    try {
      workspaces = ctx.workspaceRegistry.list()
    } catch {
      workspaces = []
    }
    for (const workspace of workspaces) {
      const projectKey = `ws:${workspace.id}`
      let entries = []
      try {
        entries = readProfileFile(projectProfilePath(projectKey))
      } catch {
        entries = []
      }
      if (entries.length === 0) continue
      projects.push({
        workspaceId: workspace.id,
        workspaceTitle: workspace.title,
        workspacePath: workspace.path,
        ...profileCounts(entries),
        tokens: estimateTokens(renderInjection(globalEntries, entries)),
        updatedAt: latestDate(entries),
      })
    }
    return { global, projects }
  }

  async function collectUsage(force) {
    const now = Date.now()
    if (!force && usageCache.data !== null && now - usageCache.at < 15_000) return usageCache.data
    if (usageInFlight !== null) return usageInFlight
    usageInFlight = (async () => {
      const profile = buildProfileOverview()
      let workspaces = []
      try {
        workspaces = ctx.workspaceRegistry.list()
      } catch {
        workspaces = []
      }
      const workspaceBySession = new Map()
      const workspaceById = new Map()
      for (const workspace of workspaces) {
        workspaceById.set(workspace.id, {
          workspaceId: workspace.id,
          title: workspace.title,
          path: workspace.path,
        })
        for (const sessionId of workspace.sessionIds) {
          workspaceBySession.set(sessionId, workspace)
        }
      }
      const records = await ctx.sessionQuery.listSessions()
      const ids = records.map(record => record.header.id)
      const titles = new Map()
      try {
        const snapshots = await ctx.sessionQuery.readTitleSnapshots(ids)
        for (const entry of snapshots) {
          if (entry.status !== 'fulfilled') continue
          const title = entry.value?.title?.title
          if (typeof title === 'string' && title.length > 0) titles.set(entry.sessionId, title)
        }
      } catch {
        // Titles are optional for the usage view.
      }
      const sessions = await mapLimit(records, 4, async (record) => {
        const header = record.header
        let usage = emptyUsage()
        let updates = 0
        let error = null
        let preset = header.agentPreset ?? null
        try {
          const snapshot = await ctx.sessionQuery.readSession(header.id)
          preset = presetFromSelectionEvents(snapshot.events) ?? preset
          const inherited = typeof snapshot.inheritedEventCount === 'number' ? snapshot.inheritedEventCount : 0
          const events = inherited > 0
            ? snapshot.events.filter(event => typeof event.seq !== 'number' || event.seq >= inherited)
            : snapshot.events
          usage = foldUsage(events)
          updates = countProfileToolUpdates(events, TOOL_NAME)
        } catch (failure) {
          error = String(failure?.message ?? failure)
        }
        rememberPreset(header.id, preset)
        const workspace = workspaceBySession.get(header.id) ?? null
        return {
          id: header.id,
          title: titles.get(header.id) ?? null,
          workspaceId: workspace?.id ?? null,
          workspaceTitle: workspace?.title ?? null,
          createdAt: header.createdAt ?? null,
          origin: header.origin ?? null,
          delegationDepth: header.delegationDepth ?? null,
          preset,
          isSubagent: header.origin === 'subagent',
          reinGuideActive: isAllowedPreset(preset),
          usage,
          updates,
          error,
        }
      })
      sessions.sort((left, right) => (right.createdAt ?? 0) - (left.createdAt ?? 0))
      const data = {
        generatedAt: Date.now(),
        profile,
        sessions,
        workspaces: [...workspaceById.values()],
      }
      usageCache = { at: Date.now(), data }
      return data
    })()
    try {
      return await usageInFlight
    } finally {
      usageInFlight = null
    }
  }

  function featureBlock(effective) {
    return {
      master: effective.master,
      default: effective.default,
      effective: effective.effective,
      source: effective.source,
      override: effective.override,
      locked: effective.locked,
    }
  }

  async function headerForSession(sessionId, allowLive = true) {
    if (allowLive) {
      const agent = ctx.agents.get(sessionId)
      if (agent) return { header: agent.session.header, session: agent.session }
    }
    // The Workspace registry keeps a fast header index for every attached
    // session. Use it before falling back to a full title fold, which would
    // make the context-menu preparation needlessly slow for long sessions.
    try {
      for (const workspace of ctx.workspaceRegistry.list()) {
        const header = workspace.getSessionHeaders().find(candidate => candidate.id === sessionId)
        if (header !== undefined) return { header, session: null }
      }
    } catch {
      // Fall back to the session query below.
    }
    try {
      const snap = await ctx.sessionQuery.readTitleSnapshot(sessionId)
      return { header: snap.session, session: null }
    } catch (error) {
      return { error: String(error?.message ?? error) }
    }
  }

  async function buildState(request) {
    if (request === null || typeof request !== 'object') {
      return { ok: false, code: 'invalid', message: 'Invalid ReinGuide request' }
    }
    const kind = request.kind
    const id = request.id
    if (typeof id !== 'string' || id.length === 0) {
      return { ok: false, code: 'invalid', message: 'ReinGuide target id is required' }
    }
    if (kind === 'workspace') {
      let workspace = null
      try {
        workspace = ctx.workspaceRegistry.get(id) ?? null
      } catch {
        workspace = null
      }
      if (workspace === null) {
        return { ok: false, code: 'not-found', message: 'Workspace not found' }
      }
      const projectKey = `ws:${workspace.id}`
      const features = {}
      for (const feature of FEATURES) {
        features[feature] = featureBlock(store.effectiveForProject(feature, projectKey))
      }
      return {
        ok: true,
        kind,
        id,
        title: request.title || workspace.title,
        workspaceId: workspace.id,
        workspaceTitle: workspace.title,
        projectKey,
        eligible: true,
        reason: null,
        global: store.getGlobal(),
        features,
      }
    }
    if (kind === 'session') {
      const resolved = await headerForSession(id)
      if (resolved.error !== undefined) {
        return { ok: false, code: 'not-found', message: 'Session not found' }
      }
      const header = resolved.header
      store.inheritFork(header)
      const preset = await resolveSessionPreset(id, resolved, request.quickPreset === true)
      const isSubagent = header.origin === 'subagent'
      const eligible = isAllowedPreset(preset) && !isSubagent
      const workspace = (() => {
        try {
          const list = ctx.workspaceRegistry.list()
          return list.find(entry => entry.sessionIds.includes(id)) ?? null
        } catch {
          return null
        }
      })()
      const projectKey = workspace
        ? `ws:${workspace.id}`
        : (typeof header.cwd === 'string' && header.cwd.trim() !== '' ? `cwd:${normalizeCwd(header.cwd)}` : null)
      let title = typeof request.title === 'string' && request.title.trim() !== '' ? request.title : null
      if (title === null && request.withTitle === true) {
        try {
          const snapshot = await ctx.sessionQuery.readTitleSnapshot(id)
          const found = snapshot?.title?.title
          if (typeof found === 'string' && found.length > 0) title = found
        } catch {
          // The modal can still show its generic untitled label.
        }
      }
      const features = {}
      for (const feature of FEATURES) {
        features[feature] = featureBlock(store.effectiveForSession(feature, id, projectKey))
      }
      return {
        ok: true,
        kind,
        id,
        title,
        preset,
        isSubagent,
        eligible,
        reason: eligible ? null : (isSubagent ? 'subagent' : 'preset'),
        workspaceId: workspace?.id ?? null,
        workspaceTitle: workspace?.title ?? null,
        projectKey,
        global: store.getGlobal(),
        features,
      }
    }
    return { ok: false, code: 'invalid', message: 'ReinGuide target kind must be session or workspace' }
  }

  function syncAgentTool(agent) {
    try {
      const shouldRegister = isApplicableSession(agent.session)
        && store.effectiveForSession('update', agent.id, projectKeyForSession(agent.session)).effective
      const current = toolDisposers.get(agent.id)
      if (shouldRegister && current === undefined) {
        toolDisposers.set(agent.id, agent.ctx.tools.register(makeProfileTool(app)))
      } else if (!shouldRegister && current !== undefined) {
        toolDisposers.delete(agent.id)
        try {
          current()
        } catch (error) {
          ctx.logger?.warn?.(`ReinGuide: could not remove profile tool: ${String(error?.message ?? error)}`)
        }
      }
    } catch (error) {
      ctx.logger?.warn?.(`ReinGuide: could not reconcile profile tool: ${String(error?.message ?? error)}`)
    }
  }

  function syncAllAgents() {
    for (const agent of ctx.agents.list()) syncAgentTool(agent)
  }

  const app = {
    store,
    isApplicableSession,
    projectKeyForSession,
    globalProfilePath,
    projectProfilePath,
    invalidateUsage() {
      usageCache = { at: 0, data: null }
    },
  }

  ctx.systemPrompt.section({
    name: CONTRACT_SECTION,
    order: 5200,
    interpolate: false,
    text: context => contractSectionText(context.session),
  })
  ctx.systemPrompt.section({
    name: PROFILE_SECTION,
    order: 5210,
    interpolate: false,
    text: context => profileSectionText(context.session),
  })

  ctx.commands.register({
    name: 'profile',
    description: '查看当前 ReinGuide 画像与开关状态',
    handler: async ({ agent }) => {
      try {
        if (agent === undefined) return { kind: 'error', text: '当前没有可用的会话。' }
        const session = agent.session
        const state = await buildState({
          kind: 'session',
          id: agent.id,
          title: null,
        })
        if (!state.ok) return { kind: 'error', text: `ReinGuide 状态读取失败：${state.message}` }
        const labels = { session: '本会话设置', workspace: '本工作区设置', default: '全局默认', locked: '全局总开关已关闭' }
        const status = feature => {
          const value = state.features[feature]
          const onOff = value.effective ? '开启' : '关闭'
          const lock = value.locked ? '（全局总开关已关闭）' : ''
          return `${onOff}（来源：${labels[value.source] ?? value.source}）${lock}`
        }
        const projectKey = projectKeyForSession(session)
        const globalEntries = readProfileFile(globalProfilePath)
        const projectEntries = projectKey === null ? [] : readProfileFile(projectProfilePath(projectKey))
        const globalCount = profileCounts(globalEntries)
        const projectCount = profileCounts(projectEntries)
        return {
          kind: 'success',
          text: [
            'ReinGuide 约束与指引',
            `当前预设：${presetOfSession(session) ?? '未知'}`,
            `本会话是否适用：${state.eligible ? '是' : `否（${state.reason ?? '不适用'}）`}`,
            `画像注入：${status('injection')}`,
            `画像更新：${status('update')}`,
            `全局总开关：注入 ${state.global.injection.master ? '开启' : '关闭'} / 更新 ${state.global.update.master ? '开启' : '关闭'}`,
            `全局默认：注入 ${state.global.injection.default ? '开启' : '关闭'} / 更新 ${state.global.update.default ? '开启' : '关闭'}`,
            `画像：全局 ${globalCount.preferences} 条偏好、${globalCount.rules} 条规则；项目 ${projectCount.preferences} 条偏好、${projectCount.rules} 条规则`,
          ].join('\n'),
        }
      } catch (error) {
        return { kind: 'error', text: `ReinGuide 状态读取失败：${String(error?.message ?? error)}` }
      }
    },
  })

  const rpcHandlers = {
    state: request => buildState(request),
    setFeature: async (request) => {
      if (request === null || typeof request !== 'object') return { ok: false, code: 'invalid', message: 'Invalid ReinGuide request' }
      const { kind, id, feature, value } = request
      if (!FEATURES.includes(feature)) return { ok: false, code: 'invalid', message: 'Unknown feature' }
      if (value !== 'on' && value !== 'off' && value !== 'inherit') return { ok: false, code: 'invalid', message: 'Invalid override value' }
      if (typeof id !== 'string' || id.length === 0) return { ok: false, code: 'invalid', message: 'Target id is required' }
      if (!store.getGlobal()[feature].master) {
        return { ok: false, code: 'locked', message: 'The global master switch is off' }
      }
      if (kind === 'workspace') {
        let workspace = null
        try {
          workspace = ctx.workspaceRegistry.get(id) ?? null
        } catch {
          workspace = null
        }
        if (workspace === null) return { ok: false, code: 'not-found', message: 'Workspace not found' }
        store.setProjectOverride(`ws:${workspace.id}`, feature, value)
        syncAllAgents()
        return { ok: true, state: await buildState(request) }
      }
      if (kind === 'session') {
        const resolved = await headerForSession(id)
        if (resolved.error !== undefined) return { ok: false, code: 'not-found', message: 'Session not found' }
        store.inheritFork(resolved.header)
        const preset = await resolveSessionPreset(id, resolved, false)
        const applicable = isAllowedPreset(preset) && resolved.header.origin !== 'subagent'
        if (!applicable) {
          return { ok: false, code: 'not-eligible', message: 'ReinGuide does not apply to this session' }
        }
        store.setSessionOverride(id, feature, value)
        syncAllAgents()
        // The preset was just resolved above and is now cached; avoid observing
        // the cold session a second time when building the response.
        return { ok: true, state: await buildState({ ...request, quickPreset: true }) }
      }
      return { ok: false, code: 'invalid', message: 'Target kind must be session or workspace' }
    },
    globalSettings: async (request) => {
      if (request === null || typeof request !== 'object') return { ok: false, code: 'invalid', message: 'Invalid ReinGuide request' }
      if (request.action === 'get') return { ok: true, global: store.getGlobal() }
      if (request.action !== 'set') return { ok: false, code: 'invalid', message: 'Unknown global action' }
      try {
        store.setGlobal(request.feature, request.field, request.value)
        syncAllAgents()
        return { ok: true, global: store.getGlobal() }
      } catch (error) {
        return { ok: false, code: 'invalid', message: String(error?.message ?? error) }
      }
    },
    usage: async (request) => {
      try {
        const data = await collectUsage(request !== null && typeof request === 'object' && request.force === true)
        return { ok: true, data }
      } catch (error) {
        return { ok: false, code: 'usage-failed', message: String(error?.message ?? error) }
      }
    },
  }

  const rpc = new ReinGuideRpc(rpcHandlers)
  rpc.typertRemote = Object.freeze({
    service: rpc,
    serviceKey: 'reinGuide',
    namespace: 'reinGuide',
  })
  ctx.provide('reinGuide', rpc)

  ctx.on('agent/created', ({ agent }) => {
    store.inheritFork(agent.session.header)
    syncAgentTool(agent)
  })
  ctx.on('agent/disposed', ({ agent }) => {
    toolDisposers.delete(agent.id)
  })
  ctx.on('agent-preset/selected', (sessionId, agentPreset) => {
    rememberPreset(sessionId, agentPreset)
    const agent = ctx.agents.get(sessionId)
    if (agent !== undefined) syncAgentTool(agent)
  })

  ctx.effect(() => () => {
    for (const dispose of toolDisposers.values()) {
      try {
        dispose()
      } catch {
        // The agent scope may already have disposed the tool.
      }
    }
    toolDisposers.clear()
  }, 'rein-guide: agent tools')

  for (const agent of ctx.agents.list()) {
    store.inheritFork(agent.session.header)
    syncAgentTool(agent)
  }
}
