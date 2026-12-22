import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/soundEngine';
import { formatCurrency } from '../engine/financeMath';
import type {
  CameraPreset,
  CurrencyCode,
  ExpenseItem,
  Hovered3DTarget,
  ScenarioInput,
  SimulationResult,
  UserProfile,
} from '../types/finance';
import { createSceneMaterials } from './materials';
import {
  createGoalBeacon,
  createHealthGyroscope,
  createMonthColumn,
  createObservatoryStage,
  createPurchaseSatellite,
  createSubscriptionStack,
  type MonthColumnRig,
} from './models';

interface FinWiseSceneProps {
  simulation: SimulationResult;
  profile: UserProfile;
  expenses: ExpenseItem[];
  scenario: ScenarioInput;
  cameraPreset: CameraPreset;
  selectedMonthIndex: number | null;
  onHoverTarget: (target: Hovered3DTarget | null) => void;
  onSelectTarget: (target: Hovered3DTarget) => void;
}

interface CameraTargetState {
  pos: THREE.Vector3;
  look: THREE.Vector3;
  active: boolean;
}

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; look: [number, number, number] }> = {
  overview: { pos: [0.4, 6.4, 10.6], look: [-0.2, 1.25, 0.2] },
  horizon: { pos: [7.8, 3.3, 6.8], look: [1.2, 1.35, 0.4] },
  core: { pos: [-1.1, 2.7, 3.2], look: [-3.3, 1.45, -0.5] },
  tactical: { pos: [0.0, 12.2, 3.8], look: [0.0, 0.4, 0.2] },
};

const _mouse = new THREE.Vector2();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _colorEmerald = new THREE.Color(0x10b981);
const _colorEmeraldEmissive = new THREE.Color(0x059669);
const _colorAmber = new THREE.Color(0xf59e0b);
const _colorAmberEmissive = new THREE.Color(0xd97706);
const _colorCrimson = new THREE.Color(0xef4444);
const _colorCrimsonEmissive = new THREE.Color(0xdc2626);
const _colorSelected = new THREE.Color(0x38bdf8);

