"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  EFFECT_PRESETS,
  makeRandom,
  type EffectKind,
  type EffectPreset,
} from "@/lib/effects";

/* ------------------------------------------------------------------ */
/* GPU particles                                                       */
/* ------------------------------------------------------------------ */

/**
 * One shader drives every particle effect. The archetypes differ only by
 * uniforms, which is what makes ten distinct-looking spells affordable: the
 * simulation runs entirely on the GPU, so nothing is stepped on the CPU per
 * frame and a 1400-particle fire costs about the same as a 500-particle shield.
 */
const VERT = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uGravity;
  uniform float uTurbulence;
  uniform float uLife;
  uniform float uSize;
  uniform float uStartRadius;

  attribute vec3 aDir;
  attribute float aSeed;
  attribute float aDelay;

  varying float vAge;
  varying float vSeed;

  // Cheap pseudo-curl. Real simplex noise is overkill for embers you see for
  // a second and a half.
  vec3 wander(vec3 p, float t) {
    return vec3(
      sin(p.x * 3.1 + t * 1.7) + sin(p.z * 1.9 - t * 0.9),
      sin(p.y * 2.7 + t * 1.3) + sin(p.x * 2.3 + t * 1.1),
      sin(p.z * 3.9 + t * 1.1) + sin(p.y * 1.7 - t * 1.4)
    ) * 0.5;
  }

  void main() {
    float t = uTime - aDelay;
    vSeed = aSeed;

    if (t < 0.0 || t > uLife) {
      gl_Position = vec4(0.0, 0.0, -10.0, 1.0);
      gl_PointSize = 0.0;
      vAge = 1.0;
      return;
    }

    vAge = clamp(t / uLife, 0.0, 1.0);

    // Start on a shell (used by the collapsing "vanish" archetype) and travel.
    vec3 pos = aDir * uStartRadius;
    pos += aDir * uSpeed * t;
    pos.y -= 0.5 * uGravity * t * t;
    pos += wander(aDir * 4.0 + aSeed * 12.0, t) * uTurbulence * t * 0.6;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;

    // Shrink as they age, and attenuate with distance.
    gl_PointSize = uSize * 420.0 / max(0.001, -mv.z) * (1.0 - vAge * 0.55);
  }
`;

const FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uFadeTo;
  uniform float uOpacity;

  varying float vAge;
  varying float vSeed;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;

    // Soft round falloff with a hot core.
    float alpha = smoothstep(0.5, 0.0, d);
    alpha *= alpha;
    alpha *= (1.0 - vAge) * uOpacity;

    // Slight per-particle variation so the mass doesn't read as uniform.
    float vary = 0.75 + 0.5 * fract(vSeed * 43.0);
    vec3 col = mix(uColor, uFadeTo, vAge * vAge) * vary;

    // Blow out the core early in life; that is what bloom then catches.
    col += vec3(1.0) * smoothstep(0.35, 0.0, d) * (1.0 - vAge) * 0.6;

    gl_FragColor = vec4(col, alpha);
  }
`;

