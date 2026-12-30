import { env } from 'void/env'

import { SITE_NAME } from '#/lib/site'

type OrderEmailInput = {
  to: string | null
  orderId: string
  currency: string
  totalCents: number
  lines: {
    productName: string
    variantName: string
    quantity: number
    lineTotalCents: number
  }[]
}

const formatMoney = (cents: number, currency: string) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100)

type AuthEmailInput = { to: string; subject: string; text: string }

// Auth emails (verification, password reset). Without a Resend key the link is
// logged to the dev console instead of sent.
export async function sendAuthEmail(input: AuthEmailInput) {
  const apiKey = env.RESEND_API_KEY
  const from = env.EMAIL_FROM
  if (!apiKey || !from) {
    console.log(`[email] ${input.subject} -> ${input.to}\n${input.text}`)
    return
  }
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        text: input.text,
      }),
    })
    if (!response.ok) {
      console.error('Auth email failed', response.status, await response.text())
    }
  } catch (cause) {
    console.error('Auth email failed', cause)
  }
}

export async function sendOrderConfirmationEmail(input: OrderEmailInput) {
  const apiKey = env.RESEND_API_KEY
  const from = env.EMAIL_FROM
  // shortcut: email is optional; set RESEND_API_KEY and EMAIL_FROM to enable sending.
  if (!apiKey || !from || !input.to) return

  const lines = input.lines
    .map(
      (line) =>
        `- ${line.productName} (${line.variantName}) x ${line.quantity}: ${formatMoney(line.lineTotalCents, input.currency)}`,
    )
    .join('\n')
  const text = [
    `Thanks for your order!`,
    ``,
    `Order: ${input.orderId}`,
    lines,
    ``,
    `Total: ${formatMoney(input.totalCents, input.currency)}`,
  ].join('\n')

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: `Order ${input.orderId.slice(0, 8)} confirmed — ${SITE_NAME}`,
        text,
      }),
    })
    if (!response.ok) {
      console.error('Order confirmation email failed', response.status, await response.text())
    }
  } catch (cause) {
    // A failed email must never fail the payment flow.
    console.error('Order confirmation email failed', cause)
  }
}
