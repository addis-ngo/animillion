class StorageError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
    this.expose = true
  }
}

function normalizeEnv(value) {
  let v = String(value || '').trim()
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    v = v.slice(1, -1).trim()
  }
  return v
}

function readRedisConfig() {
  const rawUrl = normalizeEnv(process.env.UPSTASH_REDIS_REST_URL)
  const token = normalizeEnv(process.env.UPSTASH_REDIS_REST_TOKEN)
  if (!rawUrl || !token) return { config: null, error: null }
  let url
  try {
    url = new URL(rawUrl)
  } catch {
    return { config: null, error: 'UPSTASH_REDIS_REST_URL must be a valid https:// Upstash REST URL.' }
  }
  if (url.protocol !== 'https:' || !url.hostname) {
    return { config: null, error: 'UPSTASH_REDIS_REST_URL must be a valid https:// Upstash REST URL.' }
  }
  return { config: { url, token }, error: null }
}

function configured() {
  return readRedisConfig().config !== null
}

function redisConfigError() {
  return readRedisConfig().error
}

async function redis(...command) {
  const { config, error } = readRedisConfig()
  if (error) throw new StorageError(503, error)
  if (!config) throw new StorageError(503, 'Premium storage is not configured yet.')
  const response = await fetch(config.url, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + config.token,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data || data.error) {
    throw new StorageError(502, 'Premium storage is temporarily unavailable.')
  }
  return data.result
}

const prefix = process.env.VERCEL_ENV === 'production' ? 'ak:unlimited:v1:' : 'ak:unlimited:v1:sandbox:'
const accountKey = uid => prefix + '{' + uid + '}:'
const entitlementKey = uid => accountKey(uid) + 'entitlement'
const gameKey = uid => accountKey(uid) + 'game'
const purchaseKey = (uid, id) => accountKey(uid) + 'purchase:' + id

module.exports = { StorageError, normalizeEnv, readRedisConfig, configured, redisConfigError, redis, entitlementKey, gameKey, purchaseKey }
