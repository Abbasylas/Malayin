/**
 * Structured, bilingual registry of the storefront copy an administrator may edit.
 * Pure data (no React) so the server-side validator in domain.ts can use it.
 * Protected on purpose and therefore absent here: demo and draft notices, heading levels,
 * navigation destinations, accessibility labels, prices and printed artwork.
 */
import { intro } from "../data";
import type { Pair } from "../data";

export type ContentGroup =
  | "home"
  | "pages"
  | "menu"
  | "footer"
  | "policies"
  | "checkout"
  | "notes";
export type ContentField = {
  key: string;
  group: ContentGroup;
  label: Pair;
  fallback: Pair;
  long: boolean;
  max: number;
};

/** Draft marker appended to every policy heading. It is protected and not editable. */
export const draftMark: Pair = ["مسودة", "review draft"];

/** Policy defaults: index 0 is the heading, the last paragraph is a protected draft notice. */
export const policies: Record<string, Pair[]> = {
privacy:[["الخصوصية · مسودة","Privacy · review draft"],["تستخدم النسخة التجريبية بيانات وهمية وتحفظ الطلبات والمفضلة والإعدادات في هذا المتصفح فقط. يمكن حذفها بإعادة ضبط العرض.","This prototype uses fictional information and stores orders, preferences and settings in this browser only. Reset the demo to remove them."],["لا تُرسل رسائل أو مدفوعات حقيقية. تخضع السياسة النهائية لموافقة الناشر.","No real messages or payments are sent. The final policy requires publisher approval."],["ما نجمعه: الاسم والهاتف والمدينة والعنوان وملاحظات التوصيل. لا نطلب بريداً إلكترونياً. وكلها بيانات وهمية يدخلها المراجع لإتمام طلب تجريبي. لا تُدخل بيانات حقيقية.","What we collect: name, phone, city, address and delivery notes. No email address is requested. These are fictional values entered by the reviewer to complete a demonstration order. Please do not enter real personal data."],["أين تُحفظ: في مساحة العمل التجريبية داخل هذا المتصفح فقط، ولا تُرسل إلى قاعدة بيانات أو بريد أو واتساب. المتصفح أو الجهاز الآخر يبدأ بنسخة مستقلة.","Where it is kept: in the demonstration workspace inside this browser only. Nothing is sent to a database, email or WhatsApp, and another browser or device starts from its own independent copy."],["الاحتفاظ والحذف: تبقى السجلات إلى أن يُعاد ضبط العرض من لوحة الإدارة أو تُمسح بيانات الموقع من المتصفح.","Retention and deletion: records remain until the demonstration is reset from the administration panel or the site data of the browser is cleared."],["ملفات الارتباط: تُحفظ تفضيلات اللغة وجلسة المسؤول المؤقتة فقط. لا توجد أدوات تتبع أو إعلانات.","Cookies: only the language preference and the temporary administrator session are stored. There is no tracking or advertising."],["المسودة تنتظر مراجعة الدار ومستشارها القانوني قبل أي إطلاق فعلي.","This draft awaits review by the publisher and its legal adviser before any real launch."]],
terms:[["الشروط وقواعد الشراء · مسودة","Terms and purchasing rules · review draft"],["الأسعار مستمدة من الفهرس التاريخي والمخزون تجريبي. الطلبات محاكاة والدفع عند الاستلام فقط.","Prices originate in the historical catalogue and inventory is simulated. Orders are demonstrations with cash on delivery only."],["لا ينشأ عقد بيع أو التزام فعلي من هذا العرض.","This review does not create an actual sales agreement or fulfillment commitment."],["قواعد الشراء: يضيف القارئ العناوين المتاحة إلى السلة، ويُراجع المجموع، ثم يؤكد الطلب بعد الموافقة على هذه المسودات.","Purchasing rules: the reader adds available titles to the cart, reviews the total and confirms the order after accepting these drafts."],["الأسعار: أسعار الفهرس تاريخية ومرجعية بالدولار الأمريكي وتُعرض للعرض التجريبي فقط. العناوين بلا سعر تُطلب عبر طلب عرض سعر.","Prices: catalogue prices are historical reference values in US dollars shown for demonstration only. Titles without a price are available through a quotation request."],["التوافر: المخزون وهمي ومتغير. لا يمكن شراء عنوان نافد أو مؤرشف، ولا يتجاوز عدد النسخ المتوفر.","Availability: stock is fictional and varies. A sold-out or archived title cannot be bought and quantities cannot exceed the stock shown."],["الدفع: الدفع عند الاستلام وهو محاكاة فقط. لا تُطلب بيانات بطاقة ولا يتم تحصيل أي مبلغ.","Payment: cash on delivery is the only method and is simulated. No card details are requested and no money is collected."],["الضرائب والخصومات: لا تُحسب ضرائب أو خصومات في هذه النسخة. يظهر المجموع الفرعي والتوصيل والإجمالي قبل التأكيد.","Taxes and discounts: none are calculated in this version. The subtotal, delivery and total are shown before confirmation."],["المسودة تنتظر موافقة الدار ولا تُنشئ التزاماً تجارياً أو قانونياً.","This draft awaits publisher approval and creates no commercial or legal commitment."]],
shipping:[["الشحن والتوصيل · مسودة","Shipping and delivery · review draft"],["التوصيل التجريبي داخل لبنان: ٣ دولارات لبيروت و٥ دولارات لبقية المناطق، ما لم يغيرها المسؤول في العرض.","Demo delivery is within Lebanon: USD 3 in Beirut and USD 5 elsewhere, unless the administrator changes the simulation."],["تظهر قيمة التوصيل والمجموع قبل التأكيد. لا يتم شحن كتب حقيقية.","Delivery fees and totals appear before confirmation. No actual shipment takes place."],["منطقة التوصيل: لبنان فقط في هذه النسخة، والبلد ثابت.","Delivery area: Lebanon only in this version; the country is fixed."],["المدة: الأوقات تقديرية ولا تُنفَّذ شحنة فعلية. تنتقل الحالة من «تم الطلب» إلى «مؤكد» ثم «قيد التجهيز» و«في الطريق» و«تم التسليم» بيد المسؤول.","Timing: any timings are indicative and no real shipment occurs. An administrator moves an order from placed to confirmed, preparing, out for delivery and delivered."],["التتبع: يمكن للقارئ متابعة الطلب برقم المرجع من هذا المتصفح.","Tracking: the reader can follow an order with its reference in this browser."],["المسودة تنتظر موافقة الدار.","This draft awaits publisher approval."]],
returns:[["الإرجاع والإلغاء · مسودة","Returns and cancellations · review draft"],["يمكن طلب إلغاء الطلب كاملاً قبل إرساله، أو طلب إرجاع الطلب كاملاً خلال ١٤ يوماً من التسليم التجريبي، بموافقة المسؤول.","Request whole-order cancellation before dispatch or return within 14 days of simulated delivery, subject to administrator approval."],["المبالغ والمخزون وحالات الإرجاع محاكاة، وتحتاج الشروط النهائية إلى موافقة الناشر.","Refunds, stock and return statuses are simulated. Final terms require publisher approval."],["الإلغاء: يمكن طلب إلغاء الطلب كاملاً قبل خروجه للتوصيل، ويُعيد المسؤول المخزون مرة واحدة عند الموافقة.","Cancellation: a whole-order cancellation can be requested before dispatch; stock is released exactly once when an administrator approves."],["الإرجاع: خلال ١٤ يوماً من التسليم التجريبي يمكن طلب إرجاع الطلب كاملاً. لا إلغاء ولا إرجاع جزئي في هذه النسخة.","Returns: within 14 days of simulated delivery a whole-order return can be requested. Partial cancellations and returns are not available in this version."],["الاسترداد: حالة النقد والاسترداد محاكاة ولا تتحرك أموال فعلية.","Refunds: cash and refund statuses are simulated and no money moves."],["المسودة تنتظر موافقة الدار.","This draft awaits publisher approval."]],
};
export const policyNames: Pair[] = [
  ["الخصوصية", "Privacy"],
  ["الشروط", "Terms"],
  ["الشحن", "Shipping"],
  ["الإرجاع", "Returns"],
];

