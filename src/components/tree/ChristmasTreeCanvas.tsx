"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { getTierConfig } from "@/lib/tiers";
import type { TreeApplicantEntry } from "@/lib/types";

export interface ChristmasTreeCanvasProps {
  entries: TreeApplicantEntry[];
  selectedId: string | null;
  focusRequestId: number;
  autoRotate: boolean;
  showLabels: boolean;
  showSnow: boolean;
  denseLabelsMode: boolean;
  resetSignal: number;
  onSelectEntry: (entry: TreeApplicantEntry | null) => void;
  onHoverEntry?: (entry: TreeApplicantEntry | null) => void;
}

interface OrnamentAnchor {
  entry: TreeApplicantEntry;
  mesh: THREE.Mesh;
  ringMesh?: THREE.Mesh;
  haloSprite: THREE.Sprite;
  anchorWorld: THREE.Vector3;
  baseScale: number;
  angle: number;
  y: number;
  radius: number;
  phase: number;
}

/** Deterministic PRNG so the low-poly tree looks identical across reloads. */
function createSeededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

/**
 * Quantized spatial jitter that keeps adjacent triangle edges welded cleanly
 * before converting to non-indexed flat-shaded geometry.
 */
function makeLowPolyFaceted(
  source: THREE.BufferGeometry,
  jitterAmount: number,
  seed: number,
  opts?: { keepBottomFlat?: boolean; minY?: number }
): THREE.BufferGeometry {
  const posAttr = source.getAttribute("position");
  const rand = createSeededRandom(seed);
  const offsets = new Map<string, [number, number, number]>();

  for (let i = 0; i < posAttr.count; i += 1) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);

    if (opts?.keepBottomFlat && opts.minY !== undefined && y <= opts.minY + 0.02) {
      continue;
    }

    const key = `${Math.round(x * 1000)},${Math.round(y * 1000)},${Math.round(z * 1000)}`;
    let off = offsets.get(key);
    if (!off) {
      off = [
        (rand() - 0.5) * 2 * jitterAmount,
        (rand() - 0.5) * 1.4 * jitterAmount,
        (rand() - 0.5) * 2 * jitterAmount,
      ];
      offsets.set(key, off);
    }
    posAttr.setXYZ(i, x + off[0], y + off[1], z + off[2]);
  }

  posAttr.needsUpdate = true;
  const faceted = source.index ? source.toNonIndexed() : source.clone();
  source.dispose();
  faceted.computeVertexNormals();
  return faceted;
}

/**
 * Sculpted low-poly pine tier with gentle scalloped branch tips.
 */
function createPineTierGeometry(
  radius: number,
  height: number,
  radialSegments: number,
  seed: number
): THREE.BufferGeometry {
  const cone = new THREE.ConeGeometry(radius, height, radialSegments, 2);
  const pos = cone.getAttribute("position");
  const rand = createSeededRandom(seed);
  const halfH = height / 2;
  const offsets = new Map<string, [number, number, number]>();

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const radialDist = Math.hypot(x, z);

    // Keep the very tip crisp along the center axis.
    if (radialDist < 0.02) continue;

    const key = `${Math.round(x * 1000)},${Math.round(y * 1000)},${Math.round(z * 1000)}`;
    let disp = offsets.get(key);
    if (!disp) {
      const normalizedY = (y + halfH) / height; // 0 bottom, 1 top
      const angle = Math.atan2(z, x);
      const isBottomRim = normalizedY < 0.25;
      const scallop = isBottomRim ? Math.sin(angle * (radialSegments / 2)) * 0.08 * radius : 0;
      const scaleOut = 1 + (rand() - 0.45) * 0.14 + scallop / Math.max(radialDist, 0.2);
      const droop = isBottomRim ? -Math.abs(rand()) * 0.12 - (scallop > 0 ? 0.07 : -0.04) : (rand() - 0.5) * 0.08;
      disp = [x * (scaleOut - 1), droop, z * (scaleOut - 1)];
      offsets.set(key, disp);
    }

    pos.setXYZ(i, x + disp[0], y + disp[1], z + disp[2]);
  }

  pos.needsUpdate = true;
  const nonIndexed = cone.toNonIndexed();
  cone.dispose();
  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