function ParticleField({
  preset,
  color,
  seed,
  startRadius = 0,
}: {
  preset: EffectPreset;
  color: THREE.Color;
  /** Varies the layout per cast while keeping the memo pure. */
  seed: number;
  startRadius?: number;
}) {
  const material = useRef<THREE.ShaderMaterial>(null);
  const elapsed = useRef(0);

  const { geometry, uniforms } = useMemo(() => {
    const rand = makeRandom(seed * 9973 + preset.count);
    const count = preset.count;
    const positions = new Float32Array(count * 3);
    const dirs = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const delays = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Uniform point on a sphere, then squashed toward +Y by `spread`.
      const theta = rand() * Math.PI * 2;
      const z = rand() * 2 - 1;
      const r = Math.sqrt(1 - z * z);
      const dir = new THREE.Vector3(r * Math.cos(theta), r * Math.sin(theta), z);

      // spread 1 = full sphere, spread 0 = a tight upward jet.
      dir.y = THREE.MathUtils.lerp(Math.abs(dir.y) + 0.6, dir.y, preset.spread);
      dir.x *= preset.spread * 0.9 + 0.1;
      dir.z *= preset.spread * 0.9 + 0.1;
      dir.normalize().multiplyScalar(0.6 + rand() * 0.7);

      dirs[i * 3] = dir.x;
      dirs[i * 3 + 1] = dir.y;
      dirs[i * 3 + 2] = dir.z;
      seeds[i] = rand();
      // Stagger births so the effect blooms rather than appearing all at once.
      delays[i] = rand() * 0.35;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aDir", new THREE.BufferAttribute(dirs, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    geo.setAttribute("aDelay", new THREE.BufferAttribute(delays, 1));

    return {
      geometry: geo,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: preset.speed },
        uGravity: { value: preset.gravity },
        uTurbulence: { value: preset.turbulence },
        uLife: { value: preset.life },
        uSize: { value: preset.size },
        uStartRadius: { value: startRadius },
        uColor: { value: color.clone() },
        uFadeTo: { value: new THREE.Color(...preset.fadeTo) },
        uOpacity: { value: 1 },
      },
    };
  }, [preset, color, seed, startRadius]);

  useFrame((_, delta) => {
    elapsed.current += delta;
    const u = material.current?.uniforms;
    if (!u) return;
    u.uTime.value = elapsed.current;
    // Ease the whole field out over the last half second.
    const remaining = preset.duration - elapsed.current;
    u.uOpacity.value = THREE.MathUtils.clamp(remaining / 0.5, 0, 1);
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={material}
        args={[
          {
            uniforms,
            vertexShader: VERT,
            fragmentShader: FRAG,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          },
        ]}
      />
    </points>
  );
}

/* ------------------------------------------------------------------ */
/* A travelling bolt, for spells that are thrown at something          */
/* ------------------------------------------------------------------ */

