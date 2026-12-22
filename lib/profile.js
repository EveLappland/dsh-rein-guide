import crypto from 'node:crypto'
import { readTextFile, writeTextFile } from './fsutil.js'

export const PREFERENCE_SECTIONS = [
  '语言与格式',
  '回答深度',
  '提问偏好',
  '不喜欢的行为',
  '工程协作',
  '自由备注',
]
export const RULES_SECTION = '规则'
export const SOURCE_EXPLICIT = '显式'
export const SOURCE_INFERRED = '推断'

const ENTRY_PATTERN = /^- \[([pr]-[0-9a-f]{6,})\]\s+\[(显式|推断)\]\s+\[(\d{4}-\d{2}-\d{2})\]\s+(.*)$/
const BULLET_PATTERN = /^-\s+(.*)$/

export function localDate() {
  const now = new Date()
  const pad = value => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

function newId(kind, used) {
  const prefix = kind === 'rule' ? 'r' : 'p'
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const id = `${prefix}-${crypto.randomBytes(4).toString('hex')}`
    if (!used.has(id)) return id
  }
  throw new Error('ReinGuide: unable to allocate a unique profile entry id')
}

/**
 * A hand-written bullet has no metadata yet. Derive a repeatable id from its
 * kind, section, text, and occurrence so the id rendered into the prompt can
 * still be used by a later profile mutation before the file is rewritten.
 */
function contentId(kind, section, text, used, occurrence) {
  const prefix = kind === 'rule' ? 'r' : 'p'
  let salt = occurrence
  for (;;) {
    const digest = crypto.createHash('sha1')
      .update(`${kind}\0${section}\0${text}\0${salt}`)
      .digest('hex')
      .slice(0, 8)
    const id = `${prefix}-${digest}`
    if (!used.has(id)) return id
    salt += 1
  }
}

function preferenceSection(section) {
  return PREFERENCE_SECTIONS.includes(section) ? section : '自由备注'
}

export function normalizeStatement(value) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim()
  if (text.length === 0) throw new Error('ReinGuide: profile entry text must not be empty')
  if (text.length > 4000) throw new Error('ReinGuide: profile entry text is too long')
  return text
}

/**
 * Read the small, line-oriented profile format. Hand-added bullets without the
 * metadata prefix are treated as explicit entries; the parser never rewrites
 * the file, so a read cannot surprise the user.
 */
export function readProfileFile(file) {
  const text = readTextFile(file)
  if (text === null) return []
  const entries = []
  const used = new Set()
  const handWrittenOccurrences = new Map()
  let section = null
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (line.startsWith('## ')) {
      section = line.slice(3).trim()
      continue
    }
    if (line.startsWith('#')) {
      section = null
      continue
    }
    if (section === null || !line.startsWith('-')) continue
    const rules = section === RULES_SECTION
    const kind = rules ? 'rule' : 'preference'
    let match = ENTRY_PATTERN.exec(line)
    if (match !== null) {
      const [, rawId, source, date, statement] = match
      if (statement.trim().length === 0) continue
      const id = used.has(rawId) ? newId(kind, used) : rawId
      used.add(id)
      entries.push({
        id,
        kind,
        section: rules ? RULES_SECTION : preferenceSection(section),
        text: statement.trim(),
        source: rules ? SOURCE_EXPLICIT : (source === SOURCE_INFERRED ? SOURCE_INFERRED : SOURCE_EXPLICIT),
        date,
      })
      continue
    }
    match = BULLET_PATTERN.exec(line)
    if (match === null) continue
    const statement = match[1].trim()
    if (statement.length === 0) continue
    const entrySection = rules ? RULES_SECTION : preferenceSection(section)
    const key = `${kind}\0${entrySection}\0${statement}`
    const occurrence = handWrittenOccurrences.get(key) ?? 0
    handWrittenOccurrences.set(key, occurrence + 1)
    const id = contentId(kind, entrySection, statement, used, occurrence)
    used.add(id)
    entries.push({
      id,
      kind,
      section: entrySection,
      text: statement,
      source: SOURCE_EXPLICIT,
      date: localDate(),
    })
  }
  return entries
}

function renderProfileFile(entries) {
  const grouped = new Map()
  for (const section of PREFERENCE_SECTIONS) grouped.set(section, [])
  grouped.set(RULES_SECTION, [])
  for (const entry of entries) {
    const section = entry.kind === 'rule' ? RULES_SECTION : preferenceSection(entry.section)
    grouped.get(section).push(entry)
  }
  const lines = [
    '# ReinGuide 用户偏好',
    '',
    '<!-- 可以直接编辑条目文字和增删条目；保留 [id] [来源] [日期] 前缀，插件才能可靠地更新它。 -->',
    '',
  ]
  for (const [section, sectionEntries] of grouped) {
    if (sectionEntries.length === 0) continue
    lines.push(`## ${section}`)
    for (const entry of sectionEntries) {
      lines.push(`- [${entry.id}] [${entry.source}] [${entry.date}] ${entry.text}`)
    }
    lines.push('')
  }
  return `${lines.join('\n').trimEnd()}\n`
}

export function writeProfileFile(file, entries) {
  writeTextFile(file, renderProfileFile(entries))
}

