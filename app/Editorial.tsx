import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ArrowUpLeft } from "lucide-react";
import { links, type Pair } from "./data";
import styles from "./Editorial.module.css";

type Edition = { en: boolean };
type Article = {
  id: string;
  date: Pair;
  category: Pair;
  title: Pair;
  paragraphs: Pair[];
  references: [Pair, string][];
  route: string;
  action: Pair;
};

const profile = "https://nashernews.com/ar/publishers/دار-العلم-للملايين/";
const stories: Article[] = [
  {
    id: "catalogue-2025",
    date: ["٢٠٢٥", "2025"],
    category: ["فهارس الدار", "Catalogues"],
    title: ["فهرسان لاختيار كتابك المقبل", "Two ways into the 2025 catalogue"],
    paragraphs: [
      [
        "كيف تعثر على طبعة بعينها من «المورد»؟ افتح الفهرس العام وابحث عن اسم المعجم، ثم تأكّد من اتجاه الترجمة ورمز الكتاب. يختلف «المورد الوسيط» عن «المورد القريب»، ولكلّ منهما أكثر من إصدار.",
        "Looking for a particular edition of Al-Mawrid? Search the general list for the dictionary, then check the direction of translation and the book code. Both Al-Waseet and Al-Qareeb come in several editions.",
      ],
      [
        "أما إذا كنت تبني مكتبة صفّية، ففي فهرس الأطفال والناشئة ما يساعدك على اختيار مجموعة متقاربة في المستوى. ابدأ بالفئة العمرية، واقرأ ملخّص القصة، ثم ابحث باسم السلسلة لتجد عناوين أخرى.",
        "For a classroom shelf, begin with the children’s catalogue. Pick an age range, read a short synopsis and look up the series to find other titles at a similar level.",
      ],
      [
        "احتفظ برمز كلّ كتاب يهمّك وأرسله إلى الدار للاستعلام عن السعر والتوافر. الأسعار الواردة في القائمتين قابلة للتغيير.",
        "Keep the book codes handy when you contact the publisher. The prices in both lists are subject to change, and availability needs confirmation.",
      ],
    ],
    references: [links[1], links[3]],
    route: "browse",
    action: ["تصفّح الكتب", "Browse books"],
  },
  {
    id: "riyadh-2021",
    date: ["٨ تشرين الأول ٢٠٢١", "8 October 2021"],
    category: ["أرشيف المعارض", "Fair archive"],
    title: [
      "قصّتان لسديم النهدي في معرض الرياض",
      "Sadeem Al-Nahdi at the Riyadh Book Fair",
    ],
    paragraphs: [
      [
        "في السابعة من عمرها، أفشت سديم النهدي سرّاً ائتمنتها عليه صديقتها. وبعد الخلاف بينهما، قرّرت أن تكتب عمّا جرى. هكذا وُلدت فكرة قصّتها الأولى «لن أفشي سرّاً بعد اليوم».",
        "When Sadeem Al-Nahdi was seven, she shared a secret a friend had trusted her with. After they fell out, she decided to write about the experience. It became the subject of her first story.",
      ],
      [
        "في حديث لصحيفة «الرياضية» خلال معرض الرياض الدولي للكتاب، روت الكاتبة الصغيرة كيف بدأت الكتابة. صدرت قصّتها الأولى عام ٢٠١٤، ثم تلتها «استقويت فندمت» بعد عامين. وترجمت سديم القصّتين إلى الإنكليزية بنفسها.",
        "Speaking to the newspaper Arriyadiyah at the Riyadh International Book Fair, the young writer recalled how she began. Her first book appeared in 2014. Two years later she published a second story, about bullying. She translated both into English herself.",
      ],
      [
        "التقى زوّار المعرض بالقصّتين معاً في جناح دار العلم للملايين في دورة عام ٢٠٢١.",
        "Visitors to the 2021 fair could find both books at the Dar El Ilm Lilmalayin stand.",
      ],
    ],
    references: [
      [
        [
          "تقرير مازن العسرج في «الرياضية»",
          "Mazen Al-Asraj’s report in Arriyadiyah",
        ],
        "https://arriyadiyah.com/745415/خسارة-صديقة-تقود-سديم-إلى-التأليف",
      ],
    ],
    route: "book/1353",
    action: ["اقرأ عن القصّة الأولى", "Explore her first book"],
  },
];

