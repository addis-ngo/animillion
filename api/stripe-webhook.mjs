import webhook from '../server/stripe-webhook.js'
import premium from '../server/premium.js'

export default {
  async fetch(request) {
    if (request.method !== 'POST') return new Response(null, { status: 405 })
    try {
      const rawBody = Buffer.from(await request.arrayBuffer())
      return Response.json(await webhook.receiveWebhook(rawBody, request.headers.get('stripe-signature')))
    } catch (error) {
      const status = error instanceof premium.HttpError ? error.status : 500
      if (status === 500) console.error('Webhook failed:', error.code || error.name || 'error')
      return Response.json({ error: status === 500 ? 'Webhook processing failed.' : error.message }, { status })
    }
  },
}