const line = (
  key: string,
  group: ContentGroup,
  label: Pair,
  fallback: Pair,
): ContentField => ({ key, group, label, fallback, long: false, max: 300 });
const text = (
  key: string,
  group: ContentGroup,
  label: Pair,
  fallback: Pair,
): ContentField => ({ key, group, label, fallback, long: true, max: 2000 });

const base: ContentField[] = [
  line("home-story-title", "home", ["الرئيسية · عنوان مسيرتنا", "Home · story heading"], ["مسيرتنا", "Our story"]),
  text("home-story-text", "home", ["الرئيسية · نص المقدمة", "Home · introduction"], intro),
  line("home-story-link", "home", ["الرئيسية · رابط التاريخ", "Home · history link"], ["تاريخ الدار", "Publisher history"]),
  line("home-shelf-title", "home", ["الرئيسية · عنوان المختارات", "Home · editors’ shelf label"], ["مختارات دار العلم", "The editors’ shelf"]),
  line("home-subjects-title", "home", ["الرئيسية · عنوان المواضيع", "Home · subjects label"], ["تصفّح حسب الموضوع", "Browse by subject"]),
  line("home-authors-title", "home", ["الرئيسية · عنوان المؤلفين", "Home · authors label"], ["تعرّف على مؤلفينا", "Our authors"]),
  line("home-recs-title", "home", ["الرئيسية · عنوان الترشيحات", "Home · recommendations label"], ["ترشيحات للقراءة", "Reading recommendations"]),
  line("news-title", "pages", ["الأخبار · العنوان", "News · heading"], ["أخبار وفعاليات", "News & events"]),
  line("news-archive", "pages", ["الأخبار · رابط الأرشيف", "News · archive link"], ["تصفّح الأرشيف", "View archive"]),
  line("about-aside", "pages", ["عن الدار · الهامش", "About · side label"], ["بيروت، لبنان", "Beirut, Lebanon"]),
  text("about-p1", "pages", ["عن الدار · الفقرة ١", "About · paragraph 1"], [
    "عام ١٩٤٥، أسّس منير البعلبكي وبهيج عثمان داراً للنشر في بيروت. قد يقرأ المرء اسم الدار للمرّة الأولى على معجم مدرسيّ، أو مجموعة قصصيّة، أو كتاب طبخ تتناقله العائلة.",
    "In 1945, Munir Baalbaki and Bahij Othman founded a publishing house in Beirut. A reader might first meet its name on a school dictionary, a collection of stories or a well-used family cookbook.",
  ]),
  text("about-p2", "pages", ["عن الدار · الفقرة ٢", "About · paragraph 2"], [
    "بين دفّتَي معاجم «المورد» ينتقل القارئ من العربية إلى الإنكليزية وبالعكس. وعلى رفوف الأدب تجاور مقالات جبران «الأوذيسة» لهوميروس بترجمتها العربية.",
    "The Al-Mawrid dictionaries let readers look up a word in either Arabic or English. Elsewhere on the shelves, Gibran’s essays sit alongside Homer’s Odyssey in Arabic translation.",
  ]),
  line("about-link", "pages", ["عن الدار · رابط التاريخ", "About · history link"], ["مسيرة الدار", "The history of the house"]),
  line("history-title", "pages", ["المسيرة · العنوان", "History · heading"], ["مسيرتنا", "Our history"]),
  line("contact-title", "pages", ["التواصل · العنوان", "Contact · heading"], ["تواصل معنا", "Contact the house"]),
  line("contact-aside", "pages", ["التواصل · الهامش", "Contact · side label"], ["بيروت، لبنان", "Beirut, Lebanon"]),
  text("contact-address", "pages", ["التواصل · العنوان البريدي", "Contact · address"], [
    "الطابق الثاني، مبنى فرنسبنك، شارع مار إلياس، بيروت، لبنان",
    "Second floor, Fransabank Building, Mar Elias Street, Beirut, Lebanon",
  ]),
  text("contact-note", "pages", ["التواصل · ملاحظة الطلب", "Contact · request note"], [
    "هل تبحث عن طبعة معيّنة؟ أرفق برسالتك عنوان الكتاب ورقمه الدولي أو رمزه في الفهرس.",
    "Looking for a specific edition? Include the title and ISBN or book code in your message.",
  ]),
  line("menu-books", "menu", ["القائمة · الكتب", "Menu · Books"], ["الكتب", "Books"]),
  line("menu-authors", "menu", ["القائمة · المؤلفون", "Menu · Authors"], ["المؤلفون", "Authors"]),
  line("menu-children", "menu", ["القائمة · الأطفال", "Menu · Young readers"], ["الأطفال والناشئة", "Young readers"]),
  line("menu-about", "menu", ["القائمة · عن الدار", "Menu · About"], ["عن الدار", "About"]),
  line("menu-contact", "menu", ["القائمة · التواصل", "Menu · Contact"], ["تواصل معنا", "Contact"]),
  line("menu-collections", "menu", ["القائمة · مختارات", "Menu · Collections"], ["مختارات", "Collections"]),
  line("menu-new", "menu", ["القائمة · الجديد", "Menu · New releases"], ["أحدث الإصدارات", "New releases"]),
  line("menu-bestsellers", "menu", ["القائمة · الأكثر مبيعاً", "Menu · Bestsellers"], ["الأكثر مبيعاً", "Bestsellers"]),
  line("menu-dictionaries", "menu", ["القائمة · المعاجم", "Menu · Dictionaries"], ["المعاجم والموسوعات", "Dictionaries & encyclopedias"]),
  line("footer-newsletter", "footer", ["التذييل · عنوان النشرة", "Footer · newsletter heading"], ["النشرة البريدية", "Letters from Beirut"]),
  line("footer-about", "footer", ["التذييل · عن الدار", "Footer · About"], ["عن الدار", "About"]),
  line("footer-history", "footer", ["التذييل · مسيرتنا", "Footer · History"], ["مسيرتنا", "History"]),
  line("footer-contact", "footer", ["التذييل · تواصل", "Footer · Contact"], ["تواصل معنا", "Contact"]),
  line("footer-news", "footer", ["التذييل · الأخبار", "Footer · News"], ["الأخبار", "News"]),
  line("footer-map", "footer", ["التذييل · الموقع", "Footer · map link"], ["موقعنا في بيروت", "Find us in Beirut"]),
  line("footer-group-0", "footer", ["التذييل · عنوان الفهارس", "Footer · catalogues heading"], ["الفهارس والتواصل", "Catalogues & contact"]),
  line("footer-group-1", "footer", ["التذييل · عنوان المكتبات", "Footer · bookshops heading"], ["المكتبات", "Bookshops"]),
  line("footer-group-2", "footer", ["التذييل · عنوان التواصل الاجتماعي", "Footer · social heading"], ["تابعنا", "Social"]),
  line("footer-privacy", "footer", ["التذييل · الخصوصية", "Footer · Privacy"], ["الخصوصية", "Privacy"]),
  line("footer-terms", "footer", ["التذييل · الشروط", "Footer · Terms"], ["الشروط", "Terms"]),
  line("footer-shipping", "footer", ["التذييل · الشحن", "Footer · Shipping"], ["الشحن", "Shipping"]),
  line("footer-returns", "footer", ["التذييل · الإرجاع", "Footer · Returns"], ["الإرجاع", "Returns"]),
  line("checkout-delivery-note", "checkout", ["الدفع · ملاحظة التوصيل", "Checkout · delivery note"], ["التوصيل داخل لبنان فقط.", "Delivery within Lebanon only."]),
  text("checkout-payment-note", "checkout", ["الدفع · ملاحظة طريقة الدفع", "Checkout · payment note"], [
    "طريقة الدفع الوحيدة في هذه النسخة. لا تُطلب بيانات بطاقة ولا يتم أي دفع حقيقي.",
    "The only payment method in this demo. No card details are requested and no real payment is made.",
  ]),
  line("checkout-summary-note", "checkout", ["الدفع · ملاحظة الملخص", "Checkout · summary note"], ["الدفع نقداً عند الاستلام · لا ضريبة ولا خصم", "Cash on delivery · no tax or discount"]),
];

