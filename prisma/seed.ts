import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { products } from "../lib/products";
import { SITE_INFO } from "../lib/config";

// Load .env if DATABASE_URL isn't already in process.env
if (!process.env.DATABASE_URL) {
  const envPath = path.join(process.cwd(), ".env");
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, "utf-8").split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
      const idx = trimmed.indexOf("=");
      const k = trimmed.slice(0, idx).trim();
      const v = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

const prisma = new PrismaClient();

async function main() {
  console.log(`Seeding ${products.length} products into Neon PostgreSQL...`);

  for (const p of products) {
    await prisma.productRecord.upsert({
      where: { slug: p.slug },
      update: {
        name: p.name,
        subtitle: p.subtitle || null,
        priceCents: Math.round(p.price * 100),
        category: p.category,
        gender: p.gender,
        collection: p.collection,
        color: p.color || null,
        image: p.image,
        description: p.description,
        sizes: p.sizes,
        badge: p.badge || null,
      },
      create: {
        slug: p.slug,
        name: p.name,
        subtitle: p.subtitle || null,
        priceCents: Math.round(p.price * 100),
        category: p.category,
        gender: p.gender,
        collection: p.collection,
        color: p.color || null,
        image: p.image,
        description: p.description,
        sizes: p.sizes,
        badge: p.badge || null,
        stock: 25,
        active: true,
      },
    });
  }

  const settings: Array<[string, string]> = [
    ["shipping_standard_cents", String(SITE_INFO.shipping.standardCents)],
    [
      "free_shipping_threshold_cents",
      String(SITE_INFO.shipping.freeThresholdCents),
    ],
    ["bank_beneficiary", SITE_INFO.bankDetails.beneficiary],
    ["bank_iban", SITE_INFO.bankDetails.iban],
    ["contact_email", SITE_INFO.email],
    ["whatsapp_number", SITE_INFO.whatsappNumber],
  ];

  for (const [key, value] of settings) {
    await prisma.siteSetting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
