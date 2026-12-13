import * as THREE from 'three';
import { TextureFactory } from './TextureFactory.js';

export function createMaterialLibrary() {
  const featherBump = TextureFactory.createFeatherBumpTexture();
  const featherRough = TextureFactory.createFeatherRoughnessTexture();
  const knitBump = TextureFactory.createKnitBumpTexture();
  const feltBump = TextureFactory.createFeltBumpTexture();

  return {
    // 頭部融合貼圖：開啟物理絨毛邊緣柔光（sheen）+ 方向性羽絨凹凸與粗糙度
    headFace: new THREE.MeshPhysicalMaterial({
      map: TextureFactory.createHeadFaceTexture(),
      bumpMap: featherBump,
      bumpScale: 0.008,
      roughnessMap: featherRough,
      roughness: 0.85,
      metalness: 0.0,
      sheen: 0.78,
      sheenRoughness: 0.62,
      sheenColor: new THREE.Color(0xffb4a2)
    }),
    redPlumage: new THREE.MeshPhysicalMaterial({
      map: TextureFactory.createFeatherTexture('#e84545', '#b91c1c'),
      bumpMap: featherBump,
      bumpScale: 0.009,
      roughnessMap: featherRough,
      roughness: 0.82,
      sheen: 0.75,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color(0xff9e9e)
    }),
    yellowFeather: new THREE.MeshPhysicalMaterial({
      map: TextureFactory.createFeatherTexture('#facc15', '#ca8a04'),
      bumpMap: featherBump,
      bumpScale: 0.007,
      roughness: 0.76,
      sheen: 0.65,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0xfef08a)
    }),
    blueFeather: new THREE.MeshPhysicalMaterial({
      map: TextureFactory.createFeatherTexture('#3b82f6', '#1d4ed8'),
      bumpMap: featherBump,
      bumpScale: 0.007,
      roughness: 0.76,
      sheen: 0.68,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0x93c5fd)
    }),
    // 學院風針織背心：V 字針織凹凸 + 絨毛柔光
    sweaterVest: new THREE.MeshPhysicalMaterial({
      map: TextureFactory.createSweaterVestTexture(),
      bumpMap: knitBump,
      bumpScale: 0.022,
      roughness: 0.92,
      sheen: 0.82,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color(0x93c5fd)
    }),
    vestTrimGold: new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24,
      bumpMap: knitBump,
      bumpScale: 0.015,
      roughness: 0.82,
      sheen: 0.6,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color(0xfef3c7)
    }),
    woodButton: new THREE.MeshPhysicalMaterial({
      color: 0x92542b,
      roughness: 0.42,
      clearcoat: 0.35
    }),
    whiteShirt: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      bumpMap: feltBump,
      bumpScale: 0.006,
      roughness: 0.82,
      sheen: 0.45,
      sheenRoughness: 0.7,
      sheenColor: new THREE.Color(0xfffbeb)
    }),
    creamFace: new THREE.MeshPhysicalMaterial({
      color: 0xfff9ee,
      bumpMap: featherBump,
      bumpScale: 0.006,
      roughness: 0.84,
      sheen: 0.72,
      sheenRoughness: 0.62,
      sheenColor: new THREE.Color(0xfff5e1)
    }),
    eyebrow: new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      roughness: 0.65
    }),
    beak: new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      roughness: 0.24,
      metalness: 0.02,
      clearcoat: 0.68,
      clearcoatRoughness: 0.2
    }),
    mouthInner: new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      roughness: 0.9
    }),
    legYellow: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.52
    }),
    shoeLeather: new THREE.MeshPhysicalMaterial({
      color: 0x6b3e26,
      roughness: 0.32,
      clearcoat: 0.42
    }),
    shoeSole: new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.8
    }),
    capFabric: new THREE.MeshPhysicalMaterial({
      color: 0x22304a,
      bumpMap: feltBump,
      bumpScale: 0.015,
      roughness: 0.88,
      sheen: 0.7,
      sheenRoughness: 0.7,
      sheenColor: new THREE.Color(0x64748b)
    }),
    bowtieRed: new THREE.MeshPhysicalMaterial({
      color: 0xdc2626,
      bumpMap: feltBump,
      bumpScale: 0.012,
      roughness: 0.78,
      sheen: 0.65,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0xfca5a5)
    }),
    gold: new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.28,
      metalness: 0.48
    }),
    tortoiseFrame: new THREE.MeshPhysicalMaterial({
      map: TextureFactory.createTortoiseTexture(),
      roughness: 0.16,
      clearcoat: 0.92,
      clearcoatRoughness: 0.1
    }),
    glassLens: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.22,
      roughness: 0.04,
      clearcoat: 1.0,
      side: THREE.DoubleSide
    }),
    sclera: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.1,
      clearcoat: 0.85
    }),
    iris: new THREE.MeshPhysicalMaterial({
      color: 0x5c3317,
      roughness: 0.08,
      clearcoat: 1.0
    }),
    pupil: new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.05,
      clearcoat: 1.0
    }),
    eyeHighlight: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    badgeFace: new THREE.MeshStandardMaterial({
      map: TextureFactory.createBadgeTexture(),
      roughness: 0.35,
      metalness: 0.15
    }),
    pointerWood: new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.45
    }),
    contactShadow: new THREE.MeshBasicMaterial({
      map: TextureFactory.createContactShadowTexture(),
      transparent: true,
      depthWrite: false
    }),
    grass: new THREE.MeshStandardMaterial({
      map: TextureFactory.createGrassTexture(),
      roughness: 0.88
    }),
    soil: new THREE.MeshStandardMaterial({
      map: TextureFactory.createSoilTexture(),
      roughness: 0.92
    }),
    rug: new THREE.MeshPhysicalMaterial({
      color: 0xfef3c7,
      bumpMap: feltBump,
      bumpScale: 0.015,
      roughness: 0.92,
      sheen: 0.5,
      sheenRoughness: 0.8,
      sheenColor: new THREE.Color(0xffffff)
    }),
    rugTrim: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.85
    }),
    woodFrame: new THREE.MeshStandardMaterial({
      color: 0xb4723c,
      roughness: 0.72
    }),
    chalkboard: new THREE.MeshStandardMaterial({
      map: TextureFactory.createChalkboardTexture(),
      roughness: 0.88
    }),
    bushGreen: new THREE.MeshPhysicalMaterial({
      color: 0x3eb449,
      roughness: 0.84,
      sheen: 0.4,
      sheenRoughness: 0.75,
      sheenColor: new THREE.Color(0xbef264)
    }),
    bushLight: new THREE.MeshPhysicalMaterial({
      color: 0x65d259,
      roughness: 0.84,
      sheen: 0.45,
      sheenRoughness: 0.75,
      sheenColor: new THREE.Color(0xd9f99d)
    }),
    flowerYellow: new THREE.MeshStandardMaterial({
      color: 0xfde047,
      roughness: 0.52
    }),
    flowerWhite: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.52
    }),
    cloud: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.92,
      sheen: 0.65,
      sheenRoughness: 0.8,
      sheenColor: new THREE.Color(0xfffbeb)
    })
  };
}
