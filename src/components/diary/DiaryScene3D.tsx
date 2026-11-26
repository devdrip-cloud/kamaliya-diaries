"use client";

import { useMemo, useRef, useState, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Sparkles, ContactShadows, RoundedBox, useTexture } from "@react-three/drei";
import * as THREE from "three";

interface SceneProps {
  open?: boolean;
  showPhotos?: boolean;
  butterflyCount?: number;
  onDiaryClick?: () => void;
  onFlowerClick?: (message: string) => void;
  reducedMotion?: boolean;
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------------------------------------------------------
   Book proportions — the diary lies face-up on a table.
   Local space: X = width, Y = thickness/up, Z = length.
   The spine (hinge) runs along the Z axis on the -X side.
--------------------------------------------------------------- */
const BOOK = {
  coverW: 2.66,
  coverL: 3.54,
  coverT: 0.07,
  pageW: 2.56,
  pageL: 3.46,
  pageH: 0.3,
};
const PAGES_TOP = 0.07 + BOOK.pageH; // 0.37
const HINGE_X = -1.36; // spine hinge line (left edge)
const PIVOT_Y = PAGES_TOP + BOOK.coverT / 2; // front cover pivot height
const OPEN_ANGLE = Math.PI * 0.94; // ~169deg, cover rests slightly raised

const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/* ---------------------------------------------------------------
   Procedural canvas textures (offline-safe, no external assets)
--------------------------------------------------------------- */

function drawButterflyEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
  main: string,
  shadow: string,
  light: string
) {
  const wingPath = (dir: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(dir * s, s);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(0.5, -1.15, 1.55, -0.95, 1.32, -0.12);
    ctx.bezierCurveTo(1.16, 0.42, 0.52, 0.4, 0, 0.12);
    ctx.closePath();
    ctx.moveTo(0, 0.14);
    ctx.bezierCurveTo(0.55, 0.34, 1.02, 0.92, 0.62, 1.18);
    ctx.bezierCurveTo(0.26, 1.34, 0.06, 0.72, 0, 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  // emboss layers: dark shadow, light highlight, main fill
  ctx.fillStyle = shadow;
  wingPath(1);
  wingPath(-1);
  ctx.save();
  ctx.translate(2, 3);
  ctx.fillStyle = shadow;
  wingPath(1);
  wingPath(-1);
  ctx.restore();
  ctx.save();
  ctx.translate(-1.5, -2);
  ctx.fillStyle = light;
  wingPath(1);
  wingPath(-1);
  ctx.restore();
  ctx.fillStyle = main;
  wingPath(1);
  wingPath(-1);
  // body + antennae
  ctx.strokeStyle = main;
  ctx.lineWidth = Math.max(2, s * 0.09);
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.25, s * 0.09, s * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = Math.max(1.5, s * 0.04);
  ctx.beginPath();
  ctx.moveTo(cx, cy - s * 0.12);
  ctx.quadraticCurveTo(cx - s * 0.3, cy - s * 0.75, cx - s * 0.55, cy - s * 0.95);
  ctx.moveTo(cx, cy - s * 0.12);
  ctx.quadraticCurveTo(cx + s * 0.3, cy - s * 0.75, cx + s * 0.55, cy - s * 0.95);
  ctx.stroke();
}

function drawFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  petal: string,
  center: string
) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.62, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fillStyle = petal;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, r * 0.5, 0, Math.PI * 2);
  ctx.fillStyle = center;
  ctx.fill();
}

function drawSparkle(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x + s * 0.12, y - s * 0.12, x + s, y);
  ctx.quadraticCurveTo(x + s * 0.12, y + s * 0.12, x, y + s);
  ctx.quadraticCurveTo(x - s * 0.12, y + s * 0.12, x - s, y);
  ctx.quadraticCurveTo(x - s * 0.12, y - s * 0.12, x, y - s);
  ctx.fill();
}

function makeCoverTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 1360;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // base blush-pink fabric gradient
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#f6c9da");
  bg.addColorStop(0.55, "#f1b8cb");
  bg.addColorStop(1, "#e9aec3");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // linen weave texture
  for (let x = 0; x < w; x += 3) {
    ctx.fillStyle = `rgba(255,255,255,${0.022 + Math.random() * 0.02})`;
    ctx.fillRect(x, 0, 1, h);
  }
  for (let y = 0; y < h; y += 4) {
    ctx.fillStyle = `rgba(163,94,122,${0.02 + Math.random() * 0.02})`;
    ctx.fillRect(0, y, w, 1);
  }
  // soft speckle
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(255,240,246,${Math.random() * 0.08})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
  // vignette
  const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, h * 0.72);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(150,84,110,0.20)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);

  // double border frame
  const rrect = (x: number, y: number, ww: number, hh: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + ww, y, x + ww, y + hh, r);
    ctx.arcTo(x + ww, y + hh, x, y + hh, r);
    ctx.arcTo(x, y + hh, x, y, r);
    ctx.arcTo(x, y, x + ww, y, r);
    ctx.closePath();
  };
  ctx.strokeStyle = "#b26f85";
  ctx.lineWidth = 4;
  rrect(42, 42, w - 84, h - 84, 34);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,238,245,0.8)";
  ctx.lineWidth = 2;
  rrect(58, 58, w - 116, h - 116, 28);
  ctx.stroke();
  // gold corner accents
  ctx.strokeStyle = "rgba(212,164,120,0.85)";
  ctx.lineWidth = 3;
  const corners: [number, number, number, number][] = [
    [78, 78, 1, 1],
    [w - 78, 78, -1, 1],
    [78, h - 78, 1, -1],
    [w - 78, h - 78, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * 54, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * 54);
    ctx.stroke();
  }

  // butterfly emblem
  drawButterflyEmblem(ctx, w / 2, 300, 68, "#a2597a", "rgba(122,58,84,0.5)", "rgba(255,226,238,0.9)");

  // embossed title
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const emboss = (text: string, x: number, y: number, font: string, main: string) => {
    ctx.font = font;
    ctx.fillStyle = "rgba(255,235,243,0.85)";
    ctx.fillText(text, x - 2.5, y - 3);
    ctx.fillStyle = "rgba(120,56,82,0.55)";
    ctx.fillText(text, x + 2.5, y + 3.5);
    ctx.fillStyle = main;
    ctx.fillText(text, x, y);
  };
  emboss("Kamaliya", w / 2, 600, "italic 700 118px Georgia, 'Times New Roman', serif", "#7d3f5c");
  emboss("D I A R I E S", w / 2, 726, "600 58px Georgia, 'Times New Roman', serif", "#96576f");

  // title flourishes
  ctx.strokeStyle = "rgba(178,111,133,0.8)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 250, 800);
  ctx.quadraticCurveTo(w / 2, 828, w / 2 + 250, 800);
  ctx.stroke();
  drawFlower(ctx, w / 2, 800, 13, "#ffe6ef", "#d4a478");

  // corner florals
  drawFlower(ctx, 130, 1160, 26, "rgba(255,230,239,0.9)", "#e9c46a");
  drawFlower(ctx, 200, 1235, 18, "rgba(255,230,239,0.75)", "#e9c46a");
  drawFlower(ctx, 210, 1120, 14, "rgba(240,220,250,0.8)", "#e9c46a");
  ctx.strokeStyle = "rgba(150,130,110,0.5)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(150, 1180);
  ctx.quadraticCurveTo(190, 1240, 225, 1255);
  ctx.stroke();

  // tagline
  emboss("Loving the way I am", w / 2, 1180, "italic 46px Georgia, 'Times New Roman', serif", "rgba(122,74,94,0.9)");

  // scattered sparkles
  const sparks: [number, number, number][] = [
    [170, 250, 10],
    [870, 380, 8],
    [830, 1020, 10],
    [180, 900, 7],
    [760, 190, 7],
    [500, 1080, 6],
  ];
  for (const [x, y, s] of sparks) drawSparkle(ctx, x, y, s, "rgba(255,244,248,0.75)");

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makePageEdgeTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fffdf8";
  ctx.fillRect(0, 0, 64, 256);
  for (let y = 1; y < 256; y += 3) {
    ctx.fillStyle = `rgba(224,196,210,${0.5 + Math.random() * 0.35})`;
    ctx.fillRect(0, y, 64, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makePageTopTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 680;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fffdf8";
  ctx.fillRect(0, 0, 512, 680);
  // faint ruled lines
  for (let y = 60; y < 640; y += 34) {
    ctx.strokeStyle = "rgba(214,180,196,0.22)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(48, y);
    ctx.lineTo(464, y);
    ctx.stroke();
  }
  // a tiny heart on the page
  ctx.fillStyle = "rgba(201,124,152,0.35)";
  ctx.save();
  ctx.translate(430, 610);
  ctx.scale(9, 9);
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.bezierCurveTo(-4, -1, -2.6, -4.4, 0, -2);
  ctx.bezierCurveTo(2.6, -4.4, 4, -1, 0, 3);
  ctx.fill();
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMatTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(256, 256, 40, 256, 256, 256);
  g.addColorStop(0, "rgba(255,250,244,0.95)");
  g.addColorStop(0.55, "rgba(250,231,240,0.55)");
  g.addColorStop(1, "rgba(248,220,232,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ---------------------------------------------------------------
   DiaryCamera — composed top-down cinematic rig.
   Slightly angled bird's-eye view; eases closer on open.
--------------------------------------------------------------- */
function DiaryCamera({ open, reduced }: { open: boolean; reduced: boolean }) {
  const target = useRef(new THREE.Vector3(0, 0.15, 0));
  const restPos = useMemo(() => new THREE.Vector3(0, 6.3, 4.9), []);
  const openPos = useMemo(() => new THREE.Vector3(-0.55, 6.2, 4.1), []);
  const restLook = useMemo(() => new THREE.Vector3(0, 0.15, 0.1), []);
  const openLook = useMemo(() => new THREE.Vector3(-0.5, 0.05, -0.2), []);
  const dest = useRef(new THREE.Vector3());

  useFrame(({ camera, pointer, size }, dt) => {
    const aspect = size.width / size.height;
    const zoom = aspect < 1 ? 1 + (1 - aspect) * 0.95 : 1;
    dest.current.copy(open ? openPos : restPos).multiplyScalar(zoom);
    if (open && aspect < 1) dest.current.multiplyScalar(1.08); // extra pull-back on narrow screens
    if (!reduced) {
      dest.current.x += pointer.x * 0.28;
      dest.current.y += pointer.y * 0.14;
    }
    const k = 1 - Math.exp(-3 * dt);
    camera.position.lerp(dest.current, k);
    target.current.lerp(open ? openLook : restLook, k);
    camera.lookAt(target.current);
  });
  return null;
}

/* ---------------------------------------------------------------
   ResponsiveBook — keeps the diary ~65% of the visual area
   across desktop / tablet / mobile aspect ratios.
--------------------------------------------------------------- */
function ResponsiveBook({ open, children }: { open: boolean; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ size }) => {
    if (!ref.current) return;
    const aspect = size.width / size.height;
    const base = THREE.MathUtils.clamp(aspect * 1.2, 0.56, 1);
    // settle slightly smaller once open so the swung-out cover stays in frame
    const s = open ? base * 0.88 : base;
    const cur = ref.current.scale.x;
    if (Math.abs(cur - s) > 0.001) ref.current.scale.setScalar(THREE.MathUtils.lerp(cur, s, 0.06));
  });
  return <group ref={ref}>{children}</group>;
}

/* ---------------------------------------------------------------
   DiaryBody — back cover + page block with visible page edges
--------------------------------------------------------------- */
function DiaryBody() {
  const edgeTex = useMemo(() => makePageEdgeTexture(), []);
  const topTex = useMemo(() => makePageTopTexture(), []);
  const edgeMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: edgeTex, roughness: 0.92 }),
    [edgeTex]
  );
  const topMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.9 }),
    [topTex]
  );
  const plainMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f7ecf1", roughness: 0.9 }), []);
  const materials = useMemo(
    () => [edgeMat, edgeMat, topMat, plainMat, edgeMat, edgeMat],
    [edgeMat, topMat, plainMat]
  );

  return (
    <group>
      {/* back cover */}
      <RoundedBox args={[BOOK.coverW, BOOK.coverT, BOOK.coverL]} radius={0.03} smoothness={3} position={[0, BOOK.coverT / 2, 0]}>
        <meshPhysicalMaterial color="#eeb3c8" roughness={0.55} metalness={0.04} clearcoat={0.35} clearcoatRoughness={0.5} />
      </RoundedBox>
      {/* page block — striped edges, ruled top page */}
      <mesh position={[0, BOOK.coverT + BOOK.pageH / 2, 0]} material={materials}>
        <boxGeometry args={[BOOK.pageW, BOOK.pageH, BOOK.pageL]} />
      </mesh>
      {/* ribbon bookmark draping over the front edge */}
      <mesh position={[-0.85, 0.26, BOOK.pageL / 2 + 0.015]} rotation={[0, 0, 0.05]}>
        <boxGeometry args={[0.14, 0.44, 0.012]} />
        <meshStandardMaterial color="#c89a9a" roughness={0.6} />
      </mesh>
    </group>
  );
}

