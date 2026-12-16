import { confirmPayment } from "@/actions/public";
import type { ActionResult, Checkout } from "@/types";

type Response = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayCtor = new (options: Record<string, unknown>) => { open: () => void };

const SRC = "https://checkout.razorpay.com/v1/checkout.js";

function loadScript() {
  if ((window as { Razorpay?: unknown }).Razorpay) return Promise.resolve(true);
  return new Promise<boolean>((resolve) => {
    const script = document.createElement("script");
    script.src = SRC;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

/** Opens Razorpay's own payment window. Card and UPI details never touch this site. */
export async function payWithRazorpay(c: Checkout): Promise<ActionResult<"paid" | "closed">> {
  if (!(await loadScript())) return { ok: false, error: "The payment window could not load. Check your connection and try again." };
  return new Promise((resolve) => {
    const Razorpay = (window as unknown as { Razorpay: RazorpayCtor }).Razorpay;
    new Razorpay({
      key: c.keyId, order_id: c.orderId, amount: c.amount, currency: c.currency, name: c.name, description: c.description, prefill: c.prefill,
      handler: async (r: Response) => {
        const result = await confirmPayment({ orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature });
        resolve(result.ok ? { ok: true, data: "paid" } : result);
      },
      modal: { ondismiss: () => resolve({ ok: true, data: "closed" }) },
    }).open();
  });
}
