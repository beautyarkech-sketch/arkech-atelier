import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { deleteOrderRecord, updateOrderRecord } from "@/lib/data-store";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Payload non valido" }, { status: 400 });
  }

  const updated = await updateOrderRecord(id, {
    status: body.status,
    shippingStatus: body.shippingStatus,
    trackingNumber: body.trackingNumber,
    carrier: body.carrier,
    notes: body.notes,
    paymentStatus: body.paymentStatus,
  });

  if (!updated) {
    return NextResponse.json({ error: "Ordine non trovato" }, { status: 404 });
  }

  return NextResponse.json({ order: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  }

  const { id } = await context.params;
  const ok = await deleteOrderRecord(id);
  if (!ok) {
    return NextResponse.json({ error: "Ordine non trovato" }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, id });
}
