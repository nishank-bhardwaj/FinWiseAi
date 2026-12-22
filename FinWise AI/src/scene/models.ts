import * as THREE from 'three';
import type { SceneMaterialLibrary } from './materials';

export interface MonthColumnRig {
  group: THREE.Group;
  socket: THREE.Mesh;
  baselineSleeve: THREE.Mesh;
  simBar: THREE.Mesh;
  simMat: THREE.MeshStandardMaterial;
  capRing: THREE.Mesh;
  hitProxy: THREE.Mesh;
  currentHeight: number;
  targetHeight: number;
  baselineHeight: number;
}

export interface HealthGyroRig {
  group: THREE.Group;
  coreLiquid: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  outerRing: THREE.Mesh;
  midRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  hitProxy: THREE.Mesh;
  currentFill: number;
  targetFill: number;
}

export interface PurchaseSatelliteRig {
  group: THREE.Group;
  floatingAssembly: THREE.Group;
  haloRing: THREE.Mesh;
  haloMat: THREE.MeshStandardMaterial;
  screenGlowMat: THREE.MeshStandardMaterial;
  hitProxy: THREE.Mesh;
}

export interface SubscriptionStackRig {
  group: THREE.Group;
  discs: THREE.Mesh[];
  discMats: THREE.MeshStandardMaterial[];
  hitProxy: THREE.Mesh;
}

export interface GoalBeaconRig {
  group: THREE.Group;
  crystalBar: THREE.Mesh;
  crystalMat: THREE.MeshStandardMaterial;
  hitProxy: THREE.Mesh;
  currentRatio: number;
  targetRatio: number;
}

function createRoundedBevelHexShape(radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const sides = 6;
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

export function createObservatoryStage(mats: SceneMaterialLibrary): THREE.Group {
  const stage = new THREE.Group();

  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), mats.contactShadow);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -0.34;
  stage.add(shadowPlane);

  const lowerBase = new THREE.Mesh(new THREE.CylinderGeometry(7.3, 7.6, 0.24, 64), mats.obsidianMatte);
  lowerBase.position.y = -0.22;
  lowerBase.receiveShadow = true;
  stage.add(lowerBase);

  const midPlinth = new THREE.Mesh(new THREE.CylinderGeometry(6.9, 7.05, 0.14, 64), mats.slateStructural);
  midPlinth.position.y = -0.07;
  midPlinth.receiveShadow = true;
  stage.add(midPlinth);

  const rimTorus = new THREE.Mesh(new THREE.TorusGeometry(6.92, 0.055, 16, 96), mats.brushedTitanium);
  rimTorus.rotation.x = Math.PI / 2;
  rimTorus.position.y = 0.01;
  stage.add(rimTorus);

  const dialPlane = new THREE.Mesh(new THREE.CircleGeometry(6.85, 72), mats.dialDeck);
  dialPlane.rotation.x = -Math.PI / 2;
  dialPlane.position.y = 0.02;
  dialPlane.receiveShadow = true;
  stage.add(dialPlane);

  return stage;
}

export function createHealthGyroscope(mats: SceneMaterialLibrary): HealthGyroRig {
  const group = new THREE.Group();
  group.position.set(-3.3, 0.02, -0.5);

  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.58, 0.14, 48), mats.obsidianMatte);
  base1.position.y = 0.07;
  base1.castShadow = true;
  base1.receiveShadow = true;
  group.add(base1);

  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.28, 0.14, 48), mats.slateStructural);
  base2.position.y = 0.21;
  base2.castShadow = true;
  group.add(base2);

  const trimRing = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.035, 16, 64), mats.brushedGold);
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = 0.28;
  group.add(trimRing);

  const coreMat = mats.emeraldEnergy.clone();
  const coreLiquid = new THREE.Mesh(new THREE.SphereGeometry(0.54, 32, 32), coreMat);
  coreLiquid.position.y = 1.55;
  coreLiquid.castShadow = true;
  group.add(coreLiquid);

  const glassSphere = new THREE.Mesh(new THREE.SphereGeometry(0.66, 32, 32), mats.opticalGlass);
  glassSphere.position.y = 1.55;
  glassSphere.renderOrder = 3;
  group.add(glassSphere);

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.042, 16, 72), mats.brushedTitanium);
  outerRing.position.y = 1.55;
  outerRing.castShadow = true;
  group.add(outerRing);

  const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.034, 16, 64), mats.brushedGold);
  midRing.position.y = 1.55;
  midRing.castShadow = true;
  group.add(midRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.024, 14, 56), mats.cyanAccent);
  innerRing.position.y = 1.55;
  group.add(innerRing);

  for (const side of [-1, 1]) {
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.35, 12), mats.slateStructural);
    pylon.position.set(side * 1.24, 0.92, 0);
    pylon.rotation.z = side * 0.08;
    pylon.castShadow = true;
    group.add(pylon);
  }

  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.45, 2.8, 16),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = 1.4;
  hitProxy.layers.set(1);
  hitProxy.userData = { targetKind: 'core' };
  group.add(hitProxy);

  return {
    group,
    coreLiquid,
    coreMat,
    outerRing,
    midRing,
    innerRing,
    hitProxy,
    currentFill: 0.8,
    targetFill: 0.8,
  };
}

