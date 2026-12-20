/** Runs in the initial HTML before the hero is painted. No hydration dependency. */
export const introBootstrap = `(() => {
  const root = document.documentElement;
  const key = 'malayin-cinematic';
  const forced = new URLSearchParams(location.search).has('loading') || /[?&]loading(?:=|&|$)/.test(location.hash);
  let visited = false;
  try { visited = sessionStorage.getItem(key) === '1' || document.cookie.split('; ').includes(key + '=1'); } catch {}
  if (visited && !forced) return;
  try { sessionStorage.setItem(key, '1'); } catch {}
  if (location.protocol !== 'file:') document.cookie = key + '=1; Path=/; SameSite=Lax';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.removeAttribute('data-visited-cinematic');
  root.setAttribute('data-cinematic', 'playing');
  const finish = () => {
    root.removeAttribute('data-cinematic');
    document.removeEventListener('pointerdown', finish, true);
    document.removeEventListener('keydown', finish, true);
  };
  document.addEventListener('pointerdown', finish, true);
  document.addEventListener('keydown', finish, true);
  setTimeout(finish, 2400);
})();`;
