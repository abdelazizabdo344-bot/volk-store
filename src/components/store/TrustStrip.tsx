import Link from "next/link";
import { IconCash, IconExchange, IconTruck } from "@/components/Icons";
import { getDict } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";

/**
 * Cash on delivery, delivery across Egypt, exchange. Wording follows the store's own
 * checkout text and policy pages, so it never promises more than they say.
 * "band" sits under the home hero; "compact" sits under the buy buttons on a product.
 */
export function TrustStrip({ locale, cod, variant = "band" }: { locale: Locale; cod: boolean; variant?: "band" | "compact" }) {
  const dict = getDict(locale);
  const t = dict.trust;
  const readPolicy = dict.product.shippingLink;
  const items = [
    cod ? { key: "cod", Icon: IconCash, title: t.cod, body: t.codBody, href: null } : null,
    { key: "delivery", Icon: IconTruck, title: t.delivery, body: t.deliveryBody, href: `/${locale}/shipping-policy` },
    { key: "exchange", Icon: IconExchange, title: t.exchange, body: t.exchangeBody, href: `/${locale}/returns` },
  ].filter((x): x is NonNullable<typeof x> => x !== null);

  if (variant === "compact") {
    return (
      <ul className="mt-6 grid gap-3 text-sm" aria-label={t.label}>
        {items.map(({ key, Icon, title, href }) => (
          <li key={key} className="flex items-center gap-3">
            <Icon className="size-5 shrink-0" />
            {href ? (
              <Link href={href} className="font-semibold underline-offset-4 hover:underline">{title}</Link>
            ) : (
              <span className="font-semibold">{title}</span>
            )}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section aria-label={t.label} className="border-b border-line">
      <ul className={`container-x grid divide-y sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse divide-line ${items.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        {items.map(({ key, Icon, title, body, href }) => (
          <li key={key} className="flex items-start gap-4 py-5 sm:py-7 sm:px-6 first:sm:ps-0 last:sm:pe-0">
            <Icon className="size-7 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">{title}</p>
              <p className="mt-1 text-sm text-mute leading-relaxed">
                {body}
                {href ? (
                  <>
                    {" "}
                    <Link href={href} className="underline underline-offset-4 hover:text-ink">{readPolicy}</Link>
                  </>
                ) : null}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
