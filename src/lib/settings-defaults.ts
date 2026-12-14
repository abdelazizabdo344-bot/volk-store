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
  /** Refer-a-friend: the friend gets a discount on their first order, the referrer gets store credit once it is delivered. */
  referral: { enabled: boolean; friendDiscount: number; referrerReward: number; minSubtotal: number | null };
};

export const DEFAULT_SETTINGS: StoreSettings = {
  store: { whatsappNumber: "", email: "", announcementAr: "", announcementEn: "" },
  payments: { cod: true, wallet: false, card: false },
  shipping: { freeShippingOver: null, courier: "manual" },
  social: { instagram: "", facebook: "", tiktok: "" },
  home: {
    heroImage: "/hero/volk-fabric-hero.webp",
    heroVideo: "",
    heroTitleAr: "البس اللي يشبهك",
    heroTitleEn: "Wear what is yours",
    heroSubtitleAr: "تيشيرتات، هوديز وقمصان رجالي بخطوط نضيفة. مصنوعة للشارع، ومتفصلة على هويتك.",
    heroSubtitleEn: "Men's tees, hoodies and shirts with clean lines. Made for the street, cut for who you are.",
    editorialImages: [],
  },
  newsletter: { enabled: false },
  referral: { enabled: true, friendDiscount: 100, referrerReward: 100, minSubtotal: null },
};
