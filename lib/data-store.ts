import fs from "node:fs";
import path from "node:path";
import { products as staticProducts, Product } from "@/lib/products";
import { prisma, withDbTimeout } from "@/lib/prisma";
import { SITE_INFO } from "@/lib/config";

export type PaymentMethodType = "stripe" | "paypal" | "cod" | "bank_transfer";

export type StoredOrderItem = {
  productSlug: string;
  nameSnapshot: string;
  size: string;
  quantity: number;
  unitPriceCents: number;
};

export type StoredOrder = {
  id: string;
  number: string;
  email: string;
  status: string;
  shippingStatus: string;
  trackingNumber?: string | null;
  carrier?: string | null;
  notes?: string | null;
  paymentMethod: string;
  paymentStatus: string;
  providerRef?: string | null;
  subtotalCents: number;
  shippingCents: number;
  discountCents: number;
  totalCents: number;
  shippingJson: {
    fullName?: string;
    phone?: string;
    address?: string;
    city?: string;
    postalCode?: string;
  };
  items: StoredOrderItem[];
  createdAt: string;
};

export type StoreSettings = {
  shippingStandardCents: number;
  freeShippingThresholdCents: number;
  bankBeneficiary: string;
  bankIban: string;
  contactEmail: string;
  whatsappNumber: string;
};

const DATA_DIR = path.join(process.cwd(), "data");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");
const SETTINGS_FILE = path.join(DATA_DIR, "settings.json");

let memOrders: StoredOrder[] = [];
let memSettings: StoreSettings = {
  shippingStandardCents: SITE_INFO.shipping.standardCents,
  freeShippingThresholdCents: SITE_INFO.shipping.freeThresholdCents,
  bankBeneficiary: SITE_INFO.bankDetails.beneficiary,
  bankIban: SITE_INFO.bankDetails.iban,
  contactEmail: SITE_INFO.email,
  whatsappNumber: SITE_INFO.whatsappNumber,
};

function ensureDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  } catch {}
}

function readLocalOrders(): StoredOrder[] {
  try {
    if (fs.existsSync(ORDERS_FILE)) {
      return JSON.parse(fs.readFileSync(ORDERS_FILE, "utf-8"));
    }
  } catch {}
  return memOrders;
}

function writeLocalOrders(orders: StoredOrder[]) {
  memOrders = orders;
  try {
    ensureDir();
    fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), "utf-8");
  } catch {}
}

export async function getStoreSettings(): Promise<StoreSettings> {
  try {
    const rows = await withDbTimeout(prisma.siteSetting.findMany(), 1200);
    if (rows.length > 0) {
      const map = new Map(rows.map((r) => [r.key, r.value]));
      return {
        shippingStandardCents: Number(
          map.get("shipping_standard_cents") || SITE_INFO.shipping.standardCents
        ),
        freeShippingThresholdCents: Number(
          map.get("free_shipping_threshold_cents") ||
            SITE_INFO.shipping.freeThresholdCents
        ),
        bankBeneficiary:
          map.get("bank_beneficiary") || SITE_INFO.bankDetails.beneficiary,
        bankIban: map.get("bank_iban") || SITE_INFO.bankDetails.iban,
        contactEmail: map.get("contact_email") || SITE_INFO.email,
        whatsappNumber: map.get("whatsapp_number") || SITE_INFO.whatsappNumber,
      };
    }
  } catch {}

  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      return {
        ...memSettings,
        ...JSON.parse(fs.readFileSync(SETTINGS_FILE, "utf-8")),
      };
    }
  } catch {}
  return memSettings;
}

export async function saveStoreSettings(
  next: Partial<StoreSettings>
): Promise<StoreSettings> {
  const current = await getStoreSettings();
  const merged = { ...current, ...next };
  memSettings = merged;

  try {
    const pairs: Array<[string, string]> = [
      ["shipping_standard_cents", String(merged.shippingStandardCents)],
      [
        "free_shipping_threshold_cents",
        String(merged.freeShippingThresholdCents),
      ],
      ["bank_beneficiary", merged.bankBeneficiary],
      ["bank_iban", merged.bankIban],
      ["contact_email", merged.contactEmail],
      ["whatsapp_number", merged.whatsappNumber],
    ];
    await withDbTimeout(
      Promise.all(
        pairs.map(([key, value]) =>
          prisma.siteSetting.upsert({
            where: { key },
            update: { value },
            create: { key, value },
          })
        )
      ),
      1500
    );
    return merged;
  } catch {}

  try {
    ensureDir();
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(merged, null, 2), "utf-8");
  } catch {}
  return merged;
}