const history: [Pair, Pair][] = [
  [
    ["١٩٤٥", "1945"],
    [
      "أسّس منير البعلبكي وبهيج عثمان دار العلم للملايين في بيروت.",
      "Munir Baalbaki and Bahij Othman founded Dar El Ilm Lilmalayin in Beirut.",
    ],
  ],
  [
    ["١٩٩٣", "1993"],
    [
      "أنشأت الدار مؤسسة شقيقة لاستيراد الكتب الإنكليزية وتوزيعها على التلامذة من الروضة إلى نهاية المرحلة الثانوية.",
      "A sister company began importing and distributing English books for children from kindergarten through secondary school.",
    ],
  ],
  [
    ["١٩٩٨", "1998"],
    [
      "استثمرت الدار في مكتبات لبيع الكتب في عدد من المدن العربية.",
      "The publisher invested in a network of bookshops across several Arab cities.",
    ],
  ],
  [
    ["٢٠١١", "2011"],
    [
      "أضافت الدار نحو ٦٧ عنواناً جديداً، ليتجاوز مجموع ما نشرته ٣١٢٠ عنواناً.",
      "Some 67 new books brought the number of titles published by the house to over 3,120.",
    ],
  ],
  [
    ["٢٠٢٥", "2025"],
    [
      "تتيح الدار للقرّاء فهرساً عاماً وآخر مخصّصاً للأطفال والناشئة.",
      "The house lists its books in a general catalogue and a separate directory for children and young readers.",
    ],
  ],
];

const policies: Record<string, Pair[]> = {
  privacy: [
    ["الخصوصية", "Privacy"],
    [
      "يحفظ المتصفّح اختيار اللغة والمفضّلة ومحتويات السلّة على جهازك. يمكنك حذف هذه التفضيلات بمسح بيانات الموقع من إعدادات المتصفّح.",
      "Your browser remembers your language, wishlist and basket on this device. Clear the site data in your browser settings to remove those preferences.",
    ],
    [
      "تعالج الاستمارة بياناتك لإعداد طلب الاستعلام. في وضع المسوّدة لا يحتفظ الموقع ببيانات الاستمارة، ويتيح لك مراجعة اسمك ومدينتك ومحتويات سلّتك في مسوّدة واتساب. عند تفعيل التخزين، يُحفظ طلبك مع اسمك ومدينتك وبريدك الإلكتروني ولغتك وتاريخ الإرسال. وللنشرة، يُحفظ البريد واللغة والتاريخ فقط.",
      "The form processes your information to prepare an inquiry. In draft mode, the site does not save form data. You can review your name, city and basket in a WhatsApp draft. With storage enabled, the site records your inquiry with your name, city, email address, language and submission date. Newsletter signups store the email address, language and date.",
    ],
    [
      "عند فتح رابط خارجي، بما فيه واتساب، تسري سياسة الخدمة التي تزورها. راجع نصّ رسالتك قبل إرسالها ولا تذكر أيّ معلومات مصرفية.",
      "When you follow an external link, including WhatsApp, the other service’s privacy policy applies. Review your message before sending it and keep banking details out of correspondence.",
    ],
  ],
  terms: [
    ["شروط الاستخدام", "Terms of use"],
    [
      "يستند الفهرس إلى قوائم عام ٢٠٢٥. تأكّد من الطبعة والسعر والكمية المتاحة لدى الدار قبل الشراء. إضافة كتاب إلى السلّة لا تحجز نسخة منه.",
      "The catalogue draws on the 2025 lists. Confirm the edition, price and available quantity with the publisher before purchasing. Adding a title to your basket does not reserve a copy.",
    ],
    [
      "ترجمات العناوين في الفهرس دليل للبحث، وقد تختلف عن العناوين المعتمدة في الطبعات المنشورة. تواصل مع أصحاب الحقوق قبل إعادة استخدام صور الأغلفة أو النصوص.",
      "Translated titles serve as a reading guide and may differ from published editions. Please contact the rights holders before reusing cover images or text.",
    ],
  ],
  shipping: [
    ["الشحن والتوصيل", "Shipping and delivery"],
    [
      "أرسل إلى الدار رموز الكتب المطلوبة وعدد النسخ ومدينة التوصيل وبلدها. اطلب تأكيد إمكان الشحن إلى وجهتك وتكلفته والمدة المتوقعة قبل الشراء.",
      "Share the book codes, quantities, destination city and country with the publisher. Ask whether delivery is available and confirm the cost and expected arrival date before buying.",
    ],
    [
      "إن اشتريت من مكتبة أخرى، راجع خيارات الشحن والتتبّع لديها.",
      "For purchases from a bookseller, check its own delivery and tracking options.",
    ],
  ],
  returns: [
    ["الإرجاع والاستبدال", "Returns and exchanges"],
    [
      "إذا وصل إليك كتاب تالف أو طبعة غير التي طلبتها، احتفظ بإثبات الشراء وصوّر الغلاف وموضع التلف. تواصل مع الجهة التي اشتريت منها الكتاب.",
      "If a book arrives damaged or you receive the wrong edition, keep your receipt and photograph the cover and any damage. Contact the seller you purchased from.",
    ],
    [
      "استفسر عن المهلة والإجراءات وكلفة إعادة الشحن وعنوان الإرجاع قبل إرسال الكتاب.",
      "Confirm the return window, procedure, shipping costs and delivery address before sending the book back.",
    ],
  ],
};

