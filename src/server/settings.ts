import "server-only";
import { eq } from "drizzle-orm";
import { cache } from "react";
import { db, schema } from "@/lib/db";
import { DEFAULT_SETTINGS, type StoreSettings } from "@/lib/settings-defaults";
import { paymentProviderStatus } from "./payments";

export const getSettings = cache(async (): Promise<StoreSettings> => {
  const rows = await db.select().from(schema.settings);
  const out = structuredClone(DEFAULT_SETTINGS) as Record<string, unknown>;
  for (const r of rows) {
    const def = (DEFAULT_SETTINGS as Record<string, unknown>)[r.key];
    if (def && typeof def === "object" && !Array.isArray(def)) out[r.key] = { ...def, ...(r.value as object) };
    else out[r.key] = r.value;
  }
  return out as StoreSettings;
});

export async function saveSetting<K extends keyof StoreSettings>(key: K, value: StoreSettings[K]) {
  await db
    .insert(schema.settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: schema.settings.key, set: { value, updatedAt: new Date() } });
}

export type PaymentMethodId = "cod" | "wallet" | "card";

/** Methods a customer may actually pick: switched on in the admin AND backed by a connected provider. */
export async function getAvailablePaymentMethods(): Promise<PaymentMethodId[]> {
  const s = await getSettings();
  const providers = paymentProviderStatus();
  const out: PaymentMethodId[] = [];
  if (s.payments.cod) out.push("cod");
  if (s.payments.wallet && providers.wallet) out.push("wallet");
  if (s.payments.card && providers.card) out.push("card");
  return out;
}

export async function getContentPage(slug: string) {
  return db.query.contentPages.findFirst({ where: eq(schema.contentPages.slug, slug) });
}