/** Builds a faceted 3D 5-pointed star with raised center peaks. */
function createLowPolyStarGeometry(outerR: number, innerR: number, depth: number): THREE.BufferGeometry {
  const vertices: number[] = [];
  const points = 5;
  const total = points * 2;
  const ring: Array<[number, number]> = [];

  for (let i = 0; i < total; i += 1) {
    const angle = (i / total) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    ring.push([Math.cos(angle) * r, Math.sin(angle) * r]);
  }

  const pushTri = (a: [number, number, number], b: [number, number, number], c: [number, number, number]) => {
    vertices.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };

  for (let i = 0; i < total; i += 1) {
    const curr = ring[i];
    const next = ring[(i + 1) % total];
    // Front pyramid face
    pushTri([0, 0, depth], [curr[0], curr[1], 0], [next[0], next[1], 0]);
    // Back pyramid face
    pushTri([0, 0, -depth], [next[0], next[1], 0], [curr[0], curr[1], 0]);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geom.computeVertexNormals();
  return geom;
}

/** Creates a soft radial glow texture for halos, starlight, and snowflakes. */
function createSoftGlowTexture(
  innerColor: string,
  midColor: string,
  outerColor: string
): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.32, midColor);
    grad.addColorStop(1, outerColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Computes the approximate outer silhouette radius of our 5-tier tree at height y.
 * Matches the tier positions defined below so baubles sit snugly on the branches.
 */
function getTreeSurfaceRadius(y: number): number {
  const minY = 0.95;
  const maxY = 5.65;
  const t = THREE.MathUtils.clamp((y - minY) / (maxY - minY), 0, 1);
  // Subtle terraced cone feel matching the stacked low-poly boughs.
  const baseRadius = THREE.MathUtils.lerp(2.58, 0.42, t);
  const tierRipple = Math.sin(t * Math.PI * 5) * 0.14 * (1 - t * 0.55);
  return Math.max(0.38, baseRadius + tierRipple);
}

/** Builds a charming low-poly wrapped gift box with crossed ribbons and bow. */
function createGiftBox(
  w: number,
  h: number,
  d: number,
  boxHex: number,
  ribbonHex: number
): THREE.Group {
  const group = new THREE.Group();

  const boxMat = new THREE.MeshStandardMaterial({
    color: boxHex,
    roughness: 0.72,
    metalness: 0.08,
    flatShading: true,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: ribbonHex,
    roughness: 0.42,
    metalness: 0.35,
    flatShading: true,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(w * 1.07, h * 0.22, d * 1.07), boxMat);
  lid.position.y = h * 0.93;
  lid.castShadow = true;
  lid.receiveShadow = true;
  group.add(lid);

  const ribbonThickness = Math.max(0.06, Math.min(w, d) * 0.16);
  const r1 = new THREE.Mesh(
    new THREE.BoxGeometry(w * 1.09, h * 1.06, ribbonThickness),
    ribbonMat
  );
  r1.position.y = h * 0.53;
  group.add(r1);

  const r2 = new THREE.Mesh(
    new THREE.BoxGeometry(ribbonThickness, h * 1.06, d * 1.09),
    ribbonMat
  );
  r2.position.y = h * 0.53;
  group.add(r2);

  // Cute faceted bow loops
  const bowGeo = new THREE.OctahedronGeometry(ribbonThickness * 1.15, 0);
  const bowLeft = new THREE.Mesh(bowGeo, ribbonMat);
  bowLeft.scale.set(1.3, 0.75, 0.75);
  bowLeft.position.set(-ribbonThickness * 0.95, h * 1.08, 0);
  bowLeft.rotation.z = 0.45;
  group.add(bowLeft);

  const bowRight = new THREE.Mesh(bowGeo, ribbonMat);
  bowRight.scale.set(1.3, 0.75, 0.75);
  bowRight.position.set(ribbonThickness * 0.95, h * 1.08, 0);
  bowRight.rotation.z = -0.45;
  group.add(bowRight);

  return group;
}

/** Builds a miniature low-poly side spruce tree for diorama framing. */
function createMiniPine(scale: number, seed: number): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x4f3220,
    roughness: 0.92,
    flatShading: true,
  });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.55, 6), trunkMat);
  trunk.position.y = 0.25;
  trunk.castShadow = true;
  g.add(trunk);

  const greens = [0x1c4b37, 0x246247, 0x2f7b58];
  const tiers = [
    { r: 0.78, h: 0.92, y: 0.85 },
    { r: 0.58, h: 0.8, y: 1.38 },
    { r: 0.36, h: 0.65, y: 1.85 },
  ];

  tiers.forEach((tier, idx) => {
    const mat = new THREE.MeshStandardMaterial({
      color: greens[idx],
      roughness: 0.85,
      flatShading: true,
    });
    const mesh = new THREE.Mesh(
      createPineTierGeometry(tier.r, tier.h, 7, seed + idx * 17),
      mat
    );
    mesh.position.y = tier.y;
    mesh.rotation.y = idx * 0.5;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);

    // Subtle snow puff cap on top of mini pines
    if (idx === tiers.length - 1) {
      const snowMat = new THREE.MeshStandardMaterial({
        color: 0xe6e9f2,
        roughness: 0.78,
        flatShading: true,
      });
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(tier.r * 0.66, tier.h * 0.44, 6),
        snowMat
      );
      cap.position.y = tier.y + tier.h * 0.24;
      g.add(cap);
    }
  });

  g.scale.setScalar(scale);
  return g;
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 4.15, 11.4);
const DEFAULT_TARGET = new THREE.Vector3(0, 3.05, 0);

