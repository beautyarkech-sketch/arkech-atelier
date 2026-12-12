import { NextResponse } from "next/server";
import { getAdminCatalog } from "@/lib/data-store";

export async function GET() {
  const data = await getAdminCatalog();
  return NextResponse.json({
    products: data.products.filter((p) => p.active !== false),
  });
}
