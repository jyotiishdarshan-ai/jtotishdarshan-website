import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

const isDev = process.env.NODE_ENV === "development";
let transport: Transporter | undefined;

export const isMailConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
/** Without SMTP settings, development prints emails in the terminal instead of sending them. */
export const canSendMail = () => isMailConfigured() || isDev;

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
