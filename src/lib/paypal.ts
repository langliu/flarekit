import { env } from 'void/env'

type PaypalConfig = { clientId: string; clientSecret: string; apiBase: string }

function paypalConfig(): PaypalConfig {
  const clientId = env.PAYPAL_CLIENT_ID
  const clientSecret = env.PAYPAL_CLIENT_SECRET
  if (!clientId || !clientSecret) {
    throw new Error(
      'PayPal is not configured. Set PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET in .env.',
    )
  }
  return { clientId, clientSecret, apiBase: env.PAYPAL_API_BASE.replace(/\/+$/, '') }
}

type PaypalError = {
  message?: string
  error_description?: string
  details?: { description?: string }[]
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  return (await response.json().catch(() => ({}))) as Record<string, unknown>
}

function errorMessage(payload: PaypalError, fallback: string) {
  const detail = payload.details?.[0]?.description ?? payload.message ?? payload.error_description
  return typeof detail === 'string' && detail ? detail : fallback
}

async function getAccessToken(config: PaypalConfig) {
  const response = await fetch(`${config.apiBase}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${config.clientId}:${config.clientSecret}`)}`,
      'content-type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  })
  const payload = await readJson(response)
  if (!response.ok || typeof payload.access_token !== 'string') {
    throw new Error(`PayPal authentication failed: ${errorMessage(payload, response.statusText)}`)
  }
  return payload.access_token
}

type PaypalOrder = {
  id: string
  links?: { rel: string; href: string }[]
}

export async function createPaypalOrder(input: {
  amountCents: number
  currency: string
  referenceId: string
  description: string
  returnUrl: string
  cancelUrl: string
}) {
  const config = paypalConfig()
  const accessToken = await getAccessToken(config)
  const response = await fetch(`${config.apiBase}/v2/checkout/orders`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [
        {
          reference_id: input.referenceId,
          description: input.description.slice(0, 127),
          amount: { currency_code: input.currency, value: (input.amountCents / 100).toFixed(2) },
        },
      ],
      application_context: {
        user_action: 'PAY_NOW',
        return_url: input.returnUrl,
        cancel_url: input.cancelUrl,
      },
    }),
  })
  const payload = (await readJson(response)) as PaypalOrder & PaypalError
  const approveUrl = payload.links?.find((link) => link.rel === 'approve')?.href
  if (!response.ok || typeof payload.id !== 'string' || typeof approveUrl !== 'string') {
    throw new Error(
      `PayPal could not create the order: ${errorMessage(payload, response.statusText)}`,
    )
  }
  return { id: payload.id, approveUrl }
}

export type PaypalCaptureResult = {
  status: string
  captureId: string | null
  email: string | null
  shippingAddress: string | null
}

type PaypalCapture = {
  status?: string
  payer?: { email_address?: string }
  purchase_units?: {
    payments?: { captures?: { id?: string }[] }
    shipping?: {
      name?: { full_name?: string }
      address?: {
        address_line_1?: string
        address_line_2?: string
        admin_area_2?: string
        admin_area_1?: string
        postal_code?: string
        country_code?: string
      }
    }
  }[]
}

function formatShipping(
  shipping: NonNullable<PaypalCapture['purchase_units']>[number]['shipping'],
): string | null {
  const address = shipping?.address
  if (!address) return null
  const region = address.admin_area_2 ?? address.admin_area_1
  const parts = [
    shipping?.name?.full_name,
    address.address_line_1,
    address.address_line_2,
    [
      region,
      address.admin_area_1 === region ? undefined : address.admin_area_1,
      address.postal_code,
    ]
      .filter(Boolean)
      .join(' '),
    address.country_code,
  ]
  const lines = parts.filter((part): part is string => Boolean(part?.trim()))
  return lines.length > 0 ? lines.join('\n') : null
}

export async function capturePaypalOrder(paypalOrderId: string): Promise<PaypalCaptureResult> {
  const config = paypalConfig()
  const accessToken = await getAccessToken(config)
  const response = await fetch(
    `${config.apiBase}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' },
      body: '{}',
    },
  )
  const payload = (await readJson(response)) as PaypalCapture & PaypalError
  if (!response.ok) {
    throw new Error(
      `PayPal could not capture the payment: ${errorMessage(payload, response.statusText)}`,
    )
  }
  const unit = payload.purchase_units?.[0]
  const capture = unit?.payments?.captures?.[0]
  return {
    status: typeof payload.status === 'string' ? payload.status : 'UNKNOWN',
    captureId: typeof capture?.id === 'string' ? capture.id : null,
    email: typeof payload.payer?.email_address === 'string' ? payload.payer.email_address : null,
    shippingAddress: formatShipping(unit?.shipping),
  }
}

