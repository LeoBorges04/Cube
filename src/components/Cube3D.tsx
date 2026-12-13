import React, { useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { COLOR_HEX, MASKED_HEX } from '../cube/cubeEngine';
import { ColorKey, CubieState, FaceKey, MaskMode, MoveStep, StageKey } from '../cube/types';

export type CameraPreset = 'iso' | 'top' | 'back';

export interface Cube3DHandle {
  animateStep: (step: MoveStep, nextCubies: CubieState[], durationMs: number) => Promise<void>;
  animateStepFrom: (
    fromCubies: CubieState[],
    step: MoveStep,
    nextCubies: CubieState[],
    durationMs: number
  ) => Promise<void>;
  cancelAnimation: () => void;
  setCameraPreset: (preset: CameraPreset) => void;
}

interface Cube3DProps {
  cubies: CubieState[];
  stage: StageKey | 'FREE';
  maskMode: MaskMode;
  activeStepLabel?: string | null;
  showDesktopHint?: boolean;
}

const ALL_FACES: FaceKey[] = ['U', 'D', 'F', 'B', 'R', 'L'];

const STICKER_TRANSFORMS: Record<
  FaceKey,
  { pos: [number, number, number]; rot: [number, number, number] }
> = {
  U: { pos: [0, 0.474, 0], rot: [-Math.PI / 2, 0, 0] },
  D: { pos: [0, -0.474, 0], rot: [Math.PI / 2, 0, 0] },
  F: { pos: [0, 0, 0.474], rot: [0, 0, 0] },
  B: { pos: [0, 0, -0.474], rot: [0, Math.PI, 0] },
  R: { pos: [0.474, 0, 0], rot: [0, Math.PI / 2, 0] },
  L: { pos: [-0.474, 0, 0], rot: [0, -Math.PI / 2, 0] },
};

const CAMERA_PRESETS: Record<CameraPreset, [number, number, number]> = {
  iso: [5.0, 4.2, 5.6],
  top: [0.0, 7.2, 2.75],
  back: [-5.0, 4.2, -5.6],
};

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function createRoundedStickerGeometry(size = 0.79, radius = 0.11, depth = 0.028): THREE.ExtrudeGeometry {
  const half = size / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-half + radius, -half);
  shape.lineTo(half - radius, -half);
  shape.quadraticCurveTo(half, -half, half, -half + radius);
  shape.lineTo(half, half - radius);
  shape.quadraticCurveTo(half, half, half - radius, half);
  shape.lineTo(-half + radius, half);
  shape.quadraticCurveTo(-half, half, -half, half - radius);
  shape.lineTo(-half, -half + radius);
  shape.quadraticCurveTo(-half, -half, -half + radius, -half);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geom.translate(0, 0, -depth / 2);
  return geom;
}

export function getDisplayHex(
  cubie: CubieState,
  color: ColorKey,
  stage: StageKey | 'FREE',
  maskMode: MaskMode
): string {
  if (maskMode === 'full' || stage === 'FREE' || stage === 'PLL') {
    return COLOR_HEX[color];
  }
  if (stage === 'F2L') {
    // In F2L PRO PDF: D-layer and middle-layer pieces (homePos[1] <= 0) are fully colored;
    // U-layer pieces (homePos[1] === 1) are dark charcoal.
    return cubie.homePos[1] <= 0 ? COLOR_HEX[color] : MASKED_HEX;
  }
  if (stage === 'OLL') {
    // In OLL PDF: Yellow stickers pop brightly; non-yellow LL stickers and F2L are muted dark gray.
    if (color === 'Y') return COLOR_HEX.Y;
    return cubie.homePos[1] === 1 ? MASKED_HEX : '#212632';
  }
  return COLOR_HEX[color];
}

interface CubieVisual {
  group: THREE.Group;
  stickers: Record<FaceKey, THREE.Mesh>;
  pos: [number, number, number];
}