/* ---------------------------------------------------------------
   DiarySpine — rounded fabric spine on the left edge
--------------------------------------------------------------- */
function DiarySpine() {
  return (
    <RoundedBox
      args={[0.16, 0.46, BOOK.coverL - 0.08]}
      radius={0.055}
      smoothness={4}
      position={[-1.44, 0.23, 0]}
    >
      <meshPhysicalMaterial color="#d98ca6" roughness={0.5} metalness={0.04} clearcoat={0.3} clearcoatRoughness={0.55} />
    </RoundedBox>
  );
}

/* ---------------------------------------------------------------
   DiaryFrontCover — hinged at the spine, rotates on Z axis.
   Premium hardcover with embossed printed design.
--------------------------------------------------------------- */
function DiaryFrontCover() {
  const coverTex = useMemo(() => makeCoverTexture(), []);
  return (
    <group>
      <RoundedBox args={[BOOK.coverW, BOOK.coverT, BOOK.coverL]} radius={0.03} smoothness={3} position={[BOOK.coverW / 2, 0, 0]}>
        <meshPhysicalMaterial color="#f3bfd2" roughness={0.52} metalness={0.04} clearcoat={0.4} clearcoatRoughness={0.45} />
      </RoundedBox>
      {/* printed/embossed cover art on the TOP face */}
      <mesh position={[BOOK.coverW / 2, BOOK.coverT / 2 + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[BOOK.coverW - 0.14, BOOK.coverL - 0.14]} />
        <meshStandardMaterial map={coverTex} roughness={0.5} metalness={0.05} side={THREE.DoubleSide} />
      </mesh>
      {/* inner cover paper (hidden inside pages when closed, visible once opened) */}
      <mesh position={[BOOK.coverW / 2, -BOOK.coverT / 2 - 0.006, 0]} rotation={[-Math.PI / 2, 0, Math.PI]}>
        <planeGeometry args={[BOOK.coverW - 0.12, BOOK.coverL - 0.12]} />
        <meshStandardMaterial color="#fdeef4" roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <CoverCharm position={[2.02, 0.055, 1.25]} />
      <CoverButterflyCharm position={[0.6, 0.055, -1.2]} />
    </group>
  );
}

function CoverCharm({ position }: { position: [number, number, number] }) {
  const petals = useMemo(() => [0, 1, 2, 3, 4, 5], []);
  return (
    <group position={position} scale={0.3}>
      {petals.map((i) => (
        <mesh key={i} position={[Math.cos((i / 6) * Math.PI * 2) * 0.14, 0, Math.sin((i / 6) * Math.PI * 2) * 0.14]} scale={[1, 0.45, 1]}>
          <sphereGeometry args={[0.09, 8, 8]} />
          <meshStandardMaterial color="#ffe1ec" roughness={0.55} />
        </mesh>
      ))}
      <mesh scale={[1, 0.5, 1]}>
        <sphereGeometry args={[0.07, 8, 8]} />
        <meshStandardMaterial color="#e9c46a" roughness={0.5} />
      </mesh>
    </group>
  );
}

function CoverButterflyCharm({ position }: { position: [number, number, number] }) {
  const wings = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (wings.current) wings.current.rotation.z = Math.sin(clock.elapsedTime * 2.2) * 0.4;
  });
  const wingShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.22, 0.42, 0.52, 0.38, 0.48, 0.05);
    s.bezierCurveTo(0.44, -0.28, 0.2, -0.3, 0, -0.04);
    s.bezierCurveTo(0.14, 0.1, 0.14, -0.08, 0, 0);
    return s;
  }, []);
  return (
    <group position={position} rotation={[-Math.PI / 2, 0, 0.6]} scale={0.42}>
      <group ref={wings}>
        {[1, -1].map((s) => (
          <mesh key={s} position={[0.2 * s, 0, 0]}>
            <shapeGeometry args={[wingShape]} />
            <meshStandardMaterial color="#c98ba2" side={THREE.DoubleSide} roughness={0.45} transparent opacity={0.9} />
          </mesh>
        ))}
      </group>
      <mesh>
        <capsuleGeometry args={[0.03, 0.18, 4, 8]} />
        <meshStandardMaterial color="#7d3f5c" roughness={0.7} />
      </mesh>
    </group>
  );
}

