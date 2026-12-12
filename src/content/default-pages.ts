/**
 * Starting text for the store's content pages. Everything in [square brackets] must be
 * filled in by the owner from Admin > Pages before launch. Edit freely.
 */
export const DEFAULT_PAGES: { slug: string; titleAr: string; titleEn: string; bodyAr: string; bodyEn: string }[] = [
  {
    slug: "about",
    titleAr: "عن VOLK",
    titleEn: "About VOLK",
    bodyAr: `VOLK براند ملابس رجالي مصري للشباب من ٢٠ لـ ٣٥ سنة.

بنعمل قطع بسيطة وواثقة: تيشيرتات، هوديز وسويتشيرتات، وقمصان، بخطوط نضيفة وخامات تستحمل الاستعمال اليومي.

OWN YOUR IDENTITY مش مجرد جملة. هي فكرة إن اللبس يبان عليك انت، مش عليه هو.

[اكتب هنا قصة البراند بكلامك: إمتى بدأت، وليه، وإيه اللي يميز خاماتك وتصنيعك]`,
    bodyEn: `VOLK is an Egyptian menswear brand for men aged 20 to 35.

We make simple, confident pieces: T-shirts, hoodies and sweatshirts, and shirts, with clean lines and fabrics built for everyday wear.

OWN YOUR IDENTITY is the idea that the clothes should look like you, not the other way round.

[Write the brand story in your own words: when it started, why, and what makes your fabrics and making different]`,
  },
  {
    slug: "contact",
    titleAr: "تواصل معانا",
    titleEn: "Contact us",
    bodyAr: `ابعتلنا على واتساب أو الإيميل وهنرد عليك في أقرب وقت.

- واتساب: [رقم واتساب البراند]
- الإيميل: [إيميل البراند]
- مواعيد الرد: [مثلاً: يوميًا من ١٢ الضهر لـ ١٠ بالليل]`,
    bodyEn: `Message us on WhatsApp or by email and we will get back to you as soon as we can.

- WhatsApp: [brand WhatsApp number]
- Email: [brand email]
- Hours: [for example: daily, 12 pm to 10 pm]`,
  },
  {
    slug: "faq",
    titleAr: "الأسئلة الشائعة",
    titleEn: "FAQ",
    bodyAr: `### الطلب بيوصل إمتى؟
[عدد أيام التوصيل للقاهرة والجيزة، وللمحافظات]

### أقدر أدفع إزاي؟
الدفع عند الاستلام متاح. الدفع بالكارت والمحافظ الإلكترونية هيتفعل قريب.

### أعرف مقاسي إزاي؟
[ضيف جدول المقاسات أو نصيحة المقاس]

### أقدر أبدل أو أرجع؟
أيوه، شوف صفحة سياسة الاستبدال والاسترجاع.

### أتابع طلبي إزاي؟
من صفحة تتبع الطلب برقم الطلب ورقم الموبايل.`,
    bodyEn: `### When will my order arrive?
[Delivery days for Cairo and Giza, and for other governorates]

### How can I pay?
Cash on delivery is available. Card and mobile wallet payments are coming soon.

### How do I find my size?
[Add your size chart or fit advice]

### Can I exchange or return?
Yes, see the Return & Exchange Policy page.

### How do I track my order?
On the Order Tracking page, with your order number and phone number.`,
  },
  {
    slug: "shipping-policy",
    titleAr: "سياسة الشحن",
    titleEn: "Shipping Policy",
    bodyAr: `- بنشحن لكل محافظات مصر.
- تكلفة الشحن بتظهر في السلة حسب المحافظة قبل ما تأكد الطلب.
- مدة التوصيل: [عدد الأيام]
- شركة الشحن: [اسم شركة الشحن]
- لما الطلب يتشحن هتلاقي رقم التتبع في صفحة تتبع الطلب.`,
    bodyEn: `- We ship to every governorate in Egypt.
- The shipping cost for your governorate shows in the cart before you confirm.
- Delivery time: [number of days]
- Courier: [courier name]
- Once your order ships, its tracking number shows on the Order Tracking page.`,
  },
  {
    slug: "returns",
    titleAr: "سياسة الاستبدال والاسترجاع",
    titleEn: "Return & Exchange Policy",
    bodyAr: `- تقدر تطلب استبدال أو استرجاع خلال [عدد الأيام] يوم من الاستلام.
- القطعة لازم تكون بحالتها وبالتيكت.
- تكلفة الشحن في الاستبدال: [مين بيدفعها]
- الاسترداد بيتم خلال [المدة] بنفس طريقة الدفع أو [الطريقة].
- للطلب كلمنا على واتساب برقم الطلب.`,
    bodyEn: `- You can request an exchange or return within [number] days of delivery.
- Items must be unworn with their tags.
- Exchange shipping cost: [who pays]
- Refunds are made within [time] to the original payment method or [method].
- To request one, message us on WhatsApp with your order number.`,
  },
  {
    slug: "privacy",
    titleAr: "سياسة الخصوصية",
    titleEn: "Privacy Policy",
    bodyAr: `بنجمع البيانات اللي محتاجينها علشان نوصلك الطلب بس: الاسم، رقم الموبايل، العنوان، والإيميل لو كتبته.

- مش بنبيع بياناتك لأي حد.
- بنشارك العنوان ورقم الموبايل مع شركة الشحن علشان التوصيل.
- بيانات الكارت لو دفعت أونلاين بتتعامل معاها بوابة الدفع مباشرة، ومش بنشوفها ولا بنخزنها.
- تقدر تطلب مسح بياناتك في أي وقت من صفحة التواصل.

[راجع النص ده مع مستشار قانوني قبل الإطلاق]`,
    bodyEn: `We collect only what we need to deliver your order: name, phone number, address, and email if you give one.

- We never sell your data.
- We share your address and phone with the courier for delivery.
- If you pay online, card details go straight to the payment gateway; we never see or store them.
- You can ask us to delete your data at any time from the Contact page.

[Have this text reviewed by a legal adviser before launch]`,
  },
  {
    slug: "terms",
    titleAr: "الشروط والأحكام",
    titleEn: "Terms & Conditions",
    bodyAr: `باستخدامك للموقع وطلبك منه انت موافق على الشروط دي.

- الأسعار بالجنيه المصري وشاملة [الضريبة / غير شاملة].
- الطلب بيتأكد بعد مراجعته من فريقنا، وممكن نتواصل معاك للتأكيد.
- لو منتج خلص بعد الطلب هنبلغك ونرجعلك أي مبلغ مدفوع.

[راجع النص ده مع مستشار قانوني قبل الإطلاق]`,
    bodyEn: `By using this site and ordering from it you agree to these terms.

- Prices are in Egyptian pounds and [include / do not include] tax.
- Orders are confirmed after our team reviews them; we may contact you to confirm.
- If an item sells out after you order, we will tell you and refund anything you paid.

[Have this text reviewed by a legal adviser before launch]`,
  },
];
