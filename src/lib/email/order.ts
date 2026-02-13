import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

const ADMIN_EMAIL_PRODUCTION = "elifisegitimi@gmail.com";
const ADMIN_EMAIL_DEVELOPMENT = "muhammedalidrsn@gmail.com";

function getAdminEmail(): string {
  return process.env.NODE_ENV === "production"
    ? ADMIN_EMAIL_PRODUCTION
    : ADMIN_EMAIL_DEVELOPMENT;
}

function getBaseUrl(): string {
  const u =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.VERCEL_URL ||
    "http://localhost:3000";
  return u.startsWith("http") ? u : `https://${u}`;
}

export type OrderEmailLineItem = {
  name: string;
  quantity: number;
  price: string;
};

export type OrderEmailPayload = {
  referenceNumber: string;
  name: string;
  phone: string;
  email: string | null;
  note: string | null;
  lineItems: OrderEmailLineItem[];
};

function buildOrderHtml(payload: OrderEmailPayload, viewOrderUrl: string): string {
  const rows = payload.lineItems
    .map(
      (item) =>
        `<tr><td>${escapeHtml(item.name)}</td><td>${item.quantity}</td><td>${escapeHtml(item.price)}</td></tr>`
    )
    .join("");
  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: sans-serif; max-width: 560px; margin: 0 auto; padding: 20px;">
  <h2>Yeni sipariş: ${escapeHtml(payload.referenceNumber)}</h2>
  <p><strong>Firma / İsim:</strong> ${escapeHtml(payload.name)}</p>
  <p><strong>Telefon:</strong> ${escapeHtml(payload.phone)}</p>
  ${payload.email ? `<p><strong>E-posta:</strong> ${escapeHtml(payload.email)}</p>` : ""}
  ${payload.note ? `<p><strong>Not:</strong> ${escapeHtml(payload.note)}</p>` : ""}
  <h3>Ürünler</h3>
  <table style="width: 100%; border-collapse: collapse;">
    <thead><tr><th style="text-align: left; border-bottom: 1px solid #ddd;">Ürün</th><th style="text-align: right; border-bottom: 1px solid #ddd;">Adet</th><th style="text-align: right; border-bottom: 1px solid #ddd;">Fiyat</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <p style="margin-top: 24px;">
    <a href="${escapeHtml(viewOrderUrl)}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">Siparişi görüntüle</a>
  </p>
</body>
</html>`;
}

function buildCustomerHtml(payload: OrderEmailPayload, viewOrderUrl: string): string {
  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: sans-serif; max-width: 560px; margin: 0 auto; padding: 20px;">
  <h2>Siparişiniz alındı</h2>
  <p>Sayın ${escapeHtml(payload.name)},</p>
  <p>Siparişiniz başarıyla oluşturuldu. Sipariş referans numaranız: <strong>${escapeHtml(payload.referenceNumber)}</strong></p>
  <p>
    <a href="${escapeHtml(viewOrderUrl)}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">Siparişi görüntüle</a>
  </p>
</body>
</html>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const FROM_EMAIL = process.env.RESEND_FROM ?? "onboarding@resend.dev";

/**
 * Send order notification to admin and optionally to customer.
 * Does not throw; logs errors and returns void.
 */
export async function sendOrderEmails(payload: OrderEmailPayload): Promise<void> {
  if (!process.env.RESEND_API_KEY) {
    console.warn("RESEND_API_KEY not set; skipping order emails");
    return;
  }
  const baseUrl = getBaseUrl();
  const viewOrderUrl = `${baseUrl}/siparis?ref=${encodeURIComponent(payload.referenceNumber)}`;
  const subject = `Yeni sipariş: ${payload.referenceNumber}`;

  try {
    const adminEmail = getAdminEmail();
    const { error: adminError } = await resend.emails.send({
      from: FROM_EMAIL,
      to: adminEmail,
      subject,
      html: buildOrderHtml(payload, viewOrderUrl),
    });
    if (adminError) {
      console.error("Resend admin email error:", adminError);
    }

    if (payload.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email.trim())) {
      const { error: customerError } = await resend.emails.send({
        from: FROM_EMAIL,
        to: payload.email.trim(),
        subject: `Siparişiniz alındı – ${payload.referenceNumber}`,
        html: buildCustomerHtml(payload, viewOrderUrl),
      });
      if (customerError) {
        console.error("Resend customer email error:", customerError);
      }
    }
  } catch (err) {
    console.error("Order email send failed:", err);
  }
}
