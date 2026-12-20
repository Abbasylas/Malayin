"use client";
/**
 * Live 3D wrapping of the customer's own books: books drop into a stack, kraft paper folds around
 * them, the ends close, twine is tied and a wax seal is pressed with the publisher's mark.
 * Everything is a pure function of time (see `draw`), so any frame can be reproduced exactly.
 */
import { useEffect, useRef } from "react";
import {
  ACESFilmicToneMapping,
  AmbientLight,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  RepeatWrapping,
  Scene,
  Shape,
  ShadowMaterial,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
  CatmullRomCurve3,
  type Texture,
} from "three";

export const PARCEL_SECONDS = 2.9;

type Props = {
  /** Cover image URLs of the ordered books, bottom of the stack first; null draws a plain cloth cover. */
  covers: (string | null)[];
  onReady?: () => void;
  onDone?: () => void;
};

const BW = 1.5,
  BH = 2.1,
  BT = 0.26;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const out = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

function fibres(base: [number, number, number], strength: number, count: number, seedShift = 1) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const x = c.getContext("2d")!;
  x.fillStyle = `rgb(${base})`;
  x.fillRect(0, 0, 512, 512);
  let r = 7 * seedShift;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < count; i++) {
    const v = rnd() < 0.5 ? 0 : 255;
    x.strokeStyle = `rgba(${v},${v * 0.9},${v * 0.7},${rnd() * strength})`;
    x.lineWidth = rnd() * 1.3;
    const a = rnd() * 512,
      b = rnd() * 512,
      k = rnd() * 6.3,
      l = 4 + rnd() * 18;
    x.beginPath();
    x.moveTo(a, b);
    x.quadraticCurveTo(a + 5, b + 4, a + Math.cos(k) * l, b + Math.sin(k) * l);
    x.stroke();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function stamp(img: HTMLImageElement, rgb: [number, number, number]) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  x.drawImage(img, 0, 0, 256, 256);
  const d = x.getImageData(0, 0, 256, 256);
  for (let i = 0; i < d.data.length; i += 4) {
    const l = d.data[i] * 0.3 + d.data[i + 1] * 0.59 + d.data[i + 2] * 0.11;
    d.data[i + 3] = Math.max(0, Math.min(255, (235 - l) * 2.2));
    d.data[i] = rgb[0];
    d.data[i + 1] = rgb[1];
    d.data[i + 2] = rgb[2];
  }
  x.putImageData(d, 0, 0);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

const images = new Map<string, Promise<HTMLImageElement | null>>();
const load = (src: string) => {
  let p = images.get(src);
  if (!p) {
    p = new Promise<HTMLImageElement | null>((ok) => {
      const i = new Image();
      i.onload = () => (i.decode ? i.decode().catch(() => {}).then(() => ok(i)) : ok(i));
      i.onerror = () => ok(null);
      i.src = src;
    });
    images.set(src, p);
  }
  return p;
};

/** Integrates a strip whose heading changes by `turns` (radians, at distance `at`, over `bend`). */
function chain(length: number, dir: 1 | -1, turns: [number, number][], bend: number, n: number) {
  const px = new Float32Array(n + 1),
    py = new Float32Array(n + 1);
  let x = 0,
    y = 0;
  for (let i = 1; i <= n; i++) {
    const s = ((i - 0.5) / n) * length;
    let phi = 0;
    for (const [at, angle] of turns) phi += angle * ease((s - at) / bend + 0.5);
    x += Math.cos(phi) * (length / n) * dir;
    y += Math.sin(phi) * (length / n);
    px[i] = x;
    py[i] = y;
  }
  return { px, py, n, length };
}

/**
 * One renderer, its paper textures and every shader program are built once (during checkout, see warmParcel) and
 * reused, so confirming an order never pays for texture generation or shader compilation.
 */
type Shared = {
  renderer: WebGLRenderer;
  kraft: MeshStandardMaterial;
  twine: MeshStandardMaterial;
  clothMap: Texture;
  pageMap: Texture;
  warmed: Promise<void>;
};
let shared: Shared | null = null;
const SHADOW = 512;
function lights(scene: Scene) {
  scene.add(new AmbientLight("#fff3e2", 1.15));
  const key = new DirectionalLight("#ffe9c9", 2.6);
  key.position.set(-3, 6, 3.5);
  key.castShadow = true;
  key.shadow.mapSize.set(SHADOW, SHADOW);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0008;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
  scene.add(key);
  const fill = new DirectionalLight("#cfe0ff", 0.55);
  fill.position.set(4, 2, 2);
  scene.add(fill);
}
function getShared(): Shared {
  if (shared && !shared.renderer.getContext().isContextLost()) return shared;
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.style.cssText = "width:100%;height:100%;display:block";
  const kraftMap = fibres([190, 148, 100], 0.16, 7000);
  const kraft = new MeshStandardMaterial({ map: kraftMap, bumpMap: kraftMap, bumpScale: 1.2, roughness: 0.9, side: DoubleSide });
  const clothMap = fibres([20, 42, 74], 0.1, 9000, 3);
  const pageMap = fibres([240, 230, 208], 0.15, 2500, 5);
  const twine = new MeshStandardMaterial({ map: fibres([226, 210, 178], 0.4, 4000, 9), roughness: 1 });
  const sh: Shared = { renderer, kraft, twine, clothMap, pageMap, warmed: Promise.resolve() };
  renderer.domElement.addEventListener("webglcontextlost", () => {
    if (shared === sh) shared = null;
  });
  // Compile every material variant under the same lights, then draw once, off screen.
  const scene = new Scene();
  lights(scene);
  const probe = (g: BufferGeometry, m: Material | Material[]) => {
    const o = new Mesh(g, m);
    o.castShadow = o.receiveShadow = true;
    scene.add(o);
  };
  const box = new BoxGeometry(0.1, 0.1, 0.1);
  probe(box, kraft);
  probe(box, twine);
  probe(box, new MeshStandardMaterial({ map: clothMap, roughness: 0.7 }));
  probe(box, new MeshStandardMaterial({ map: pageMap, roughness: 0.9 }));
  probe(box, new MeshStandardMaterial({ color: "#b9553f", roughness: 0.6 }));
  probe(box, new MeshPhysicalMaterial({ color: "#8e2417", roughness: 0.32, clearcoat: 0.5 }));
  probe(box, new MeshBasicMaterial({ map: pageMap, transparent: true }));
  scene.add(new Mesh(new PlaneGeometry(1, 1), new ShadowMaterial({ opacity: 0.26 })));
  const cam = new PerspectiveCamera(30, 1, 0.1, 50);
  cam.position.set(0, 1, 3);
  renderer.setSize(64, 64, false);
  sh.warmed = (async () => {
    try {
      await renderer.compileAsync(scene, cam);
    } catch {
      /* compile on first render instead */
    }
    // Upload the paper textures now so the first visible frame is not the one that pays for them.
    for (const t of [kraftMap, clothMap, pageMap, twine.map]) if (t) renderer.initTexture(t);
    renderer.render(scene, cam);
  })();
  shared = sh;
  return sh;
}
/** Call while the customer fills in checkout: builds the renderer, compiles shaders and decodes the covers. */
export async function warmParcel(covers: (string | null)[] = []) {
  const sh = getShared();
  await Promise.all([sh.warmed, load("/logo.jpg.webp"), ...covers.map((c) => (c ? load(c) : null))]);
}

export default function ParcelScene({ covers, onReady, onDone }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const cbs = useRef({ onReady, onDone });
  cbs.current = { onReady, onDone };
  const key = covers.join("|");

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let dead = false,
      raf = 0,
      renderer: WebGLRenderer | null = null;
    const textures: Texture[] = [];
    const geos: BufferGeometry[] = [];
    (async () => {
      const [logo, ...images] = await Promise.all([load("/logo.jpg.webp"), ...covers.map((c) => (c ? load(c) : Promise.resolve(null)))]);
      if (dead) return;
      const sh = getShared();
      await sh.warmed;
      if (dead) return;
      renderer = sh.renderer;
      el.appendChild(renderer.domElement);

      const scene = new Scene();
      lights(scene);
      const floor = new Mesh(new PlaneGeometry(30, 30), new ShadowMaterial({ opacity: 0.26 }));
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.012;
      floor.receiveShadow = true;
      scene.add(floor);

      const { kraft, clothMap, pageMap } = sh;

      // ---- Books, stacked bottom-up --------------------------------------------------
      const n = Math.max(1, images.length || covers.length);
      const books: Group[] = [];
      const stackH = n * BT + (n - 1) * 0.012;
      for (let i = 0; i < n; i++) {
        const g = new Group();
        const img = images[i];
        const side = new MeshStandardMaterial({ color: ["#b9553f", "#14233c", "#8c3022"][i % 3], roughness: 0.6 });
        let face: MeshStandardMaterial;
        if (img) {
          const tex = new CanvasTexture(img);
          tex.colorSpace = SRGBColorSpace;
          tex.anisotropy = 4;
          textures.push(tex);
          face = new MeshStandardMaterial({ map: tex, roughness: 0.45 });
        } else face = new MeshStandardMaterial({ map: clothMap, roughness: 0.7 });
        const pages = new Mesh(new BoxGeometry(BW - 0.05, BT - 0.05, BH - 0.06), new MeshStandardMaterial({ map: pageMap, roughness: 0.9 }));
        const top = new Mesh(new BoxGeometry(BW, 0.025, BH), [side, side, face, side, side, side]);
        top.position.y = BT / 2;
        const bottom = new Mesh(new BoxGeometry(BW, 0.025, BH), side);
        bottom.position.y = -BT / 2;
        const spine = new Mesh(new BoxGeometry(0.03, BT, BH), side);
        spine.position.x = BW / 2;
        g.add(pages, top, bottom, spine);
        g.traverse((o) => ((o as Mesh).isMesh ? ((o as Mesh).castShadow = (o as Mesh).receiveShadow = true) : 0));
        g.userData.y = 0.03 + BT / 2 + i * (BT + 0.012);
        g.userData.rot = (((i * 37) % 11) - 5) * 0.012;
        scene.add(g);
        books.push(g);
      }

      // ---- Paper sheet wrapped around the stack, hinged at the box edges --------------
      const hw = BW / 2 + 0.06,
        h = stackH + 0.07,
        L = BH + 0.1;
      const topL = hw * 1.05,
        topR = hw * 1.0 + 0.32;
      const leftLen = h + topL,
        rightLen = h + topR;
      const NX = 120;
      const sheetW = 2 * hw + leftLen + rightLen;
      const grid = new PlaneGeometry(sheetW, L, NX, 2);
      geos.push(grid);
      grid.rotateX(-Math.PI / 2);
      const base = grid.attributes.position.array.slice() as Float32Array;
      const sheet = new Mesh(grid, kraft);
      sheet.castShadow = sheet.receiveShadow = true;
      scene.add(sheet);
      const posAttr = grid.attributes.position;

      const bendAngles = (t: number) => ({
        l1: ease(seg(t, 0.7, 1.15)) * (Math.PI / 2),
        l2: ease(seg(t, 1.0, 1.5)) * (Math.PI / 2),
        r1: ease(seg(t, 1.0, 1.45)) * (Math.PI / 2),
        r2: ease(seg(t, 1.3, 1.7)) * (Math.PI / 2),
      });

      const layout = (t: number) => {
        const a = bendAngles(t);
        // Heading is measured counter-clockwise from "away from the centre"; both sides rise first, then turn inwards.
        const L2 = chain(leftLen, -1, [[0, a.l1], [h, a.l2]], 0.12, 200);
        const R2 = chain(rightLen, 1, [[0, a.r1], [h, a.r2]], 0.12, 200);
        const v = posAttr.array as Float32Array;
        for (let i = 0; i < posAttr.count; i++) {
          const xf = base[i * 3] + (rightLen - leftLen) / 2; // flat coordinate, 0 at the middle of the base
          const z = base[i * 3 + 2];
          let x = xf,
            y = 0;
          if (xf < -hw) {
            const s = Math.min(leftLen, -hw - xf);
            const f = (s / leftLen) * L2.n,
              k = Math.min(L2.n - 1, Math.floor(f)),
              r = f - k;
            x = -hw + L2.px[k] + (L2.px[k + 1] - L2.px[k]) * r;
            y = L2.py[k] + (L2.py[k + 1] - L2.py[k]) * r;
          } else if (xf > hw) {
            const s = Math.min(rightLen, xf - hw);
            const f = (s / rightLen) * R2.n,
              k = Math.min(R2.n - 1, Math.floor(f)),
              r = f - k;
            x = hw + R2.px[k] + (R2.px[k + 1] - R2.px[k]) * r;
            y = R2.py[k] + (R2.py[k + 1] - R2.py[k]) * r;
            // The right flap lies over the left one: lift it by one paper thickness once it is on top.
            y += 0.016 * ease((s - h) / 0.2) * a.r2 / (Math.PI / 2);
          }
          // Soft paper crumple that fades as the paper is pulled tight.
          const slack = 1 - ease(seg(t, 1.6, 2.2));
          const w = 0.014 * slack * Math.sin(xf * 9 + z * 5) + 0.01 * slack * Math.sin(xf * 17 - z * 7);
          v[i * 3] = x;
          v[i * 3 + 1] = y + w + 0.0;
          v[i * 3 + 2] = z;
        }
        posAttr.needsUpdate = true;
        grid.computeVertexNormals();
      };

      // End caps: fold down over both ends of the stack.
      const capGeo = new PlaneGeometry(2 * hw + 0.02, h + 0.02);
      geos.push(capGeo);
      const caps = [1, -1].map((side) => {
        const pivot = new Group();
        const m = new Mesh(capGeo, kraft);
        m.castShadow = m.receiveShadow = true;
        m.position.y = (h + 0.02) / 2;
        pivot.add(m);
        pivot.position.set(0, h, (side * L) / 2);
        pivot.userData.side = side;
        scene.add(pivot);
        return pivot;
      });

      // ---- Twine, drawn progressively along its length ---------------------------------
      const twineMat = sh.twine;
      const loop = (pts: number[][]) => {
        const tube = new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p)), true, "catmullrom", 0.02), 160, 0.022, 8, true);
        geos.push(tube);
        const m = new Mesh(tube, twineMat);
        m.castShadow = true;
        scene.add(m);
        return m;
      };
      const e = 0.022;
      const twines = [
        loop([[-hw - e, h + e, 0], [hw + e, h + e, 0], [hw + e, h * 0.5, 0], [hw + e, -0.0, 0], [-hw - e, 0.0, 0], [-hw - e, h * 0.5, 0]]),
        loop([[0, h + e, -L / 2 - e], [0, h + e, L / 2 + e], [0, h * 0.5, L / 2 + e], [0, 0.0, L / 2 + e], [0, 0.0, -L / 2 - e], [0, h * 0.5, -L / 2 - e]]),
      ];
      const idxTotal = twines.map((m) => m.geometry.index!.count);

      // ---- Wax seal --------------------------------------------------------------------
      const shape = new Shape();
      for (let a = 0; a <= 64; a++) {
        const t = (a / 64) * Math.PI * 2,
          q = 0.27 + 0.016 * Math.sin(t * 5) + 0.01 * Math.sin(t * 9 + 1);
        if (a) shape.lineTo(Math.cos(t) * q, Math.sin(t) * q);
        else shape.moveTo(Math.cos(t) * q, Math.sin(t) * q);
      }
      const waxGeo = new ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 });
      geos.push(waxGeo);
      const seal = new Group();
      const wax = new Mesh(waxGeo, new MeshPhysicalMaterial({ color: "#8e2417", roughness: 0.32, clearcoat: 0.5 }));
      wax.rotation.x = -Math.PI / 2;
      wax.castShadow = true;
      seal.add(wax);
      if (logo) {
        const st = stamp(logo, [78, 14, 6]);
        textures.push(st);
        const mark = new Mesh(new PlaneGeometry(0.5, 0.5), new MeshBasicMaterial({ map: st, transparent: true, opacity: 0.95 }));
        mark.rotation.x = -Math.PI / 2;
        mark.position.y = 0.072;
        seal.add(mark);
      }
      seal.position.set(0.12, h + 0.02, 0.05);
      scene.add(seal);

      // ---- Camera: gentle 3/4 view that settles as the parcel closes -------------------
      const cam = new PerspectiveCamera(30, 1, 0.1, 50);
      const resize = () => {
        const w = el.clientWidth || 1,
          hh = el.clientHeight || 1;
        renderer!.setSize(w, hh, false);
        cam.aspect = w / hh;
        // Narrow screens get a wider lens and a closer camera so the parcel fills them.
        cam.fov = cam.aspect < 1 ? 50 : 30;
        const need = 2.7 / (Math.tan((cam.fov * Math.PI) / 360) * cam.aspect);
        cam.userData.k = cam.aspect < 1 ? Math.max(1.2, (need / 5.3) * 0.78) : Math.max(1.55, need / 5.3);
        cam.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(el);

      const draw = (t: number) => {
        // Books drop in one after another.
        books.forEach((b, i) => {
          const p = out(seg(t, i * 0.1, 0.5 + i * 0.1));
          b.position.set(0, b.userData.y + (1 - p) * 3.2, 0);
          b.rotation.y = b.userData.rot * p + (1 - p) * 0.35;
        });
        layout(t);
        // Pull the paper tight over the books at the very end of the wrap.
        const tight = ease(seg(t, 1.7, 2.1));
        sheet.scale.set(1, 1 - tight * 0.012, 1);
        // Ends fold down one after the other.
        caps.forEach((c, i) => {
          const f = ease(seg(t, 1.7 + i * 0.12, 2.0 + i * 0.12));
          c.rotation.x = c.userData.side * (Math.PI / 2 + f * (Math.PI / 2));
          c.visible = t > 1.5;
        });
        // Twine: first loop then second, drawn from its start.
        twines.forEach((m, i) => {
          const f = ease(seg(t, 2.1 + i * 0.18, 2.35 + i * 0.18));
          m.geometry.setDrawRange(0, Math.floor((idxTotal[i] * f) / 3) * 3);
          m.visible = f > 0;
        });
        // Seal drops in, flattens and settles.
        const s = seg(t, 2.5, 2.8);
        const sp = out(s);
        seal.visible = s > 0;
        seal.position.y = h + 0.02 + (1 - sp) * 0.6;
        const squash = 1 + 0.18 * Math.sin(Math.min(1, s * 1.4) * Math.PI) * (1 - ease(seg(t, 2.78, 2.9)) * 0);
        seal.scale.set(squash * (0.4 + 0.6 * sp), 1 - 0.3 * Math.sin(Math.min(1, s) * Math.PI) * 0.4, squash * (0.4 + 0.6 * sp));
        // Camera.
        const settle = ease(seg(t, 1.6, 2.9));
        const k = (cam.userData.k as number) || 1;
        cam.position.set((1.6 - 0.2 * settle) * k, (3.7 - 0.2 * settle) * k, (3.5 - 0.1 * settle) * k);
        cam.lookAt(0, 0.35 + h * 0.4, 0);
        renderer!.render(scene, cam);
      };

      draw(0);
      cbs.current.onReady?.();
      let done = false,
        last = 0,
        t = 0,
        frames = 0,
        slow = 0;
      const tick = (now: number) => {
        const frozen = (window as unknown as { __parcelFreeze?: number }).__parcelFreeze;
        const raw = last ? (now - last) / 1000 : 0;
        last = now;
        // A hitch never skips part of the story: time advances by at most 50 ms per frame.
        t += Math.min(0.05, raw);
        if (frames++ > 3) slow += raw;
        draw(Math.min(PARCEL_SECONDS, typeof frozen === "number" ? frozen : t));
        const finished = typeof frozen !== "number" && t >= PARCEL_SECONDS;
        // Too slow to be pleasant (under ~14 fps over the first dozen frames): show the finished parcel instead.
        const struggling = typeof frozen !== "number" && frames === 16 && slow / 12 > 0.07;
        if (!done && (finished || struggling)) {
          done = true;
          cbs.current.onDone?.();
        }
        if (!(done && typeof frozen !== "number")) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      const lost = () => cbs.current.onDone?.();
      renderer.domElement.addEventListener("webglcontextlost", lost, { once: true });
      (el as HTMLDivElement & { __stop?: () => void }).__stop = () => ro.disconnect();
    })();
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      (el as HTMLDivElement & { __stop?: () => void }).__stop?.();
      textures.forEach((t) => t.dispose());
      geos.forEach((g) => g.dispose());
      // The renderer, paper textures and compiled shaders stay for the next order; only this play's canvas goes.
      if (renderer) renderer.domElement.remove();
    };
  }, [key]);

  return <div ref={host} style={{ position: "absolute", inset: 0 }} aria-hidden="true" data-testid="parcel-canvas" />;
}
