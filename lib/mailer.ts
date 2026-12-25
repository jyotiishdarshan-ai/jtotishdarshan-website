import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

const isDev = process.env.NODE_ENV === "development";
let transport: Transporter | undefined;

export const isMailConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
/** Without SMTP settings, development prints emails in the terminal instead of sending them. */
export const canSendMail = () => isMailConfigured() || isDev;

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/**
 * A short letter as text and as a full HTML page with the same content: spam filters distrust bare or mismatched emails.
 * A `big` line stands out, such as a code. A `link` is shown in full.
 */
export function letter(siteName: string, lines: (string | { big: string } | { link: string })[], signature: string[]) {
  const text = lines.map((l) => (typeof l === "string" ? l : "big" in l ? l.big : l.link));
  const html = lines.map((l) => {
    if (typeof l === "string") return `<p>${escapeHtml(l)}</p>`;
    if ("big" in l) return `<p style="font-size:28px;font-weight:bold;letter-spacing:4px;margin:20px 0">${escapeHtml(l.big)}</p>`;
    return `<p><a href="${escapeHtml(l.link)}">${escapeHtml(l.link)}</a></p>`;
  });
  return {
    text: `Namaste,\n\n${text.join("\n\n")}\n\n${signature.join("\n")}\n`,
    html: `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(siteName)}</title></head><body style="margin:0;background:#ffffff"><div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;max-width:480px;margin:0 auto;padding:24px;color:#222222"><p>Namaste,</p>${html.join("")}<p style="color:#555555;font-size:14px">${signature.map(escapeHtml).join("<br>")}</p></div></body></html>`,
  };
}

export async function sendMail({ to, subject, text, html, fromName }: { to: string; subject: string; text: string; html: string; fromName: string }) {
  if (!isMailConfigured()) {
    if (!isDev) throw new Error("SMTP_HOST, SMTP_USER and SMTP_PASS are not set.");
    console.info(`[mail not sent, SMTP is not set up] To: ${to}\n${subject}\n${text}`);
    return;
  }
  const port = Number(process.env.SMTP_PORT || 465);
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  await transport.sendMail({ from: { name: fromName, address: process.env.MAIL_FROM || process.env.SMTP_USER! }, to, subject, text, html });
}