function Rows({ en }: Edition) {
  const l = en ? 1 : 0;
  const Arrow = en ? ArrowUpRight : ArrowUpLeft;
  return (
    <div className={styles.rows}>
      {stories.map((s) => (
        <Link
          href={`/${en ? "en" : "ar"}/article/${s.id}`}
          className={styles.row}
          key={s.id}
        >
          <span>{s.date[l]}</span>
          <span>{s.category[l]}</span>
          <strong>{s.title[l]}</strong>
          <Arrow size={26} strokeWidth={1.35} aria-hidden />
        </Link>
      ))}
    </div>
  );
}

export function News({ en }: Edition) {
  return (
    <section className={styles.news}>
      <div className={styles.head}>
        <h2>{en ? "News & events" : "أخبار وفعاليات"}</h2>
        <Link href={en ? "/en/news" : "/ar/news"}>
          {en ? "View archive" : "تصفّح الأرشيف"}
        </Link>
      </div>
      <Rows en={en} />
    </section>
  );
}

export default function Editorial({
  page,
  id,
  en,
}: Edition & { page: string; id: string }) {
  const l = en ? 1 : 0;
  const base = en ? "/en/" : "/ar/";
  const story = stories.find((s) => s.id === id);
  const policy = Object.hasOwn(policies, page) ? policies[page] : undefined;
  const city = (
    <Image
      className={styles.city}
      width={1921}
      height={819}
      src="/beirut.webp"
      unoptimized
      alt={
        en
          ? "Illustration of the Beirut waterfront"
          : "رسم لواجهة بيروت البحرية"
      }
    />
  );
  const back = (
    <Link
      className={styles.rubric}
      href={page === "article" ? base + "news" : base}
    >
      {page === "article"
        ? en
          ? "News & events"
          : "أخبار وفعاليات"
        : en
          ? "Home"
          : "الرئيسية"}
    </Link>
  );
  return (
    <article className={styles.page}>
      {back}
      {page === "news" ? (
        <>
          <h1>{en ? "News & events" : "أخبار وفعاليات"}</h1>
          <Rows en={en} />
          <div className={styles.refs}>
            <a href={links[10][1]}>
              {en
                ? "Follow the publisher on Instagram for upcoming dates"
                : "تابعوا الدار على إنستغرام لمواعيد الفعاليات المقبلة"}
            </a>
          </div>
        </>
      ) : page === "article" && story ? (
        <>
          <h1>{story.title[l]}</h1>
          <div className={styles.spread}>
            <aside>
              {story.category[l]}
              <br />
              {story.date[l]}
            </aside>
            <div className={styles.prose}>
              {story.paragraphs.map((p) => (
                <p key={p[1]}>{p[l]}</p>
              ))}
              <Link href={base + story.route}>{story.action[l]}</Link>
              <div className={styles.refs}>
                {story.references.map(([label, url]) => (
                  <a key={url} href={url}>
                    {label[l]}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : page === "about" ? (
        <>
          <h1>{en ? "Dar El Ilm Lilmalayin" : "دار العلم للملايين"}</h1>
          {city}
          <div className={styles.spread}>
            <aside>{en ? "Beirut, Lebanon" : "بيروت، لبنان"}</aside>
            <div className={styles.prose}>
              <p>
                {en
                  ? "In 1945, Munir Baalbaki and Bahij Othman founded a publishing house in Beirut. A reader might first meet its name on a school dictionary, a collection of stories or a well-used family cookbook."
                  : "عام ١٩٤٥، أسّس منير البعلبكي وبهيج عثمان داراً للنشر في بيروت. قد يقرأ المرء اسم الدار للمرّة الأولى على معجم مدرسيّ، أو مجموعة قصصيّة، أو كتاب طبخ تتناقله العائلة."}
              </p>
              <p>
                {en
                  ? "The Al-Mawrid dictionaries let readers look up a word in either Arabic or English. Elsewhere on the shelves, Gibran’s essays sit alongside Homer’s Odyssey in Arabic translation."
                  : "بين دفّتَي معاجم «المورد» ينتقل القارئ من العربية إلى الإنكليزية وبالعكس. وعلى رفوف الأدب تجاور مقالات جبران «الأوذيسة» لهوميروس بترجمتها العربية."}
              </p>
              <Link href={base + "history"}>
                {en ? "The history of the house" : "مسيرة الدار"}
              </Link>
            </div>
          </div>
        </>
      ) : page === "history" ? (
        <>
          <h1>{en ? "Our history" : "مسيرتنا"}</h1>
          {history.map(([year, text]) => (
            <div key={year[1]} className={styles.milestone}>
              <strong>{year[l]}</strong>
              <p>{text[l]}</p>
            </div>
          ))}
          <div className={styles.refs}>
            <a href={profile}>
              {en
                ? "Publisher profile in Nasher News"
                : "نبذة عن الدار في «ناشر»"}
            </a>
            <Link href={base + "article/catalogue-2025"}>
              {en ? "The 2025 catalogues" : "فهارس عام ٢٠٢٥"}
            </Link>
          </div>
        </>
      ) : page === "contact" ? (
        <>
          <h1>{en ? "Contact the house" : "تواصل معنا"}</h1>
          <div className={styles.spread}>
            <aside>{en ? "Beirut, Lebanon" : "بيروت، لبنان"}</aside>
            <div className={styles.prose}>
              <p>
                {en
                  ? "Second floor, Fransabank Building, Mar Elias Street, Beirut, Lebanon"
                  : "الطابق الثاني، مبنى فرنسبنك، شارع مار إلياس، بيروت، لبنان"}
              </p>
              <a href="https://www.google.com/maps/search/?api=1&query=Dar+El+Ilm+Lilmalayin+Mar+Elias+Beirut">
                {en ? "Find us on the map" : "الموقع على الخريطة"}
              </a>
              <p>
                {en
                  ? "Looking for a specific edition? Include the title and ISBN or book code in your message."
                  : "هل تبحث عن طبعة معيّنة؟ أرفق برسالتك عنوان الكتاب ورقمه الدولي أو رمزه في الفهرس."}
              </p>
              <a href="https://wa.me/9613259695">
                {en ? "WhatsApp" : "واتساب"} <bdi dir="ltr">+961 3 259 695</bdi>
              </a>
              <div className={styles.refs}>
                <a href={links[4][1]}>{links[4][0][l]}</a>
                <a href="https://linktr.ee/MALAYIN">
                  {en ? "All official channels" : "كلّ قنوات الدار"}
                </a>
              </div>
            </div>
          </div>
        </>
      ) : policy ? (
        <>
          <h1>{policy[0][l]}</h1>
          <div className={styles.spread}>
            <aside>
              {en ? "Draft for publisher review" : "مسوّدة بانتظار موافقة الدار"}
            </aside>
            <div className={styles.prose}>
              {policy.slice(1).map((p) => (
                <p key={p[1]}>{p[l]}</p>
              ))}
              <Link href={base + "contact"}>
                {en ? "Contact the publisher" : "تواصل مع الدار"}
              </Link>
            </div>
          </div>
        </>
      ) : (
        <h1>{en ? "Page unavailable" : "الصفحة غير متاحة"}</h1>
      )}
    </article>
  );
}
