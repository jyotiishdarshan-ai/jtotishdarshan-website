import { fulfilOrder, verifyWebhookSignature } from "@/lib/razorpay";

type Event = { event: string; payload?: { payment?: { entity?: { id?: string; order_id?: string } } } };

/** Backup for the browser callback: confirms the payment even if the buyer closes the tab. */
export async function POST(request: Request) {
  const body = await request.text();
  if (!(await verifyWebhookSignature(body, request.headers.get("x-razorpay-signature") ?? ""))) return new Response("Invalid signature", { status: 400 });

  const event = JSON.parse(body) as Event;
  const payment = event.payload?.payment?.entity;
  if ((event.event === "payment.captured" || event.event === "order.paid") && payment?.order_id && payment.id)
    await fulfilOrder(payment.order_id, payment.id);
  return Response.json({ received: true });
}
