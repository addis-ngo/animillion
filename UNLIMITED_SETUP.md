# One Animillion Unlimited

Unlimited is a one-time $5 USD purchase for a verified Google account. Free players get the daily set of seven prompts. Premium players can start another seven-prompt run after finishing one. The server rotates through the question bank and tracks used prompts per account.

Firebase continues to handle Google sign-in and player profiles. The server verifies Firebase ID tokens using Google's public keys. Premium entitlements and game state are stored in Upstash Redis under the verified Firebase user ID. No Firebase service account key or Google billing upgrade is required for this approach.

The designated owner account receives Unlimited automatically after signing in with its verified email. Set `COMPLIMENTARY_PREMIUM_EMAIL` to that account's email address as a server-only Vercel environment variable. Keep the value out of GitHub.

## Configure storage

1. In the [Upstash Console](https://console.upstash.com/), open an existing Redis database for the game or create a persistent database in your account. The free plan has usage limits.
2. In the database's Connect section, select REST and copy the REST URL and standard token.
3. In the Vercel project under Settings > Environment Variables, add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. Store the token as a Secret. If these already exist for the game, confirm they point to the intended database.
4. Keep key eviction disabled so that Redis cannot automatically discard purchase or Premium access records when storage fills. Enable daily backups if supported by the selected plan and monitor database command usage and storage in the Upstash console. Review these settings before accepting live payments. See [Upstash backup and restore](https://upstash.com/docs/redis/features/backup).

Redis stores purchase history and access records without expiration. Keep the corresponding Stripe payment records so successful purchases can be reconciled after a database recovery. If purchase reporting or refund handling becomes more complex, move permanent purchase and access records to Firestore with trusted server access or PostgreSQL and retain Redis for game state.

## Configure checkout

1. Set `STRIPE_SECRET_KEY` in Vercel as a Secret. Use a restricted Stripe sandbox API key for Preview and a separate live key for Production. The server validates the key's mode, and sandbox purchase and game records use a separate Redis key prefix.
2. In Stripe, create a sandbox webhook endpoint using the Vercel preview origin followed by `/api/stripe-webhook`, subscribed to `checkout.session.completed` and `checkout.session.async_payment_succeeded`. For a protected preview, use Vercel's [Protection Bypass for Automation](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation) in the webhook URL. Save the signing secret as `STRIPE_WEBHOOK_SECRET` in Vercel Preview. When ready to launch, create a separate live webhook endpoint at `https://animillion-two.vercel.app/api/stripe-webhook` and use its signing secret only for Production.
3. Set `APP_URL` to the public origin, such as `https://animillion-two.vercel.app`. Use the matching preview origin for a preview deployment.
4. Deploy the feature branch to a preview first. Redeploy after changing environment variables.

Keep credentials in Vercel secrets or an ignored local `.env.local` file. Never commit them. Use separate test and production storage and Stripe credentials where possible.

The price is set on the server. The webhook verifies the Stripe signature and payment details before granting access. For a refund or dispute, remove the `ak:unlimited:v1:{uid}:entitlement` key in Upstash when access should end, replacing `uid` with the Firebase user ID. For sandbox records the key begins with `ak:unlimited:v1:sandbox:`. Keep the braces in the key. The designated owner retains complimentary access.

For local development, put the same variables in `.env.local` and use `npm run dev`. Stripe needs a reachable webhook endpoint or Stripe CLI forwarding for webhook delivery.