/* ---------------------------------------------------------------
   Loose turning pages — hinged at the spine, fade in/out so they
   never intersect the resting geometry. Used by the open animation.
--------------------------------------------------------------- */
function TurningPage({
  hingeRef,
  matRef,
  yOffset,
}: {
  hingeRef: React.RefObject<THREE.Group | null>;
  matRef: React.RefObject<THREE.Material | null>;
  yOffset: number;
}) {
  return (
    <group ref={hingeRef} position={[HINGE_X + 0.05, PAGES_TOP + yOffset, 0]}>
      <mesh position={[BOOK.pageW / 2 - 0.06, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[BOOK.pageW - 0.12, BOOK.pageL - 0.12]} />
        <meshStandardMaterial ref={matRef} color="#fffdf8" roughness={0.9} side={THREE.DoubleSide} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ---------------------------------------------------------------
   DiaryBook — composition + DiaryOpeningAnimation (staged easing)
--------------------------------------------------------------- */
function DiaryBook({ open, reduced, onClick }: { open: boolean; reduced: boolean; onClick?: () => void }) {
  const pivot = useRef<THREE.Group>(null);
  const bookRef = useRef<THREE.Group>(null);
  const pageARef = useRef<THREE.Group>(null);
  const pageBRef = useRef<THREE.Group>(null);
  const matARef = useRef<THREE.Material>(null);
  const matBRef = useRef<THREE.Material>(null);
  const prog = useRef(0);
  const [hovered, setHovered] = useState(false);

  useFrame((_, dt) => {
    // Stage progress: 0 = resting, 1 = fully open (about 2.3s)
    const step = reduced ? 10 : dt / 2.3;
    prog.current = THREE.MathUtils.clamp(prog.current + (open ? step : -step * 2), 0, 1);
    const p = easeInOutCubic(prog.current);

    // Stage 2-4: cover rotates around its true spine hinge
    if (pivot.current) pivot.current.rotation.z = p * OPEN_ANGLE;

    // Realistic page movement during the flip (staggered, fading)
    if (pageARef.current) {
      const lp = clamp01((prog.current - 0.3) / 0.32);
      pageARef.current.rotation.z = easeInOutCubic(lp) * Math.PI * 0.92;
      const m = matARef.current as THREE.MeshStandardMaterial | null;
      if (m) m.opacity = Math.sin(Math.min(lp, 1) * Math.PI) * 0.95;
    }
    if (pageBRef.current) {
      const lp = clamp01((prog.current - 0.48) / 0.34);
      pageBRef.current.rotation.z = easeInOutCubic(lp) * Math.PI * 0.88;
      const m = matBRef.current as THREE.MeshStandardMaterial | null;
      if (m) m.opacity = Math.sin(Math.min(lp, 1) * Math.PI) * 0.95;
    }

    // Stage 1: resting — grounded, only a whisper of hover response
    if (bookRef.current) {
      const targetScale = hovered && !open ? 1.02 : 1;
      const cur = bookRef.current.scale.x;
      bookRef.current.scale.setScalar(THREE.MathUtils.lerp(cur, targetScale, 0.08));
    }
  });

  return (
    <group
      ref={bookRef}
      onClick={(e) => {
        e.stopPropagation();
        if (!open) onClick?.();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        if (!open) document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
      }}
    >
      <DiaryBody />
      <DiarySpine />
      {/* turning pages (invisible at rest) */}
      <TurningPage hingeRef={pageARef} matRef={matARef} yOffset={0.008} />
      <TurningPage hingeRef={pageBRef} matRef={matBRef} yOffset={0.016} />
      {/* front cover on its spine hinge */}
      <group ref={pivot} position={[HINGE_X, PIVOT_Y, 0]}>
        <DiaryFrontCover />
      </group>
    </group>
  );
}

/* ---------------------------------------------------------------
   Flying butterflies (interactive)
--------------------------------------------------------------- */
function Butterfly({
  color,
  radius,
  height,
  speed,
  phase,
  scale = 1,
  reduced,
}: {
  color: string;
  radius: number;
  height: number;
  speed: number;
  phase: number;
  scale?: number;
  reduced: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const wingL = useRef<THREE.Group>(null);
  const wingR = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const flap = useRef(0);

  useFrame(({ clock }) => {
    if (reduced) return;
    const t = clock.elapsedTime * speed + phase;
    if (group.current) {
      group.current.position.set(
        Math.cos(t) * radius,
        height + Math.sin(t * 1.7) * 0.35,
        Math.sin(t * 0.8) * radius * 0.35
      );
      group.current.rotation.y = -Math.sin(t) * 0.9 + Math.PI / 2;
      group.current.rotation.z = Math.sin(t * 2) * 0.15;
      group.current.rotation.x = 0.2;
    }
    flap.current += hovered ? 0.45 : 0.16;
    const angle = Math.sin(flap.current) * 0.9;
    if (wingL.current) wingL.current.rotation.y = angle;
    if (wingR.current) wingR.current.rotation.y = -angle;
  });

  const wingShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.22, 0.42, 0.52, 0.38, 0.48, 0.05);
    s.bezierCurveTo(0.44, -0.28, 0.2, -0.3, 0, -0.04);
    s.bezierCurveTo(0.14, 0.1, 0.14, -0.08, 0, 0);
    return s;
  }, []);

  return (
    <group
      ref={group}
      scale={scale}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
      }}
    >
      <group ref={wingL}>
        <mesh position={[0.25, 0.08, 0]}>
          <shapeGeometry args={[wingShape]} />
          <meshStandardMaterial color={color} side={THREE.DoubleSide} roughness={0.35} transparent opacity={0.85} emissive={color} emissiveIntensity={0.25} />
        </mesh>
      </group>
      <group ref={wingR} scale={[-1, 1, 1]}>
        <mesh position={[0.25, 0.08, 0]}>
          <shapeGeometry args={[wingShape]} />
          <meshStandardMaterial color={color} side={THREE.DoubleSide} roughness={0.35} transparent opacity={0.85} emissive={color} emissiveIntensity={0.25} />
        </mesh>
      </group>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.022, 0.24, 4, 8]} />
        <meshStandardMaterial color="#b99cab" roughness={0.7} />
      </mesh>
    </group>
  );
}