export async function listOrders(): Promise<{
  orders: StoredOrder[];
  storage: "database" | "local";
}> {
  try {
    const rows = await withDbTimeout(
      prisma.order.findMany({
        include: { items: true, payment: true },
        orderBy: { createdAt: "desc" },
      }),
      1500
    );
    return {
      storage: "database",
      orders: rows.map((r) => ({
        id: r.id,
        number: r.number,
        email: r.email,
        status: r.status,
        shippingStatus: r.shippingStatus,
        trackingNumber: r.trackingNumber,
        carrier: r.carrier,
        notes: r.notes,
        paymentMethod: r.paymentMethod,
        paymentStatus: r.payment?.status || "pending",
        providerRef: r.payment?.providerRef || null,
        subtotalCents: r.subtotalCents,
        shippingCents: r.shippingCents,
        discountCents: r.discountCents,
        totalCents: r.totalCents,
        shippingJson: (r.shippingJson as any) || {},
        items: r.items.map((i) => ({
          productSlug: i.productSlug,
          nameSnapshot: i.nameSnapshot,
          size: i.size,
          quantity: i.quantity,
          unitPriceCents: i.unitPriceCents,
        })),
        createdAt: r.createdAt.toISOString(),
      })),
    };
  } catch {
    return { storage: "local", orders: readLocalOrders() };
  }
}

