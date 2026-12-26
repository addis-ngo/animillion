const { randomInt, randomUUID } = require('node:crypto')
const { play } = require('../public/rules')
const bank = require('../bank.json')
const { HttpError } = require('./premium')
const { redis, gameKey } = require('./redis')

function shuffle(items) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function chooseQuestions(oldUsed, previous, roundNumber) {
  const ids = new Set(bank.prompts.map(q => q.id))
  const used = new Set(oldUsed.filter(id => ids.has(id)))
  const last = new Set(previous)
  const chosen = []
  for (const [i, category] of ['casts', 'letters', 'themes', 'specific'].entries()) {
    const pool = bank.prompts.filter(q => q.category === category).map(q => q.id)
    const count = (i === 0 ? 3 : 1) + Number(roundNumber % 4 === i)
    if (pool.length < count) throw new Error('Not enough prompts in ' + category)
    for (let n = 0; n < count; n++) {
      let available = pool.filter(id => !used.has(id) && !chosen.includes(id))
      if (!available.length) {
        for (const id of pool) used.delete(id)
        available = pool.filter(id => !chosen.includes(id))
      }
      const fresh = available.filter(id => !last.has(id))
      const candidates = fresh.length ? fresh : available
      const pick = candidates[randomInt(candidates.length)]
      chosen.push(pick)
      used.add(pick)
    }
  }
  return { promptIds: shuffle(chosen), used: [...used] }
}

function emptyResponse(now) {
  return { state: { day: Math.floor((now - 18000000) / 86400000), rows: [], total: 0, deadline: 0 }, now, prompt: '', suggest: '', msg: '' }
}

async function handleUnlimited(uid, command) {
  const action = command?.action
  if (!['sync', 'start', 'answer', 'skip', 'replay'].includes(action)) {
    throw new HttpError(400, 'Unknown game action.')
  }
  const key = gameKey(uid)
  const promptsById = new Map(bank.prompts.map(q => [q.id, q]))
  for (let attempt = 0; attempt < 8; attempt++) {
    const raw = await redis('GET', key)
    let record = raw ? JSON.parse(raw) : null
    if (record && record.promptIds.some(id => !promptsById.has(id))) record = null
    const now = Date.now()
    const isNew = !record && action === 'start'
    const isReplay = record && action === 'replay' &&
      command.roundId === record.roundId && record.state.rows.length === 7
    if (isNew || isReplay) {
      const roundNumber = (record?.roundNumber || 0) + 1
      record = {
        roundId: randomUUID(), roundNumber,
        ...chooseQuestions(record?.used || [], record?.promptIds || [], roundNumber),
        state: { day: Math.floor((now - 18000000) / 86400000), rows: [], total: 0, deadline: now + 25000 },
      }
    }
    if (!record) return emptyResponse(now)
    const cmd = isNew || isReplay || command.roundId !== record.roundId ? { action: 'sync' } : command
    const selected = record.promptIds.map(id => promptsById.get(id))
    const result = play(bank, record.state, cmd, now, selected)
    record.state = result.state
    const next = JSON.stringify(record)
    if (next !== raw) {
      const saved = await redis('EVAL',
        "if (redis.call('GET',KEYS[1]) or '')==ARGV[1] then redis.call('SET',KEYS[1],ARGV[2]) return 1 end return 0",
        1, key, raw || '', next)
      if (saved !== 1) continue
    }
    return { ...result, state: { ...result.state, roundId: record.roundId } }
  }
  throw new HttpError(409, 'Your run changed in another tab. Reconnect to continue.')
}

module.exports = { handleUnlimited }