/* ---------------------------------------------------------------
   Table flowers (clickable, standing on the ground plane)
--------------------------------------------------------------- */
function Flower({
  position,
  petalColor,
  onClick,
  message,
  reduced,
}: {
  position: [number, number, number];
  petalColor: string;
  onClick?: (message: string) => void;
  message: string;
  reduced: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  useFrame(({ clock }) => {
    if (reduced || !group.current) return;
    group.current.rotation.z = Math.sin(clock.elapsedTime * 0.8 + position[0]) * 0.05;
    const target = hovered ? 1.2 : 1;
    group.current.scale.lerp(new THREE.Vector3(target, target, target), 0.08);
  });
  return (
    <group
      ref={group}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(message);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
      }}
    >
      <mesh position={[0, -0.25, 0]}>
        <cylinderGeometry args={[0.025, 0.035, 0.5, 6]} />
        <meshStandardMaterial color="#9db28a" roughness={0.8} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} position={[Math.cos((i / 6) * Math.PI * 2) * 0.2, Math.cos((i / 6) * Math.PI * 2) * 0.2, 0]} scale={[1, 1, 0.45]}>
          <sphereGeometry args={[0.16, 8, 8]} />
          <meshStandardMaterial color={petalColor} roughness={0.5} />
        </mesh>
      ))}
      <mesh scale={[1, 1, 0.6]}>
        <sphereGeometry args={[0.11, 8, 8]} />
        <meshStandardMaterial color="#e9c46a" roughness={0.5} />
      </mesh>
    </group>
  );
}

