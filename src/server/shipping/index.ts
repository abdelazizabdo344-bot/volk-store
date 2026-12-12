import "server-only";

/**
 * Courier integrations. "manual" is always available: the team books the shipment with
 * the courier and types the tracking number in Admin > Orders.
 * A Bosta (or other courier) adapter plugs in here once an API key exists; until then
 * nothing is sent to any courier automatically.
 */
export type CourierId = "manual" | "bosta";

export function courierStatus(): Record<CourierId, boolean> {
  return { manual: true, bosta: false /* adapter not built yet: needs a Bosta business account */ };
}

export const COURIER_TRACKING_URL: Partial<Record<string, (n: string) => string>> = {
  bosta: (n) => `https://bosta.co/tracking-shipments?shipment-number=${encodeURIComponent(n)}`,
};
