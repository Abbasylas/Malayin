"use client";
import {useDemo,useMediaUrl} from "./demo/store";
export default function Imprint({ cinematic = false }: { cinematic?: boolean }) {
  const demo=useDemo();const intro=useMediaUrl(demo.media.intro);
  return (
    <div className={cinematic ? "imprint cinematic" : "imprint"} aria-hidden="true">
      <div className="die" dir="rtl" style={intro?{backgroundImage:`linear-gradient(#12294a99,#12294abb),url(${intro})`,backgroundSize:"cover"}:undefined}>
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
