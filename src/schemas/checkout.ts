import { z } from "zod";

export const cartLineSchema = z.object({
  variantId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(20),
});

export const cartSchema = z.array(cartLineSchema).min(1).max(30);

export const checkoutSchema = z.object({
  items: cartSchema,
  fullName: z.string().trim().min(3, "name").max(80),
  phone: z.string().trim().min(10, "phone").max(20),
  email: z.union([z.literal(""), z.string().trim().email("email").max(120)]).optional(),
  zoneId: z.number().int().positive("zone"),
  area: z.string().trim().min(2, "area").max(80),
  address: z.string().trim().min(8, "address").max(300),
  notes: z.string().trim().max(500).optional().default(""),
  paymentMethod: z.enum(["cod", "wallet", "card"]),
  locale: z.enum(["ar", "en"]).default("ar"),
  /** Discount or referral code */
  code: z.string().trim().max(32).optional().default(""),
  /** Spend store credit (signed-in customers) */
  useCredit: z.boolean().optional().default(false),
  /** Spend the credit from the buyer's own product link (a gift is applied automatically) */
  useLinkCredit: z.boolean().optional().default(false),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
