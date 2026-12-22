import webhook from '../server/stripe-webhook.js'
import premium from '../server/premium.js'

export default {
  async fetch(request) {
    if (request.method !== 'POST') return new Response(null, { status: 405 })
    try {
      const rawBody = Buffer.from(await request.arrayBuffer())
      return Response.json(await webhook.receiveWebhook(rawBody, request.headers.get('stripe-signature')))
    } catch (error) {
      const exposed = error instanceof premium.HttpError || (Boolean(error) && error.expose === true && Number.isInteger(error.status) && error.status >= 400 && error.status < 600)
      const status = exposed ? error.status : 500
      if (status === 500) console.error('Webhook failed:', error?.code || error?.name || 'error')
      return Response.json({ error: exposed ? error.message : 'Webhook processing failed.' }, { status })
    }
  },
}
