/**
 * Runs in the initial HTML before anything is painted; no hydration dependency. On the home page it plays the
 * book-cover opening (see .cover in globals.css): data-cinematic "playing" -> "opening" -> removed.
 * The cover opens once the hero artwork is decoded (never before 0.65 s, never later than 2 s).
 */
export const introBootstrap = `(() => {
  const root = document.documentElement;
  const key = 'malayin-cinematic';
  if (!/^\\/(ar|en)\\/?$/.test(location.pathname)) return;
  const forced = new URLSearchParams(location.search).has('loading') || /[?&]loading(?:=|&|$)/.test(location.hash);
  let visited = false;
  try { visited = document.cookie.split('; ').includes(key + '=1'); } catch {}
  if (visited && !forced) return;
  if (location.protocol !== 'file:') document.cookie = key + '=1; Path=/; Max-Age=900; SameSite=Lax';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.setAttribute('data-cinematic', 'playing');
  const t0 = performance.now();
  let opened = false, ended = false;
  const finish = () => {
    if (ended) return;
    ended = true;
    root.removeAttribute('data-cinematic');
    document.removeEventListener('pointerdown', finish, true);
    document.removeEventListener('keydown', finish, true);
  };
  const open = () => {
    if (opened || ended) return;
    opened = true;
    root.setAttribute('data-cinematic', 'opening');
    setTimeout(finish, 900);
  };
  document.addEventListener('pointerdown', finish, true);
  document.addEventListener('keydown', finish, true);
  const art = new Image();
  art.src = matchMedia('(max-width: 1050px)').matches ? '/harbour.webp' : '/beirut.webp';
  Promise.resolve(art.decode ? art.decode() : 0).catch(() => {}).then(() => {
    setTimeout(open, Math.max(0, 650 - (performance.now() - t0)));
  });
  setTimeout(open, 2000);
})();`;
