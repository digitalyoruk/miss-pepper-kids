import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { OrderEmailLineItem, OrderEmailTotals } from "./order";

export type OrderNotificationEmailProps = {
  referenceNumber: string;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  note: string | null;
  lineItems: OrderEmailLineItem[];
  totals: OrderEmailTotals;
  viewOrderUrl: string;
};

const main = {
  backgroundColor: "#f6f9fc",
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Ubuntu, sans-serif",
};

const container = {
  backgroundColor: "#ffffff",
  margin: "0 auto",
  padding: "40px 24px",
  maxWidth: "520px",
  borderRadius: "8px",
  boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
};

const heading = {
  color: "#1a1a1a",
  fontSize: "22px",
  fontWeight: "600" as const,
  lineHeight: "28px",
  margin: "0 0 8px",
};

const label = {
  color: "#6b7280",
  fontSize: "12px",
  fontWeight: "600" as const,
  textTransform: "uppercase" as const,
  letterSpacing: "0.5px",
  margin: "16px 0 4px",
};

const value = {
  color: "#1a1a1a",
  fontSize: "15px",
  lineHeight: "22px",
  margin: "0",
};

const tableHeader = {
  backgroundColor: "#f3f4f6",
  padding: "10px 12px",
  fontSize: "12px",
  fontWeight: "600" as const,
  color: "#374151",
};

const tableCell = {
  padding: "12px",
  fontSize: "14px",
  color: "#1a1a1a",
  borderBottom: "1px solid #e5e7eb",
};

const button = {
  backgroundColor: "#0f766e",
  color: "#ffffff",
  padding: "14px 28px",
  borderRadius: "6px",
  textDecoration: "none",
  fontWeight: "600" as const,
  fontSize: "15px",
  display: "inline-block" as const,
};

const divider = {
  borderColor: "#e5e7eb",
  margin: "28px 0",
};

const footer = {
  color: "#9ca3af",
  fontSize: "12px",
  lineHeight: "18px",
  margin: "24px 0 0",
};

export function OrderNotificationEmail({
  referenceNumber,
  name,
  phone,
  email,
  address,
  note,
  lineItems,
  totals,
  viewOrderUrl,
}: OrderNotificationEmailProps) {
  const placeholderImg =
    viewOrderUrl ? `${new URL(viewOrderUrl).origin}/placeholder.svg` : "";
  return (
    <Html lang="tr">
      <Head />
      <Preview>Yeni sipariş: {referenceNumber}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Yeni sipariş</Heading>
          <Text style={{ ...value, marginBottom: "4px" }}>
            Referans: <strong>{referenceNumber}</strong>
          </Text>

          <Hr style={divider} />

          <Text style={label}>Firma / İsim</Text>
          <Text style={value}>{name}</Text>

          <Text style={label}>Telefon</Text>
          <Text style={value}>{phone}</Text>

          {email ? (
            <>
              <Text style={label}>E-posta</Text>
              <Text style={value}>{email}</Text>
            </>
          ) : null}

          {address ? (
            <>
              <Text style={label}>Adres</Text>
              <Text style={value}>{address}</Text>
            </>
          ) : null}

          {note ? (
            <>
              <Text style={label}>Sipariş notu</Text>
              <Text style={value}>{note}</Text>
            </>
          ) : null}

          <Text style={{ ...label, marginTop: "20px" }}>Ürünler</Text>
          <Section style={{ marginTop: "8px" }}>
            {lineItems.map((item, i) => (
              <Section
                key={i}
                style={{
                  padding: "12px 0",
                  borderBottom: i < lineItems.length - 1 ? "1px solid #e5e7eb" : "none",
                  display: "flex",
                  gap: "12px",
                  alignItems: "flex-start",
                }}
              >
                {(item.image || placeholderImg) ? (
                  <img
                    src={item.image || placeholderImg}
                    alt=""
                    width={48}
                    height={48}
                    style={{ borderRadius: "6px", objectFit: "cover", flexShrink: 0 }}
                  />
                ) : null}
                <Section style={{ flex: 1 }}>
                  <Text style={{ ...value, margin: 0, fontWeight: "500" }}>
                    {item.name}
                  </Text>
                  <Text style={{ ...value, margin: "4px 0 0", color: "#6b7280", fontSize: "13px" }}>
                    {item.quantity} adet · {item.price}
                  </Text>
                </Section>
              </Section>
            ))}
          </Section>

          <Section
            style={{
              marginTop: "16px",
              padding: "12px 16px",
              backgroundColor: "#f3f4f6",
              borderRadius: "6px",
            }}
          >
            <Text style={{ ...value, margin: "0 0 8px", fontSize: "13px", color: "#6b7280" }}>
              Toplam Ürün: <strong style={{ color: "#1a1a1a" }}>{totals.totalProductCount}</strong>
            </Text>
            <Text style={{ ...value, margin: "0 0 8px", fontSize: "13px", color: "#6b7280" }}>
              Toplam Adet: <strong style={{ color: "#1a1a1a" }}>{totals.totalQuantity}</strong>
            </Text>
            <Text
              style={{
                ...value,
                margin: "8px 0 0",
                paddingTop: "8px",
                borderTop: "1px solid #e5e7eb",
                fontSize: "14px",
                fontWeight: "600",
              }}
            >
              Toplam Fiyat: {totals.totalFormatted}
            </Text>
          </Section>

          <Section style={{ marginTop: "28px", textAlign: "center" as const }}>
            <Button href={viewOrderUrl} style={button}>
              Siparişi görüntüle
            </Button>
          </Section>

          <Hr style={divider} />
          <Text style={footer}>Bu e-posta Elif İş Eğitimi sipariş sisteminden gönderilmiştir.</Text>
        </Container>
      </Body>
    </Html>
  );
}

export default OrderNotificationEmail;
