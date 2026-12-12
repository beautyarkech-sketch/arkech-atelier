import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { listOrders } from "@/lib/data-store";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  }

  const { orders, storage } = await listOrders();
  const totalRevenueCents = orders
    .filter((o) => o.status !== "CANCELLED" && o.status !== "REFUNDED")
    .reduce((sum, o) => sum + o.totalCents, 0);

  return NextResponse.json({
    storage,
    kpis: {
      totalOrders: orders.length,
      totalRevenueCents,
      paidOrders: orders.filter((o) => o.status === "PAID").length,
      pendingOrders: orders.filter(
        (o) => o.status === "PENDING" || o.status === "PROCESSING"
      ).length,
    },
    orders,
  });
}
