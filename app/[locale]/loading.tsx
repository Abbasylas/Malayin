import Imprint from "../Imprint";

const routePreview = `(() => {
  try {
    const seen = sessionStorage.getItem('malayin-cinematic') === '1' || document.cookie.split('; ').includes('malayin-cinematic=1');
    const force = new URLSearchParams(location.search).has('loading');
    if ((seen && !force) || matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.setAttribute('data-visited-cinematic', 'true');
  } catch {}
})();`;

export default function Loading() {
  return (
    <div className="routeLoading" aria-hidden="true">
      <script dangerouslySetInnerHTML={{ __html: routePreview }} />
      <div className="panorama">
        <div className="stage">
          <img className="pose" src="/pose-shut-1.webp" alt="" fetchPriority="high" />
        </div>
        <Imprint cinematic />
      </div>
    </div>
  );
}
