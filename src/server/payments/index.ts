import "server-only";
import * as paymob from "./paymob";

/**
 * Payment providers. A method only shows at checkout when:
 *  1. its provider has credentials in the environment (checked here), and
 *  2. the owner switched it on in Admin > Settings.
 * Cash on delivery needs no provider.
 */
export function paymentProviderStatus() {
  return { cod: true, card: paymob.isConfigured("card"), wallet: paymob.isConfigured("wallet") };
}

export type OnlineMethod = "card" | "wallet";

export async function startOnlinePayment(input: paymob.StartPaymentInput) {
  return paymob.createCheckout(input);
}

export { paymob };
