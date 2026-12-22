const {
  FEATURE, PRICE_CENTS, HttpError, signedIn, entitlements, stripe, appUrl, fulfill, respondError,
} = require('../server/premium')

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).end()
  try {
    const user = await signedIn(req)
    const { action, sessionId, requestId } = req.body || {}
    if (action === 'status') return res.json(await entitlements(user))
    if (['checkout', 'confirm'].includes(action) && process.env.ENABLE_STRIPE_PURCHASES !== 'true') {
      throw new HttpError(403, 'Purchases are not available yet.')
    }
    if (action === 'confirm') {
      if (typeof sessionId !== 'string' || !/^cs_[a-zA-Z0-9_]+$/.test(sessionId)) {
        throw new HttpError(400, 'Invalid checkout session.')
      }
      const session = await stripe().checkout.sessions.retrieve(sessionId)
      await fulfill(session, user.uid)
      return res.json(await entitlements(user))
    }
    if (action === 'checkout') {
      const status = await entitlements(user)
      if (status.features.includes(FEATURE)) throw new HttpError(409, 'Unlimited is already enabled.')
      if (typeof requestId !== 'string' || !/^[a-f0-9-]{36}$/.test(requestId)) {
        throw new HttpError(400, 'Invalid checkout request.')
      }
      const base = appUrl()
      const session = await stripe().checkout.sessions.create({
        mode: 'payment',
        integration_identifier: 'anime-krillion-unlimited-jrxnhfqb',
        managed_payments: { enabled: false },
        adaptive_pricing: { enabled: false },
        customer_email: user.email,
        client_reference_id: user.uid,
        metadata: { uid: user.uid, feature: FEATURE },
        line_items: [{
          quantity: 1,
          price_data: {
            currency: 'usd', unit_amount: PRICE_CENTS,
            product_data: { name: 'Anime Krillion Unlimited', description: 'One-time access to unlimited 7-prompt runs.' },
          },
        }],
        success_url: base + '/?upgrade=success&session_id={CHECKOUT_SESSION_ID}',
        cancel_url: base + '/?upgrade=cancelled',
      }, { idempotencyKey: 'unlimited:' + user.uid + ':' + requestId })
      return res.json({ url: session.url })
    }
    throw new HttpError(400, 'Unknown billing action.')
  } catch (error) {
    return respondError(res, error)
  }
}
