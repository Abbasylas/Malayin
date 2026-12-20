"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ArrowUpLeft } from "lucide-react";
import { links, type Pair } from "./data";
import styles from "./Editorial.module.css";
import { useCopy } from "./demo/content";
import { contentIndex, policies, policyHeading } from "./demo/contentRegistry";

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
  const c = useCopy();
  return (
    <section className={styles.news}>
      <div className={styles.head}>
        <h2>{c("news-title", ["أخبار وفعاليات", "News & events"])[+en]}</h2>
        <Link href={en ? "/en/news" : "/ar/news"}>
          {c("news-archive", ["تصفّح الأرشيف", "View archive"])[+en]}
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
  const c = useCopy();
  const f = (k: string) => c(k, contentIndex[k].fallback)[l];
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
          <h1>{c("news-title", ["أخبار وفعاليات", "News & events"])[l]}</h1>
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
            <aside>{f("about-aside")}</aside>
            <div className={styles.prose}>
              <p>{f("about-p1")}</p>
              <p>{f("about-p2")}</p>
              <Link href={base + "history"}>
                {f("about-link")}
              </Link>
            </div>
          </div>
        </>
      ) : page === "history" ? (
        <>
          <h1>{f("history-title")}</h1>
          {history.map(([year], n) => (
            <div key={year[1]} className={styles.milestone}>
              <strong>{year[l]}</strong>
              <p>{f("history-" + (n + 1))}</p>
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
          <h1>{f("contact-title")}</h1>
          <div className={styles.spread}>
            <aside>{f("contact-aside")}</aside>
            <div className={styles.prose}>
              <p>{f("contact-address")}</p>
              <a href="https://www.google.com/maps/search/?api=1&query=Dar+El+Ilm+Lilmalayin+Mar+Elias+Beirut">
                {en ? "Find us on the map" : "الموقع على الخريطة"}
              </a>
              <p>{f("contact-note")}</p>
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
          <h1>{policyHeading(c(`policy-${page}-0`, contentIndex[`policy-${page}-0`].fallback))[l]}</h1>
          <div className={styles.spread}>
            <aside>
              {en ? "Draft for publisher review" : "مسوّدة بانتظار موافقة الدار"}
            </aside>
            <div className={styles.prose}>
              {policy.slice(1).map((p, n) => (
                <p key={p[1]}>
                  {n < policy.length - 2 ? f(`policy-${page}-${n + 1}`) : p[l]}
                </p>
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
