export type StoreSettings = {
  store: {
    whatsappNumber: string; // international format without +, e.g. 2010xxxxxxxx
    email: string;
    announcementAr: string;
    announcementEn: string;
  };
  payments: { cod: boolean; wallet: boolean; card: boolean };
  shipping: { freeShippingOver: number | null; courier: "manual" | "bosta" };
  social: { instagram: string; facebook: string; tiktok: string };
  home: {
    heroImage: string;
    heroVideo: string;
    heroTitleAr: string;
    heroTitleEn: string;
    heroSubtitleAr: string;
    heroSubtitleEn: string;
    editorialImages: string[];
  };
  newsletter: { enabled: boolean };
  /** Old account-wide refer-a-friend. Replaced by product links (productReferral); kept off. */
  referral: { enabled: boolean; friendDiscount: number; referrerReward: number; minSubtotal: number | null };
  /**
   * "Share and earn" rules for every product. Null = not filled yet; product links stay off until the owner fills them.
   * Per-product numbers live in the referral_programs table.
   */
  productReferral: {
    /** Days a link stays remembered in the buyer's browser */
    referralWindowDays: number | null;
    /** Days after delivery before an order counts */
    returnWindowDays: number | null;
    /** Most product credit a customer can hold on one product. Null = no cap. */
    creditCap: number | null;
    /** Customers may ask to cash out their credit (wallet or InstaPay, sent by hand by the owner) */
    creditCashable: boolean;
    /** Smallest cash-out in EGP. Null = no minimum. */
    minWithdrawal: number | null;
  };
};

export const DEFAULT_SETTINGS: StoreSettings = {
  store: { whatsappNumber: "", email: "", announcementAr: "", announcementEn: "" },
  payments: { cod: true, wallet: false, card: false },
  shipping: { freeShippingOver: null, courier: "manual" },
  social: { instagram: "", facebook: "", tiktok: "" },
  home: {
    heroImage: "/hero/volk-hero-mobile.webp",
    heroVideo: "",
    heroTitleAr: "البس اللي يشبهك",
    heroTitleEn: "Wear what is yours",
    heroSubtitleAr: "تيشيرتات، هوديز وقمصان رجالي بخيوط دقيقة، مصنوعة للشارع، ومصممة على هويتك.",
    heroSubtitleEn: "Men's tees, hoodies and shirts with clean lines. Made for the street, cut for who you are.",
    editorialImages: [],
  },
  newsletter: { enabled: false },
  referral: { enabled: false, friendDiscount: 0, referrerReward: 0, minSubtotal: null },
  productReferral: { referralWindowDays: null, returnWindowDays: null, creditCap: null, creditCashable: false, minWithdrawal: null },
};
