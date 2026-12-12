import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { newAccessToken, newOrderNumber } from "@/lib/order-number";
import { normalizeEgPhone } from "@/lib/phone";
import type { CheckoutInput } from "@/schemas/checkout";
import { getAvailablePaymentMethods, getSettings } from "./settings";

const { orders, orderItems, orderEvents, variants, products, productImages, shippingZones } = schema;

export type OrderStatus = (typeof schema.orderStatus.enumValues)[number];
export const ORDER_STATUSES = schema.orderStatus.enumValues;

export class OrderError extends Error {
  constructor(public code: string, public details?: unknown) {
    super(code);
  }
}

export async function getShippingZones(onlyPriced = true) {
  const rows = await db.select().from(shippingZones).orderBy(asc(shippingZones.sort));
  return onlyPriced ? rows.filter((z) => z.active && z.fee !== null) : rows;
}

export type QuoteLine = {
  variantId: number;
  productId: number;
  slug: string;
  nameAr: string;
  nameEn: string;
  size: string;
  colorNameAr: string;
  colorNameEn: string;
  colorHex: string;
  unitPrice: number;
  quantity: number;
  available: number;
  image: string | null;
  problem: null | "unavailable" | "insufficient_stock";
};

/** Prices and stock come from the database only, never from the browser. */
export async function quoteCart(lines: { variantId: number; quantity: number }[], zoneId?: number | null) {
  const merged = new Map<number, number>();
  for (const l of lines) merged.set(l.variantId, (merged.get(l.variantId) ?? 0) + l.quantity);
  const ids = [...merged.keys()];
  const rows = ids.length
    ? await db
        .select({
          variantId: variants.id,
          productId: products.id,
          slug: products.slug,
          nameAr: products.nameAr,
          nameEn: products.nameEn,
          status: products.status,
          size: variants.size,
          colorKey: variants.colorKey,
          colorNameAr: variants.colorNameAr,
          colorNameEn: variants.colorNameEn,
          colorHex: variants.colorHex,
          price: products.price,
          stock: variants.stock,
        })
        .from(variants)
        .innerJoin(products, eq(products.id, variants.productId))
        .where(inArray(variants.id, ids))
    : [];
  const imgs = rows.length
    ? await db.select().from(productImages).where(inArray(productImages.productId, rows.map((r) => r.productId))).orderBy(asc(productImages.sort), asc(productImages.id))
    : [];

  const out: QuoteLine[] = [];
  for (const [variantId, quantity] of merged) {
    const r = rows.find((x) => x.variantId === variantId);
    if (!r || r.status !== "active") {
      out.push({ variantId, productId: 0, slug: "", nameAr: "", nameEn: "", size: "", colorNameAr: "", colorNameEn: "", colorHex: "#000", unitPrice: 0, quantity, available: 0, image: null, problem: "unavailable" });
      continue;
    }
    const pImgs = imgs.filter((i) => i.productId === r.productId);
    const img = pImgs.find((i) => i.colorKey === r.colorKey) ?? pImgs[0];
    out.push({
      variantId,
      productId: r.productId,
      slug: r.slug,
      nameAr: r.nameAr,
      nameEn: r.nameEn,
      size: r.size,
      colorNameAr: r.colorNameAr,
      colorNameEn: r.colorNameEn,
      colorHex: r.colorHex,
      unitPrice: r.price,
      quantity,
      available: r.stock,
      image: img?.url ?? null,
      problem: r.stock <= 0 ? "unavailable" : r.stock < quantity ? "insufficient_stock" : null,
    });
  }
  const subtotal = out.filter((l) => !l.problem).reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  let shippingFee: number | null = null;
  if (zoneId) {
    const zone = await db.query.shippingZones.findFirst({ where: eq(shippingZones.id, zoneId) });
    if (zone && zone.active && zone.fee !== null) {
      const s = await getSettings();
      shippingFee = s.shipping.freeShippingOver && subtotal >= s.shipping.freeShippingOver ? 0 : zone.fee;
    }
  }
  return { lines: out, subtotal, shippingFee, total: shippingFee === null ? null : subtotal + shippingFee };
}

