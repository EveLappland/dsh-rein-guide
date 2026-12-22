import path from 'node:path'
import { readTextFile, writeTextFile } from './fsutil.js'

export const FEATURES = ['injection', 'update']
const CHOICES = new Set(['on', 'off'])

function defaultFeature() {
  return { master: true, default: true }
}

function defaultState() {
  return {
    version: 1,
    global: {
      injection: defaultFeature(),
      update: defaultFeature(),
    },
    projects: {},
    sessions: {},
  }
}

function normalizeOverride(value) {
  const result = {}
  if (value === null || typeof value !== 'object') return result
  for (const feature of FEATURES) {
    if (CHOICES.has(value[feature])) result[feature] = value[feature]
  }
  return result
}

function normalizeState(raw) {
  const state = defaultState()
  if (raw === null || typeof raw !== 'object') return state
  for (const feature of FEATURES) {
    const source = raw.global && raw.global[feature]
    if (source && typeof source.master === 'boolean') state.global[feature].master = source.master
    if (source && typeof source.default === 'boolean') state.global[feature].default = source.default
  }
  if (raw.projects && typeof raw.projects === 'object') {
    for (const key of Object.keys(raw.projects)) {
      if (typeof key !== 'string' || key.length === 0) continue
      const value = normalizeOverride(raw.projects[key])
      if (Object.keys(value).length > 0) state.projects[key] = value
    }
  }
  if (raw.sessions && typeof raw.sessions === 'object') {
    for (const key of Object.keys(raw.sessions)) {
      if (typeof key !== 'string' || key.length === 0) continue
      const value = normalizeOverride(raw.sessions[key])
      if (Object.keys(value).length > 0) state.sessions[key] = value
    }
  }
  return state
}

function cloneGlobal(global) {
  return {
    injection: { ...global.injection },
    update: { ...global.update },
  }
}

/**
 * Small durable store for the two feature switches. Profile content lives in
 * separate human-readable files; this store only owns user settings.
 */
export class StateStore {
  constructor(rootDir, logger) {
    this.file = path.join(rootDir, 'state.json')
    this.logger = logger
    this.state = defaultState()
    this.load()
  }

  load() {
    try {
      const text = readTextFile(this.file)
      if (text === null) {
        this.state = defaultState()
        return
      }
      this.state = normalizeState(JSON.parse(text))
    } catch (error) {
      this.logger?.warn?.(`ReinGuide: could not read state.json; using defaults: ${String(error?.message ?? error)}`)
      this.state = defaultState()
    }
  }

  save() {
    writeTextFile(this.file, `${JSON.stringify(this.state, null, 2)}\n`)
  }

  getGlobal() {
    return cloneGlobal(this.state.global)
  }

  setGlobal(feature, field, value) {
    if (!FEATURES.includes(feature)) throw new Error('ReinGuide: unknown feature')
    if (field !== 'master' && field !== 'default') throw new Error('ReinGuide: unknown global field')
    if (typeof value !== 'boolean') throw new Error('ReinGuide: global setting must be boolean')
    this.state.global[feature][field] = value
    this.save()
  }

  getProjectOverride(projectKey, feature) {
    return this.state.projects[projectKey]?.[feature] ?? 'inherit'
  }

  setProjectOverride(projectKey, feature, value) {
    if (!FEATURES.includes(feature)) throw new Error('ReinGuide: unknown feature')
    if (value !== 'inherit' && !CHOICES.has(value)) throw new Error('ReinGuide: override must be on, off, or inherit')
    if (value === 'inherit') {
      const current = this.state.projects[projectKey]
      if (current === undefined) return
      delete current[feature]
      if (Object.keys(current).length === 0) delete this.state.projects[projectKey]
    } else {
      this.state.projects[projectKey] = { ...(this.state.projects[projectKey] ?? {}), [feature]: value }
    }
    this.save()
  }

  getSessionOverride(sessionId, feature) {
    return this.state.sessions[sessionId]?.[feature] ?? 'inherit'
  }

  setSessionOverride(sessionId, feature, value) {
    if (!FEATURES.includes(feature)) throw new Error('ReinGuide: unknown feature')
    if (value !== 'inherit' && !CHOICES.has(value)) throw new Error('ReinGuide: override must be on, off, or inherit')
    if (value === 'inherit') {
      const current = this.state.sessions[sessionId]
      if (current === undefined) return
      delete current[feature]
      if (Object.keys(current).length === 0) delete this.state.sessions[sessionId]
    } else {
      this.state.sessions[sessionId] = { ...(this.state.sessions[sessionId] ?? {}), [feature]: value }
    }
    this.save()
  }

  effectiveForSession(feature, sessionId, projectKey) {
    const global = this.state.global[feature]
    const sessionOverride = this.getSessionOverride(sessionId, feature)
    const projectOverride = projectKey === null || projectKey === undefined
      ? 'inherit'
      : this.getProjectOverride(projectKey, feature)
    let effective
    let source
    if (!global.master) {
      effective = false
      source = 'locked'
    } else if (sessionOverride !== 'inherit') {
      effective = sessionOverride === 'on'
      source = 'session'
    } else if (projectOverride !== 'inherit') {
      effective = projectOverride === 'on'
      source = 'workspace'
    } else {
      effective = global.default
      source = 'default'
    }
    return {
      master: global.master,
      default: global.default,
      effective,
      source,
      override: sessionOverride,
      locked: !global.master,
    }
  }

  effectiveForProject(feature, projectKey) {
    const global = this.state.global[feature]
    const projectOverride = this.getProjectOverride(projectKey, feature)
    let effective
    let source
    if (!global.master) {
      effective = false
      source = 'locked'
    } else if (projectOverride !== 'inherit') {
      effective = projectOverride === 'on'
      source = 'workspace'
    } else {
      effective = global.default
      source = 'default'
    }
    return {
      master: global.master,
      default: global.default,
      effective,
      source,
      override: projectOverride,
      locked: !global.master,
    }
  }

  /**
   * Copy explicit session overrides once for a fork child that names its
   * parent (side conversations, rewind children, and historical forks).
   * Current ordinary DSH forks omit parentSession, so they cannot be linked.
   */
  inheritFork(header) {
    if (header === null || typeof header !== 'object') return false
    const id = header.id
    const parentId = header.parentSession
    if (typeof id !== 'string' || typeof parentId !== 'string') return false
    if (header.origin === 'subagent') return false
    if (Object.hasOwn(this.state.sessions, id)) return false
    const parent = this.state.sessions[parentId]
    if (parent === undefined) return false
    const copy = {}
    for (const feature of FEATURES) {
      if (CHOICES.has(parent[feature])) copy[feature] = parent[feature]
    }
    if (Object.keys(copy).length === 0) return false
    this.state.sessions[id] = copy
    this.save()
    return true
  }
}
