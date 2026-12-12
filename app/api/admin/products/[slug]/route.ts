import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { deleteProductRecord, updateProductRecord } from "@/lib/data-store";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  }

  const { slug } = await context.params;
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Dati non validi" }, { status: 400 });
  }

  const sizes =
    body.sizes === undefined
      ? undefined
      : Array.isArray(body.sizes)
      ? body.sizes.map((s: any) => String(s).trim()).filter(Boolean)
      : String(body.sizes)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

  const updated = await updateProductRecord(slug, {
    name: body.name !== undefined ? String(body.name).trim() : undefined,
    subtitle: body.subtitle !== undefined ? String(body.subtitle).trim() : undefined,
    price: body.price !== undefined ? Number(body.price) : undefined,
    category: body.category,
    gender: body.gender,
    collection: body.collection !== undefined ? String(body.collection).trim() : undefined,
    color: body.color !== undefined ? String(body.color).trim() : undefined,
    image: body.image !== undefined ? String(body.image).trim() : undefined,
    description: body.description !== undefined ? String(body.description).trim() : undefined,
    sizes,
    badge: body.badge !== undefined ? String(body.badge).trim() : undefined,
    stock: body.stock !== undefined ? Number(body.stock) : undefined,
    active: body.active !== undefined ? Boolean(body.active) : undefined,
  });

  if (!updated) {
    return NextResponse.json({ error: "Prodotto non trovato" }, { status: 404 });
  }

  return NextResponse.json({ product: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  }

  const { slug } = await context.params;
  const ok = await deleteProductRecord(slug);
  if (!ok) {
    return NextResponse.json({ error: "Prodotto non trovato" }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, slug });
}