function Bolt({
  color,
  direction,
}: {
  color: THREE.Color;
  direction: THREE.Vector2;
}) {
  const group = useRef<THREE.Group>(null);
  const head = useRef<THREE.Mesh>(null);
  const trail = useRef<THREE.Mesh>(null);
  const t = useRef(0);

  const angle = useMemo(
    () => Math.atan2(direction.y, direction.x),
    [direction],
  );

  useFrame((_, delta) => {
    t.current += delta;
    const travel = Math.min(1, t.current / 0.32);
    const distance = travel * 5.5;

    if (group.current) {
      group.current.position.set(
        Math.cos(angle) * distance,
        Math.sin(angle) * distance,
        0,
      );
    }
    // The trail stretches behind the head, then snaps away on impact.
    if (trail.current) {
      trail.current.scale.x = travel * 4.0 * (1 - Math.max(0, travel - 0.8) * 5);
      const m = trail.current.material as THREE.MeshBasicMaterial;
      m.opacity = Math.max(0, 1 - Math.max(0, t.current - 0.3) * 4);
    }
    if (head.current) {
      const m = head.current.material as THREE.MeshBasicMaterial;
      m.opacity = Math.max(0, 1 - Math.max(0, t.current - 0.28) * 6);
      head.current.scale.setScalar(1 + Math.sin(t.current * 40) * 0.15);
    }
  });

  return (
    <group ref={group}>
      <mesh ref={head}>
        <sphereGeometry args={[0.16, 16, 16]} />
        <meshBasicMaterial color={color} transparent toneMapped={false} />
      </mesh>
      <mesh ref={trail} rotation={[0, 0, angle]} position={[0, 0, -0.01]}>
        <planeGeometry args={[1, 0.16]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.9}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <pointLight color={color} intensity={14} distance={6} decay={2} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Shield dome                                                         */
/* ------------------------------------------------------------------ */

const SHIELD_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const SHIELD_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vView;

  void main() {
    // Fresnel: the dome is only really visible where it turns away from you.
    float f = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.2);

    // Faint shimmer travelling over the surface. Kept shallow and slow: at the
    // old amplitude and speed this modulated a screen-filling additive surface,
    // which read as the whole page strobing.
    float ripple = 0.5 + 0.5 * sin(vNormal.y * 18.0 - uTime * 2.2);

    float alpha = f * uOpacity * (0.5 + 0.3 * ripple);

    // Deliberately below 1.0. Anything brighter than white here is pure fuel
    // for the bloom pass, and the dome covers most of the frame.
    gl_FragColor = vec4(uColor * (0.55 + 0.2 * ripple), alpha);
  }
`;

function ShieldDome({ color }: { color: THREE.Color }) {
  const mesh = useRef<THREE.Mesh>(null);
  const material = useRef<THREE.ShaderMaterial>(null);
  const t = useRef(0);

  // The dome used to grow to a fixed 2.6 world units, which is wider than the
  // viewport is tall — it filled the screen instead of reading as a shield in
  // front of you. Size it against the viewport so it stays a dome at any size.
  const viewport = useThree((state) => state.viewport);
  const radius = (Math.min(viewport.width, viewport.height) / 2) * 0.62;

  const uniforms = useMemo(
    () => ({
      uColor: { value: color.clone() },
      uOpacity: { value: 0 },
      uTime: { value: 0 },
    }),
    [color],
  );

  useFrame((_, delta) => {
    t.current += delta;
    const u = material.current?.uniforms;
    if (u) {
      u.uTime.value = t.current;
      // Snap open, hold, then fade.
      const open = Math.min(1, t.current / 0.28);
      const fade = Math.max(0, 1 - Math.max(0, t.current - 1.6) / 1.0);
      u.uOpacity.value = open * fade;
    }
    if (mesh.current) {
      const grow = 0.45 + (1 - Math.exp(-t.current * 9)) * 0.55;
      mesh.current.scale.setScalar(radius * grow);
      mesh.current.rotation.y += delta * 0.35;
    }
  });

  return (
    <mesh ref={mesh}>
      <sphereGeometry args={[1, 48, 32]} />
      <shaderMaterial
        ref={material}
        args={[
          {
            uniforms,
            vertexShader: SHIELD_VERT,
            fragmentShader: SHIELD_FRAG,
            transparent: true,
            depthWrite: false,
            side: THREE.BackSide,
            blending: THREE.AdditiveBlending,
          },
        ]}
      />
    </mesh>
  );
}

/** A shockwave ring every spell throws, whatever else it does. */
function Shockwave({ color }: { color: THREE.Color }) {
  const mesh = useRef<THREE.Mesh>(null);
  const t = useRef(0);

  useFrame((_, delta) => {
    t.current += delta;
    if (!mesh.current) return;
    mesh.current.scale.setScalar(0.2 + t.current * 8);
    const m = mesh.current.material as THREE.MeshBasicMaterial;
    m.opacity = Math.max(0, 0.6 - t.current * 1.2);
  });

  return (
    <mesh ref={mesh} scale={0.001}>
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
  );
}

/* ------------------------------------------------------------------ */

export default function SpellEffect({
  kind,
  color,
  origin,
  direction,
  seed,
}: {
  kind: EffectKind;
  color: string;
  /** Where the stroke finished, in world units. */
  origin: [number, number];
  /** Direction of the final stroke segment — the spell fires where you flicked. */
  direction: [number, number];
  /** Cast counter, so successive casts scatter differently. */
  seed: number;
}) {
  const preset = EFFECT_PRESETS[kind];
  const threeColor = useMemo(() => new THREE.Color(color), [color]);
  const dir = useMemo(() => {
    const v = new THREE.Vector2(direction[0], direction[1]);
    return v.lengthSq() < 1e-6 ? new THREE.Vector2(1, 0.3).normalize() : v.normalize();
  }, [direction]);

  return (
    <group position={[origin[0], origin[1], 0]}>
      <ParticleField
        preset={preset}
        color={threeColor}
        seed={seed}
        startRadius={kind === "vanish" ? 2.4 : 0}
      />
      <Shockwave color={threeColor} />
      {kind === "beam" && <Bolt color={threeColor} direction={dir} />}
      {kind === "shield" && <ShieldDome color={threeColor} />}
      <pointLight color={threeColor} intensity={kind === "fire" ? 26 : kind === "shield" ? 7 : 16} distance={9} decay={2} />
    </group>
  );
}