export function createMonthColumn(
  index: number,
  totalCount: number,
  mats: SceneMaterialLibrary
): MonthColumnRig {
  const group = new THREE.Group();

  const startAngle = -Math.PI * 0.42;
  const endAngle = Math.PI * 0.56;
  const t = index / Math.max(1, totalCount - 1);
  const angle = THREE.MathUtils.lerp(startAngle, endAngle, t);
  const radius = 4.35;
  const x = Math.cos(angle) * radius + 0.55;
  const z = Math.sin(angle) * radius * 0.92;
  group.position.set(x, 0.02, z);
  group.rotation.y = -angle;

  const hexShape = createRoundedBevelHexShape(0.32);
  const socketGeo = new THREE.ExtrudeGeometry(hexShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  socketGeo.rotateX(-Math.PI / 2);
  const socket = new THREE.Mesh(socketGeo, mats.brushedTitanium);
  socket.position.y = 0;
  socket.castShadow = true;
  socket.receiveShadow = true;
  group.add(socket);

  const sleeveGeo = new THREE.CylinderGeometry(0.24, 0.24, 1, 18);
  sleeveGeo.translate(0, 0.5, 0);
  const baselineSleeve = new THREE.Mesh(sleeveGeo, mats.baselineGhost);
  baselineSleeve.position.y = 0.12;
  baselineSleeve.renderOrder = 2;
  group.add(baselineSleeve);

  const simGeo = new THREE.CylinderGeometry(0.155, 0.175, 1, 20);
  simGeo.translate(0, 0.5, 0);
  const simMat = mats.emeraldEnergy.clone();
  const simBar = new THREE.Mesh(simGeo, simMat);
  simBar.position.y = 0.12;
  simBar.castShadow = true;
  simBar.receiveShadow = true;
  group.add(simBar);

  const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 12, 28), mats.brushedTitanium);
  capRing.rotation.x = Math.PI / 2;
  capRing.position.y = 1.15;
  group.add(capRing);

  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 3.6, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = 1.8;
  hitProxy.layers.set(1);
  hitProxy.userData = { targetKind: 'month', monthIndex: index };
  group.add(hitProxy);

  return {
    group,
    socket,
    baselineSleeve,
    simBar,
    simMat,
    capRing,
    hitProxy,
    currentHeight: 1.0,
    targetHeight: 1.0,
    baselineHeight: 1.2,
  };
}

