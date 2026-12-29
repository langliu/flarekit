import { createFileRoute } from '@tanstack/react-router'

import { handlePaypalWebhook } from '../../../lib/paypal-webhook'

export const Route = createFileRoute('/api/paypal/webhook')({
  server: {
    handlers: {
      POST: ({ request }) => handlePaypalWebhook(request),
    },
  },
})
