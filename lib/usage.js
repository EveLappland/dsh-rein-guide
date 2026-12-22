function numberOrZero(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

function bucketsFrom(usage) {
  return {
    uncachedInputTokens: numberOrZero(usage.inputTokens),
    outputTokens: numberOrZero(usage.outputTokens),
    cacheReadTokens: numberOrZero(usage.cacheReadTokens),
    cacheWriteTokens: numberOrZero(usage.cacheWriteTokens),
  }
}

function sameBuckets(left, right) {
  return left.uncachedInputTokens === right.uncachedInputTokens
    && left.outputTokens === right.outputTokens
    && left.cacheReadTokens === right.cacheReadTokens
    && left.cacheWriteTokens === right.cacheWriteTokens
}

function addReplacing(totals, previous, next) {
  return {
    uncachedInputTokens: totals.uncachedInputTokens - (previous?.uncachedInputTokens ?? 0) + next.uncachedInputTokens,
    outputTokens: totals.outputTokens - (previous?.outputTokens ?? 0) + next.outputTokens,
    cacheReadTokens: totals.cacheReadTokens - (previous?.cacheReadTokens ?? 0) + next.cacheReadTokens,
    cacheWriteTokens: totals.cacheWriteTokens - (previous?.cacheWriteTokens ?? 0) + next.cacheWriteTokens,
  }
}

function streamUsage(stream) {
  if (!Array.isArray(stream)) return undefined
  for (let index = stream.length - 1; index >= 0; index -= 1) {
    const record = stream[index]
    if (record?.type === 'chunk' && record.chunk?.type === 'usage') return record.chunk.usage
  }
  return undefined
}

function eventUsage(event) {
  if (event.type === 'assistant/message' && event.data?.usage !== undefined) return event.data.usage
  if (event.type !== 'assistant/message' && event.type !== 'assistant/attempt') return undefined
  return streamUsage(event.data?.stream)
}

/**
 * Mirrors DSH's tokenUsage projection: a successful attempt is replaced by the
 * settled assistant message for the same step, while llm/retry-started closes
 * the replacement slot so a retry becomes another billed attempt. The caller
 * supplies only the session's own events (never its inherited fork prefix).
 */
export function foldUsage(events) {
  let totals = {
    uncachedInputTokens: 0,
    outputTokens: 0,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
  }
  let last = null
  for (const event of events) {
    if (event.type === 'llm/retry-started') {
      if (last !== null && last.turn === event.data?.turn && last.step === event.data?.step) last = null
      continue
    }
    if (event.type !== 'assistant/message' && event.type !== 'assistant/attempt') continue
    const usage = eventUsage(event)
    if (usage === undefined) continue
    const turn = event.data?.turn
    const step = event.data?.step
    const buckets = bucketsFrom(usage)
    const previous = last !== null && last.turn === turn && last.step === step ? last.buckets : undefined
    if (previous !== undefined && sameBuckets(previous, buckets)) continue
    totals = addReplacing(totals, previous, buckets)
    last = { turn, step, buckets }
  }
  return totals
}

export function countProfileToolUpdates(events, toolName) {
  const calls = new Map()
  let count = 0
  for (const event of events) {
    if (event.type === 'tool/call') {
      calls.set(event.data?.callId, {
        name: event.data?.name,
        arguments: event.data?.arguments,
      })
      continue
    }
    if (event.type !== 'tool/result') continue
    const callId = event.data?.message?.toolCallId
    const call = calls.get(callId)
    if (call?.name !== toolName) continue
    let args = call.arguments
    if (typeof args === 'string') {
      try { args = JSON.parse(args) } catch { args = undefined }
    }
    if (args?.action === 'read') continue
    if (event.data?.message?.isError === true || event.data?.error !== undefined) continue
    count += 1
  }
  return count
}
