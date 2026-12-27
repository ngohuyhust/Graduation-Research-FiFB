import type { QueryExecutor } from "../../db/database";
import type { EmailPayload, DeliveryPayload, DeliveryRow } from "./emailDeliveries.types";
import { env } from "../../config/env";

const memoryDeliveries: DeliveryRow[] = [];

async function sendWithResend(
  apiKey: string,
  fromEmail: string,
  { to, subject, html, text }: Pick<EmailPayload, "to" | "subject" | "html" | "text">,
) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "User-Agent": "fifb-api/1.0",
    },
    body: JSON.stringify({ from: `${env.resend.fromName} <${fromEmail}>`, to, subject, html, text: text || subject }),
    signal: AbortSignal.timeout(10_000),
  });
  const body = await response.text();
  if (!response.ok) throw new Error(`Resend rejected the email (${response.status}): ${body}`);
  return (JSON.parse(body) as { id?: string }).id || null;
}

async function logDelivery(_client: QueryExecutor | null, payload: DeliveryPayload) {
  const row: DeliveryRow = {
    id: String(memoryDeliveries.length + 1),
    notification_id: payload.notificationId || null,
    recipient_email: payload.to,
    subject: payload.subject,
    template_key: payload.templateKey,
    status: payload.status,
    provider_message_id: payload.providerMessageId || null,
    error_message: payload.errorMessage || null,
    metadata: payload.metadata || {},
    created_at: new Date().toISOString(),
  };
  memoryDeliveries.push(row);
  return row;
}

export async function sendEmail(
  client: QueryExecutor | null,
  { to, subject, html, text, templateKey, metadata, notificationId }: EmailPayload,
) {
  const { apiKey, fromEmail } = env.resend;
  if (!apiKey || !fromEmail) {
    await logDelivery(client, {
      to,
      subject,
      templateKey,
      status: "failed",
      errorMessage: "Resend configuration is incomplete",
      metadata,
      notificationId,
    });
    throw new Error("Resend configuration is incomplete");
  }

  const pending = await logDelivery(client, {
    to,
    subject,
    templateKey,
    status: "pending",
    metadata,
    notificationId,
  });

  try {
    const messageId = await sendWithResend(apiKey, fromEmail, { to, subject, html, text });
    pending.status = "sent";
    pending.sent_at = new Date().toISOString();
    pending.provider_message_id = messageId;
  } catch (error) {
    pending.status = "failed";
    pending.error_message = error instanceof Error ? error.message : String(error);
    throw error;
  }
}

export function listDeliveries() {
  return [...memoryDeliveries].reverse();
}
