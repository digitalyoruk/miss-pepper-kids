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

export type OrderConfirmationEmailProps = {
  name: string;
  referenceNumber: string;
  viewOrderUrl: string;
  lineItems: OrderEmailLineItem[];
  totals: OrderEmailTotals;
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
  margin: "0 0 16px",
};

const text = {
  color: "#374151",
  fontSize: "15px",
  lineHeight: "24px",
  margin: "0 0 12px",
};

const refText = {
  color: "#1a1a1a",
  fontSize: "16px",
  fontWeight: "600" as const,
  margin: "0 0 24px",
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

export function OrderConfirmationEmail({
  name,
  referenceNumber,
  viewOrderUrl,
  lineItems,
  totals,
}: OrderConfirmationEmailProps) {
  const placeholderImg =
    viewOrderUrl ? `${new URL(viewOrderUrl).origin}/placeholder.svg` : "";
  return (
    <Html lang="tr">
      <Head />
      <Preview>Siparişiniz alındı – {referenceNumber}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Siparişiniz alındı</Heading>
          <Text style={text}>Sayın {name},</Text>
          <Text style={text}>
            Siparişiniz başarıyla oluşturuldu. Siparişinizi aşağıdaki bağlantıdan takip edebilirsiniz.
          </Text>
          <Text style={refText}>Referans numaranız: {referenceNumber}</Text>

          {lineItems.length > 0 && (
            <>
              <Text style={label}>Siparişinizdeki ürünler</Text>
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
                      <Text style={{ ...value, margin: 0, fontWeight: "500" }}>{item.name}</Text>
                      <Text
                        style={{ ...value, margin: "4px 0 0", color: "#6b7280", fontSize: "13px" }}
                      >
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
            </>
          )}

          <Section style={{ textAlign: "center" as const, marginTop: "24px" }}>
            <Button href={viewOrderUrl} style={button}>
              Siparişi görüntüle
            </Button>
          </Section>

          <Hr style={divider} />
          <Text style={footer}>Elif İş Eğitimi</Text>
        </Container>
      </Body>
    </Html>
  );
}

export default OrderConfirmationEmail;