export async function getPaypalOrder(paypalOrderId: string): Promise<PaypalCaptureResult> {
  const config = paypalConfig()
  const accessToken = await getAccessToken(config)
  const response = await fetch(
    `${config.apiBase}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}`,
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  )
  const payload = (await readJson(response)) as PaypalCapture & PaypalError
  if (!response.ok) {
    throw new Error(
      `PayPal could not read the order: ${errorMessage(payload, response.statusText)}`,
    )
  }
  const unit = payload.purchase_units?.[0]
  const capture = unit?.payments?.captures?.[0]
  return {
    status: typeof payload.status === 'string' ? payload.status : 'UNKNOWN',
    captureId: typeof capture?.id === 'string' ? capture.id : null,
    email: typeof payload.payer?.email_address === 'string' ? payload.payer.email_address : null,
    shippingAddress: formatShipping(unit?.shipping),
  }
}

export async function refundPaypalCapture(
  captureId: string,
  amount?: { value: string; currencyCode: string },
): Promise<{ status: string; refundId: string | null }> {
  const config = paypalConfig()
  const accessToken = await getAccessToken(config)
  const response = await fetch(
    `${config.apiBase}/v2/payments/captures/${encodeURIComponent(captureId)}/refund`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(
        amount ? { amount: { currency_code: amount.currencyCode, value: amount.value } } : {},
      ),
    },
  )
  const payload = (await readJson(response)) as {
    id?: string
    status?: string
  } & PaypalError
  if (!response.ok) {
    throw new Error(
      `PayPal could not refund the payment: ${errorMessage(payload, response.statusText)}`,
    )
  }
  return {
    status: payload.status ?? 'UNKNOWN',
    refundId: typeof payload.id === 'string' ? payload.id : null,
  }
}

export type PaypalWebhookHeaders = {
  authAlgo: string | null
  certUrl: string | null
  transmissionId: string | null
  transmissionSig: string | null
  transmissionTime: string | null
}

export async function verifyPaypalWebhook(
  headers: PaypalWebhookHeaders,
  event: unknown,
): Promise<boolean> {
  const webhookId = env.PAYPAL_WEBHOOK_ID
  if (!webhookId) {
    throw new Error('PayPal webhooks are not configured. Set PAYPAL_WEBHOOK_ID in .env.')
  }
  if (
    !headers.authAlgo ||
    !headers.certUrl ||
    !headers.transmissionId ||
    !headers.transmissionSig ||
    !headers.transmissionTime
  ) {
    return false
  }
  const config = paypalConfig()
  const accessToken = await getAccessToken(config)
  const response = await fetch(`${config.apiBase}/v1/notifications/verify-webhook-signature`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      auth_algo: headers.authAlgo,
      cert_url: headers.certUrl,
      transmission_id: headers.transmissionId,
      transmission_sig: headers.transmissionSig,
      transmission_time: headers.transmissionTime,
      webhook_id: webhookId,
      webhook_event: event,
    }),
  })
  const payload = (await readJson(response)) as { verification_status?: string }
  return response.ok && payload.verification_status === 'SUCCESS'
}
