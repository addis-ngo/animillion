const jwt = require('jsonwebtoken')
const firebaseConfig = require('../firebase-applet-config.json')
const Stripe = require('stripe')
const { normalizeEnv, configured, redisConfigError, redis, entitlementKey, purchaseKey } = require('./redis')

const FEATURE = 'anime_krillion_unlimited'
const PRICE_CENTS = 500
const LIVE_MODE = process.env.VERCEL_ENV === 'production'
const CERTIFICATE_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
let certificates = null
let certificatesExpireAt = 0
let certificateRequest = null

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

async function firebaseCertificates() {
  if (certificates && Date.now() < certificatesExpireAt) return certificates
  if (!certificateRequest) {
    certificateRequest = (async () => {
      const response = await fetch(CERTIFICATE_URL, { signal: AbortSignal.timeout(8000), redirect: 'error' })
      if (!response.ok) throw new Error('Firebase public certificates are unavailable')
      certificates = await response.json()
      const maxAge = Number(/(?:^|,)\s*max-age=(\d+)/i.exec(response.headers.get('cache-control') || '')?.[1] || 0)
      certificatesExpireAt = Date.now() + maxAge * 1000
      return certificates
    })().finally(() => { certificateRequest = null })
  }
  return certificateRequest
}

async function verifyFirebaseToken(token) {
  const header = jwt.decode(token, { complete: true })?.header
  if (header?.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    throw new Error('Invalid Firebase token header')
  }
  const keys = await firebaseCertificates()
  if (!Object.hasOwn(keys, header.kid)) throw new Error('Unknown Firebase signing key')
  const projectId = firebaseConfig.projectId
  const claims = jwt.verify(token, keys[header.kid], {
    algorithms: ['RS256'],
    audience: projectId,
    issuer: 'https://securetoken.google.com/' + projectId,
  })
  const now = Math.floor(Date.now() / 1000)
  if (claims.aud !== projectId || !Number.isFinite(claims.exp) || claims.exp <= now ||
      !Number.isFinite(claims.iat) || claims.iat > now || claims.iat <= 0 ||
      !Number.isFinite(claims.auth_time) || claims.auth_time > now || claims.auth_time <= 0 ||
      typeof claims.sub !== 'string' || !claims.sub || claims.sub.length > 128) {
    throw new Error('Invalid Firebase token claims')
  }
  return { ...claims, uid: claims.sub }
}

async function signedIn(req) {
  const token = /^Bearer (.+)$/.exec(req.headers.authorization || '')?.[1]
  if (!token) throw new HttpError(401, 'Sign in to use Anime Krillion Unlimited.')
  let user
  try {
    user = await verifyFirebaseToken(token)
  } catch {
    throw new HttpError(401, 'Please sign in again.')
  }
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(user.uid) || !user.email || user.email_verified !== true) {
    throw new HttpError(403, 'A verified email is required.')
  }
  return user
}

function complimentary(user) {
  const email = String(user.email || '').trim().toLowerCase()
  const ownerEmail = String(process.env.COMPLIMENTARY_PREMIUM_EMAIL || '').trim().toLowerCase()
  return Boolean(ownerEmail && user.email_verified === true && email === ownerEmail)
}

function requireStorage() {
  const configError = redisConfigError()
  if (configError) throw new HttpError(503, configError)
  if (!configured()) throw new HttpError(503, 'Premium storage is not configured yet.')
}

async function entitlements(user) {
  if (complimentary(user)) return { tier: 'premium', features: [FEATURE] }
  const configError = redisConfigError()
  if (configError) throw new HttpError(503, configError)
  if (!configured()) return { tier: 'free', features: [] }
  const paid = await redis('GET', entitlementKey(user.uid))
  const features = paid === '1' || paid === 1 || complimentary(user) ? [FEATURE] : []
  return { tier: features.length ? 'premium' : 'free', features }
}

function stripe() {
  const key = normalizeEnv(process.env.STRIPE_SECRET_KEY)
  const expectedPrefix = LIVE_MODE ? /^(sk|rk)_live_/ : /^(sk|rk)_test_/
  if (!expectedPrefix.test(key)) throw new HttpError(503, 'Checkout is not configured for this environment yet.')
  return new Stripe(key)
}

function appUrl() {
  const rawAppUrl = normalizeEnv(process.env.APP_URL)
  const rawVercelUrl = normalizeEnv(process.env.VERCEL_URL)
  const value = rawAppUrl || (rawVercelUrl && 'https://' + rawVercelUrl)
  if (!value) throw new HttpError(503, 'Checkout return URL is not configured yet.')
  let url
  try {
    url = new URL(value)
  } catch {
    throw new HttpError(503, 'Checkout return URL must be a valid https:// URL.')
  }
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && url.hostname === 'localhost')) {
    throw new HttpError(503, 'Checkout return URL must be a valid https:// URL.')
  }
  return url.origin
}

async function fulfill(session, expectedUid) {
  const uid = session.client_reference_id
  if (session.mode !== 'payment' || session.livemode !== LIVE_MODE ||
      session.amount_total !== PRICE_CENTS || session.currency !== 'usd' ||
      session.metadata?.feature !== FEATURE || !/^[a-zA-Z0-9_-]{1,128}$/.test(uid || '') ||
      session.metadata?.uid !== uid || (expectedUid && uid !== expectedUid)) {
    throw new HttpError(400, 'This payment cannot be applied to this account.')
  }
  if (session.payment_status !== 'paid') {
    throw new HttpError(409, 'Payment is still awaiting confirmation. Refresh after it completes.')
  }
  requireStorage()
  const purchase = JSON.stringify({
    uid, feature: FEATURE, amount: PRICE_CENTS, currency: 'usd',
    paymentIntent: typeof session.payment_intent === 'string' ? session.payment_intent : '',
    createdAt: Date.now(),
  })
  await redis('EVAL',
    "if redis.call('EXISTS',KEYS[1])==1 then return 0 end redis.call('SET',KEYS[1],ARGV[1]) redis.call('SET',KEYS[2],'1') return 1",
    2, purchaseKey(uid, session.id), entitlementKey(uid), purchase)
}

function respondError(res, error) {
  const exposed = error instanceof HttpError || (Boolean(error) && error.expose === true && Number.isInteger(error.status) && error.status >= 400 && error.status < 600)
  const status = exposed ? error.status : 500
  if (status === 500) console.error('Premium request failed:', error?.code || error?.name || 'error')
  return res.status(status).json({ error: exposed ? error.message : 'Could not complete this request.' })
}

module.exports = {
  FEATURE, PRICE_CENTS, HttpError, signedIn, entitlements, stripe, appUrl, fulfill, respondError,
}
