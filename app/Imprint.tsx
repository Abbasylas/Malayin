export default function Imprint({ leaving = false }: { leaving?: boolean }) {
  return (
    <div className={leaving ? "imprint leaving" : "imprint"} role="status">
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