export function FinWiseScene({
  simulation,
  profile,
  expenses,
  scenario,
  cameraPreset,
  selectedMonthIndex,
  onHoverTarget,
  onSelectTarget,
}: FinWiseSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const dataRef = useRef({
    simulation,
    profile,
    expenses,
    scenario,
    selectedMonthIndex,
    onHoverTarget,
    onSelectTarget,
  });
  dataRef.current = {
    simulation,
    profile,
    expenses,
    scenario,
    selectedMonthIndex,
    onHoverTarget,
    onSelectTarget,
  };

  const sceneSyncRef = useRef<(() => void) | null>(null);
  const cameraTransitionRef = useRef<CameraTargetState>({
    pos: new THREE.Vector3(...CAMERA_PRESETS.overview.pos),
    look: new THREE.Vector3(...CAMERA_PRESETS.overview.look),
    active: false,
  });

  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraPreset];
    cameraTransitionRef.current.pos.set(...preset.pos);
    cameraTransitionRef.current.look.set(...preset.look);
    cameraTransitionRef.current.active = true;
  }, [cameraPreset]);

  useEffect(() => {
    sceneSyncRef.current?.();
  }, [simulation, expenses, scenario, selectedMonthIndex]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090e1a);
    scene.fog = new THREE.FogExp2(0x090e1a, 0.022);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(...CAMERA_PRESETS.overview.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0b1120, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.1);
    keyLight.position.set(7.5, 11.5, 6.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 32;
    const d = 9;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.35);
    rimLight.position.set(-8, 6, -7);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(...CAMERA_PRESETS.overview.look);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.2;
    controls.maxDistance = 20;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minPolarAngle = Math.PI * 0.12;
    controls.addEventListener('start', () => {
      cameraTransitionRef.current.active = false;
    });

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const mats = createSceneMaterials(isSoftwareGl, maxAnisotropy);

    const stage = createObservatoryStage(mats);
    scene.add(stage);

    const healthGyro = createHealthGyroscope(mats);
    scene.add(healthGyro.group);

    const purchaseSat = createPurchaseSatellite(mats);
    scene.add(purchaseSat.group);

    const subStack = createSubscriptionStack(mats);
    scene.add(subStack.group);

    const goalBeacon = createGoalBeacon(mats);
    scene.add(goalBeacon.group);

    const monthColumns: MonthColumnRig[] = [];
    for (let i = 0; i < 12; i++) {
      const col = createMonthColumn(i, 12, mats);
      scene.add(col.group);
      monthColumns.push(col);
    }

    const thresholdRingGeo = new THREE.TorusGeometry(4.35, 0.014, 10, 64, Math.PI * 0.98);
    const thresholdRingMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.45,
    });
    const thresholdRing = new THREE.Mesh(thresholdRingGeo, thresholdRingMat);
    thresholdRing.rotation.x = Math.PI / 2;
    thresholdRing.rotation.z = -Math.PI * 0.42;
    thresholdRing.position.set(0.55, 0.85, 0);
    scene.add(thresholdRing);

    let baselineRibbon: THREE.Mesh | null = null;
    let simRibbon: THREE.Mesh | null = null;
    const baselineRibbonMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.35,
      metalness: 0.7,
      transparent: true,
      opacity: 0.5,
    });
    const simRibbonMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.5,
      roughness: 0.25,
      metalness: 0.4,
    });

    const particleCount = 60;
    const particleGeo = new THREE.OctahedronGeometry(0.028, 0);
    const particleMat = new THREE.MeshBasicMaterial({
      color: 0x64748b,
      transparent: true,
      opacity: 0.35,
    });
    const particles = new THREE.InstancedMesh(particleGeo, particleMat, particleCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2 * 3;
      const rad = 7.5 + (i % 5) * 1.1;
      dummy.position.set(Math.cos(angle) * rad, 0.6 + (i % 7) * 0.65, Math.sin(angle) * rad);
      const s = 0.6 + (i % 4) * 0.25;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      particles.setMatrixAt(i, dummy.matrix);
    }
    particles.computeBoundingSphere();
    scene.add(particles);

    let thresholdTargetY = 0.9;
    const syncSceneData = () => {
      const { simulation: sim, expenses: expList, selectedMonthIndex: selIdx } = dataRef.current;
      const projections = sim.projections;

      const maxVal = Math.max(
        1,
        ...projections.map((p) => Math.max(p.baselineBalance, p.simulatedBalance, p.emergencyThreshold))
      );
      const scaleHeight = (val: number) => THREE.MathUtils.clamp((val / maxVal) * 3.1, 0.08, 3.25);

      const basePoints: THREE.Vector3[] = [];
      const simPoints: THREE.Vector3[] = [];

      projections.forEach((proj, idx) => {
        const col = monthColumns[idx];
        if (!col) return;

        const baseH = scaleHeight(proj.baselineBalance);
        const simH = scaleHeight(proj.simulatedBalance);

        col.baselineHeight = baseH;
        col.targetHeight = simH;
        col.baselineSleeve.scale.y = baseH;

        const isSelected = selIdx === idx;
        if (proj.status === 'deficit') {
          col.simMat.color.copy(_colorCrimson);
          col.simMat.emissive.copy(_colorCrimsonEmissive);
        } else if (proj.status === 'caution') {
          col.simMat.color.copy(_colorAmber);
          col.simMat.emissive.copy(_colorAmberEmissive);
        } else {
          col.simMat.color.copy(_colorEmerald);
          col.simMat.emissive.copy(_colorEmeraldEmissive);
        }

        if (isSelected) {
          col.simMat.emissive.copy(_colorSelected);
          col.simMat.emissiveIntensity = 0.85;
        } else {
          col.simMat.emissiveIntensity = 0.45;
        }

        basePoints.push(new THREE.Vector3(col.group.position.x, 0.22 + baseH, col.group.position.z));
        simPoints.push(new THREE.Vector3(col.group.position.x, 0.22 + simH, col.group.position.z));
      });

      thresholdTargetY = 0.14 + scaleHeight(sim.metrics.emergencyThresholdAmount);

      if (baselineRibbon) {
        scene.remove(baselineRibbon);
        baselineRibbon.geometry.dispose();
      }
      if (simRibbon) {
        scene.remove(simRibbon);
        simRibbon.geometry.dispose();
      }

      if (basePoints.length >= 2) {
        const baseCurve = new THREE.CatmullRomCurve3(basePoints);
        const baseTubeGeo = new THREE.TubeGeometry(baseCurve, 48, 0.022, 8, false);
        baselineRibbon = new THREE.Mesh(baseTubeGeo, baselineRibbonMat);
        scene.add(baselineRibbon);

        const simCurve = new THREE.CatmullRomCurve3(simPoints);
        const simTubeGeo = new THREE.TubeGeometry(simCurve, 48, 0.032, 10, false);
        simRibbon = new THREE.Mesh(simTubeGeo, simRibbonMat);
        scene.add(simRibbon);

        if (sim.metrics.minProjectedBalance < 0) {
          simRibbonMat.color.copy(_colorCrimson);
          simRibbonMat.emissive.copy(_colorCrimsonEmissive);
        } else if (sim.metrics.score < 62) {
          simRibbonMat.color.copy(_colorAmber);
          simRibbonMat.emissive.copy(_colorAmberEmissive);
        } else {
          simRibbonMat.color.copy(_colorEmerald);
          simRibbonMat.emissive.copy(_colorEmeraldEmissive);
        }
      }

      const scoreNorm = THREE.MathUtils.clamp(sim.metrics.score / 100, 0.2, 1.0);
      healthGyro.targetFill = 0.45 + scoreNorm * 0.55;
      if (sim.metrics.score < 45) {
        healthGyro.coreMat.color.copy(_colorCrimson);
        healthGyro.coreMat.emissive.copy(_colorCrimsonEmissive);
      } else if (sim.metrics.score < 68) {
        healthGyro.coreMat.color.copy(_colorAmber);
        healthGyro.coreMat.emissive.copy(_colorAmberEmissive);
      } else {
        healthGyro.coreMat.color.copy(_colorEmerald);
        healthGyro.coreMat.emissive.copy(_colorEmeraldEmissive);
      }

      if (sim.metrics.emiLoadRatio > 32 || sim.metrics.minProjectedBalance < 0) {
        purchaseSat.haloMat.color.copy(_colorCrimson);
        purchaseSat.haloMat.emissive.copy(_colorCrimsonEmissive);
      } else if (sim.metrics.emiLoadRatio > 18) {
        purchaseSat.haloMat.color.copy(_colorAmber);
        purchaseSat.haloMat.emissive.copy(_colorAmberEmissive);
      } else {
        purchaseSat.haloMat.color.copy(_colorEmerald);
        purchaseSat.haloMat.emissive.copy(_colorEmeraldEmissive);
      }

      const activeSubs = expList.filter((e) => e.active && e.isRecurring && e.category === 'Subscriptions').length;
      subStack.discs.forEach((disc, i) => {
        disc.visible = i < Math.max(1, Math.min(6, activeSubs));
      });

      const goalTarget = Math.max(1, sim.metrics.emergencyThresholdAmount);
      const currentProgress = THREE.MathUtils.clamp(dataRef.current.profile.currentSavings / goalTarget, 0.08, 1.0);
      goalBeacon.targetRatio = currentProgress;
    };

    sceneSyncRef.current = syncSceneData;
    syncSceneData();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const hitTargets: THREE.Object3D[] = [
      healthGyro.hitProxy,
      purchaseSat.hitProxy,
      subStack.hitProxy,
      goalBeacon.hitProxy,
      ...monthColumns.map((m) => m.hitProxy),
    ];

    const buildTargetInfo = (obj: THREE.Object3D): Hovered3DTarget | null => {
      const { simulation: sim, profile: prof, scenario: scen, expenses: exps } = dataRef.current;
      const cur: CurrencyCode = prof.currency;
      const kind = obj.userData?.targetKind as Hovered3DTarget['kind'] | undefined;
      if (!kind) return null;

      if (kind === 'month') {
        const idx = Number(obj.userData.monthIndex ?? 0);
        const p = sim.projections[idx];
        if (!p) return null;
        return {
          kind: 'month',
          monthIndex: idx,
          title: p.label,
          subtitle: `Baseline ${formatCurrency(p.baselineBalance, cur)}`,
          primaryValue: formatCurrency(p.simulatedBalance, cur),
          secondaryValue: p.emiPayment > 0 ? `EMI -${formatCurrency(p.emiPayment, cur)}` : p.upfrontPayment > 0 ? `Upfront -${formatCurrency(p.upfrontPayment, cur)}` : 'No new commitment',
          status: p.status,
        };
      }
      if (kind === 'core') {
        return {
          kind: 'core',
          title: 'Financial Health Core',
          subtitle: `${sim.metrics.statusLabel} · Savings rate ${sim.metrics.savingsRate}%`,
          primaryValue: `${sim.metrics.score} / 100`,
          secondaryValue: `${sim.metrics.emergencyRunwayMonths} mo emergency runway`,
          status: sim.metrics.score >= 68 ? 'healthy' : sim.metrics.score >= 45 ? 'caution' : 'deficit',
        };
      }
      if (kind === 'purchase') {
        return {
          kind: 'purchase',
          title: scen.title,
          subtitle: `${scen.scenarioType.toUpperCase()} · ${scen.tenureMonths} mo tenure`,
          primaryValue: formatCurrency(scen.totalCost, cur),
          secondaryValue:
            sim.metrics.monthlyScenarioOutflow > 0
              ? `${formatCurrency(sim.metrics.monthlyScenarioOutflow, cur)}/mo outflow`
              : `${formatCurrency(scen.totalCost, cur)} upfront`,
          status: sim.metrics.emiLoadRatio > 30 ? 'deficit' : sim.metrics.emiLoadRatio > 18 ? 'caution' : 'healthy',
        };
      }
      if (kind === 'subscriptions') {
        const subCount = exps.filter((e) => e.active && e.isRecurring && e.category === 'Subscriptions').length;
        return {
          kind: 'subscriptions',
          title: 'Recurring Subscriptions',
          subtitle: `${subCount} active monthly plans`,
          primaryValue: `${formatCurrency(sim.metrics.monthlySubscriptionsTotal, cur)}/mo`,
          secondaryValue: 'Click to audit & trim recurring bills',
          status: sim.metrics.monthlySubscriptionsTotal > prof.monthlyIncome * 0.15 ? 'caution' : 'healthy',
        };
      }
      return {
        kind: 'goal',
        title: 'Emergency Buffer Goal',
        subtitle: `Target: ${prof.emergencyGoalMonths} months expenses`,
        primaryValue: formatCurrency(prof.currentSavings, cur),
        secondaryValue: `Target ${formatCurrency(sim.metrics.emergencyThresholdAmount, cur)}`,
        status: prof.currentSavings >= sim.metrics.emergencyThresholdAmount ? 'healthy' : 'caution',
      };
    };

    let lastRaycast = 0;
    let lastHoveredKey: string | null = null;
    let pointerDownPos = { x: 0, y: 0 };

    const updateMouseFromEvent = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastRaycast < 45) return;
      lastRaycast = now;

      updateMouseFromEvent(e);
      raycaster.setFromCamera(_mouse, camera);
      const hits = raycaster.intersectObjects(hitTargets, false);
      if (hits.length > 0) {
        const info = buildTargetInfo(hits[0].object);
        canvas.style.cursor = info ? 'pointer' : 'grab';
        if (info) {
          const nextKey = info.kind === 'month' ? `month-${info.monthIndex}` : info.kind;
          if (nextKey !== lastHoveredKey) {
            lastHoveredKey = nextKey;
            soundEngine.playHover(info.status);
          }
        } else {
          lastHoveredKey = null;
        }
        dataRef.current.onHoverTarget(info);
      } else {
        lastHoveredKey = null;
        canvas.style.cursor = 'grab';
        dataRef.current.onHoverTarget(null);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return;
      updateMouseFromEvent(e);
      raycaster.setFromCamera(_mouse, camera);
      const hits = raycaster.intersectObjects(hitTargets, false);
      if (hits.length > 0) {
        const info = buildTargetInfo(hits[0].object);
        if (info) {
          soundEngine.playSelect3D(info.kind);
          dataRef.current.onSelectTarget(info);
        }
      }
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(0.1, clock.getDelta());
      const elapsed = clock.elapsedTime;

      monthColumns.forEach((col) => {
        col.currentHeight = THREE.MathUtils.damp(col.currentHeight, col.targetHeight, 6.5, delta);
        col.simBar.scale.y = col.currentHeight;
        col.capRing.position.y = 0.14 + col.currentHeight + 0.04;
      });

      thresholdRing.position.y = THREE.MathUtils.damp(thresholdRing.position.y, thresholdTargetY, 6, delta);

      healthGyro.currentFill = THREE.MathUtils.damp(healthGyro.currentFill, healthGyro.targetFill, 5, delta);
      healthGyro.coreLiquid.scale.setScalar(healthGyro.currentFill);

      const motionFactor = prefersReducedMotion ? 0 : 1;
      const stabilitySpeed = 0.35 + (1 - dataRef.current.simulation.metrics.score / 100) * 0.55;
      healthGyro.outerRing.rotation.y += delta * 0.28 * stabilitySpeed * motionFactor;
      healthGyro.outerRing.rotation.x = Math.sin(elapsed * 0.45) * 0.22 * motionFactor;
      healthGyro.midRing.rotation.x += delta * 0.42 * stabilitySpeed * motionFactor;
      healthGyro.midRing.rotation.z = Math.cos(elapsed * 0.35) * 0.3 * motionFactor;
      healthGyro.innerRing.rotation.y -= delta * 0.65 * stabilitySpeed * motionFactor;
      healthGyro.innerRing.rotation.z += delta * 0.35 * motionFactor;

      purchaseSat.floatingAssembly.position.y = 0.62 + Math.sin(elapsed * 1.4) * 0.045 * motionFactor;
      purchaseSat.floatingAssembly.rotation.y = Math.sin(elapsed * 0.45) * 0.28 * motionFactor;

      goalBeacon.currentRatio = THREE.MathUtils.damp(goalBeacon.currentRatio, goalBeacon.targetRatio, 5, delta);
      goalBeacon.crystalBar.scale.y = goalBeacon.currentRatio * 1.65;

      const camTrans = cameraTransitionRef.current;
      if (camTrans.active) {
        _targetPos.copy(camTrans.pos);
        _targetLook.copy(camTrans.look);
        const tAlpha = 1 - Math.exp(-4.5 * delta);
        camera.position.lerp(_targetPos, tAlpha);
        controls.target.lerp(_targetLook, tAlpha);
        if (camera.position.distanceTo(_targetPos) < 0.03 && controls.target.distanceTo(_targetLook) < 0.03) {
          camTrans.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      controls.dispose();
      envTarget.dispose();
      mats.dispose();
      baselineRibbonMat.dispose();
      simRibbonMat.dispose();
      thresholdRingGeo.dispose();
      thresholdRingMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });

      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 z-0 overflow-hidden bg-[#090E1A]">
      <div ref={mountRef} className="w-full h-full" aria-label="FinWise AI 3D Financial Observatory" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#090E1A]/95 text-slate-200 p-6">
          <div className="max-w-md text-center space-y-2 border border-white/10 rounded-xl p-6 bg-[#0F172A]">
            <h2 className="text-lg font-semibold font-display">3D Viewport Paused</h2>
            <p className="text-sm text-slate-400">
              Graphics context was suspended by the browser. Restoring the 3D observatory automatically.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