/* ---------------------------------------------------------------
   Floating polaroid photos (optional, lazy textures)
--------------------------------------------------------------- */
function FloatingPhoto({
  url,
  radius,
  height,
  speed,
  phase,
  reduced,
}: {
  url: string;
  radius: number;
  height: number;
  speed: number;
  phase: number;
  reduced: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const texture = useTexture(url);

  useFrame(({ clock }) => {
    if (reduced || !group.current) return;
    const t = clock.elapsedTime * speed + phase;
    group.current.position.set(Math.cos(t) * radius, height + Math.sin(t * 1.3) * 0.3, Math.sin(t) * radius * 0.5 - 2);
    group.current.rotation.y = Math.sin(t * 0.5) * 0.6;
    group.current.rotation.z = Math.sin(t * 0.4) * 0.08;
  });

  return (
    <group ref={group}>
      <mesh>
        <boxGeometry args={[1.05, 1.3, 0.04]} />
        <meshStandardMaterial color="#ffffff" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.14, 0.03]}>
        <planeGeometry args={[0.88, 0.88]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

/* ---------------------------------------------------------------
   SceneRoot — environment + diary composition
--------------------------------------------------------------- */
function SceneRoot(props: SceneProps) {
  const { open = false, showPhotos = false, butterflyCount = 6, onDiaryClick, onFlowerClick, reducedMotion } = props;
  const rig = useRef<THREE.Group>(null);
  const matTex = useMemo(() => makeMatTexture(), []);
  const butterflies = useMemo(
    () =>
      Array.from({ length: butterflyCount }, (_, i) => ({
        color: ["#f9d5e5", "#e7ddf8", "#fbe4ee", "#f3c2d8", "#e5d6f5", "#f6c6d9"][i % 6],
        radius: 3.1 + (i % 3) * 0.85,
        height: 1.3 + (i % 4) * 0.4,
        speed: 0.18 + (i % 5) * 0.04,
        phase: (i / butterflyCount) * Math.PI * 2,
        scale: 0.55 + (i % 3) * 0.12,
      })),
    [butterflyCount]
  );

  useFrame(({ pointer }) => {
    if (!rig.current || reducedMotion) return;
    rig.current.rotation.y = THREE.MathUtils.lerp(rig.current.rotation.y, pointer.x * 0.04, 0.04);
    rig.current.rotation.x = THREE.MathUtils.lerp(rig.current.rotation.x, -pointer.y * 0.02, 0.04);
  });

  return (
    <group ref={rig}>
      {/* composed top-down cinematic camera */}
      <DiaryCamera open={open} reduced={!!reducedMotion} />
      {/* soft dreamy lighting */}
      <ambientLight intensity={0.72} />
      <hemisphereLight args={["#fff8f0", "#f3bfd2", 0.5]} />
      <directionalLight position={[4, 9, 5]} intensity={1.35} />
      <pointLight position={[-6, 4, 3]} intensity={2} color="#f8dce8" />
      <pointLight position={[6, 3, 2]} intensity={1.4} color="#e7ddf8" />

      {/* table mat + soft contact shadow */}
      <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[4.6, 48]} />
        <meshBasicMaterial map={matTex} transparent depthWrite={false} />
      </mesh>
      <ContactShadows position={[0, 0.02, 0]} opacity={0.42} scale={13} blur={2.6} far={2.2} resolution={props.butterflyCount && props.butterflyCount <= 3 ? 256 : 512} color="#8a5a72" />

      {/* the diary — face up, spine left, cover toward camera */}
      <ResponsiveBook open={open}>
        <DiaryBook open={open} reduced={!!reducedMotion} onClick={onDiaryClick} />
      </ResponsiveBook>

      <Sparkles count={butterflyCount >= 6 ? 70 : 28} scale={[12, 4.5, 8]} position={[0, 1.6, 0]} size={3.2} speed={0.35} color="#e9b9cd" opacity={0.6} />

      {butterflies.map((b, i) => (
        <Butterfly key={i} {...b} reduced={!!reducedMotion} />
      ))}

      {/* kept clear of the open cover's swing area */}
      <Flower position={[-4.5, 0.5, 1.9]} petalColor="#f8dce8" onClick={onFlowerClick} message="You are exactly where you need to be" reduced={!!reducedMotion} />
      <Flower position={[3.9, 0.5, 1.4]} petalColor="#e7ddf8" onClick={onFlowerClick} message="Soft hearts bloom the brightest" reduced={!!reducedMotion} />
      <Flower position={[-4.1, 0.5, -1.9]} petalColor="#f3bfd2" onClick={onFlowerClick} message="Little things are the big things" reduced={!!reducedMotion} />

      {showPhotos && (
        <Suspense fallback={null}>
          <FloatingPhoto url="/seed/sunset.png" radius={4.8} height={2} speed={0.14} phase={0} reduced={!!reducedMotion} />
          <FloatingPhoto url="/seed/flowers.png" radius={4.4} height={1.4} speed={0.17} phase={2.2} reduced={!!reducedMotion} />
          <FloatingPhoto url="/seed/morning.png" radius={5.1} height={2.5} speed={0.12} phase={4.4} reduced={!!reducedMotion} />
        </Suspense>
      )}
    </group>
  );
}

export default function DiaryScene3D(props: SceneProps) {
  const reduced = props.reducedMotion ?? prefersReducedMotion();
  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
  const count = props.butterflyCount ?? (isMobile ? 3 : 6);
  return (
    <Canvas
      dpr={isMobile ? [1, 1.4] : [1, 1.75]}
      camera={{ position: [0, 6.3, 4.9], fov: 34, near: 0.1, far: 80 }}
      gl={{ antialias: !isMobile, alpha: true }}
      style={{ background: "transparent" }}
    >
      <SceneRoot {...props} butterflyCount={count} reducedMotion={reduced} />
    </Canvas>
  );
}