export function ChristmasTreeCanvas({
  entries,
  selectedId,
  focusRequestId,
  autoRotate,
  showLabels,
  showSnow,
  denseLabelsMode,
  resetSignal,
  onSelectEntry,
  onHoverEntry,
}: ChristmasTreeCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [webglError, setWebglError] = useState(false);

  // Store latest props in refs so the 60fps animation loop stays stable and never rebuilds WebGL unnecessarily.
  const propsRef = useRef({
    selectedId,
    hoveredId,
    autoRotate,
    showLabels,
    showSnow,
    denseLabelsMode,
    onSelectEntry,
    onHoverEntry,
  });
  propsRef.current = {
    selectedId,
    hoveredId,
    autoRotate,
    showLabels,
    showSnow,
    denseLabelsMode,
    onSelectEntry,
    onHoverEntry,
  };

  // Focus transition state read by the animation loop.
  const cameraGoalRef = useRef<{
    active: boolean;
    position: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    position: DEFAULT_CAMERA_POS.clone(),
    target: DEFAULT_TARGET.clone(),
  });
  const anchorsRef = useRef<OrnamentAnchor[]>([]);

  // Trigger camera reset when resetSignal increments.
  useEffect(() => {
    if (resetSignal === 0) return;
    cameraGoalRef.current = {
      active: true,
      position: DEFAULT_CAMERA_POS.clone(),
      target: DEFAULT_TARGET.clone(),
    };
  }, [resetSignal]);

  // Smoothly orbit toward the selected applicant's ornament when requested.
  useEffect(() => {
    if (!selectedId || focusRequestId === 0) return;
    const anchor = anchorsRef.current.find((a) => a.entry.id === selectedId);
    if (!anchor) return;

    const focusDist = 9.0;
    const camY = THREE.MathUtils.clamp(anchor.y + 0.55, 2.1, 6.2);
    const camPos = new THREE.Vector3(
      Math.cos(anchor.angle) * focusDist,
      camY,
      Math.sin(anchor.angle) * focusDist
    );

    cameraGoalRef.current = {
      active: true,
      position: camPos,
      target: new THREE.Vector3(0, THREE.MathUtils.clamp(anchor.y, 1.8, 4.8), 0),
    };
  }, [selectedId, focusRequestId]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglError(true);
      return;
    }

    setWebglError(false);
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 560;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x110e10, 0.022);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.copy(DEFAULT_CAMERA_POS);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_TARGET);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 5.6;
    controls.maxDistance = 17.5;
    controls.minPolarAngle = 0.38;
    controls.maxPolarAngle = Math.PI * 0.51;
    controls.autoRotateSpeed = 0.65;
    controls.update();

    const cancelGoal = () => {
      cameraGoalRef.current.active = false;
    };
    controls.addEventListener("start", cancelGoal);

    // Lighting rig matching obsidian dark background + warm holiday magic
    const hemiLight = new THREE.HemisphereLight(0xdce8ff, 0x2a1d19, 1.0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe7c2, 2.15);
    keyLight.position.set(7, 12, 8.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 30;
    const d = 6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d + 3;
    keyLight.shadow.camera.bottom = -d + 2;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x8ec5ff, 0.9);
    rimLight.position.set(-8.5, 6.5, -7.5);
    scene.add(rimLight);

    const crimsonGlow = new THREE.PointLight(0xf04438, 2.0, 14, 1.5);
    crimsonGlow.position.set(-3.2, 1.8, -2.5);
    scene.add(crimsonGlow);

    const starLight = new THREE.PointLight(0xffd275, 4.5, 16, 1.5);
    starLight.position.set(0, 6.45, 0);
    scene.add(starLight);

    const treeRoot = new THREE.Group();
    scene.add(treeRoot);

    // Soft glow textures (disposed on cleanup)
    const goldHaloTex = createSoftGlowTexture(
      "rgba(255, 240, 180, 0.95)",
      "rgba(255, 198, 72, 0.42)",
      "rgba(255, 160, 40, 0)"
    );
    const whiteSnowTex = createSoftGlowTexture(
      "rgba(255, 255, 255, 0.98)",
      "rgba(226, 236, 255, 0.55)",
      "rgba(226, 236, 255, 0)"
    );
    const ornamentHaloTex = createSoftGlowTexture(
      "rgba(255, 255, 255, 0.95)",
      "rgba(255, 255, 255, 0.35)",
      "rgba(255, 255, 255, 0)"
    );

    // Floating low-poly snow island base
    const snowMat = new THREE.MeshStandardMaterial({
      color: 0xe6e9f2,
      roughness: 0.78,
      metalness: 0.04,
      flatShading: true,
    });
    const snowIslandGeom = makeLowPolyFaceted(
      new THREE.CylinderGeometry(4.45, 4.1, 0.55, 13, 2),
      0.16,
      101
    );
    const snowIsland = new THREE.Mesh(snowIslandGeom, snowMat);
    snowIsland.position.y = -0.22;
    snowIsland.receiveShadow = true;
    treeRoot.add(snowIsland);

    // Soft inner snow drift mound around trunk
    const driftGeom = makeLowPolyFaceted(
      new THREE.CylinderGeometry(2.35, 3.15, 0.32, 11, 1),
      0.12,
      202
    );
    const drift = new THREE.Mesh(driftGeom, snowMat);
    drift.position.y = 0.09;
    drift.receiveShadow = true;
    treeRoot.add(drift);

    // Tapered dark stone underside pedestal for miniature diorama look
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x262121,
      roughness: 0.94,
      metalness: 0.05,
      flatShading: true,
    });
    const rockGeom = makeLowPolyFaceted(
      new THREE.CylinderGeometry(4.05, 2.25, 1.35, 11, 2),
      0.22,
      303
    );
    const rock = new THREE.Mesh(rockGeom, rockMat);
    rock.position.y = -1.12;
    treeRoot.add(rock);

    // Subtle crimson base accent ring underneath snow edge
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xf04438,
      emissive: 0x6b1414,
      emissiveIntensity: 0.45,
      roughness: 0.5,
      flatShading: true,
    });
    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(4.25, 0.035, 4, 24), ringMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = -0.42;
    treeRoot.add(baseRing);

    // Faceted wooden trunk
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x5c3822,
      roughness: 0.92,
      flatShading: true,
    });
    const trunkGeom = makeLowPolyFaceted(
      new THREE.CylinderGeometry(0.28, 0.48, 1.55, 7, 2),
      0.03,
      404
    );
    const trunk = new THREE.Mesh(trunkGeom, trunkMat);
    trunk.position.y = 0.72;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    treeRoot.add(trunk);

    // 5 sculpted low-poly evergreen foliage tiers
    const tierSpecs = [
      { r: 2.75, h: 2.1, y: 1.75, segs: 13, color: 0x164632, seed: 11 },
      { r: 2.28, h: 1.9, y: 2.78, segs: 12, color: 0x1c593e, seed: 23 },
      { r: 1.8, h: 1.72, y: 3.72, segs: 11, color: 0x226a48, seed: 37 },
      { r: 1.32, h: 1.55, y: 4.55, segs: 10, color: 0x297c54, seed: 53 },
      { r: 0.85, h: 1.35, y: 5.32, segs: 9, color: 0x339162, seed: 71 },
    ];

    tierSpecs.forEach((tier, idx) => {
      const mat = new THREE.MeshStandardMaterial({
        color: tier.color,
        roughness: 0.82,
        metalness: 0.04,
        flatShading: true,
      });
      const mesh = new THREE.Mesh(
        createPineTierGeometry(tier.r, tier.h, tier.segs, tier.seed),
        mat
      );
      mesh.position.y = tier.y;
      mesh.rotation.y = idx * 0.42;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      treeRoot.add(mesh);
    });

    // Subtle frosty snow puffs tucked onto select lower boughs
    const snowPuffRand = createSeededRandom(555);
    const puffGeo = new THREE.IcosahedronGeometry(0.18, 0);
    for (let i = 0; i < 18; i += 1) {
      const y = 1.2 + snowPuffRand() * 3.6;
      const angle = snowPuffRand() * Math.PI * 2;
      const r = getTreeSurfaceRadius(y) * 0.9;
      const puff = new THREE.Mesh(puffGeo, snowMat);
      const s = 0.75 + snowPuffRand() * 0.9;
      puff.scale.set(s * 1.45, s * 0.55, s * 1.2);
      puff.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      puff.rotation.y = angle;
      treeRoot.add(puff);
    }

    // Glowing faceted 5-point golden star topper
    const starGroup = new THREE.Group();
    starGroup.position.set(0, 6.32, 0);

    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      roughness: 0.25,
      metalness: 0.65,
      flatShading: true,
    });
    const starMesh = new THREE.Mesh(createLowPolyStarGeometry(0.56, 0.23, 0.18), starMat);
    starGroup.add(starMesh);

    const starHaloMat = new THREE.SpriteMaterial({
      map: goldHaloTex,
      color: 0xffd275,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const starHalo = new THREE.Sprite(starHaloMat);
    starHalo.scale.set(2.55, 2.55, 1);
    starGroup.add(starHalo);
    treeRoot.add(starGroup);

    // Spiral fairy light garland around the pine cone
    const garlandPoints: THREE.Vector3[] = [];
    const fairyLights: Array<{
      mesh: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
      phase: number;
      baseIntensity: number;
    }> = [];
    const fairyPalette = [0xffe094, 0xffb347, 0xfff5dc, 0xf04438, 0xffd166];
    const bulbGeo = new THREE.OctahedronGeometry(0.068, 0);
    const totalGarlandSamples = 140;
    const totalTurns = 4.4;

    for (let i = 0; i <= totalGarlandSamples; i += 1) {
      const t = i / totalGarlandSamples;
      const y = THREE.MathUtils.lerp(1.05, 5.42, t);
      const angle = t * Math.PI * 2 * totalTurns;
      const r = getTreeSurfaceRadius(y) + 0.055;
      const pt = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
      garlandPoints.push(pt);

      if (i % 3 === 0) {
        const colorHex = fairyPalette[(i / 3) % fairyPalette.length];
        const bMat = new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 1.5,
          roughness: 0.2,
          flatShading: true,
        });
        const bulb = new THREE.Mesh(bulbGeo, bMat);
        bulb.position.copy(pt);
        treeRoot.add(bulb);
        fairyLights.push({
          mesh: bulb,
          mat: bMat,
          phase: i * 0.43,
          baseIntensity: colorHex === 0xf04438 ? 1.35 : 1.55,
        });
      }
    }

    const garlandCurve = new THREE.CatmullRomCurve3(garlandPoints);
    const garlandWireGeo = new THREE.TubeGeometry(garlandCurve, 120, 0.014, 4, false);
    const garlandWireMat = new THREE.MeshStandardMaterial({
      color: 0x6e5c35,
      roughness: 0.6,
      metalness: 0.5,
    });
    const garlandWire = new THREE.Mesh(garlandWireGeo, garlandWireMat);
    treeRoot.add(garlandWire);

    // Low-poly wrapped gifts around the base
    const giftSpecs = [
      { x: -1.65, z: 1.55, w: 0.72, h: 0.58, d: 0.72, rot: 0.38, box: 0xf04438, ribbon: 0xe5b85c },
      { x: 1.48, z: 1.62, w: 0.64, h: 0.76, d: 0.62, rot: -0.45, box: 0x1e6043, ribbon: 0xe9e6df },
      { x: 0.15, z: 2.15, w: 0.85, h: 0.44, d: 0.62, rot: 0.12, box: 0x2a2726, ribbon: 0xf04438 },
      { x: 2.05, z: -0.55, w: 0.68, h: 0.56, d: 0.68, rot: 0.62, box: 0xe5b85c, ribbon: 0x241f1e },
      { x: -2.02, z: -0.68, w: 0.66, h: 0.68, d: 0.6, rot: -0.32, box: 0xe9e6df, ribbon: 0xf04438 },
      { x: -0.35, z: -2.0, w: 0.78, h: 0.52, d: 0.68, rot: 0.25, box: 0xb91c1c, ribbon: 0xffd166 },
    ];
    giftSpecs.forEach((g) => {
      const box = createGiftBox(g.w, g.h, g.d, g.box, g.ribbon);
      box.position.set(g.x, 0.08, g.z);
      box.rotation.y = g.rot;
      treeRoot.add(box);
    });

    // Miniature flanking low-poly pine trees for rich silhouette
    const miniLeft = createMiniPine(0.95, 701);
    miniLeft.position.set(-3.15, 0.03, 0.65);
    treeRoot.add(miniLeft);

    const miniRight = createMiniPine(0.76, 809);
    miniRight.position.set(3.25, 0.03, 0.35);
    treeRoot.add(miniRight);

    const miniBack = createMiniPine(0.84, 919);
    miniBack.position.set(1.85, 0.03, -2.55);
    treeRoot.add(miniBack);

    // Subtle low-poly snow boulders on the island rim
    const stoneGeo = new THREE.DodecahedronGeometry(0.24, 0);
    const stones = [
      { x: 2.95, z: 1.75, s: [1.3, 0.65, 1.0], r: 0.4 },
      { x: -2.85, z: 2.1, s: [1.1, 0.55, 0.9], r: 1.1 },
      { x: -2.4, z: -2.2, s: [1.4, 0.7, 1.1], r: 2.0 },
    ];
    stones.forEach((st) => {
      const m = new THREE.Mesh(stoneGeo, snowMat);
      m.position.set(st.x, 0.09, st.z);
      m.scale.set(st.s[0], st.s[1], st.s[2]);
      m.rotation.y = st.r;
      treeRoot.add(m);
    });

    // Build interactive low-poly ornaments — one for every applicant name!
    const anchors: OrnamentAnchor[] = [];
    const clickableMeshes: THREE.Mesh[] = [];
    const count = entries.length;
    const capGeo = new THREE.CylinderGeometry(0.042, 0.055, 0.075, 6);
    const capMat = new THREE.MeshStandardMaterial({
      color: 0xe5b85c,
      roughness: 0.32,
      metalness: 0.78,
      flatShading: true,
    });
    const bandGeo = new THREE.TorusGeometry(0.185, 0.022, 4, 10);
    const bandMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0x7c5100,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.8,
      flatShading: true,
    });

    if (count > 0) {
      // Responsive bauble sizing so both 3 names and 120 names look balanced.
      const baubleRadius =
        count <= 12 ? 0.21 : count <= 30 ? 0.18 : count <= 70 ? 0.155 : 0.13;
      const baubleGeo = new THREE.IcosahedronGeometry(baubleRadius, 0);
      const goldenAngle = 2.399963229728653;

      entries.forEach((entry, idx) => {
        const tier = getTierConfig(entry.tier);
        const color = new THREE.Color(tier.accentHex);

        // Spread small counts nicely across the middle hero band; large counts use full height.
        const rawT = count === 1 ? 0.55 : idx / (count - 1);
        const shapedT = Math.pow(rawT, count > 18 ? 0.72 : 0.88);
        const minY = count <= 8 ? 2.05 : 1.25;
        const maxY = count <= 8 ? 4.8 : 5.25;
        const y = THREE.MathUtils.lerp(minY, maxY, shapedT);

        // Start first ornament facing directly toward the camera (+Z => Math.PI / 2).
        const angle = Math.PI / 2 + idx * goldenAngle;
        const r = getTreeSurfaceRadius(y) + baubleRadius * 0.65 + 0.04;

        const mat = new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.28,
          roughness: 0.28,
          metalness: 0.42,
          flatShading: true,
        });

        const mesh = new THREE.Mesh(baubleGeo, mat);
        mesh.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
        mesh.castShadow = true;
        mesh.userData = { entryId: entry.id };
        treeRoot.add(mesh);
        clickableMeshes.push(mesh);

        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.set(0, baubleRadius * 0.92, 0);
        cap.scale.setScalar(baubleRadius / 0.19);
        mesh.add(cap);

        let ringMesh: THREE.Mesh | undefined;
        if (entry.tier === "Lifetime Liability") {
          ringMesh = new THREE.Mesh(bandGeo, bandMat);
          ringMesh.scale.setScalar(baubleRadius / 0.18);
          ringMesh.rotation.x = Math.PI / 2;
          mesh.add(ringMesh);
        }

        const haloMat = new THREE.SpriteMaterial({
          map: ornamentHaloTex,
          color,
          transparent: true,
          opacity: 0.22,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const haloSprite = new THREE.Sprite(haloMat);
        haloSprite.scale.setScalar(baubleRadius * 4.2);
        mesh.add(haloSprite);

        const anchorR = r + baubleRadius * 1.1 + 0.18;
        anchors.push({
          entry,
          mesh,
          ringMesh,
          haloSprite,
          anchorWorld: new THREE.Vector3(
            Math.cos(angle) * anchorR,
            y + baubleRadius * 0.12,
            Math.sin(angle) * anchorR
          ),
          baseScale: 1,
          angle,
          y,
          radius: r,
          phase: idx * 0.77,
        });
      });
    } else {
      // Unlabelled decorative baubles when nobody has filed yet.
      const decoGeo = new THREE.IcosahedronGeometry(0.19, 0);
      const decoColors = [0xf04438, 0xe5b85c, 0x64c78b, 0xe9e6df];
      for (let i = 0; i < 16; i += 1) {
        const t = i / 15;
        const y = THREE.MathUtils.lerp(1.4, 5.1, Math.pow(t, 0.8));
        const angle = i * 2.399963229728653;
        const r = getTreeSurfaceRadius(y) + 0.14;
        const c = decoColors[i % decoColors.length];
        const m = new THREE.Mesh(
          decoGeo,
          new THREE.MeshStandardMaterial({
            color: c,
            emissive: c,
            emissiveIntensity: 0.24,
            roughness: 0.28,
            metalness: 0.48,
            flatShading: true,
          })
        );
        m.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.y = 0.18;
        m.add(cap);
        treeRoot.add(m);
      }
    }

    anchorsRef.current = anchors;

    // Soft drifting snow particles
    const snowCount = 210;
    const snowPositions = new Float32Array(snowCount * 3);
    const snowSpeeds = new Float32Array(snowCount);
    const snowDrifts = new Float32Array(snowCount);
    const snowRand = createSeededRandom(2026);
    for (let i = 0; i < snowCount; i += 1) {
      snowPositions[i * 3] = (snowRand() - 0.5) * 18;
      snowPositions[i * 3 + 1] = snowRand() * 11 - 0.8;
      snowPositions[i * 3 + 2] = (snowRand() - 0.5) * 18;
      snowSpeeds[i] = 0.35 + snowRand() * 0.65;
      snowDrifts[i] = snowRand() * Math.PI * 2;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
    const snowParticleMat = new THREE.PointsMaterial({
      map: whiteSnowTex,
      color: 0xf4f7ff,
      size: 0.19,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const snowPoints = new THREE.Points(snowGeo, snowParticleMat);
    scene.add(snowPoints);

    // Subtle distant winter night starfield behind diorama
    const starFieldCount = 90;
    const sfPos = new Float32Array(starFieldCount * 3);
    for (let i = 0; i < starFieldCount; i += 1) {
      const r = 18 + snowRand() * 14;
      const theta = snowRand() * Math.PI * 2;
      const phi = snowRand() * Math.PI * 0.48;
      sfPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      sfPos[i * 3 + 1] = r * Math.cos(phi) + 1.5;
      sfPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const sfGeo = new THREE.BufferGeometry();
    sfGeo.setAttribute("position", new THREE.BufferAttribute(sfPos, 3));
    const sfMat = new THREE.PointsMaterial({
      map: goldHaloTex,
      color: 0xffeccf,
      size: 0.24,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const starField = new THREE.Points(sfGeo, sfMat);
    scene.add(starField);

    // Raycasting for clicking & hovering ornaments directly in 3D
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const handlePointerMove = (ev: PointerEvent) => {
      if (clickableMeshes.length === 0) return;
      updatePointer(ev);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      const hitId = hits[0]?.object.userData?.entryId as string | undefined;

      if (hitId) {
        renderer.domElement.style.cursor = "pointer";
        setHoveredId((prev) => {
          if (prev !== hitId) {
            const found = entries.find((e) => e.id === hitId) ?? null;
            propsRef.current.onHoverEntry?.(found);
          }
          return hitId;
        });
      } else {
        renderer.domElement.style.cursor = "grab";
        setHoveredId((prev) => {
          if (prev !== null) {
            propsRef.current.onHoverEntry?.(null);
          }
          return null;
        });
      }
    };

    const handlePointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const handlePointerUp = (ev: PointerEvent) => {
      if (clickableMeshes.length === 0) return;
      const moveDist = Math.hypot(
        ev.clientX - pointerDownPos.x,
        ev.clientY - pointerDownPos.y
      );
      if (moveDist > 6) return; // Dragged to orbit, not a click.

      updatePointer(ev);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      const hitId = hits[0]?.object.userData?.entryId as string | undefined;

      if (hitId) {
        const found = entries.find((e) => e.id === hitId) ?? null;
        propsRef.current.onSelectEntry(found);
      }
    };

    renderer.domElement.style.cursor = "grab";
    renderer.domElement.addEventListener("pointermove", handlePointerMove);
    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    renderer.domElement.addEventListener("pointerup", handlePointerUp);

    // Responsive sizing
    let canvasW = width;
    let canvasH = height;
    const resizeObserver = new ResizeObserver((items) => {
      const box = items[0]?.contentRect;
      if (!box || box.width === 0 || box.height === 0) return;
      canvasW = box.width;
      canvasH = box.height;
      camera.aspect = canvasW / canvasH;
      camera.updateProjectionMatrix();
      renderer.setSize(canvasW, canvasH);
    });
    resizeObserver.observe(container);

    // Pre-allocated vectors for zero-GC animation frame loop
    const projVec = new THREE.Vector3();
    const camDirVec = new THREE.Vector3();
    const ornDirVec = new THREE.Vector3();
    const clock = new THREE.Clock();
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frameId = 0;

    const placedRects: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];

    const animate = () => {
      frameId = window.requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const {
        selectedId: curSelected,
        hoveredId: curHovered,
        autoRotate: curAutoRotate,
        showLabels: curShowLabels,
        showSnow: curShowSnow,
        denseLabelsMode: curDense,
      } = propsRef.current;

      // Smooth camera focus / reset transition
      const goal = cameraGoalRef.current;
      if (goal.active) {
        const lerpAlpha = 1 - Math.exp(-5.2 * delta);
        camera.position.lerp(goal.position, lerpAlpha);
        controls.target.lerp(goal.target, lerpAlpha);
        if (
          camera.position.distanceTo(goal.position) < 0.05 &&
          controls.target.distanceTo(goal.target) < 0.05
        ) {
          goal.active = false;
        }
      }

      controls.autoRotate =
        !reduceMotion && curAutoRotate && !goal.active && !curHovered;
      controls.update();

      // Gentle star spin & warm light breathing
      if (!reduceMotion) {
        starMesh.rotation.y = elapsed * 0.65;
        starGroup.position.y = 6.32 + Math.sin(elapsed * 1.8) * 0.055;
        const starPulse = 0.85 + Math.sin(elapsed * 2.4) * 0.14;
        starHalo.scale.set(2.55 * starPulse, 2.55 * starPulse, 1);
        starLight.intensity = 4.2 + Math.sin(elapsed * 2.4) * 0.75;
      }

      // Twinkle spiral fairy lights
      for (let i = 0; i < fairyLights.length; i += 1) {
        const light = fairyLights[i];
        light.mat.emissiveIntensity = reduceMotion
          ? light.baseIntensity
          : light.baseIntensity * (0.65 + 0.55 * Math.sin(elapsed * 3.1 + light.phase));
      }

      // Falling snow update
      snowPoints.visible = curShowSnow;
      if (curShowSnow && !reduceMotion) {
        const attr = snowGeo.getAttribute("position") as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        for (let i = 0; i < snowCount; i += 1) {
          const i3 = i * 3;
          arr[i3 + 1] -= snowSpeeds[i] * delta;
          arr[i3] += Math.sin(elapsed * 0.7 + snowDrifts[i]) * 0.008;
          if (arr[i3 + 1] < -0.9) {
            arr[i3 + 1] = 10.2;
            arr[i3] = ((i * 7919) % 180) / 10 - 9;
          }
        }
        attr.needsUpdate = true;
      }

      // Animate ornament glow & project crisp HTML name labels
      camDirVec.set(camera.position.x, 0, camera.position.z).normalize();
      const sortedForOverlap: Array<{
        anchor: OrnamentAnchor;
        sx: number;
        sy: number;
        facing: number;
        depth: number;
        isFocused: boolean;
      }> = [];

      for (let i = 0; i < anchors.length; i += 1) {
        const a = anchors[i];
        const isFocused = a.entry.id === curSelected || a.entry.id === curHovered;
        const targetScale = isFocused ? 1.48 : a.baseScale;
        a.mesh.scale.lerp(
          new THREE.Vector3(targetScale, targetScale, targetScale),
          0.16
        );
        const mat = a.mesh.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = isFocused
          ? 1.05
          : 0.28 + (reduceMotion ? 0 : Math.sin(elapsed * 1.9 + a.phase) * 0.12);
        (a.haloSprite.material as THREE.SpriteMaterial).opacity = isFocused ? 0.85 : 0.2;

        if (!curShowLabels) {
          const el = labelRefs.current.get(a.entry.id);
          if (el) {
            el.style.opacity = "0";
            el.style.pointerEvents = "none";
          }
          continue;
        }

        projVec.copy(a.anchorWorld).project(camera);
        if (projVec.z > 1 || projVec.z < -1) {
          const el = labelRefs.current.get(a.entry.id);
          if (el) {
            el.style.opacity = "0";
            el.style.pointerEvents = "none";
          }
          continue;
        }

        const sx = (projVec.x * 0.5 + 0.5) * canvasW;
        const sy = (-projVec.y * 0.5 + 0.5) * canvasH;

        ornDirVec.set(Math.cos(a.angle), 0, Math.sin(a.angle));
        const facing = ornDirVec.dot(camDirVec); // +1 front, -1 back

        sortedForOverlap.push({
          anchor: a,
          sx,
          sy,
          facing,
          depth: projVec.z,
          isFocused,
        });
      }

      if (curShowLabels) {
        // Place focused labels first, then front-most labels so collision avoidance keeps the best ones visible.
        sortedForOverlap.sort((u, v) => {
          if (u.isFocused !== v.isFocused) return u.isFocused ? -1 : 1;
          return v.facing - u.facing;
        });

        placedRects.length = 0;
        const useCollision = !curDense && anchors.length > 10;

        for (let i = 0; i < sortedForOverlap.length; i += 1) {
          const item = sortedForOverlap[i];
          const el = labelRefs.current.get(item.anchor.entry.id);
          if (!el) continue;

          const approxW = Math.min(138, 28 + item.anchor.entry.name.length * 6.4);
          const approxH = 24;
          const x1 = item.sx - approxW / 2;
          const y1 = item.sy - approxH / 2;
          const x2 = item.sx + approxW / 2;
          const y2 = item.sy + approxH / 2;

          let overlaps = false;
          if (useCollision && !item.isFocused) {
            for (let r = 0; r < placedRects.length; r += 1) {
              const b = placedRects[r];
              if (x1 < b.x2 && x2 > b.x1 && y1 < b.y2 && y2 > b.y1) {
                overlaps = true;
                break;
              }
            }
          }

          let opacity = 0;
          if (item.isFocused) {
            opacity = 1;
          } else if (curDense) {
            // Show all names clearly, fading only those on the far back side slightly.
            opacity = item.facing > -0.15 ? THREE.MathUtils.lerp(0.55, 1, (item.facing + 0.15) / 1.15) : 0.24;
          } else if (overlaps) {
            opacity = 0;
          } else if (item.facing < -0.12) {
            opacity = anchors.length <= 10 ? 0.3 : 0;
          } else {
            opacity = THREE.MathUtils.clamp(
              THREE.MathUtils.lerp(0.48, 1, (item.facing + 0.12) / 0.85),
              0.38,
              1
            );
          }

          const scale = item.isFocused
            ? 1.08
            : THREE.MathUtils.lerp(0.84, 1, THREE.MathUtils.clamp((item.facing + 1) / 2, 0, 1));

          el.style.transform = `translate3d(${item.sx.toFixed(1)}px, ${item.sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
          el.style.opacity = opacity.toFixed(2);
          el.style.zIndex = item.isFocused ? "40" : String(Math.round((item.facing + 1) * 15));
          el.style.pointerEvents = opacity > 0.2 ? "auto" : "none";

          if (opacity > 0.25 && (!overlaps || item.isFocused)) {
            placedRects.push({ x1, y1, x2, y2 });
          }
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener("start", cancelGoal);
      controls.dispose();
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.domElement.removeEventListener("pointerup", handlePointerUp);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        } else if (obj instanceof THREE.Sprite) {
          obj.material.dispose();
        }
      });

      goldHaloTex.dispose();
      whiteSnowTex.dispose();
      ornamentHaloTex.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [entries]);

  if (webglError) {
    return (
      <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-xl border border-[#393834] bg-[#141113] p-8 text-center">
        <p className="font-mono text-xs tracking-[0.14em] text-[#F04438] uppercase">
          3D VIEWPORT UNAVAILABLE
        </p>
        <p className="mt-2 max-w-md text-sm text-[#A6A39D]">
          Your browser could not initialize WebGL for the 3D tree, but every
          name on the Roll Call below is still live and searchable.
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl bg-[radial-gradient(ellipse_at_50%_42%,rgba(44,28,32,0.58)_0%,rgba(19,17,19,0.92)_58%,rgba(11,10,12,1)_100%)]">
      {/* WebGL Canvas mount */}
      <div
        ref={containerRef}
        className="h-full w-full touch-none select-none"
        aria-label="Interactive 3D low-poly Christmas tree showing applicant names"
      />

      {/* Projected crisp HTML name tags (strictly names only, never messages) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {entries.map((entry) => {
          const tier = getTierConfig(entry.tier);
          const isSelected = selectedId === entry.id;
          const isHovered = hoveredId === entry.id;

          return (
            <button
              key={entry.id}
              type="button"
              ref={(el) => {
                if (el) labelRefs.current.set(entry.id, el);
                else labelRefs.current.delete(entry.id);
              }}
              onClick={() => onSelectEntry(isSelected ? null : entry)}
              onMouseEnter={() => {
                setHoveredId(entry.id);
                onHoverEntry?.(entry);
              }}
              onMouseLeave={() => {
                setHoveredId((prev) => (prev === entry.id ? null : prev));
                onHoverEntry?.(null);
              }}
              style={{
                opacity: 0,
                willChange: "transform, opacity",
                borderColor:
                  isSelected || isHovered
                    ? tier.accentHex
                    : "rgba(57, 56, 52, 0.85)",
                boxShadow:
                  isSelected || isHovered
                    ? `0 0 18px ${tier.accentHex}55`
                    : "0 2px 10px rgba(0, 0, 0, 0.45)",
              }}
              className="absolute left-0 top-0 inline-flex max-w-[165px] cursor-pointer items-center gap-1.5 rounded-full border bg-[#141214]/90 px-2.5 py-1 font-mono text-[10px] font-medium tracking-[0.06em] text-[#E9E6DF] backdrop-blur-sm transition-[border-color,box-shadow,background-color] duration-150 hover:bg-[#1e191b] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#F04438]"
              title={`${entry.name} — ${entry.tier}`}
            >
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{
                  backgroundColor: tier.accentHex,
                  boxShadow: `0 0 6px ${tier.accentHex}`,
                }}
                aria-hidden="true"
              />
              <span className="truncate">{entry.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}