export async function placeOrder(input: CheckoutInput, opts: { customerId?: number | null; isTest?: boolean } = {}) {
  const phone = normalizeEgPhone(input.phone);
  if (!phone) throw new OrderError("invalid_phone");
  const methods = await getAvailablePaymentMethods();
  if (!methods.includes(input.paymentMethod)) throw new OrderError("payment_method_unavailable");

  const quote = await quoteCart(input.items, input.zoneId);
  const bad = quote.lines.filter((l) => l.problem);
  if (bad.length) throw new OrderError("stock", bad.map((b) => ({ variantId: b.variantId, available: b.available })));
  if (quote.shippingFee === null || quote.total === null) throw new OrderError("invalid_zone");
  const zone = (await db.query.shippingZones.findFirst({ where: eq(shippingZones.id, input.zoneId) }))!;

  for (let attempt = 0; attempt < 5; attempt++) {
    const orderNumber = newOrderNumber();
    try {
      return await db.transaction(async (tx) => {
        // Reserve stock atomically: the row only updates if enough stock is left.
        for (const l of quote.lines) {
          const res = await tx
            .update(variants)
            .set({ stock: sql`${variants.stock} - ${l.quantity}` })
            .where(and(eq(variants.id, l.variantId), sql`${variants.stock} >= ${l.quantity}`))
            .returning({ id: variants.id });
          if (res.length === 0) throw new OrderError("stock", [{ variantId: l.variantId }]);
        }
        const [order] = await tx
          .insert(orders)
          .values({
            orderNumber,
            accessToken: newAccessToken(),
            customerId: opts.customerId ?? null,
            fullName: input.fullName,
            phone,
            email: input.email || null,
            zoneId: zone.id,
            governorate: input.locale === "ar" ? zone.nameAr : zone.nameEn,
            area: input.area,
            address: input.address,
            notes: input.notes || null,
            paymentMethod: input.paymentMethod,
            paymentStatus: input.paymentMethod === "cod" ? "unpaid" : "pending",
            subtotal: quote.subtotal,
            shippingFee: quote.shippingFee!,
            total: quote.total!,
            locale: input.locale,
            isTest: opts.isTest ?? false,
          })
          .returning();
        await tx.insert(orderItems).values(
          quote.lines.map((l) => ({
            orderId: order.id,
            productId: l.productId,
            variantId: l.variantId,
            nameAr: l.nameAr,
            nameEn: l.nameEn,
            size: l.size,
            colorNameAr: l.colorNameAr,
            colorNameEn: l.colorNameEn,
            unitPrice: l.unitPrice,
            quantity: l.quantity,
            imageUrl: l.image,
          })),
        );
        await tx.insert(orderEvents).values({ orderId: order.id, status: "pending_review", actor: "customer" });
        return { order, lines: quote.lines };
      });
    } catch (e) {
      const unique = e instanceof Error && "code" in e && (e as { code?: string }).code === "23505";
      if (unique && attempt < 4) continue; // order number collision: try a new one
      throw e;
    }
  }
  throw new OrderError("could_not_create");
}

export async function getOrderForCustomerView(orderNumber: string, token: string) {
  const o = await db.query.orders.findFirst({
    where: eq(orders.orderNumber, orderNumber),
    with: { items: true, events: { orderBy: [asc(orderEvents.createdAt)] } },
  });
  if (!o || o.accessToken.length !== token.length) return null;
  const { timingSafeEqual } = await import("node:crypto");
  if (!timingSafeEqual(Buffer.from(o.accessToken), Buffer.from(token))) return null;
  return o;
}

export async function trackOrder(orderNumber: string, phoneRaw: string) {
  const phone = normalizeEgPhone(phoneRaw);
  if (!phone) return null;
  return db.query.orders.findFirst({
    where: and(eq(orders.orderNumber, orderNumber.trim().toUpperCase()), eq(orders.phone, phone)),
    with: { items: true, events: { orderBy: [asc(orderEvents.createdAt)] } },
  });
}

export async function getCustomerOrders(customerId: number) {
  return db.query.orders.findMany({
    where: eq(orders.customerId, customerId),
    orderBy: [desc(orders.createdAt)],
    with: { items: true },
    limit: 50,
  });
}

/** Admin: move an order to a new status. Cancelling puts the stock back once. */
export async function updateOrderStatus(orderId: number, status: OrderStatus, actor: string, note?: string) {
  return db.transaction(async (tx) => {
    const [o] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!o) throw new OrderError("not_found");
    if (o.status === status) return o;
    if (o.status === "cancelled") throw new OrderError("already_cancelled");
    if (status === "cancelled") {
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
      for (const it of items) {
        if (it.variantId) await tx.update(variants).set({ stock: sql`${variants.stock} + ${it.quantity}` }).where(eq(variants.id, it.variantId));
      }
    }
    const [updated] = await tx.update(orders).set({ status, updatedAt: new Date() }).where(eq(orders.id, orderId)).returning();
    await tx.insert(orderEvents).values({ orderId, status, actor, note: note || null });
    return updated;
  });
}
