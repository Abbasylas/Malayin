"use client";
import { useDemo, useMediaUrl } from "./demo/store";

/** Decorative opening cover. Mounted once by the locale layout; visible only while intro.ts sets data-cinematic. */
export default function OpeningCover() {
  const demo = useDemo();
  const intro = useMediaUrl(demo.media.intro);
  return (
    <div className="cover" aria-hidden="true">
      <div
        className="cover-board"
        style={intro ? { backgroundImage: `linear-gradient(#12294acc,#12294aee),url(${intro})`, backgroundSize: "cover" } : undefined}
      >
        <div className="cover-foil" dir="rtl">
          <img src="/logo.jpg.webp" alt="" width={160} height={160} />
          <strong lang="ar">دار العلم للملايين</strong>
          <span lang="en" dir="ltr">
            Dar El Ilm Lilmalayin
          </span>
          <small>بيروت · ١٩٤٥</small>
        </div>
        <i className="cover-sheen" />
      </div>
      <i className="cover-shade" />
    </div>
  );
}
