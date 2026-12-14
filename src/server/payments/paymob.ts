import "server-only";
import crypto from "node:crypto";

/**
 * Paymob adapter (Unified Intention API + hosted Unified Checkout).
 * Docs: developers.paymob.com > Intention APIs, and Webhook (Callbacks) & HMAC.
 * NOTE: written against Paymob's published docs; it has not been run against a live
 * Paymob account yet. Test it in Paymob's test mode before switching cards or wallets on.
 */
const API = "https://accept.paymob.com";

const env = () => ({
  secret: process.env.PAYMOB_SECRET_KEY ?? "",
  publicKey: process.env.PAYMOB_PUBLIC_KEY ?? "",
  hmac: process.env.PAYMOB_HMAC_SECRET ?? "",
  card: process.env.PAYMOB_CARD_INTEGRATION_ID ?? "",
  wallet: process.env.PAYMOB_WALLET_INTEGRATION_ID ?? "",
});

export function isConfigured(method: "card" | "wallet") {
  const e = env();
  return Boolean(e.secret && e.publicKey && e.hmac && e[method]);
}

export type StartPaymentInput = {
  method: "card" | "wallet";
  orderNumber: string;
  amountEgp: number;
  customer: { fullName: string; phone: string; email?: string | null; governorate: string; address: string };
  items: { name: string; unitPriceEgp: number; quantity: number }[];
  shippingEgp: number;
  siteUrl: string;
};

export async function createCheckout(input: StartPaymentInput): Promise<{ redirectUrl: string; reference: string }> {
  const e = env();
  if (!isConfigured(input.method)) throw new Error("PAYMOB_NOT_CONFIGURED");
  const [first, ...rest] = input.customer.fullName.trim().split(/\s+/);
  const items = input.items.map((i) => ({
    name: i.name.slice(0, 50),
    amount: i.unitPriceEgp * 100,
    quantity: i.quantity,
    description: i.name.slice(0, 255),
  }));
  if (input.shippingEgp > 0) items.push({ name: "Shipping", amount: input.shippingEgp * 100, quantity: 1, description: "Shipping" });
  // Paymob wants the items to add up to the amount. With a discount or store credit they don't,
  // so send the order as one line instead.
  const itemsSum = items.reduce((s, i) => s + i.amount * i.quantity, 0);
  if (itemsSum !== input.amountEgp * 100) {
    items.splice(0, items.length, { name: `VOLK order ${input.orderNumber}`.slice(0, 50), amount: input.amountEgp * 100, quantity: 1, description: `VOLK order ${input.orderNumber}` });
  }

  const res = await fetch(`${API}/v1/intention/`, {
    method: "POST",
    headers: { Authorization: `Token ${e.secret}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: input.amountEgp * 100,
      currency: "EGP",
      payment_methods: [Number(e[input.method])],
      items,
      billing_data: {
        first_name: first || "NA",
        last_name: rest.join(" ") || "NA",
        phone_number: input.customer.phone,
        email: input.customer.email || "NA@volk.invalid",
        street: input.customer.address.slice(0, 100),
        city: input.customer.governorate,
        country: "EG",
        building: "NA",
        floor: "NA",
        apartment: "NA",
      },
      special_reference: input.orderNumber,
      notification_url: `${input.siteUrl}/api/payments/paymob/webhook`,
      redirection_url: `${input.siteUrl}/api/payments/paymob/return`,
    }),
  });
  if (!res.ok) throw new Error(`PAYMOB_INTENTION_FAILED_${res.status}`);
  const data = (await res.json()) as { client_secret: string; id: string };
  return {
    redirectUrl: `${API}/unifiedcheckout/?publicKey=${encodeURIComponent(e.publicKey)}&clientSecret=${encodeURIComponent(data.client_secret)}`,
    reference: String(data.id),
  };
}

const KEYS_POST = [
  "amount_cents", "created_at", "currency", "error_occured", "has_parent_transaction", "id",
  "integration_id", "is_3d_secure", "is_auth", "is_capture", "is_refunded", "is_standalone_payment",
  "is_voided", "order.id", "owner", "pending", "source_data.pan", "source_data.sub_type",
  "source_data.type", "success",
];
const KEYS_GET = KEYS_POST.map((k) => (k === "order.id" ? "order" : k));

function pick(obj: Record<string, unknown>, path: string): string {
  const v = path.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj);
  return v === undefined || v === null ? "" : String(v);
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

/** Verifies the HMAC of a "transaction processed" (POST) callback. */
export function verifyProcessedCallback(obj: Record<string, unknown>, hmac: string) {
  const secret = env().hmac;
  if (!secret || !hmac) return false;
  const str = KEYS_POST.map((k) => pick(obj, k)).join("");
  const digest = crypto.createHmac("sha512", secret).update(str).digest("hex");
  return safeEqual(digest, hmac.toLowerCase());
}

/** Verifies the HMAC of a "transaction response" (GET redirect) callback. */
export function verifyResponseCallback(params: URLSearchParams) {
  const secret = env().hmac;
  const hmac = params.get("hmac") ?? "";
  if (!secret || !hmac) return false;
  const str = KEYS_GET.map((k) => params.get(k) ?? "").join("");
  const digest = crypto.createHmac("sha512", secret).update(str).digest("hex");
  return safeEqual(digest, hmac.toLowerCase());
}
