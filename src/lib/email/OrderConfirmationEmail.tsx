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

export type OrderConfirmationEmailProps = {
  name: string;
  referenceNumber: string;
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

export function OrderConfirmationEmail({
  name,
  referenceNumber,
  viewOrderUrl,
}: OrderConfirmationEmailProps) {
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

          <Section style={{ textAlign: "center" as const }}>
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
