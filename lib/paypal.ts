/**
 * PayPal REST API v2 integration for Arkech Atelier
 * Supports Sandbox and Live modes, as well as dev/demo simulation fallback.
 */

const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID;
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET;
const PAYPAL_MODE = process.env.PAYPAL_MODE || "sandbox";

const PAYPAL_BASE_URL =
  PAYPAL_MODE === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";

export function isPayPalConfigured(): boolean {
  return (
    !!PAYPAL_CLIENT_ID &&
    !!PAYPAL_CLIENT_SECRET &&
    !PAYPAL_CLIENT_ID.startsWith("sandbox_sample") &&
    !PAYPAL_CLIENT_ID.startsWith("pk_test_sample")
  );
}

export async function getPayPalAccessToken(): Promise<string> {
  if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) {
    throw new Error("PayPal client credentials not configured");
  }

  const credentials = Buffer.from(
    `${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`
  ).toString("base64");
  const res = await fetch(`${PAYPAL_BASE_URL}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`PayPal OAuth error (${res.status}): ${errorText}`);
  }

  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

export async function createPayPalOrder({
  order,
  lines,
  subtotalCents,
  shippingCents,
  discountCents,
  totalCents,
  siteUrl,
}: {
  order: { id: string; number: string; email: string };
  lines: Array<{ name: string; priceCents: number; qty: number; size?: string }>;
  subtotalCents: number;
  shippingCents: number;
  discountCents: number;
  totalCents: number;
  siteUrl: string;
}): Promise<{ approvalUrl: string; paypalOrderId: string }> {
  if (!isPayPalConfigured()) {
    const mockId = `sim_pp_${order.id.slice(0, 12)}`;
    const approvalUrl = `${siteUrl}/api/paypal/capture?token=${encodeURIComponent(
      mockId
    )}&orderNumber=${encodeURIComponent(order.number)}&simulated=true`;
    return { approvalUrl, paypalOrderId: mockId };
  }

  const accessToken = await getPayPalAccessToken();

  const payload = {
    intent: "CAPTURE",
    purchase_units: [
      {
        reference_id: order.id,
        custom_id: order.id,
        invoice_id: order.number,
        description: `Arkech Atelier Ordine #${order.number}`,
        amount: {
          currency_code: "EUR",
          value: (totalCents / 100).toFixed(2),
          breakdown: {
            item_total: {
              currency_code: "EUR",
              value: (subtotalCents / 100).toFixed(2),
            },
            shipping: {
              currency_code: "EUR",
              value: (shippingCents / 100).toFixed(2),
            },
            discount: {
              currency_code: "EUR",
              value: (discountCents / 100).toFixed(2),
            },
          },
        },
        items: lines.map((l) => ({
          name: `${l.name}${l.size ? ` (${l.size})` : ""}`.slice(0, 120),
          quantity: String(l.qty),
          unit_amount: {
            currency_code: "EUR",
            value: (l.priceCents / 100).toFixed(2),
          },
          category: "PHYSICAL_GOODS",
        })),
      },
    ],
    application_context: {
      brand_name: "Arkech Atelier",
      locale: "it-IT",
      landing_page: "BILLING",
      shipping_preference: "NO_SHIPPING",
      user_action: "PAY_NOW",
      return_url: `${siteUrl}/api/paypal/capture?orderNumber=${encodeURIComponent(
        order.number
      )}`,
      cancel_url: `${siteUrl}/checkout`,
    },
  };

  const res = await fetch(`${PAYPAL_BASE_URL}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`PayPal Order creation failed (${res.status}): ${errorText}`);
  }

  const data = (await res.json()) as {
    id: string;
    links?: Array<{ rel: string; href: string }>;
  };
  const approveLink = data.links?.find((l) => l.rel === "approve");
  if (!approveLink?.href) {
    throw new Error("PayPal approval link not found in response");
  }

  return { approvalUrl: approveLink.href, paypalOrderId: data.id };
}

export async function capturePayPalPayment(
  orderId: string
): Promise<{ status: string; id: string }> {
  if (orderId.startsWith("sim_pp_")) {
    return { status: "COMPLETED", id: orderId };
  }

  const accessToken = await getPayPalAccessToken();
  const res = await fetch(
    `${PAYPAL_BASE_URL}/v2/checkout/orders/${orderId}/capture`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    }
  );

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`PayPal Capture failed (${res.status}): ${errorText}`);
  }

  const data = (await res.json()) as { status: string; id: string };
  return data;
}
