import * as THREE from 'three';

export interface SceneMaterialLibrary {
  obsidianMatte: THREE.MeshStandardMaterial;
  slateStructural: THREE.MeshStandardMaterial;
  brushedTitanium: THREE.MeshPhysicalMaterial;
  brushedGold: THREE.MeshPhysicalMaterial;
  opticalGlass: THREE.MeshPhysicalMaterial;
  baselineGhost: THREE.MeshStandardMaterial;
  emeraldEnergy: THREE.MeshStandardMaterial;
  amberEnergy: THREE.MeshStandardMaterial;
  crimsonEnergy: THREE.MeshStandardMaterial;
  cyanAccent: THREE.MeshStandardMaterial;
  dialDeck: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  plinthTex: THREE.CanvasTexture;
  shadowTex: THREE.CanvasTexture;
  dispose: () => void;
}

export function createPlinthGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.5);
  grad.addColorStop(0, '#131d33');
  grad.addColorStop(0.65, '#0d1424');
  grad.addColorStop(1, '#080d18');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const radii = [120, 210, 300, 390, 465];
  radii.forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = idx === 4 ? 'rgba(56, 189, 248, 0.24)' : 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = idx === 4 ? 2 : 1.25;
    if (idx === 1 || idx === 3) ctx.setLineDash([6, 8]);
    else ctx.setLineDash([]);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  for (let i = 0; i < 72; i++) {
    const angle = (i / 72) * Math.PI * 2;
    const isMajor = i % 6 === 0;
    const inner = isMajor ? 438 : 450;
    const outer = 465;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
    ctx.strokeStyle = isMajor ? 'rgba(56, 189, 248, 0.35)' : 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = isMajor ? 2 : 1;
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 460, cy);
  ctx.lineTo(cx + 460, cy);
  ctx.moveTo(cx, cy - 460);
  ctx.lineTo(cx, cy + 460);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

export function createRadialShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.32)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createSceneMaterials(
  isSoftwareGl: boolean,
  maxAnisotropy: number
): SceneMaterialLibrary {
  const plinthTex = createPlinthGridTexture(maxAnisotropy);
  const shadowTex = createRadialShadowTexture();

  const obsidianMatte = new THREE.MeshStandardMaterial({
    color: 0x0e1525,
    roughness: 0.72,
    metalness: 0.18,
  });

  const slateStructural = new THREE.MeshStandardMaterial({
    color: 0x1b263b,
    roughness: 0.48,
    metalness: 0.42,
  });

  const brushedTitanium = new THREE.MeshPhysicalMaterial({
    color: 0x94a3b8,
    roughness: 0.22,
    metalness: 0.92,
    anisotropy: 0.75,
    anisotropyRotation: Math.PI / 4,
    clearcoat: 0.25,
    clearcoatRoughness: 0.3,
  });

  const brushedGold = new THREE.MeshPhysicalMaterial({
    color: 0xd9a441,
    roughness: 0.2,
    metalness: 0.94,
    anisotropy: 0.8,
    clearcoat: 0.3,
  });

  const opticalGlass = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    roughness: 0.08,
    metalness: 0.0,
    transmission: isSoftwareGl ? 0 : 0.88,
    transparent: true,
    opacity: isSoftwareGl ? 0.28 : 1.0,
    ior: 1.52,
    thickness: 0.8,
    clearcoat: 1.0,
    depthWrite: false,
  });

  const baselineGhost = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.3,
    metalness: 0.15,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  });

  const emeraldEnergy = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.35,
  });

  const amberEnergy = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.48,
    roughness: 0.25,
    metalness: 0.35,
  });

  const crimsonEnergy = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.35,
  });

  const cyanAccent = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.5,
    roughness: 0.22,
    metalness: 0.5,
  });

  const dialDeck = new THREE.MeshStandardMaterial({
    map: plinthTex,
    roughness: 0.65,
    metalness: 0.25,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });

  const allMaterials: THREE.Material[] = [
    obsidianMatte,
    slateStructural,
    brushedTitanium,
    brushedGold,
    opticalGlass,
    baselineGhost,
    emeraldEnergy,
    amberEnergy,
    crimsonEnergy,
    cyanAccent,
    dialDeck,
    contactShadow,
  ];

  return {
    obsidianMatte,
    slateStructural,
    brushedTitanium,
    brushedGold,
    opticalGlass,
    baselineGhost,
    emeraldEnergy,
    amberEnergy,
    crimsonEnergy,
    cyanAccent,
    dialDeck,
    contactShadow,
    plinthTex,
    shadowTex,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
      plinthTex.dispose();
      shadowTex.dispose();
    },
  };
}
