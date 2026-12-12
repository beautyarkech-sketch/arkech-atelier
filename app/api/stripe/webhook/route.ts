import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { prisma, withDbTimeout } from "@/lib/prisma";
import { findOrderByNumber, updateOrderRecord } from "@/lib/data-store";
import { sendAdminOrderAlert, sendEmail } from "@/lib/email";
import { formatEURFromCents } from "@/lib/config";

function validSignature(payload: string, signature: string, secret: string) {
  const parts = signature.split(",");
  const t = parts.find((x) => x.startsWith("t="))?.slice(2);
  const sigs = parts.filter((x) => x.startsWith("v1=")).map((x) => x.slice(3));
  if (!t || !sigs.length) return false;

  const expected = createHmac("sha256", secret)
    .update(`${t}.${payload}`)
    .digest("hex");
  return (
    sigs.some((sig) => {
      try {
        return timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
      } catch {
        return false;
      }
    }) && Math.abs(Date.now() / 1000 - Number(t)) < 300
  );
}

export async function POST(request: Request) {
  const body = await request.text();
  const sig = request.headers.get("stripe-signature") || "";
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!secret || !validSignature(body, sig, secret)) {
    return new NextResponse("Firma Webhook non valida", { status: 400 });
  }

  const event = JSON.parse(body) as any;

  // Idempotency check if DB is online
  try {
    const already = await withDbTimeout(
      prisma.processedWebhook.findUnique({ where: { id: event.id } }),
      1200
    );
    if (already) {
      return NextResponse.json({ received: true, alreadyProcessed: true });
    }
  } catch {}

  if (
    event.type === "checkout.session.completed" ||
    event.type === "payment_intent.succeeded"
  ) {
    const obj = event.data?.object || {};
    const orderNumber = obj.metadata?.orderNumber;
    const orderId = obj.metadata?.orderId;

    if (orderNumber || orderId) {
      const updated = await updateOrderRecord(orderNumber || orderId, {
        status: "PAID",
        shippingStatus: "PROCESSING",
        paymentStatus: "succeeded",
        providerRef: obj.id,
      });

      const order = updated || (orderNumber ? await findOrderByNumber(orderNumber) : null);

      try {
        await withDbTimeout(
          prisma.processedWebhook.create({
            data: { id: event.id, eventType: event.type },
          }),
          1200
        );
      } catch {}

      if (order) {
        const items = order.items.map((i) => ({
          name: i.nameSnapshot,
          size: i.size,
          qty: i.quantity,
          price: formatEURFromCents(i.unitPriceCents * i.quantity),
        }));
        const totalFormatted = formatEURFromCents(order.totalCents);

        await Promise.allSettled([
          sendEmail("order_received", {
            to: order.email,
            orderNumber: order.number,
            items,
            totalFormatted,
          }),
          sendEmail("payment_confirmed", {
            to: order.email,
            orderNumber: order.number,
            totalFormatted,
          }),
          sendAdminOrderAlert({
            orderNumber: order.number,
            totalFormatted,
            paymentMethod: "Stripe (Pagamento confermato)",
            customerName: order.shippingJson?.fullName,
            customerEmail: order.email,
            customerPhone: order.shippingJson?.phone,
            shippingAddress: order.shippingJson,
            items,
          }),
        ]);
      }
    }
  }

  return NextResponse.json({ received: true });
}
