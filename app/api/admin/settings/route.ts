import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { getStoreSettings, saveStoreSettings } from "@/lib/data-store";
import { isPayPalConfigured } from "@/lib/paypal";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  }

  const settings = await getStoreSettings();
  return NextResponse.json({
    settings,
    integrations: {
      database: !!process.env.DATABASE_URL,
      stripe:
        !!process.env.STRIPE_SECRET_KEY &&
        !process.env.STRIPE_SECRET_KEY.startsWith("sk_test_sample"),
      paypal: isPayPalConfigured(),
      resend: !!process.env.RESEND_API_KEY,
    },
  });
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Payload non valido" }, { status: 400 });
  }

  const updated = await saveStoreSettings({
    shippingStandardCents:
      body.shippingStandardCents !== undefined
        ? Number(body.shippingStandardCents)
        : undefined,
    freeShippingThresholdCents:
      body.freeShippingThresholdCents !== undefined
        ? Number(body.freeShippingThresholdCents)
        : undefined,
    bankBeneficiary: body.bankBeneficiary,
    bankIban: body.bankIban,
    contactEmail: body.contactEmail,
    whatsappNumber: body.whatsappNumber,
  });

  return NextResponse.json({ settings: updated });
}