const history: [string, Pair][] = [
  ["1945", ["١٩٤٥", "1945"]],
  ["1993", ["١٩٩٣", "1993"]],
  ["1998", ["١٩٩٨", "1998"]],
  ["2011", ["٢٠١١", "2011"]],
  ["2025", ["٢٠٢٥", "2025"]],
];
export const historyDefaults: Pair[] = [
  ["أسّس منير البعلبكي وبهيج عثمان دار العلم للملايين في بيروت.", "Munir Baalbaki and Bahij Othman founded Dar El Ilm Lilmalayin in Beirut."],
  ["أنشأت الدار مؤسسة شقيقة لاستيراد الكتب الإنكليزية وتوزيعها على التلامذة من الروضة إلى نهاية المرحلة الثانوية.", "A sister company began importing and distributing English books for children from kindergarten through secondary school."],
  ["استثمرت الدار في مكتبات لبيع الكتب في عدد من المدن العربية.", "The publisher invested in a network of bookshops across several Arab cities."],
  ["أضافت الدار نحو ٦٧ عنواناً جديداً، ليتجاوز مجموع ما نشرته ٣١٢٠ عنواناً.", "Some 67 new books brought the number of titles published by the house to over 3,120."],
  ["تتيح الدار للقرّاء فهرساً عاماً وآخر مخصّصاً للأطفال والناشئة.", "The house lists its books in a general catalogue and a separate directory for children and young readers."],
];
const historyFields = history.map(([year, label], i) =>
  text(
    "history-" + (i + 1),
    "pages",
    ["المسيرة · " + label[0], "History · " + year],
    historyDefaults[i],
  ),
);
/** Policy paragraphs. The title loses its protected draft suffix; the final draft notice is not editable. */
const policyFields = Object.entries(policies).flatMap(([name, rows]) => {
  const names = policyNames.find((_, i) => ["privacy", "terms", "shipping", "returns"][i] === name) ?? [name, name];
  return rows.slice(0, -1).map((row, i) =>
    i === 0
      ? line(
          `policy-${name}-0`,
          "policies",
          ["سياسة " + names[0] + " · العنوان", names[1] + " policy · heading"],
          [row[0].split(" · ")[0], row[1].split(" · ")[0]],
        )
      : text(
          `policy-${name}-${i}`,
          "policies",
          ["سياسة " + names[0] + " · فقرة " + i, names[1] + " policy · paragraph " + i],
          row,
        ),
  );
});
export const notePages = ["home", "about", "history", "news", "contact", "privacy", "terms", "shipping", "returns", "browse", "children", "dictionaries", "collections", "authors", "new", "bestsellers"];
const noteFields = notePages.map((page) =>
  text(`note-${page}`, "notes", ["ملاحظة صفحة · " + page, "Page note · " + page], ["", ""]),
);

