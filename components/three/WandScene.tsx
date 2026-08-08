"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Line, Trail } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import * as THREE from "three";
import { GESTURES, type Point } from "@/lib/gestures";

export type PointerState = { x: number; y: number; down: boolean };

/** Soft round sprite so particles are dots rather than squares. */
function useSpriteTexture() {
  return useMemo(() => {
    const size = 64;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,0.85)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

/** Screen-space units (normalized by half-height) → world units at z = 0. */
function useUnitScale() {
  const viewport = useThree((s) => s.viewport);
  return viewport.height / 2;
}

/* ------------------------------------------------------------------ */

function Wand({
  pointer,
  color,
  casting,
  closing,
}: {
  pointer: React.RefObject<PointerState>;
  color: string;
  casting: React.RefObject<boolean>;
  closing: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const tip = useRef<THREE.Mesh>(null);
  const light = useRef<THREE.PointLight>(null);
  const scale = useUnitScale();
  const current = useRef(new THREE.Vector2(0, 0));

  useFrame((state, delta) => {
    if (!group.current) return;
    const p = pointer.current;
    const targetX = p.x * scale;
    const targetY = p.y * scale;

    // Follow rate in "fraction of the remaining gap per second", so the feel is
    // identical at 60Hz and 120Hz. While casting the tip has to sit essentially
    // on the cursor: the stroke being scored is recorded from the raw pointer,
    // so any lag here shows up as the wand drawing somewhere other than where
    // the line appears. Idle keeps some weight, because that reads as a wand
    // rather than a cursor.
    const follow = casting.current ? 52 : 15;
    const k = Math.min(1, delta * follow);
    current.current.x += (targetX - current.current.x) * k;
    current.current.y += (targetY - current.current.y) * k;

    const idle = casting.current ? 0 : Math.sin(state.clock.elapsedTime * 1.4) * 0.03;
    group.current.position.set(current.current.x, current.current.y + idle, 0);

    // Lean into the direction of travel. The residual gap is much smaller now
    // that tracking is tight, so this needs a bigger multiplier to read at all.
    const lag = targetX - current.current.x;
    group.current.rotation.z = THREE.MathUtils.lerp(
      group.current.rotation.z,
      THREE.MathUtils.clamp(-lag * 0.55, -0.3, 0.3),
      0.18,
    );

    // On the way out the tip light gutters and goes out — Nox — while the wand
    // itself sinks away, so the scene ends rather than simply vanishing.
    if (closing) {
      if (light.current) {
        light.current.intensity = THREE.MathUtils.lerp(
          light.current.intensity,
          0,
          0.22,
        );
      }
      if (tip.current) {
        tip.current.scale.setScalar(
          THREE.MathUtils.lerp(tip.current.scale.x, 0, 0.18),
        );
      }
      group.current.position.y -= delta * 1.1;
      group.current.rotation.z += delta * 0.6;
      return;
    }

    const pulse = casting.current ? 1.6 + Math.sin(state.clock.elapsedTime * 18) * 0.35 : 0.75;
    if (light.current) light.current.intensity = pulse * 6;
    if (tip.current) {
      const s = casting.current ? 1.35 : 1;
      tip.current.scale.setScalar(THREE.MathUtils.lerp(tip.current.scale.x, s, 0.15));
    }
  });

  return (
    <group ref={group}>
      {/* Shaft — tip sits at the group origin, body angles back to the hand. */}
      <mesh position={[0.41, -0.62, 0]} rotation={[0, 0, -2.557]}>
        <cylinderGeometry args={[0.012, 0.032, 1.5, 16]} />
        <meshStandardMaterial color="#3b2a1c" roughness={0.65} metalness={0.15} />
      </mesh>
      {/* Handle */}
      <mesh position={[0.74, -1.12, 0]} rotation={[0, 0, -2.557]}>
        <cylinderGeometry args={[0.042, 0.036, 0.4, 16]} />
        <meshStandardMaterial color="#20150e" roughness={0.85} />
      </mesh>
      {/* A band of gold where handle meets shaft */}
      <mesh position={[0.62, -0.95, 0]} rotation={[0, 0, -2.557]}>
        <cylinderGeometry args={[0.045, 0.045, 0.05, 16]} />
        <meshStandardMaterial color="#c9a227" roughness={0.3} metalness={0.9} />
      </mesh>

      {/* The light at the tip, and the comet trail it leaves. */}
      <pointLight ref={light} color={color} distance={6} decay={2} />
      <Trail width={3.4} length={5} color={color} attenuation={(t) => t * t} decay={2}>
        <mesh ref={tip}>
          <sphereGeometry args={[0.055, 16, 16]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      </Trail>
    </group>
  );
}

/* ------------------------------------------------------------------ */

function GuidePath({ gesture, color }: { gesture: string; color: string }) {
  const scale = useUnitScale();
  const ref = useRef<any>(null);

  const points = useMemo(() => {
    const pts = GESTURES[gesture] ?? [];
    return pts.map((p) => [p.x * 0.75 * scale, p.y * 0.75 * scale, -0.05] as [number, number, number]);
  }, [gesture, scale]);

  // Crawl the dashes along the path so the direction of travel reads clearly.
  useFrame((_, delta) => {
    const mat = ref.current?.material;
    if (mat && "dashOffset" in mat) mat.dashOffset -= delta * 0.35;
  });

  if (points.length < 2) return null;

  return (
    <Line
      ref={ref}
      points={points}
      color={color}
      lineWidth={2}
      dashed
      dashSize={0.16}
      gapSize={0.12}
      transparent
      opacity={0.32}
      toneMapped={false}
    />
  );
}

function DrawnStroke({ points, color }: { points: Point[]; color: string }) {
  const scale = useUnitScale();
  const pts = useMemo(
    () =>
      points.map(
        (p) => [p.x * scale, p.y * scale, 0.02] as [number, number, number],
      ),
    [points, scale],
  );

  if (pts.length < 2) return null;

  return (
    <Line
      points={pts}
      color={color}
      lineWidth={4}
      transparent
      opacity={0.9}
      toneMapped={false}
    />
  );
}

/* ------------------------------------------------------------------ */

const BURST_COUNT = 500;

function Burst({ color, trigger, power }: { color: string; trigger: number; power: number }) {
  const points = useRef<THREE.Points>(null);
  const ring = useRef<THREE.Mesh>(null);
  const sprite = useSpriteTexture();
  const age = useRef(Infinity);

  const { positions, velocities } = useMemo(() => {
    const positions = new Float32Array(BURST_COUNT * 3);
    const velocities = new Float32Array(BURST_COUNT * 3);
    return { positions, velocities };
  }, []);

  useEffect(() => {
    if (trigger === 0) return;
    for (let i = 0; i < BURST_COUNT; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = (0.6 + Math.random() * 2.6) * (0.5 + power);
      positions[i * 3] = 0;
      positions[i * 3 + 1] = 0;
      positions[i * 3 + 2] = 0;
      velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      velocities[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * speed;
      velocities[i * 3 + 2] = Math.cos(phi) * speed * 0.35;
    }
    const geo = points.current?.geometry;
    if (geo) geo.attributes.position.needsUpdate = true;
    age.current = 0;
  }, [trigger, power, positions, velocities]);

  useFrame((_, delta) => {
    if (age.current === Infinity) return;
    age.current += delta;
    const t = age.current;

    const geo = points.current?.geometry;
    if (geo) {
      const arr = geo.attributes.position.array as Float32Array;
      const drag = Math.pow(0.12, delta);
      for (let i = 0; i < BURST_COUNT; i++) {
        arr[i * 3] += velocities[i * 3] * delta;
        arr[i * 3 + 1] += velocities[i * 3 + 1] * delta - 0.35 * delta * t;
        arr[i * 3 + 2] += velocities[i * 3 + 2] * delta;
        velocities[i * 3] *= drag;
        velocities[i * 3 + 1] *= drag;
        velocities[i * 3 + 2] *= drag;
      }
      geo.attributes.position.needsUpdate = true;
    }

    const mat = points.current?.material as THREE.PointsMaterial | undefined;
    if (mat) mat.opacity = Math.max(0, 1 - t / 1.6);

    if (ring.current) {
      const s = 0.2 + t * 7;
      ring.current.scale.setScalar(s);
      const rm = ring.current.material as THREE.MeshBasicMaterial;
      rm.opacity = Math.max(0, 0.55 - t * 1.1);
    }
  });

  return (
    <group>
      <points ref={points}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[positions, 3]}
            count={BURST_COUNT}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.075}
          map={sprite}
          color={color}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>

      <mesh ref={ring} scale={0.001}>
        <ringGeometry args={[0.42, 0.5, 64]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */

const DUST_COUNT = 260;

function Dust({ color }: { color: string }) {
  const ref = useRef<THREE.Points>(null);
  const sprite = useSpriteTexture();

  const positions = useMemo(() => {
    const arr = new Float32Array(DUST_COUNT * 3);
    for (let i = 0; i < DUST_COUNT; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 14;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 9;
      arr[i * 3 + 2] = -1 - Math.random() * 4;
    }
    return arr;
  }, []);

  useFrame((state, delta) => {
    const geo = ref.current?.geometry;
    if (!geo) return;
    const arr = geo.attributes.position.array as Float32Array;
    for (let i = 0; i < DUST_COUNT; i++) {
      arr[i * 3 + 1] += delta * (0.08 + (i % 7) * 0.012);
      arr[i * 3] += Math.sin(state.clock.elapsedTime * 0.3 + i) * delta * 0.05;
      if (arr[i * 3 + 1] > 4.6) arr[i * 3 + 1] = -4.6;
    }
    geo.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
          count={DUST_COUNT}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.05}
        map={sprite}
        color={color}
        transparent
        opacity={0.4}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}

/* ------------------------------------------------------------------ */

export default function WandScene({
  color,
  gesture,
  pointer,
  casting,
  stroke,
  burstTrigger,
  burstPower,
  closing = false,
}: {
  color: string;
  gesture: string;
  pointer: React.RefObject<PointerState>;
  casting: React.RefObject<boolean>;
  stroke: Point[];
  burstTrigger: number;
  burstPower: number;
  /** True while the overlay is dissolving, so the scene can bow out. */
  closing?: boolean;
}) {
  return (
    <Canvas
      camera={{ position: [0, 0, 5], fov: 50 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      style={{ background: "transparent" }}
    >
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 4, 5]} intensity={1.1} />
      <directionalLight position={[-4, -2, 2]} intensity={0.3} color="#7a6bff" />

      <Dust color={color} />
      <GuidePath gesture={gesture} color={color} />
      <DrawnStroke points={stroke} color={color} />
      <Wand
        pointer={pointer}
        color={color}
        casting={casting}
        closing={closing}
      />
      <Burst color={color} trigger={burstTrigger} power={burstPower} />

      <EffectComposer>
        <Bloom
          intensity={1.15}
          luminanceThreshold={0.18}
          luminanceSmoothing={0.4}
          mipmapBlur
        />
      </EffectComposer>
    </Canvas>
  );
}
