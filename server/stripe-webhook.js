const { stripe, fulfill, HttpError, FEATURE } = require('./premium')

async function receiveWebhook(rawBody, signature) {
  if (!process.env.STRIPE_WEBHOOK_SECRET) throw new HttpError(503, 'Webhook is not configured.')
  const client = stripe()
  let event
  try {
    event = client.webhooks.constructEvent(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET)
  } catch {
    throw new HttpError(400, 'Invalid webhook signature.')
  }
  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    const session = event.data.object
    if (session.metadata?.feature === FEATURE && session.payment_status === 'paid') await fulfill(session)
  }
  return { received: true }
}

module.exports = { receiveWebhook }
