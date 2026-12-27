import type { QueryExecutor } from "../../db/database";
import type { EmailPayload, DeliveryPayload, DeliveryRow } from "./emailDeliveries.types";
import sgMail from "@sendgrid/mail";
import { env } from "../../config/env";

const memoryDeliveries: DeliveryRow[] = [];

function createSendGridMessage(
  fromEmail: string,
  { to, subject, html, text }: Pick<EmailPayload, "to" | "subject" | "html" | "text">,
) {
  const message: { to: string; from: { email: string; name: string }; subject: string; text: string; html?: string } = {
    to,
    from: {
      email: fromEmail,
      name: env.sendgrid.fromName,
    },
    subject,
    text: text || subject,
  };
  if (html) message.html = html;
  return message;
}

async function sendWithSendGrid(apiKey: string, message: ReturnType<typeof createSendGridMessage>) {
  sgMail.setApiKey(apiKey);
  const [response] = await sgMail.send(message);
  return response?.headers?.["x-message-id"] || null;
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
  const { apiKey, fromEmail } = env.sendgrid;
  if (!apiKey || !fromEmail) {
    await logDelivery(client, {
      to,
      subject,
      templateKey,
      status: "failed",
      errorMessage: "SendGrid configuration is incomplete",
      metadata,
      notificationId,
    });
    throw new Error("SendGrid configuration is incomplete");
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
    const messageId = await sendWithSendGrid(apiKey, createSendGridMessage(fromEmail, { to, subject, html, text }));
    pending.status = "sent";
    pending.sent_at = new Date().toISOString();
    pending.provider_message_id = messageId || null;
  } catch (error) {
    pending.status = "failed";
    const providerError = error as { response?: { body?: unknown }; message?: string };
    pending.error_message = providerError.response?.body
      ? JSON.stringify(providerError.response.body)
      : providerError.message || String(error);
    throw error;
  }
}

export function listDeliveries() {
  return [...memoryDeliveries].reverse();
}
