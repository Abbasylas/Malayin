export default function Imprint({ cinematic = false }: { cinematic?: boolean }) {
  return (
    <div className={cinematic ? "imprint cinematic" : "imprint"} aria-hidden="true">
      <div className="die" dir="rtl">
        <img src="/logo.jpg.webp" alt="" />
        <strong lang="ar">دار العلم للملايين</strong>
        <span lang="en" dir="ltr">
          Dar El Ilm Lilmalayin
        </span>
        <small>بيروت · ١٩٤٥</small>
      </div>
    </div>
  );
}
