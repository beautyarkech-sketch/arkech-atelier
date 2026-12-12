import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { products as catalogProducts } from "@/lib/products";
import {
  createOrderRecord,
  getStoreSettings,
  PaymentMethodType,
  updateOrderRecord,
} from "@/lib/data-store";
import { createPayPalOrder } from "@/lib/paypal";
import { sendAdminOrderAlert, sendEmail } from "@/lib/email";
import { formatEURFromCents, SITE_INFO } from "@/lib/config";

type IncomingItem = {
  slug: string;
  size?: string;
  qty: number;
};

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body?.email || !Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { error: "Carrello o dati cliente non validi." },
        { status: 400 }
      );
    }

    const paymentMethod: PaymentMethodType = [
      "stripe",
      "paypal",
      "cod",
      "bank_transfer",
    ].includes(body.paymentMethod)
      ? body.paymentMethod
      : "stripe";

    const cleanItems: IncomingItem[] = body.items.map((x: any) => ({
      slug: String(x.slug || ""),
      size: String(x.size || "UNICA"),
      qty: Math.max(1, Math.min(50, Number(x.qty) || 1)),
    }));

    // Validate against authoritative catalog prices (never trust client price)
    const lines = cleanItems.map((ci) => {
      const product = catalogProducts.find((p) => p.slug === ci.slug);
      if (!product) {
        throw new Error(`Prodotto non trovato: ${ci.slug}`);
      }
      const unitPriceCents = Math.round(product.price * 100);
      return {
        productSlug: product.slug,
        nameSnapshot: product.name,
        size: ci.size || "UNICA",
        quantity: ci.qty,
        unitPriceCents,
      };
    });

    const subtotalCents = lines.reduce(
      (sum, l) => sum + l.unitPriceCents * l.quantity,
      0
    );

    const settings = await getStoreSettings();
    const shippingCents =
      subtotalCents >= settings.freeShippingThresholdCents
        ? 0
        : settings.shippingStandardCents;
    const discountCents = 0;
    const totalCents = Math.max(0, subtotalCents - discountCents) + shippingCents;

    const orderNumber = `AKA-${new Date().getFullYear()}-${randomUUID()
      .slice(0, 8)
      .toUpperCase()}`;

    const shipping = {
      fullName: String(body.shipping?.fullName || "").trim(),
      phone: String(body.shipping?.phone || "").trim(),
      address: String(body.shipping?.address || "").trim(),
      city: String(body.shipping?.city || "Milano").trim(),
      postalCode: String(body.shipping?.postalCode || "").trim(),
    };

    const email = String(body.email).trim().toLowerCase();
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;

    const formattedItems = lines.map((l) => ({
      name: l.nameSnapshot,
      size: l.size,
      qty: l.quantity,
      price: formatEURFromCents(l.unitPriceCents * l.quantity),
    }));
    const totalFormatted = formatEURFromCents(totalCents);

    // ------------------------------------------------------------------
    // OPTION C: CONTRASSEGNO (Cash on Delivery)
    // ------------------------------------------------------------------
    if (paymentMethod === "cod") {
      const { order } = await createOrderRecord({
        number: orderNumber,
        email,
        status: "PROCESSING",
        shippingStatus: "PROCESSING",
        paymentMethod: "cod",
        paymentStatus: "pending_cod",
        providerRef: `COD-${orderNumber}`,
        notes: "Pagamento alla consegna (Contrassegno) richiesto dal cliente.",
        subtotalCents,
        shippingCents,
        discountCents,
        totalCents,
        shippingJson: shipping,
        items: lines,
      });

      await Promise.allSettled([
        sendEmail("order_received", {
          to: email,
          orderNumber: order.number,
          items: formattedItems,
          totalFormatted,
        }),
        sendAdminOrderAlert({
          orderNumber: order.number,
          totalFormatted,
          paymentMethod: "Contrassegno (COD)",
          customerName: shipping.fullName || undefined,
          customerEmail: email,
          customerPhone: shipping.phone || undefined,
          shippingAddress: shipping,
          items: formattedItems,
          siteUrl,
        }),
      ]);

      return NextResponse.json({
        url: `${siteUrl}/checkout/success?order=${encodeURIComponent(
          order.number
        )}&method=cod`,
        orderNumber: order.number,
      });
    }

    // ------------------------------------------------------------------
    // OPTION D: BONIFICO BANCARIO SEPA (Virement Bancaire)
    // ------------------------------------------------------------------
    if (paymentMethod === "bank_transfer") {
      const bankDetails = {
        beneficiary: settings.bankBeneficiary || SITE_INFO.bankDetails.beneficiary,
        iban: settings.bankIban || SITE_INFO.bankDetails.iban,
        email: settings.contactEmail || SITE_INFO.email,
      };

      const { order } = await createOrderRecord({
        number: orderNumber,
        email,
        status: "PENDING",
        shippingStatus: "PENDING",
        paymentMethod: "bank_transfer",
        paymentStatus: "pending_transfer",
        providerRef: `BB-${orderNumber}`,
        notes: `Bonifico Bancario anticipato a favore di ${bankDetails.beneficiary} (IBAN: ${bankDetails.iban}). In attesa di contabile.`,
        subtotalCents,
        shippingCents,
        discountCents,
        totalCents,
        shippingJson: shipping,
        items: lines,
      });

      await Promise.allSettled([
        sendEmail("order_received", {
          to: email,
          orderNumber: order.number,
          items: formattedItems,
          totalFormatted,
          bankDetails,
        }),
        sendAdminOrderAlert({
          orderNumber: order.number,
          totalFormatted,
          paymentMethod: "Bonifico Bancario SEPA",
          customerName: shipping.fullName || undefined,
          customerEmail: email,
          customerPhone: shipping.phone || undefined,
          shippingAddress: shipping,
          items: formattedItems,
          siteUrl,
        }),
      ]);

      return NextResponse.json({
        url: `${siteUrl}/checkout/success?order=${encodeURIComponent(
          order.number
        )}&method=bank_transfer`,
        orderNumber: order.number,
      });
    }

    // ------------------------------------------------------------------
    // OPTION B: PAYPAL CHECKOUT
    // ------------------------------------------------------------------
    if (paymentMethod === "paypal") {
      const { order } = await createOrderRecord({
        number: orderNumber,
        email,
        status: "PENDING",
        shippingStatus: "PENDING",
        paymentMethod: "paypal",
        paymentStatus: "created",
        providerRef: `pp_init_${orderNumber}`,
        subtotalCents,
        shippingCents,
        discountCents,
        totalCents,
        shippingJson: shipping,
        items: lines,
      });

      const { approvalUrl, paypalOrderId } = await createPayPalOrder({
        order: { id: order.id, number: order.number, email },
        lines: lines.map((l) => ({
          name: l.nameSnapshot,
          priceCents: l.unitPriceCents,
          qty: l.quantity,
          size: l.size,
        })),
        subtotalCents,
        shippingCents,
        discountCents,
        totalCents,
        siteUrl,
      });

      await updateOrderRecord(order.id, { providerRef: paypalOrderId });

      return NextResponse.json({
        url: approvalUrl,
        orderNumber: order.number,
      });
    }

    // ------------------------------------------------------------------
    // OPTION A: STRIPE (Carte / Apple Pay / Google Pay)
    // ------------------------------------------------------------------
    const { order } = await createOrderRecord({
      number: orderNumber,
      email,
      status: "PENDING",
      shippingStatus: "PENDING",
      paymentMethod: "stripe",
      paymentStatus: "created",
      subtotalCents,
      shippingCents,
      discountCents,
      totalCents,
      shippingJson: shipping,
      items: lines,
    });

    const isStripeConfigured =
      !!process.env.STRIPE_SECRET_KEY &&
      !process.env.STRIPE_SECRET_KEY.startsWith("sk_test_sample");

    if (!isStripeConfigured) {
      await updateOrderRecord(order.id, {
        providerRef: `sim_${order.id}`,
        paymentStatus: "simulated",
        status: "PAID",
        shippingStatus: "PROCESSING",
      });

      await Promise.allSettled([
        sendEmail("order_received", {
          to: email,
          orderNumber: order.number,
          items: formattedItems,
          totalFormatted,
        }),
        sendAdminOrderAlert({
          orderNumber: order.number,
          totalFormatted,
          paymentMethod: "Stripe (Modalità Test / Simulazione)",
          customerName: shipping.fullName || undefined,
          customerEmail: email,
          customerPhone: shipping.phone || undefined,
          shippingAddress: shipping,
          items: formattedItems,
          siteUrl,
        }),
      ]);

      return NextResponse.json({
        url: `${siteUrl}/checkout/success?order=${encodeURIComponent(
          order.number
        )}&method=stripe&simulated=true`,
        orderNumber: order.number,
      });
    }

    const params = new URLSearchParams();
    params.set("mode", "payment");
    params.set(
      "success_url",
      `${siteUrl}/checkout/success?order=${encodeURIComponent(
        order.number
      )}&method=stripe&session_id={CHECKOUT_SESSION_ID}`
    );
    params.set("cancel_url", `${siteUrl}/checkout`);
    params.set("customer_email", email);
    params.set("metadata[orderId]", order.id);
    params.set("metadata[orderNumber]", order.number);

    lines.forEach((l, i) => {
      params.set(`line_items[${i}][price_data][currency]`, "eur");
      params.set(
        `line_items[${i}][price_data][product_data][name]`,
        `${l.nameSnapshot} (${l.size})`
      );
      params.set(
        `line_items[${i}][price_data][unit_amount]`,
        String(l.unitPriceCents)
      );
      params.set(`line_items[${i}][quantity]`, String(l.quantity));
    });

    if (shippingCents > 0) {
      const idx = lines.length;
      params.set(`line_items[${idx}][price_data][currency]`, "eur");
      params.set(
        `line_items[${idx}][price_data][product_data][name]`,
        "Spedizione Express Italia (GLS / DHL)"
      );
      params.set(
        `line_items[${idx}][price_data][unit_amount]`,
        String(shippingCents)
      );
      params.set(`line_items[${idx}][quantity]`, "1");
    }

    const stripeRes = await fetch(
      "https://api.stripe.com/v1/checkout/sessions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params.toString(),
      }
    );

    if (!stripeRes.ok) {
      const text = await stripeRes.text();
      await updateOrderRecord(order.id, { status: "CANCELLED" });
      return NextResponse.json(
        {
          error: "Impossibile inizializzare il pagamento Stripe.",
          detail: text.slice(0, 300),
        },
        { status: 502 }
      );
    }

    const sessionData = (await stripeRes.json()) as { id: string; url: string };
    await updateOrderRecord(order.id, {
      providerRef: sessionData.id,
    });

    return NextResponse.json({
      url: sessionData.url,
      orderNumber: order.number,
    });
  } catch (err) {
    console.error("Checkout API error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Errore durante la creazione del checkout.",
      },
      { status: 500 }
    );
  }
}
