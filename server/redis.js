function configured() {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN)
}

async function redis(...command) {
  if (!configured()) throw new Error('Redis is not configured')
  const url = new URL(process.env.UPSTASH_REDIS_REST_URL)
  if (url.protocol !== 'https:') throw new Error('Redis requires HTTPS')
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + process.env.UPSTASH_REDIS_REST_TOKEN,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  })
  const data = await response.json()
  if (!response.ok || data.error) throw new Error('Redis request failed')
  return data.result
}

const prefix = process.env.VERCEL_ENV === 'production' ? 'ak:unlimited:v1:' : 'ak:unlimited:v1:sandbox:'
const accountKey = uid => prefix + '{' + uid + '}:'
const entitlementKey = uid => accountKey(uid) + 'entitlement'
const gameKey = uid => accountKey(uid) + 'game'
const purchaseKey = (uid, id) => accountKey(uid) + 'purchase:' + id

module.exports = { configured, redis, entitlementKey, gameKey, purchaseKey }
