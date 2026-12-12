import { NextResponse } from "next/server";
import { capturePayPalPayment } from "@/lib/paypal";
import { findOrderByNumber, updateOrderRecord } from "@/lib/data-store";
import { sendAdminOrderAlert, sendEmail } from "@/lib/email";
import { formatEURFromCents } from "@/lib/config";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");
  const orderNumber = searchParams.get("orderNumber");
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;

  if (!token || !orderNumber) {
    return NextResponse.redirect(
      `${siteUrl}/checkout?error=paypal_missing_parameters`
    );
  }

  try {
    const order = await findOrderByNumber(orderNumber);
    if (!order) {
      return NextResponse.redirect(`${siteUrl}/checkout?error=order_not_found`);
    }

    if (order.status === "PAID") {
      return NextResponse.redirect(
        `${siteUrl}/checkout/success?order=${encodeURIComponent(
          order.number
        )}&method=paypal`
      );
    }

    const captureResult = await capturePayPalPayment(token);
    if (captureResult.status !== "COMPLETED" && !token.startsWith("sim_pp_")) {
      return NextResponse.redirect(
        `${siteUrl}/checkout?error=paypal_capture_unsuccessful`
      );
    }

    await updateOrderRecord(order.number, {
      status: "PAID",
      shippingStatus: "PROCESSING",
      paymentStatus: token.startsWith("sim_pp_") ? "simulated" : "succeeded",
      providerRef: token,
    });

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
        paymentMethod: "PayPal",
        customerName: order.shippingJson?.fullName,
        customerEmail: order.email,
        customerPhone: order.shippingJson?.phone,
        shippingAddress: order.shippingJson,
        items,
        siteUrl,
      }),
    ]);

    return NextResponse.redirect(
      `${siteUrl}/checkout/success?order=${encodeURIComponent(
        order.number
      )}&method=paypal${token.startsWith("sim_pp_") ? "&simulated=true" : ""}`
    );
  } catch (err) {
    console.error("PayPal capture error:", err);
    return NextResponse.redirect(
      `${siteUrl}/checkout?error=paypal_processing_failed`
    );
  }
}