export function createPurchaseSatellite(mats: SceneMaterialLibrary): PurchaseSatelliteRig {
  const group = new THREE.Group();
  group.position.set(-1.3, 0.02, 2.35);

  const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.96, 0.12, 36), mats.obsidianMatte);
  pedBase.position.y = 0.06;
  pedBase.receiveShadow = true;
  group.add(pedBase);

  const emitterCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.76, 0.08, 36), mats.brushedTitanium);
  emitterCollar.position.y = 0.16;
  group.add(emitterCollar);

  const floatingAssembly = new THREE.Group();
  floatingAssembly.position.y = 0.62;
  group.add(floatingAssembly);

  const haloMat = mats.amberEnergy.clone();
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.022, 14, 48), haloMat);
  haloRing.rotation.x = Math.PI / 2;
  haloRing.position.y = -0.18;
  floatingAssembly.add(haloRing);

  const deckShape = new THREE.Shape();
  const w = 0.44;
  const d = 0.3;
  deckShape.moveTo(-w, -d);
  deckShape.lineTo(w, -d);
  deckShape.lineTo(w, d);
  deckShape.lineTo(-w, d);
  deckShape.closePath();

  const deckGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  deckGeo.rotateX(-Math.PI / 2);
  const chassisDeck = new THREE.Mesh(deckGeo, mats.brushedTitanium);
  chassisDeck.castShadow = true;
  floatingAssembly.add(chassisDeck);

  const keyBed = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.012, 0.38), mats.obsidianMatte);
  keyBed.position.set(0, 0.046, 0.02);
  floatingAssembly.add(keyBed);

  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.72, 16), mats.slateStructural);
  hinge.rotation.z = Math.PI / 2;
  hinge.position.set(0, 0.04, -0.28);
  floatingAssembly.add(hinge);

  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 0.04, -0.28);
  lidGroup.rotation.x = -0.32;
  floatingAssembly.add(lidGroup);

  const lidBack = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.56, 0.025), mats.slateStructural);
  lidBack.position.set(0, 0.28, 0);
  lidBack.castShadow = true;
  lidGroup.add(lidBack);

  const screenGlowMat = mats.cyanAccent.clone();
  const displayPanel = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.48), screenGlowMat);
  displayPanel.position.set(0, 0.28, 0.015);
  lidGroup.add(displayPanel);

  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 1.6, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = 0.8;
  hitProxy.layers.set(1);
  hitProxy.userData = { targetKind: 'purchase' };
  group.add(hitProxy);

  return {
    group,
    floatingAssembly,
    haloRing,
    haloMat,
    screenGlowMat,
    hitProxy,
  };
}

export function createSubscriptionStack(mats: SceneMaterialLibrary): SubscriptionStackRig {
  const group = new THREE.Group();
  group.position.set(-4.15, 0.02, 2.05);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.78, 0.1, 32), mats.obsidianMatte);
  base.position.y = 0.05;
  base.receiveShadow = true;
  group.add(base);

  const discs: THREE.Mesh[] = [];
  const discMats: THREE.MeshStandardMaterial[] = [];

  for (let i = 0; i < 6; i++) {
    const discMat = i % 2 === 0 ? mats.slateStructural.clone() : mats.cyanAccent.clone();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.5 - i * 0.03, 0.52 - i * 0.03, 0.11, 32), discMat);
    disc.position.y = 0.18 + i * 0.14;
    disc.castShadow = true;
    group.add(disc);
    discs.push(disc);
    discMats.push(discMat);
  }

  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.75, 1.5, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = 0.75;
  hitProxy.layers.set(1);
  hitProxy.userData = { targetKind: 'subscriptions' };
  group.add(hitProxy);

  return { group, discs, discMats, hitProxy };
}

export function createGoalBeacon(mats: SceneMaterialLibrary): GoalBeaconRig {
  const group = new THREE.Group();
  group.position.set(-4.35, 0.02, -2.75);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.76, 0.12, 32), mats.obsidianMatte);
  plinth.position.y = 0.06;
  plinth.receiveShadow = true;
  group.add(plinth);

  const sleeveGeo = new THREE.CylinderGeometry(0.32, 0.36, 1.8, 24);
  sleeveGeo.translate(0, 0.9, 0);
  const sleeve = new THREE.Mesh(sleeveGeo, mats.opticalGlass);
  sleeve.position.y = 0.12;
  sleeve.renderOrder = 3;
  group.add(sleeve);

  const crystalGeo = new THREE.CylinderGeometry(0.22, 0.25, 1.0, 20);
  crystalGeo.translate(0, 0.5, 0);
  const crystalMat = mats.emeraldEnergy.clone();
  const crystalBar = new THREE.Mesh(crystalGeo, crystalMat);
  crystalBar.position.y = 0.12;
  crystalBar.castShadow = true;
  group.add(crystalBar);

  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.026, 14, 36), mats.brushedGold);
  crown.rotation.x = Math.PI / 2;
  crown.position.y = 1.92;
  group.add(crown);

  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.75, 2.2, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = 1.1;
  hitProxy.layers.set(1);
  hitProxy.userData = { targetKind: 'goal' };
  group.add(hitProxy);

  return {
    group,
    crystalBar,
    crystalMat,
    hitProxy,
    currentRatio: 0.7,
    targetRatio: 0.7,
  };
}
