"use client";

import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  Group,
  Mesh,
  PlaneGeometry,
  TextureLoader,
  DoubleSide,
  type Texture,
  type MeshBasicMaterial,
  type MeshStandardMaterial,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { books } from "./data";
import { endpaper, edges, shadowMap, sleeve, spread } from "./VolumeTextures";

type Props = {
  index: number;
  en: boolean;
  open: boolean;
  onReady: (isReady: boolean) => void;
};

const H = 2,
  W = 1.364,
  block = 0.182,
  board = 0.022;
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

function Shadow({ map, x = -W / 2 }: { map: Texture; x?: number }) {
  return (
    <mesh position={[x, 0, -0.002]}>
      <planeGeometry args={[(W * 512) / 320, (H * 640) / 464]} />
      <meshBasicMaterial map={map} transparent depthWrite={false} />
    </mesh>
  );
}

function PaperBlock({ edge, foot }: { edge: Texture; foot: Texture }) {
  return (
    <mesh position={[-W / 2, 0, block / 2 + board]}>
      <boxGeometry args={[W - 0.032, H - 0.04, block]} />
      {[edge, edge, foot, foot, null, null].map((map, i) => (
        <meshStandardMaterial
          key={i}
          attach={`material-${i}`}
          map={map}
          color={map ? "#ffffff" : "#fcf4df"}
        />
      ))}
    </mesh>
  );
}

const strips = 44;
const rows = 8;
// Integrate tangent angles along the paper. Each strip retains its length
// as the outer edge trails the glued end and the lower corner turns first.
function bend(g: PlaneGeometry, phase: number, depth: number) {
  const p = g.attributes.position;
  const lift = Math.sin(phase * Math.PI);
  const arc = 0.7 * lift;
  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    let x = -0.003,
      z = depth;
    for (let j = 0; j <= strips; j++) {
      const u = j / strips;
      p.setXYZ(row * (strips + 1) + j, x, (0.5 - v) * (H - 0.045), z);
      const angle =
        Math.PI * phase +
        arc * (0.65 - 1.25 * u + 0.23 * (v - 0.5)) +
        (0.27 * Math.exp(-u * 7) - 0.038) * Math.cos(Math.PI * phase);
      x -= (Math.cos(angle) * (W - 0.024)) / strips;
      z += (Math.sin(angle) * (W - 0.024)) / strips;
    }
  }
  p.needsUpdate = true;
  g.computeVertexNormals();
  g.computeBoundingSphere();
}