export const contentRegistry: ContentField[] = [
  ...base,
  ...historyFields,
  ...policyFields,
  ...noteFields,
];
export const contentIndex: Record<string, ContentField> = Object.fromEntries(
  contentRegistry.map((f) => [f.key, f]),
);
export const contentGroups: [ContentGroup, Pair][] = [
  ["home", ["الصفحة الرئيسية", "Home"]],
  ["pages", ["صفحات الدار", "House pages"]],
  ["menu", ["القائمة", "Menu"]],
  ["footer", ["التذييل", "Footer"]],
  ["policies", ["السياسات", "Policies"]],
  ["checkout", ["ملاحظات الدفع", "Checkout notices"]],
  ["notes", ["ملاحظات الصفحات", "Page notes"]],
];

/** Effective text for one field: a non-empty override per language, else the default. */
export function resolveContent(
  content: Record<string, Pair> | undefined,
  key: string,
  fallback: Pair,
): Pair {
  const o = content?.[key];
  return [
    o && typeof o[0] === "string" && o[0].trim() ? o[0] : fallback[0],
    o && typeof o[1] === "string" && o[1].trim() ? o[1] : fallback[1],
  ];
}
/** True when the draft marker belongs after a policy heading (always, kept protected). */
export const policyHeading = (title: Pair): Pair => [
  title[0] + " · " + draftMark[0],
  title[1] + " · " + draftMark[1],
];