export const Cube3D = React.forwardRef<Cube3DHandle, Cube3DProps>(
  ({ cubies, stage, maskMode, activeStepLabel, showDesktopHint = false }, ref) => {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [hintDismissed, setHintDismissed] = React.useState(false);
    const visualsRef = useRef<CubieVisual[]>([]);
    const cubeRootRef = useRef<THREE.Group | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);

    const animStateRef = useRef<{
      active: boolean;
      pivots: THREE.Group[];
      cancel?: () => void;
    }>({ active: false, pivots: [] });

    const cameraLerpRef = useRef<{
      active: boolean;
      startPos: THREE.Vector3;
      endPos: THREE.Vector3;
      startTime: number;
      duration: number;
    } | null>(null);

    const stageRef = useRef(stage);
    const maskModeRef = useRef(maskMode);
    stageRef.current = stage;
    maskModeRef.current = maskMode;

    const syncVisuals = (state: CubieState[], st: StageKey | 'FREE', mm: MaskMode) => {
      const visuals = visualsRef.current;
      const root = cubeRootRef.current;
      if (!root || visuals.length !== state.length) return;

      for (let i = 0; i < state.length; i++) {
        const cubie = state[i];
        const vis = visuals[i];
        if (vis.group.parent !== root) {
          root.add(vis.group);
        }
        vis.pos = [cubie.pos[0], cubie.pos[1], cubie.pos[2]];
        vis.group.position.set(cubie.pos[0], cubie.pos[1], cubie.pos[2]);
        vis.group.rotation.set(0, 0, 0);

        for (const face of ALL_FACES) {
          const mesh = vis.stickers[face];
          const color = cubie.stickers[face];
          if (color) {
            mesh.visible = true;
            const hex = getDisplayHex(cubie, color, st, mm);
            const mat = mesh.material as THREE.MeshStandardMaterial;
            mat.color.set(hex);
            mat.roughness = hex === MASKED_HEX || hex === '#212632' ? 0.65 : 0.22;
          } else {
            mesh.visible = false;
          }
        }
      }
    };

    const cleanupPivots = () => {
      const root = cubeRootRef.current;
      if (!root) return;
      const anim = animStateRef.current;
      for (const pivot of anim.pivots) {
        while (pivot.children.length > 0) {
          const child = pivot.children[0];
          root.add(child);
        }
        root.remove(pivot);
      }
      anim.pivots = [];
      anim.active = false;
    };

    useImperativeHandle(ref, () => ({
      cancelAnimation: () => {
        if (animStateRef.current.cancel) {
          animStateRef.current.cancel();
        }
        cleanupPivots();
      },

      setCameraPreset: (preset: CameraPreset) => {
        const cam = cameraRef.current;
        if (!cam) return;
        const [x, y, z] = CAMERA_PRESETS[preset];
        cameraLerpRef.current = {
          active: true,
          startPos: cam.position.clone(),
          endPos: new THREE.Vector3(x, y, z),
          startTime: performance.now(),
          duration: 380,
        };
      },

      animateStep: (step: MoveStep, nextCubies: CubieState[], durationMs: number) => {
        return startStepAnimation(null, step, nextCubies, durationMs);
      },

      animateStepFrom: (
        fromCubies: CubieState[],
        step: MoveStep,
        nextCubies: CubieState[],
        durationMs: number
      ) => {
        return startStepAnimation(fromCubies, step, nextCubies, durationMs);
      },
    }));

    const startStepAnimation = (
      fromCubies: CubieState[] | null,
      step: MoveStep,
      nextCubies: CubieState[],
      durationMs: number
    ): Promise<void> => {
      return new Promise<void>((resolve) => {
        const root = cubeRootRef.current;
        if (!root || visualsRef.current.length === 0) {
          resolve();
          return;
        }

        if (animStateRef.current.cancel) {
          animStateRef.current.cancel();
        }
        cleanupPivots();

        // If an explicit starting state is provided (real-time interruptible moves),
        // snap visuals synchronously to fromCubies before creating the new pivot.
        if (fromCubies) {
          syncVisuals(fromCubies, stageRef.current, maskModeRef.current);
        }

        const pivots: {
          group: THREE.Group;
          axis: 'x' | 'y' | 'z';
          targetAngle: number;
        }[] = [];

        // Build one pivot per atomic move (supports simultaneous moves like {U D'})
        for (const atomicMove of step.moves) {
          const pivot = new THREE.Group();
          root.add(pivot);
          const axisIdx = atomicMove.axis === 'x' ? 0 : atomicMove.axis === 'y' ? 1 : 2;
          const layerSet = new Set(atomicMove.layers);

          for (const vis of visualsRef.current) {
            if (layerSet.has(vis.pos[axisIdx]) && vis.group.parent === root) {
              pivot.add(vis.group);
            }
          }

          pivots.push({
            group: pivot,
            axis: atomicMove.axis,
            targetAngle: atomicMove.quarterTurns * (Math.PI / 2),
          });
        }

        // Double turns get slightly more time so 180° turns look natural
        const hasDouble = step.moves.some((m) => Math.abs(m.quarterTurns) === 2);
        const effectiveDuration = Math.max(45, hasDouble ? durationMs * 1.25 : durationMs);
        const startTime = performance.now();
        let rafId = 0;
        let finished = false;

        const finish = (applyNext: boolean) => {
          if (finished) return;
          finished = true;
          cancelAnimationFrame(rafId);
          cleanupPivots();
          if (applyNext) {
            syncVisuals(nextCubies, stageRef.current, maskModeRef.current);
          }
          animStateRef.current.cancel = undefined;
          resolve();
        };

        animStateRef.current = {
          active: true,
          pivots: pivots.map((p) => p.group),
          cancel: () => finish(false),
        };

        const tick = (now: number) => {
          if (finished) return;
          const t = Math.min(1, (now - startTime) / effectiveDuration);
          const eased = easeInOutCubic(t);

          for (const p of pivots) {
            p.group.rotation[p.axis] = p.targetAngle * eased;
          }

          if (t >= 1) {
            finish(true);
          } else {
            rafId = requestAnimationFrame(tick);
          }
        };

        rafId = requestAnimationFrame(tick);
      });
    };

    // Initialize Three.js scene once
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const scene = new THREE.Scene();

      const width = container.clientWidth || 600;
      const height = container.clientHeight || 500;
      const initialAspect = width / height;
      const computeFov = (aspect: number) =>
        aspect < 1 ? Math.min(48, 36 / Math.max(aspect, 0.72)) : 36;
      const camera = new THREE.PerspectiveCamera(computeFov(initialAspect), initialAspect, 0.1, 100);
      camera.position.set(...CAMERA_PRESETS.iso);
      cameraRef.current = camera;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      container.appendChild(renderer.domElement);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.enablePan = false;
      controls.minDistance = 4.6;
      controls.maxDistance = 12.5;
      controls.rotateSpeed = 0.85;
      controlsRef.current = controls;

      // Studio lighting setup
      const ambient = new THREE.AmbientLight(0xffffff, 0.85);
      scene.add(ambient);

      const hemi = new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 0.75);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
      keyLight.position.set(6, 10, 7);
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.65);
      fillLight.position.set(-7, 4, -5);
      scene.add(fillLight);

      const bottomLight = new THREE.DirectionalLight(0xffffff, 0.45);
      bottomLight.position.set(0, -8, 4);
      scene.add(bottomLight);

      // Build cube root & 27 cubies
      const cubeRoot = new THREE.Group();
      scene.add(cubeRoot);
      cubeRootRef.current = cubeRoot;

      const bodyGeometry = new RoundedBoxGeometry(0.955, 0.955, 0.955, 4, 0.085);
      const bodyMaterial = new THREE.MeshStandardMaterial({
        color: '#11141c',
        roughness: 0.34,
        metalness: 0.1,
      });
      const stickerGeometry = createRoundedStickerGeometry(0.8, 0.11, 0.022);

      const visuals: CubieVisual[] = [];
      for (let i = 0; i < 27; i++) {
        const group = new THREE.Group();
        const bodyMesh = new THREE.Mesh(bodyGeometry, bodyMaterial);
        group.add(bodyMesh);

        const stickers = {} as Record<FaceKey, THREE.Mesh>;
        for (const face of ALL_FACES) {
          const mat = new THREE.MeshStandardMaterial({
            color: MASKED_HEX,
            roughness: 0.22,
            metalness: 0.04,
          });
          const sMesh = new THREE.Mesh(stickerGeometry, mat);
          const tf = STICKER_TRANSFORMS[face];
          sMesh.position.set(...tf.pos);
          sMesh.rotation.set(...tf.rot);
          sMesh.visible = false;
          group.add(sMesh);
          stickers[face] = sMesh;
        }

        cubeRoot.add(group);
        visuals.push({ group, stickers, pos: [0, 0, 0] });
      }
      visualsRef.current = visuals;

      // Subtle floating pedestal ring / shadow plane
      const shadowCanvas = document.createElement('canvas');
      shadowCanvas.width = 256;
      shadowCanvas.height = 256;
      const ctx = shadowCanvas.getContext('2d');
      if (ctx) {
        const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
        grad.addColorStop(0, 'rgba(0, 0, 0, 0.48)');
        grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.18)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);
      }
      const shadowTex = new THREE.CanvasTexture(shadowCanvas);
      const shadowPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(5.4, 5.4),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
      );
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = -2.35;
      scene.add(shadowPlane);

      // Sync initial state immediately
      syncVisuals(cubies, stageRef.current, maskModeRef.current);

      // Resize observer
      const ro = new ResizeObserver(() => {
        if (!container) return;
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (w > 0 && h > 0) {
          const aspect = w / h;
          camera.aspect = aspect;
          camera.fov = computeFov(aspect);
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
        }
      });
      ro.observe(container);

      let renderRaf = 0;
      const renderLoop = (now: number) => {
        renderRaf = requestAnimationFrame(renderLoop);

        if (cameraLerpRef.current?.active) {
          const lerp = cameraLerpRef.current;
          const t = Math.min(1, (now - lerp.startTime) / lerp.duration);
          const eased = easeInOutCubic(t);
          camera.position.lerpVectors(lerp.startPos, lerp.endPos, eased);
          camera.lookAt(0, 0, 0);
          if (t >= 1) {
            lerp.active = false;
          }
        }

        controls.update();
        renderer.render(scene, camera);
      };
      renderRaf = requestAnimationFrame(renderLoop);

      return () => {
        cancelAnimationFrame(renderRaf);
        ro.disconnect();
        if (animStateRef.current.cancel) animStateRef.current.cancel();
        controls.dispose();
        bodyGeometry.dispose();
        bodyMaterial.dispose();
        stickerGeometry.dispose();
        shadowTex.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, []);

    // Keep visuals in sync whenever cubies, stage, or maskMode change (when not mid-animation)
    useEffect(() => {
      if (!animStateRef.current.active) {
        syncVisuals(cubies, stage, maskMode);
      }
    }, [cubies, stage, maskMode]);

    return (
      <div
        className="cube3d-viewport"
        onPointerDown={() => {
          if (!hintDismissed) setHintDismissed(true);
        }}
      >
        <div ref={mountRef} className="cube3d-canvas-host" />
        {activeStepLabel && (
          <div className="cube3d-move-hud" key={activeStepLabel}>
            {activeStepLabel}
          </div>
        )}
        {showDesktopHint && !hintDismissed && (
          <div className="cube3d-hint">Arraste para orbitar • Scroll para zoom</div>
        )}
      </div>
    );
  }
);

Cube3D.displayName = 'Cube3D';

