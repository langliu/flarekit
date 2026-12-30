import { eq } from 'void/db'
import { db } from 'void/db'

import { order } from '#/db/schema'
import { markOrderPaid } from '#/lib/order-server'
import { capturePaypalOrder, getPaypalOrder, verifyPaypalWebhook } from '#/lib/paypal'

type WebhookEvent = {
  event_type?: string
  resource?: {
    id?: string
    status?: string
    supplementary_data?: { related_ids?: { order_id?: string } }
  }
}

export async function handlePaypalWebhook(request: Request): Promise<Response> {
  let event: WebhookEvent
  try {
    event = (await request.json()) as WebhookEvent
  } catch {
    return new Response('Bad request', { status: 400 })
  }
  try {
    const verified = await verifyPaypalWebhook(
      {
        authAlgo: request.headers.get('paypal-auth-algo'),
        certUrl: request.headers.get('paypal-cert-url'),
        transmissionId: request.headers.get('paypal-transmission-id'),
        transmissionSig: request.headers.get('paypal-transmission-sig'),
        transmissionTime: request.headers.get('paypal-transmission-time'),
      },
      event,
    )
    if (!verified) return new Response('Invalid signature', { status: 401 })
  } catch (cause) {
    console.error('PayPal webhook verification failed', cause)
    return new Response('Webhook verification unavailable', { status: 503 })
  }

  try {
    if (event.event_type === 'CHECKOUT.ORDER.APPROVED' && event.resource?.id) {
      // Buyer approved at PayPal but closed the tab before returning: capture server-side.
      const [local] = await db
        .select()
        .from(order)
        .where(eq(order.paypalOrderId, event.resource.id))
        .limit(1)
      if (local && local.status === 'pending') {
        const result = await capturePaypalOrder(event.resource.id)
        if (result.status === 'COMPLETED') {
          await markOrderPaid(local.id, {
            captureId: result.captureId,
            email: result.email,
            shippingAddress: result.shippingAddress,
          })
        }
      }
    } else if (event.event_type === 'PAYMENT.CAPTURE.COMPLETED') {
      const paypalOrderId = event.resource?.supplementary_data?.related_ids?.order_id
      if (paypalOrderId) {
        const [local] = await db
          .select()
          .from(order)
          .where(eq(order.paypalOrderId, paypalOrderId))
          .limit(1)
        if (local) {
          const details = await getPaypalOrder(paypalOrderId).catch(() => null)
          await markOrderPaid(local.id, {
            captureId: event.resource?.id ?? details?.captureId ?? null,
            email: details?.email ?? null,
            shippingAddress: details?.shippingAddress ?? null,
          })
        }
      }
    }
  } catch (cause) {
    console.error('PayPal webhook handling failed', cause)
    return new Response('Webhook processing failed', { status: 500 })
  }
  return new Response('ok')
}
