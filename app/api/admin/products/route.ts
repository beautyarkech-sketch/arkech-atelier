import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { createProductRecord, getAdminCatalog } from "@/lib/data-store";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  }

  const data = await getAdminCatalog();
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body?.name || body.price === undefined) {
    return NextResponse.json(
      { error: "Nome e prezzo sono obbligatori." },
      { status: 400 }
    );
  }

  const slug =
    String(body.slug || body.name)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || `prodotto-${Date.now()}`;

  const sizes = Array.isArray(body.sizes)
    ? body.sizes.map((s: any) => String(s).trim()).filter(Boolean)
    : String(body.sizes || "S,M,L,XL")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  const result = await createProductRecord({
    slug,
    name: String(body.name).trim(),
    subtitle: body.subtitle ? String(body.subtitle).trim() : undefined,
    price: Number(body.price),
    category: body.category || "Completi",
    gender: body.gender || "Unisex",
    collection: String(body.collection || "Rebirth Collection").trim(),
    color: body.color ? String(body.color).trim() : undefined,
    image: String(body.image || "/images/products/IMG_0761.JPEG").trim(),
    image2: body.image2 ? String(body.image2).trim() : undefined,
    description: String(body.description || "Creazione esclusiva ARKECH ATELIER.").trim(),
    sizes: sizes.length > 0 ? sizes : ["S", "M", "L", "XL"],
    badge: body.badge ? String(body.badge).trim() : undefined,
    stock: Number.isFinite(Number(body.stock)) ? Number(body.stock) : 25,
    active: body.active !== false,
  });

  return NextResponse.json(result, { status: 201 });
}