export async function createOrderRecord(
  input: Omit<StoredOrder, "id" | "createdAt">
): Promise<{ order: StoredOrder; storage: "database" | "local" }> {
  try {
    const created = await withDbTimeout(
      prisma.order.create({
        data: {
          number: input.number,
          email: input.email,
          status: input.status as any,
          shippingStatus: input.shippingStatus,
          notes: input.notes || null,
          paymentMethod: input.paymentMethod,
          subtotalCents: input.subtotalCents,
          shippingCents: input.shippingCents,
          discountCents: input.discountCents,
          totalCents: input.totalCents,
          shippingJson: input.shippingJson as any,
          items: {
            create: input.items.map((i) => ({
              productSlug: i.productSlug,
              nameSnapshot: i.nameSnapshot,
              size: i.size,
              quantity: i.quantity,
              unitPriceCents: i.unitPriceCents,
            })),
          },
          payment: {
            create: {
              provider: input.paymentMethod,
              providerRef: input.providerRef || null,
              status: input.paymentStatus,
              amountCents: input.totalCents,
            },
          },
        },
        include: { items: true, payment: true },
      }),
      1500
    );

    return {
      storage: "database",
      order: {
        ...input,
        id: created.id,
        createdAt: created.createdAt.toISOString(),
      },
    };
  } catch {
    const order: StoredOrder = {
      ...input,
      id: `loc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    const existing = readLocalOrders();
    writeLocalOrders([order, ...existing]);
    return { storage: "local", order };
  }
}

export async function updateOrderRecord(
  idOrNumber: string,
  patch: Partial<{
    status: string;
    shippingStatus: string;
    trackingNumber: string | null;
    carrier: string | null;
    notes: string | null;
    paymentStatus: string;
    providerRef: string | null;
  }>
): Promise<StoredOrder | null> {
  try {
    const existing = await withDbTimeout(
      prisma.order.findFirst({
        where: { OR: [{ id: idOrNumber }, { number: idOrNumber }] },
        include: { items: true, payment: true },
      }),
      1500
    );
    if (existing) {
      const updated = await prisma.order.update({
        where: { id: existing.id },
        data: {
          status: (patch.status as any) ?? undefined,
          shippingStatus: patch.shippingStatus ?? undefined,
          trackingNumber:
            patch.trackingNumber !== undefined ? patch.trackingNumber : undefined,
          carrier: patch.carrier !== undefined ? patch.carrier : undefined,
          notes: patch.notes !== undefined ? patch.notes : undefined,
        },
        include: { items: true, payment: true },
      });
      if (patch.paymentStatus !== undefined || patch.providerRef !== undefined) {
        await prisma.payment.upsert({
          where: { orderId: existing.id },
          update: {
            status: patch.paymentStatus ?? existing.payment?.status ?? "pending",
            providerRef:
              patch.providerRef !== undefined
                ? patch.providerRef
                : existing.payment?.providerRef ?? null,
          },
          create: {
            orderId: existing.id,
            provider: existing.paymentMethod,
            status: patch.paymentStatus || "pending",
            providerRef: patch.providerRef || null,
            amountCents: existing.totalCents,
          },
        });
      }
      return {
        id: updated.id,
        number: updated.number,
        email: updated.email,
        status: updated.status,
        shippingStatus: updated.shippingStatus,
        trackingNumber: updated.trackingNumber,
        carrier: updated.carrier,
        notes: updated.notes,
        paymentMethod: updated.paymentMethod,
        paymentStatus:
          patch.paymentStatus ?? updated.payment?.status ?? "pending",
        providerRef: patch.providerRef ?? updated.payment?.providerRef ?? null,
        subtotalCents: updated.subtotalCents,
        shippingCents: updated.shippingCents,
        discountCents: updated.discountCents,
        totalCents: updated.totalCents,
        shippingJson: (updated.shippingJson as any) || {},
        items: updated.items.map((i) => ({
          productSlug: i.productSlug,
          nameSnapshot: i.nameSnapshot,
          size: i.size,
          quantity: i.quantity,
          unitPriceCents: i.unitPriceCents,
        })),
        createdAt: updated.createdAt.toISOString(),
      };
    }
  } catch {}

  const orders = readLocalOrders();
  const idx = orders.findIndex(
    (o) => o.id === idOrNumber || o.number === idOrNumber
  );
  if (idx < 0) return null;
  orders[idx] = {
    ...orders[idx],
    ...patch,
  };
  writeLocalOrders(orders);
  return orders[idx];
}

export async function findOrderByNumber(
  orderNumber: string
): Promise<StoredOrder | null> {
  const { orders } = await listOrders();
  return orders.find((o) => o.number === orderNumber) || null;
}

export type ManagedProduct = Product & {
  stock: number;
  active: boolean;
};

const PRODUCTS_FILE = path.join(DATA_DIR, "products.json");
let memProducts: ManagedProduct[] | null = null;

function readLocalProducts(): ManagedProduct[] {
  try {
    if (fs.existsSync(PRODUCTS_FILE)) {
      return JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf-8"));
    }
  } catch {}
  if (memProducts) return memProducts;
  return staticProducts.map((p) => ({ ...p, stock: 25, active: true }));
}

function writeLocalProducts(items: ManagedProduct[]) {
  memProducts = items;
  try {
    ensureDir();
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(items, null, 2), "utf-8");
  } catch {}
}

export async function getAdminCatalog(): Promise<{
  products: ManagedProduct[];
  storage: "database" | "local";
}> {
  try {
    const dbProducts = await withDbTimeout(
      prisma.productRecord.findMany({ orderBy: { createdAt: "desc" } }),
      1200
    );
    if (dbProducts.length > 0) {
      return {
        storage: "database",
        products: dbProducts.map((p) => ({
          slug: p.slug,
          name: p.name,
          subtitle: p.subtitle || undefined,
          price: p.priceCents / 100,
          category: p.category as any,
          gender: p.gender as any,
          collection: p.collection,
          color: p.color || undefined,
          image: p.image,
          description: p.description,
          sizes: p.sizes,
          badge: p.badge || undefined,
          stock: p.stock,
          active: p.active,
        })),
      };
    }
  } catch {}

  return {
    storage: "local",
    products: readLocalProducts(),
  };
}

export async function createProductRecord(
  input: ManagedProduct
): Promise<{ product: ManagedProduct; storage: "database" | "local" }> {
  const clean: ManagedProduct = {
    ...input,
    slug: input.slug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, ""),
    price: Number(input.price) || 0,
    stock: Number.isFinite(Number(input.stock)) ? Number(input.stock) : 25,
    active: input.active !== false,
    sizes:
      Array.isArray(input.sizes) && input.sizes.length > 0
        ? input.sizes
        : ["S", "M", "L", "XL"],
    gallery: input.gallery?.length ? input.gallery : [input.image],
    thumbnails: input.thumbnails?.length ? input.thumbnails : [input.image],
  };

  try {
    await withDbTimeout(
      prisma.productRecord.create({
        data: {
          slug: clean.slug,
          name: clean.name,
          subtitle: clean.subtitle || null,
          priceCents: Math.round(clean.price * 100),
          category: clean.category,
          gender: clean.gender,
          collection: clean.collection,
          color: clean.color || null,
          image: clean.image,
          description: clean.description,
          sizes: clean.sizes,
          badge: clean.badge || null,
          stock: clean.stock,
          active: clean.active,
        },
      }),
      1500
    );
    return { product: clean, storage: "database" };
  } catch {}

  const list = readLocalProducts();
  if (list.some((p) => p.slug === clean.slug)) {
    clean.slug = `${clean.slug}-${Date.now().toString().slice(-4)}`;
  }
  writeLocalProducts([clean, ...list]);
  return { product: clean, storage: "local" };
}

export async function updateProductRecord(
  slug: string,
  patch: Partial<ManagedProduct>
): Promise<ManagedProduct | null> {
  try {
    const existing = await withDbTimeout(
      prisma.productRecord.findUnique({ where: { slug } }),
      1200
    );
    if (existing) {
      const updated = await prisma.productRecord.update({
        where: { slug },
        data: {
          name: patch.name ?? undefined,
          subtitle: patch.subtitle !== undefined ? patch.subtitle || null : undefined,
          priceCents:
            patch.price !== undefined
              ? Math.round(Number(patch.price) * 100)
              : undefined,
          category: patch.category ?? undefined,
          gender: patch.gender ?? undefined,
          collection: patch.collection ?? undefined,
          color: patch.color !== undefined ? patch.color || null : undefined,
          image: patch.image ?? undefined,
          description: patch.description ?? undefined,
          sizes: patch.sizes ?? undefined,
          badge: patch.badge !== undefined ? patch.badge || null : undefined,
          stock:
            patch.stock !== undefined ? Number(patch.stock) : undefined,
          active: patch.active !== undefined ? patch.active : undefined,
        },
      });
      return {
        slug: updated.slug,
        name: updated.name,
        subtitle: updated.subtitle || undefined,
        price: updated.priceCents / 100,
        category: updated.category as any,
        gender: updated.gender as any,
        collection: updated.collection,
        color: updated.color || undefined,
        image: updated.image,
        description: updated.description,
        sizes: updated.sizes,
        badge: updated.badge || undefined,
        stock: updated.stock,
        active: updated.active,
      };
    }
  } catch {}

  const list = readLocalProducts();
  const idx = list.findIndex((p) => p.slug === slug);
  if (idx < 0) return null;
  const merged: ManagedProduct = {
    ...list[idx],
    ...patch,
    slug: list[idx].slug,
    price:
      patch.price !== undefined ? Number(patch.price) : list[idx].price,
    stock:
      patch.stock !== undefined ? Number(patch.stock) : list[idx].stock,
  };
  list[idx] = merged;
  writeLocalProducts(list);
  return merged;
}

export async function deleteProductRecord(slug: string): Promise<boolean> {
  try {
    await withDbTimeout(
      prisma.productRecord.delete({ where: { slug } }),
      1200
    );
    return true;
  } catch {}

  const list = readLocalProducts();
  const next = list.filter((p) => p.slug !== slug);
  if (next.length === list.length) return false;
  writeLocalProducts(next);
  return true;
}

export async function deleteOrderRecord(idOrNumber: string): Promise<boolean> {
  try {
    const existing = await withDbTimeout(
      prisma.order.findFirst({
        where: { OR: [{ id: idOrNumber }, { number: idOrNumber }] },
      }),
      1200
    );
    if (existing) {
      await prisma.order.delete({ where: { id: existing.id } });
      return true;
    }
  } catch {}

  const list = readLocalOrders();
  const next = list.filter(
    (o) => o.id !== idOrNumber && o.number !== idOrNumber
  );
  if (next.length === list.length) return false;
  writeLocalOrders(next);
  return true;
}
