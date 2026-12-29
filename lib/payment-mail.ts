import "server-only";
import { getSettings } from "@/lib/data";
import { letter, sendMail } from "@/lib/mailer";
import { absolute } from "@/lib/seo";
import { typedUtr } from "@/lib/upi";
import type { PaymentProofDoc } from "@/models";

/** Tells the student the result. A mail problem is only logged: the decision itself is already saved. */
export async function mailPaymentDecision(proof: Pick<PaymentProofDoc, "email" | "courseTitle" | "utr">, path: string, rejectedBecause?: string) {
  try {
    const { general, contact } = await getSettings();
    const utr = typedUtr(proof.utr) && ` (UTR ${proof.utr})`;
    const lines = rejectedBecause
      ? [`We could not confirm your payment for ${proof.courseTitle}${utr}.`, `Reason: ${rejectedBecause}`, "You can check the details and send them again here:", { link: absolute(path) }]
      : [`Your payment for ${proof.courseTitle} is confirmed${utr}. Your lessons are open:`, { link: absolute(path) }];
    await sendMail({
      to: proof.email,
      fromName: general.siteName,
      subject: rejectedBecause ? `About your payment for ${proof.courseTitle}` : `Payment confirmed: ${proof.courseTitle}`,
      ...letter(general.siteName, lines, [general.siteName, contact.phone, contact.email].filter(Boolean)),
    });
  } catch (error) {
    console.error("[payment mail]", error);
  }
}
