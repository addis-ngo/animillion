const { signedIn, entitlements, FEATURE, HttpError, respondError } = require('../server/premium')
const { handleUnlimited } = require('../server/unlimited')

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).end()
  try {
    const user = await signedIn(req)
    const status = await entitlements(user)
    if (!status.features.includes(FEATURE)) throw new HttpError(403, 'Unlimited is required.')
    return res.json(await handleUnlimited(user.uid, req.body))
  } catch (error) {
    return respondError(res, error)
  }
}