export function profileCounts(entries) {
  let preferences = 0
  let rules = 0
  for (const entry of entries) {
    if (entry.kind === 'rule') rules += 1
    else preferences += 1
  }
  return { preferences, rules }
}

function renderScope(scopeLabel, entries) {
  const preferences = entries.filter(entry => entry.kind === 'preference')
  const rules = entries.filter(entry => entry.kind === 'rule')
  if (preferences.length === 0 && rules.length === 0) return ''
  const lines = [`## ${scopeLabel}`]
  if (preferences.length > 0) {
    lines.push('### 偏好')
    for (const entry of preferences) lines.push(`- [${entry.id}] ${entry.text}`)
  }
  if (rules.length > 0) {
    lines.push('### 规则')
    for (const entry of rules) lines.push(`- [${entry.id}] ${entry.text}`)
  }
  lines.push('')
  return lines.join('\n')
}

/**
 * Render only the effective profile content. Source and date remain in the
 * file for the user; the model sees text plus stable ids for profile calls.
 */
export function renderInjection(globalEntries, projectEntries) {
  const globalText = renderScope('全局', globalEntries)
  const projectText = renderScope('项目', projectEntries)
  const body = `${globalText}${projectText}`.trimEnd()
  if (body.length === 0) return ''
  return [
    '# ReinGuide 用户画像',
    '以下是用户的长期偏好与规则。当前消息优先；规则优先于偏好；冲突时项目层覆盖全局层。',
    '',
    body,
    '',
  ].join('\n')
}

function validateCategory(category) {
  if (!PREFERENCE_SECTIONS.includes(category)) {
    throw new Error(`ReinGuide: unknown preference category ${JSON.stringify(category)}`)
  }
  return category
}

function validateSource(source) {
  if (source !== SOURCE_EXPLICIT && source !== SOURCE_INFERRED) {
    throw new Error('ReinGuide: source must be 显式 or 推断')
  }
  return source
}

/**
 * Apply one profile mutation and write the file. The caller has already
 * resolved the scope to a file.
 */
export function mutateProfileFile(file, request) {
  if (request === null || typeof request !== 'object') throw new Error('ReinGuide: invalid profile request')
  const { action, kind } = request
  if (action !== 'upsert' && action !== 'remove') throw new Error('ReinGuide: action must be upsert or remove')
  if (kind !== 'preference' && kind !== 'rule') throw new Error('ReinGuide: kind must be preference or rule')
  const entries = readProfileFile(file)

  if (action === 'remove') {
    const id = typeof request.id === 'string' ? request.id.trim() : ''
    if (id.length === 0) throw new Error('ReinGuide: remove requires id')
    if (kind === 'rule') {
      if (request.source === undefined) throw new Error('ReinGuide: removing a rule requires source 显式')
      if (validateSource(request.source) !== SOURCE_EXPLICIT) {
        throw new Error('ReinGuide: rules can only use source 显式')
      }
    }
    const index = entries.findIndex(entry => entry.id === id)
    if (index < 0) throw new Error(`ReinGuide: profile entry ${JSON.stringify(id)} was not found`)
    if (entries[index].kind !== kind) throw new Error('ReinGuide: profile entry kind does not match')
    const [removed] = entries.splice(index, 1)
    writeProfileFile(file, entries)
    return { entry: removed, action }
  }

  const source = request.source === undefined ? undefined : validateSource(request.source)
  if (kind === 'rule' && source !== SOURCE_EXPLICIT) {
    throw new Error('ReinGuide: rule updates and additions require source 显式')
  }
  const id = typeof request.id === 'string' && request.id.trim().length > 0 ? request.id.trim() : null
  const text = request.text === undefined ? undefined : normalizeStatement(request.text)
  const category = request.category === undefined ? undefined : validateCategory(request.category)

  if (id !== null) {
    const entry = entries.find(candidate => candidate.id === id)
    if (entry === undefined) throw new Error(`ReinGuide: profile entry ${JSON.stringify(id)} was not found`)
    if (entry.kind !== kind) throw new Error('ReinGuide: profile entry kind does not match')
    if (text === undefined && category === undefined && source === undefined) {
      throw new Error('ReinGuide: update requires text, category, or source')
    }
    if (text !== undefined) entry.text = text
    if (source !== undefined) entry.source = source
    if (entry.kind === 'preference' && category !== undefined) entry.section = category
    if (entry.kind === 'rule') entry.source = SOURCE_EXPLICIT
    entry.date = localDate()
    writeProfileFile(file, entries)
    return { entry, action }
  }

  if (text === undefined) throw new Error('ReinGuide: adding a profile entry requires text')
  if (source === undefined) throw new Error('ReinGuide: adding a profile entry requires source')
  if (kind === 'preference' && category === undefined) {
    throw new Error('ReinGuide: adding a preference requires category')
  }
  const used = new Set(entries.map(entry => entry.id))
  const entry = {
    id: newId(kind, used),
    kind,
    section: kind === 'rule' ? RULES_SECTION : category,
    text,
    source: kind === 'rule' ? SOURCE_EXPLICIT : source,
    date: localDate(),
  }
  entries.push(entry)
  writeProfileFile(file, entries)
  return { entry, action }
}
