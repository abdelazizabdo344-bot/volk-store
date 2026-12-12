import { asc } from "drizzle-orm";
import { CategoryForm, HomeForm, PaymentsForm, ShippingForm, StoreForm } from "@/components/admin/SettingsForms";
import { db, schema } from "@/lib/db";
import { requireAdmin } from "@/server/auth";
import { getCategories } from "@/server/catalog";
import { paymentProviderStatus } from "@/server/payments";
import { getSettings } from "@/server/settings";

export const metadata = { title: "الإعدادات" };

export default async function SettingsPage() {
  await requireAdmin("owner");
  const [s, zones, cats] = await Promise.all([getSettings(), db.select().from(schema.shippingZones).orderBy(asc(schema.shippingZones.sort)), getCategories()]);
  const prov = paymentProviderStatus();
  return (
    <div className="space-y-8 max-w-4xl">
      <h1 className="display text-4xl">الإعدادات</h1>
      <nav className="flex flex-wrap gap-2 text-sm">
        {[["#store", "المتجر"], ["#payments", "الدفع"], ["#shipping", "الشحن"], ["#home", "الرئيسية"], ["#categories", "الأقسام"]].map(([h, l]) => <a key={h} href={h} className="chip">{l}</a>)}
      </nav>
      <StoreForm s={s} />
      <PaymentsForm s={s} providers={{ card: prov.card, wallet: prov.wallet }} />
      <ShippingForm zones={zones} freeOver={s.shipping.freeShippingOver} />
      <HomeForm s={s} />
      <section id="categories" className="border border-line p-5 sm:p-6 scroll-mt-6">
        <h2 className="font-bold text-lg">الأقسام</h2>
        <p className="mt-1 text-sm text-mute">لو مفيش صورة للقسم، بتظهر صورة من أحدث منتج فيه.</p>
        {cats.map((c) => <CategoryForm key={c.id} c={c} />)}
      </section>
    </div>
  );
}
