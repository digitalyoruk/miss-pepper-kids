import { createElement } from "react";
import { Resend } from "resend";
import { OrderNotificationEmail } from "./OrderNotificationEmail";
import { OrderConfirmationEmail } from "./OrderConfirmationEmail";

const resend = new Resend(process.env.RESEND_API_KEY);

const ADMIN_EMAIL_PRODUCTION = "admin@misspepperkids.com";
const ADMIN_EMAIL_DEVELOPMENT = "admin@misspepperkids.com";

const ORDER_VIEW_BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

function getAdminEmail(): string {
  return process.env.NODE_ENV === "production"
    ? ADMIN_EMAIL_PRODUCTION
    : ADMIN_EMAIL_DEVELOPMENT;
}

function getViewOrderUrl(referenceNumber: string): string {
  return `${ORDER_VIEW_BASE_URL}/siparis?ref=${encodeURIComponent(referenceNumber)}`;
}

function getFromAddress(): string {
  const email = process.env.RESEND_FROM ?? "onboarding@resend.dev";
  return `Miss Pepper Kids <${email}>`;
}

export type OrderEmailLineItem = {
  name: string;
  quantity: number;
  price: string;
  image?: string | null;
};

export type OrderEmailTotals = {
  totalProductCount: number;
  totalQuantity: number;
  totalFormatted: string;
};

export type OrderEmailPayload = {
  referenceNumber: string;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  note: string | null;
  lineItems: OrderEmailLineItem[];
  totals: OrderEmailTotals;
};

/**
 * Send order notification to admin and optionally to customer.
 * Does not throw; logs errors and returns void.
 */
export async function sendOrderEmails(payload: OrderEmailPayload): Promise<void> {
  if (!process.env.RESEND_API_KEY) {
    console.warn("RESEND_API_KEY not set; skipping order emails");
    return;
  }
  const viewOrderUrl = getViewOrderUrl(payload.referenceNumber);
  const from = getFromAddress();
  const subject = `Yeni sipariş: ${payload.referenceNumber}`;

  try {
    const adminEmail = getAdminEmail();
    const { error: adminError } = await resend.emails.send({
      from,
      to: adminEmail,
      subject,
      react: createElement(OrderNotificationEmail, {
        referenceNumber: payload.referenceNumber,
        name: payload.name,
        phone: payload.phone,
        email: payload.email,
        address: payload.address,
        note: payload.note,
        lineItems: payload.lineItems,
        totals: payload.totals,
        viewOrderUrl,
      }),
    });
    if (adminError) {
      console.error("Resend admin email error:", adminError);
    }

    if (payload.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email.trim())) {
      const { error: customerError } = await resend.emails.send({
        from,
        to: payload.email.trim(),
        subject: `Siparişiniz alındı – ${payload.referenceNumber}`,
        react: createElement(OrderConfirmationEmail, {
          name: payload.name,
          referenceNumber: payload.referenceNumber,
          viewOrderUrl,
          lineItems: payload.lineItems,
          totals: payload.totals,
        }),
      });
      if (customerError) {
        console.error("Resend customer email error:", customerError);
      }
    }
  } catch (err) {
    console.error("Order email send failed:", err);
  }
}