function Book({ index, open, en, onReady }: Props) {
  const scan = useLoader(TextureLoader, "/" + books[index].image);
  const { invalidate, size } = useThree();
  const art = useMemo(() => {
    const image = scan.image as HTMLImageElement;
    return { cover: sleeve(image), ...spread(index, en, image) };
  }, [scan, index, en]);
  const maps = useMemo(
    () => ({
      edge: edges(true),
      foot: edges(false),
      shadow: shadowMap(),
      end: endpaper(),
    }),
    [],
  );
  const covers = useMemo(
    () => new RoundedBoxGeometry(W, H, board, 2, 0.009),
    [],
  );
  const leaves = useMemo(() => {
    const all = Array.from(
      { length: 6 },
      () => new PlaneGeometry(W, H, strips, rows),
    );
    const uv = all[0].attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    return all;
  }, []);
  const book = useRef<Group>(null!),
    hinge = useRef<Group>(null!),
    inner = useRef<Group>(null!);
  const backStack = useRef<Group>(null!),
    leftStack = useRef<Group>(null!);
  const backShadow = useRef<Group>(null!),
    binding = useRef<Group>(null!);
  const plate = useRef<Mesh>(null!),
    right = useRef<Mesh>(null!);
  const progress = useRef(open ? 1 : 0);
  const frame = useRef(0);
  useEffect(
    () => () => {
      Object.values(art).forEach((m) => m.dispose());
    },
    [art],
  );
  useEffect(
    () => () => {
      Object.values(maps).forEach((m) => m.dispose());
      covers.dispose();
      leaves.forEach((g) => g.dispose());
    },
    [covers, maps, leaves],
  );

  useLayoutEffect(() => {
    frame.current = performance.now();
    invalidate();
  }, [open, invalidate]);

  const firstFrame = useRef<number | null>(null);
  useEffect(() => () => {
    if (firstFrame.current !== null) cancelAnimationFrame(firstFrame.current);
    firstFrame.current = null;
    onReady(false);
  }, [onReady]);

  useFrame(() => {
    if (firstFrame.current === null) {
      firstFrame.current = requestAnimationFrame(() => onReady(true));
    }
    const now = performance.now();
    const delta = Math.max(0, now - frame.current) / 1000;
    frame.current = now;
    const t = (progress.current = Math.min(
      1,
      Math.max(0, progress.current + (open ? delta : -delta)),
    ));
    const turn = smooth((t - 0.075) / 0.58);
    const fan = smooth((t - 0.26) / 0.71);
    const pan = smooth((t - 0.085) / 0.55);
    const settle = smooth(t / 0.8);
    const width = size.width / Math.max(size.height, 1);
    const fitClosed = Math.min(1.02, width * 1.1);
    const fitOpen = Math.min(1.045, width * 0.806);
    const zoom =
      fitClosed +
      (fitOpen - fitClosed) * pan +
      0.025 * Math.sin(Math.PI * smooth(t / 0.18)) -
      0.185 * Math.sin(Math.PI * turn);
    book.current.scale.setScalar(zoom);
    book.current.rotation.set(
      -0.418 + 0.313 * settle,
      0.26 * (1 - settle),
      0.266 - 0.237 * settle,
      "ZXY",
    );
    book.current.position.set(0.013 * (1 - pan), -0.012 * (1 - pan), -0.1);
    inner.current.position.x = W * (1 - pan) * 0.5;
    const depth = block * (1 - fan * 0.49);
    leftStack.current.scale.z = depth / block;
    leftStack.current.position.z = board * (1 - leftStack.current.scale.z);
    hinge.current.position.z =
      (block + board * 1.5) * (1 - turn) + board * 0.5 * turn;
    hinge.current.rotation.y = Math.PI * turn;
    // Separate backing, right stack and shadow follow the front board to the table.
    backStack.current.visible = turn > 0.64;
    backStack.current.scale.z = Math.max(0.002, fan * 0.47);
    backStack.current.position.z = board * (1 - backStack.current.scale.z);
    backShadow.current.visible = turn > 0.61;
    const shadow = backShadow.current.children[0] as Mesh<
      PlaneGeometry,
      MeshBasicMaterial
    >;
    shadow.material.opacity = smooth((turn - 0.61) / 0.39);
    binding.current.scale.z = 0.5 + 0.5 * (1 - fan);
    const base = depth + board + 0.001;
    bend(leaves[0], 0, base);
    // A light endpaper separates the illustrated page from the front board.
    for (let j = 1; j < leaves.length; j++) {
      const phase = smooth((t - 0.21 - (5 - j) * 0.064) / 0.49);
      const rightBase = board + block * fan * 0.47 + 0.001;
      bend(
        leaves[j],
        phase,
        base + (rightBase - base) * phase + 0.001 * (j + (6 - 2 * j) * phase),
      );
    }
    right.current.parent!.visible = turn > 0.004;
    const paper = right.current.material as MeshStandardMaterial;
    paper.map = t > 0.675 ? art.recto : maps.end;
    const front = plate.current.material as MeshStandardMaterial;
    front.roughness = 0.75 + 0.2 * turn;
    if (t !== (open ? 1 : 0)) invalidate();
  });

  const cloth =
    ["#503128", "#0b1730", "#855535", "#662b21", "#87232d"][index] || "#49342d";
  return (
    <group ref={book}>
      <group ref={inner}>
        <Shadow map={maps.shadow} />
        <mesh position={[-W / 2, 0, board / 2]} geometry={covers}>
          <meshStandardMaterial color={cloth} />
        </mesh>
        <group ref={leftStack}>
          <PaperBlock edge={maps.edge} foot={maps.foot} />
        </group>
        <group ref={binding}>
          <mesh position={[0, 0, board + block / 2]}>
            <boxGeometry args={[0.019, H - 0.02, block + board]} />
            <meshStandardMaterial color={cloth} />
          </mesh>
        </group>
        <group ref={backShadow}>
          <Shadow map={maps.shadow} x={W / 2} />
        </group>
        <group ref={backStack} rotation-z={Math.PI}>
          <PaperBlock edge={maps.edge} foot={maps.foot} />
        </group>
        <group ref={hinge}>
          <mesh position={[-W / 2, 0, 0]} geometry={covers}>
            <meshStandardMaterial color={cloth} />
          </mesh>
          <mesh ref={plate} position={[-W / 2, 0, board / 2 + 0.0003]}>
            <planeGeometry args={[W - 0.007, H - 0.007]} />
            <meshStandardMaterial map={art.cover} roughness={0.75} />
          </mesh>
          <mesh
            position={[-W / 2, 0, -board / 2 - 0.0004]}
            rotation-y={Math.PI}
          >
            <planeGeometry args={[W - 0.04, H - 0.04]} />
            <meshStandardMaterial color="#f6f0e1" map={maps.end} />
          </mesh>
        </group>
        <group>
          {leaves.map((geometry, i) => (
            <mesh key={i} geometry={geometry} ref={i === 1 ? right : undefined}>
              <meshStandardMaterial
                color={i > 1 ? "#fffaeb" : "white"}
                side={DoubleSide}
                map={i === 0 ? art.verso : i === 1 ? art.recto : maps.end}
                roughness={0.95}
              />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

export default function VolumeScene(props: Props) {
  return (
    <Canvas
      frameloop="demand"
      flat
      dpr={[1, 1.5]}
      style={{ pointerEvents: "none", position: "absolute", inset: 0 }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      camera={{ position: [0, 0, 8.4], fov: 17.26, near: 0.1, far: 20 }}
      onCreated={({ gl }) =>
        gl.domElement.addEventListener("webglcontextlost", () =>
          props.onReady(false),
        )
      }
    >
      <ambientLight intensity={1.5} color="#fff6eb" />
      <directionalLight position={[1, 5, 7]} intensity={2.12} color="#fffdf5" />
      <Suspense fallback={null}>
        <Book {...props} />
      </Suspense>
    </Canvas>
  );
}
