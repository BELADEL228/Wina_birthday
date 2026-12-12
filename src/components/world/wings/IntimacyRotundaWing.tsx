import { useEffect, useMemo, useRef, useState } from 'react'
import type { MutableRefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { museumRooms } from '../../../data/museum'
import { createMuseumLetterTexture, ReliefText } from '../MuseumTypography'
import {
  ArchitecturalLightShaft,
  BaseboardRun,
  ContactShadow,
  InteriorSwingDoor,
  MuseumPlaque,
  PbrBox,
  WallSconce,
} from '../pilot/ArchitecturalDetails'
import { ArchitecturalWallScreen } from '../audiovisual/ArchitecturalWallScreen'
import type { MuseumMaterialLibrary } from '../pilot/materials'

const photoVertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const photoFragmentShader = `
  uniform sampler2D uMap;
  uniform float uDissolve;
  uniform float uBeam;
  uniform float uVisible;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p *= 2.04;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec4 photo = texture2D(uMap, vUv);

    // Directional Thanos disintegration front sweeping from LEFT (0.0) to RIGHT (1.0)
    float diag = vUv.x * 0.78 + (1.0 - vUv.y) * 0.12;
    float fracture = fbm(vUv * 11.5) * 0.22 + hash(floor(vUv * 220.0)) * 0.09;
    float field = diag + fracture;
    float front = mix(-0.14, 1.32, uDissolve);
    float delta = field - front;

    float keep = smoothstep(-0.025, 0.045, delta);
    float ember = smoothstep(0.095, 0.0, abs(delta)) * smoothstep(-0.04, 0.02, delta + 0.035);

    // Sacred warm light coming from top-left illuminating the left edge & disintegration front
    float leftRay = pow(clamp(1.0 - vUv.x * 0.92, 0.0, 1.0), 1.65) * smoothstep(-0.1, 0.95, vUv.y + 0.35);
    vec3 sacredGold = vec3(1.0, 0.90, 0.66);
    vec3 litPhoto = photo.rgb + sacredGold * leftRay * (0.14 + uBeam * 0.36);
    vec3 emberColor = vec3(1.0, 0.83, 0.46) * (1.35 + leftRay * 0.45);
    vec3 finalColor = mix(litPhoto, emberColor, ember * 0.92);

    gl_FragColor = vec4(finalColor, keep * uVisible);
  }
`

const particleVertexShader = `
  attribute vec2 aUv;
  attribute vec3 aSeed;
  uniform float uDissolve;
  uniform float uPixelRatio;
  varying vec2 vUv;
  varying float vLife;
  varying float vSeed;

  void main() {
    vUv = aUv;
    vSeed = aSeed.z;

    float front = mix(-0.14, 1.32, uDissolve);
    float threshold = aUv.x * 0.78 + (1.0 - aUv.y) * 0.12 + aSeed.x * 0.24;
    float life = clamp((front - threshold) * 1.35, 0.0, 1.0);
    vLife = life;

    if (uDissolve < 0.002 || life <= 0.001 || life >= 0.998) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      return;
    }

    // Evaporate rightward & softly upward/outward on a sacred breeze
    float driftX = (0.9 + aSeed.y * 1.45) * pow(life, 1.12);
    float driftY = (0.34 + aSeed.z * 0.92) * life + sin(life * 7.2 + aSeed.x * 6.2831) * 0.12 * life;
    float driftZ = (0.26 + aSeed.x * 0.54) * sin(life * 3.14159) + (aSeed.y - 0.5) * 0.18 * life;

    vec3 displaced = position + vec3(driftX, driftY, driftZ);
    vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float sizePulse = sin(life * 3.14159);
    float baseSize = mix(14.0, 32.0, aSeed.z) * uPixelRatio;
    gl_PointSize = clamp(baseSize * sizePulse * (2.6 / max(1.0, -mvPosition.z)), 1.5, 28.0);
  }
`

const particleFragmentShader = `
  uniform sampler2D uMap;
  uniform float uBeam;
  varying vec2 vUv;
  varying float vLife;
  varying float vSeed;

  void main() {
    if (vLife <= 0.001 || vLife >= 0.998) discard;

    vec2 centered = gl_PointCoord - vec2(0.5);
    float dist = length(centered);
    if (dist > 0.5) discard;

    float alphaMask = smoothstep(0.5, 0.06, dist);
    float fade = (1.0 - smoothstep(0.42, 1.0, vLife)) * smoothstep(0.0, 0.12, vLife);

    vec3 photoRgb = texture2D(uMap, vUv).rgb;
    float leftLight = mix(1.0, 0.35, vUv.x) * (0.55 + uBeam * 0.65);
    vec3 goldGlow = vec3(1.0, 0.87, 0.58);
    vec3 color = mix(photoRgb, goldGlow, clamp(0.28 + vLife * 0.45 + vSeed * 0.2, 0.0, 0.92));
    color += goldGlow * leftLight * (0.55 + (1.0 - vLife) * 0.4);

    gl_FragColor = vec4(color, alphaMask * fade * 0.94);
  }
`

const sacredBeamVertexShader = `
  varying vec2 vUv;
  varying vec3 vViewNormal;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vViewNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`

const sacredBeamFragmentShader = `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vViewNormal;
  varying vec3 vViewPos;
  void main() {
    float fresnel = pow(abs(dot(normalize(vViewNormal), normalize(vViewPos))), 1.75);
    float lengthFade = smoothstep(0.0, 0.42, vUv.y) * smoothstep(1.0, 0.80, vUv.y);
    float alpha = fresnel * lengthFade * uOpacity;
    gl_FragColor = vec4(uColor, alpha);
  }
`

function seededNoise(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function RotundaLecternAndLetter({
  portraitTexture,
  letterRevealed,
  onRevealLetter,
  materials,
  activeInZone,
}: {
  portraitTexture: THREE.Texture
  letterRevealed: boolean
  onRevealLetter: () => void
  materials: MuseumMaterialLibrary
  activeInZone: boolean
}) {
  const { travertine, brass, walnut } = materials
  const gl = useThree((s) => s.gl)
  const [hovered, setHovered] = useState(false)
  const [dissolving, setDissolving] = useState(false)
  const dissolveRef = useRef(0)
  const beamStrengthRef = useRef(0.32)
  const openTimerRef = useRef<number | null>(null)
  const leftLightRef = useRef<THREE.PointLight>(null)
  const letterTex = useMemo(createMuseumLetterTexture, [])

  useEffect(() => () => letterTex.dispose(), [letterTex])

  useEffect(() => {
    return () => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto'
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hovered])

  const photoMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: portraitTexture },
          uDissolve: { value: 0 },
          uBeam: { value: 0.32 },
          uVisible: { value: 1 },
        },
        vertexShader: photoVertexShader,
        fragmentShader: photoFragmentShader,
        transparent: true,
        depthWrite: false,
      }),
    [portraitTexture],
  )

  const particleMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: portraitTexture },
          uDissolve: { value: 0 },
          uBeam: { value: 0.32 },
          uPixelRatio: { value: Math.min(2, gl.getPixelRatio()) },
        },
        vertexShader: particleVertexShader,
        fragmentShader: particleFragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
      }),
    [gl, portraitTexture],
  )

  const beamMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color('#ffe8bc') },
          uOpacity: { value: 0.14 },
        },
        vertexShader: sacredBeamVertexShader,
        fragmentShader: sacredBeamFragmentShader,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    [],
  )

  const particleGeometry = useMemo(() => {
    const cols = 48
    const rows = 62
    const count = cols * rows
    const width = 1.76
    const height = 2.38
    const rand = seededNoise(6042)

    const positions = new Float32Array(count * 3)
    const uvs = new Float32Array(count * 2)
    const seeds = new Float32Array(count * 3)

    let idx = 0
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const u = (c + rand()) / cols
        const v = (r + rand()) / rows
        positions[idx * 3] = (u - 0.5) * width
        positions[idx * 3 + 1] = (v - 0.5) * height
        positions[idx * 3 + 2] = 0.018

        uvs[idx * 2] = u
        uvs[idx * 2 + 1] = v

        seeds[idx * 3] = rand()
        seeds[idx * 3 + 1] = rand()
        seeds[idx * 3 + 2] = rand()
        idx += 1
      }
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('aUv', new THREE.BufferAttribute(uvs, 2))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3))
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0.6, 0.3, 0), 3.6)
    return geo
  }, [])

  // Diagonal sacred beam coming from top-left (-1.95, 1.4, 0.65) onto the portrait & particles
  const beamTransform = useMemo(() => {
    const start = new THREE.Vector3(-1.95, 1.4, 0.65)
    const end = new THREE.Vector3(0.35, -0.3, 0.12)
    const mid = start.clone().add(end).multiplyScalar(0.5)
    const dir = start.clone().sub(end).normalize()
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
    const len = start.distanceTo(end) + 1.2
    return { position: mid, quaternion: quat, length: len }
  }, [])

  useEffect(() => {
    return () => {
      photoMaterial.dispose()
      particleMaterial.dispose()
      beamMaterial.dispose()
      particleGeometry.dispose()
    }
  }, [beamMaterial, particleGeometry, particleMaterial, photoMaterial])

  useFrame((_, delta) => {
    const active = letterRevealed || dissolving
    if (active) {
      dissolveRef.current = Math.min(1, dissolveRef.current + delta / 2.35)
    }

    const dissolvingNow = active && dissolveRef.current < 0.96
    const targetBeam = dissolvingNow ? 1.15 : active ? 0.38 : 0.32
    beamStrengthRef.current = THREE.MathUtils.damp(beamStrengthRef.current, targetBeam, 4.2, delta)

    photoMaterial.uniforms.uDissolve.value = dissolveRef.current
    photoMaterial.uniforms.uBeam.value = beamStrengthRef.current
    particleMaterial.uniforms.uDissolve.value = dissolveRef.current
    particleMaterial.uniforms.uBeam.value = beamStrengthRef.current
    beamMaterial.uniforms.uOpacity.value = activeInZone ? 0.08 + beamStrengthRef.current * 0.15 : 0.02

    if (leftLightRef.current) {
      leftLightRef.current.intensity = activeInZone ? 5 + beamStrengthRef.current * 14 : 1.5
    }
  })

  function handleTrigger() {
    if (dissolving || letterRevealed) {
      onRevealLetter()
      return
    }
    setDissolving(true)
    if (openTimerRef.current !== null) window.clearTimeout(openTimerRef.current)
    openTimerRef.current = window.setTimeout(() => {
      openTimerRef.current = null
      onRevealLetter()
    }, 2150)
  }

  return (
    <group position={[-32.5, 5.4, -7.0]}>
      <ContactShadow position={[0, 0.004, 0]} scale={[7.8, 7.8]} opacity={0.62} />
      {/* Circular travertine & brass sanctuary dais */}
      <mesh position={[0, 0.06, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[3.4, 3.6, 0.12, 48]} />
        <meshStandardMaterial
          map={travertine.map}
          normalMap={travertine.normalMap}
          roughnessMap={travertine.roughnessMap}
          color="#ebe0cf"
          roughness={0.56}
        />
      </mesh>
      <mesh position={[0, 0.125, 0]}>
        <cylinderGeometry args={[3.42, 3.42, 0.015, 48]} />
        <meshStandardMaterial map={brass.map} metalness={0.94} roughness={0.22} />
      </mesh>

      {/* Sculptural marble-and-brass architectural easel / lectern */}
      <PbrBox size={[0.72, 1.08, 0.48]} position={[0, 0.66, 0]} pbr={travertine} color="#ece2d1" />
      <PbrBox size={[1.45, 0.06, 0.66]} position={[0, 1.22, 0]} pbr={walnut} color="#493122" />

      {/* Freestanding museum portrait frame (dissolves left-to-right into Thanos particles lit from the left) */}
      <group
        position={[0, 2.55, 0]}
        rotation={[0, Math.PI / 2, 0]}
        onClick={(e) => {
          e.stopPropagation()
          handleTrigger()
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
      >
        <mesh position={[0, 0, -0.04]} castShadow>
          <boxGeometry args={[1.95, 2.58, 0.07]} />
          <meshStandardMaterial
            map={brass.map}
            metalness={0.93}
            roughness={0.24}
            color={hovered ? '#eed29c' : '#c9a972'}
          />
        </mesh>
        {/* Full letter panel underneath */}
        <mesh position={[0, 0, 0.002]}>
          <planeGeometry args={[1.78, 2.4]} />
          <meshStandardMaterial map={letterTex} roughness={0.62} />
        </mesh>
        {/* Interactive left-to-right disintegrating portrait */}
        <mesh position={[0, 0, 0.014]} material={photoMaterial}>
          <planeGeometry args={[1.76, 2.38]} />
        </mesh>
        {/* GPU Thanos disintegration dust cloud drifting rightward */}
        <points geometry={particleGeometry} material={particleMaterial} frustumCulled={false} />
        {/* Sacred light ray sweeping in from upper-left illuminating portrait & particles */}
        <mesh
          position={beamTransform.position}
          quaternion={beamTransform.quaternion}
          material={beamMaterial}
          renderOrder={4}
        >
          <cylinderGeometry args={[0.16, 1.55, beamTransform.length, 32, 1, true]} />
        </mesh>
        <pointLight
          ref={leftLightRef}
          position={[-1.75, 1.05, 0.9]}
          color="#ffe6b5"
          intensity={activeInZone ? 9 : 1.5}
          distance={9}
          decay={2}
        />
      </group>

      <pointLight
        position={[2.4, 3.8, 0]}
        color="#fff1d8"
        intensity={activeInZone ? 15 : 3}
        distance={14}
        decay={2}
      />
    </group>
  )
}

export function IntimacyRotundaWing({
  materials,
  portraitTexture,
  rotundaDoorOpen,
  rotundaDoorAngleRef,
  onToggleRotundaDoor,
  letterRevealed,
  onRevealLetter,
  activeInIntimacy,
  activeInRotunda,
}: {
  materials: MuseumMaterialLibrary
  portraitTexture: THREE.Texture
  rotundaDoorOpen: boolean
  rotundaDoorAngleRef: MutableRefObject<number>
  onToggleRotundaDoor: () => void
  letterRevealed: boolean
  onRevealLetter: () => void
  activeInIntimacy: boolean
  activeInRotunda: boolean
}) {
  const {
    plaster: plasterPbr,
    terrazzo: terrazzoPbr,
    limestone: limestonePbr,
    oak: oakPbr,
    walnut: walnutPbr,
    travertine: travertinePbr,
    brass: brassPbr,
    linen: linenPbr,
    basalt: basaltPbr,
  } = materials

  const floorY = 5.4
  const intimacyH = 4.6
  const rotundaH = 12.5

  const intimacyNarrative =
    museumRooms[4]?.narrative ??
    'Tu es devenue bien plus qu’une personne que j’aime. Tu es ma complice, mon amie, ma partenaire, cette personne avec qui je peux rire, discuter et simplement être moi-même.\n\n« Mon amour, ma complice, ma petite sœur affective. »'

  // Octagonal Rotunda perimeter walls centered at [-31.5, -7.0], radius = 9.0 m
  const octCenter: [number, number] = [-31.5, -7.0]
  const octRadius = 9.0
  const octSideLen = 2 * octRadius * Math.tan(Math.PI / 8) + 0.35

  return (
    <group>
      {/* ===================================================================
          ZONE 5 — LA CHAMBRE D'INTIMITÉ (X ∈ [-22.5, -10.0], Z ∈ [-12.0, -2.0], Y = +5.40)
         =================================================================== */}
      {/* Smoked oak floor & tailored linen rug */}
      <PbrBox
        size={[12.5, 0.28, 10.0]}
        position={[-16.25, floorY - 0.14, -7.0]}
        pbr={oakPbr}
        color="#563e2c"
        roughness={0.44}
        clearcoat={0.14}
        castShadow={false}
      />
      <PbrBox
        size={[5.8, 0.025, 4.6]}
        position={[-16.2, floorY + 0.012, -7.0]}
        pbr={linenPbr}
        color="#d7cdbe"
        roughness={0.94}
        castShadow={false}
      />
      {/* Ceiling */}
      <PbrBox
        size={[12.7, 0.3, 10.2]}
        position={[-16.25, floorY + intimacyH + 0.15, -7.0]}
        pbr={plasterPbr}
        color="#dfd3c3"
      />
      {/* East Wall (X = -10.0) & North Wall (Z = -12.0) */}
      <PbrBox size={[0.4, intimacyH, 10.0]} position={[-10.0, floorY + intimacyH / 2, -7.0]} pbr={plasterPbr} color="#dfd2c2" />
      <PbrBox size={[12.5, intimacyH, 0.4]} position={[-16.25, floorY + intimacyH / 2, -12.0]} pbr={walnutPbr} color="#4c3323" />
      {/* Tailored linen drapery folds framing a vertical violet lancet on North wall */}
      {[-17.2, -16.8, -14.4, -14.0].map((dx, i) => (
        <PbrBox
          key={`drape-${i}`}
          size={[0.28, intimacyH - 0.3, 0.22]}
          position={[dx, floorY + intimacyH / 2 - 0.1, -11.68]}
          pbr={linenPbr}
          color="#cfc3b3"
          roughness={0.92}
        />
      ))}
      <mesh position={[-15.6, floorY + 2.35, -11.76]}>
        <planeGeometry args={[0.42, 3.5]} />
        <meshBasicMaterial color="#9e78db" toneMapped={false} />
      </mesh>
      <pointLight position={[-15.6, floorY + 2.4, -10.9]} color="#b48de8" intensity={activeInIntimacy ? 4.5 : 1} distance={8} decay={2} />

      {/* Low walnut & linen architectural sofa */}
      <group position={[-16.2, floorY, -10.3]}>
        <PbrBox size={[3.2, 0.12, 1.05]} position={[0, 0.24, 0]} pbr={walnutPbr} color="#4a3222" />
        <PbrBox size={[3.0, 0.24, 0.96]} position={[0, 0.42, 0.02]} pbr={linenPbr} color="#e2d9cb" roughness={0.92} />
        <PbrBox size={[3.0, 0.42, 0.18]} position={[0, 0.68, -0.38]} pbr={linenPbr} color="#ddd4c5" roughness={0.92} />
      </group>

      <BaseboardRun length={9.6} position={[-10.22, floorY, -7.0]} rotationY={-Math.PI / 2} pbr={walnutPbr} color="#463022" />

      {/* Recessed Walnut & Brass Audiovisual Installation (Salle 5 — Chambre d'Intimité) */}
      <ArchitecturalWallScreen roomId="intimacy" materials={materials} />

      <MuseumPlaque
        eyebrow="Chapitre V · My Person"
        title="La chambre de nos liens"
        body={intimacyNarrative}
        position={[-18.2, floorY + 2.0, -2.24]}
        rotationY={0}
        width={4.1}
        height={2.4}
        brassPbr={brassPbr}
      />

      {/* West Wall (X = -22.5) with Monumental 4.20 m Double Oak & Brass Rotunda Doors */}
      <PbrBox size={[0.44, intimacyH, 3.75]} position={[-22.5, floorY + intimacyH / 2, -10.125]} pbr={limestonePbr} color="#d6cab7" />
      <PbrBox size={[0.44, intimacyH, 3.75]} position={[-22.5, floorY + intimacyH / 2, -3.875]} pbr={limestonePbr} color="#d6cab7" />
      <PbrBox size={[0.44, intimacyH - 4.1, 2.5]} position={[-22.5, floorY + 4.1 + (intimacyH - 4.1) / 2, -7.0]} pbr={limestonePbr} color="#d6cab7" />
      <InteriorSwingDoor
        position={[-22.5, floorY, -7.0]}
        rotationY={Math.PI}
        width={2.5}
        height={4.1}
        doubleLeaf
        openTarget={rotundaDoorOpen}
        doorAngleRef={rotundaDoorAngleRef}
        onToggle={onToggleRotundaDoor}
        leafPbr={oakPbr}
        leafColor="#4c3626"
        brassPbr={brassPbr}
        thresholdPbr={limestonePbr}
        swingDir={1}
      />

      <WallSconce position={[-10.22, floorY + 2.35, -7.0]} rotationY={-Math.PI / 2} brassPbr={brassPbr} intensity={activeInIntimacy ? 6 : 1.5} />
      <pointLight position={[-16.2, floorY + 3.8, -6.8]} color="#ffead0" intensity={activeInIntimacy ? 14 : 2.5} distance={15} decay={2} />

      {/* ===================================================================
          ZONE 6 — LA ROTONDE ZÉNITHALE & SALON DE LA LETTRE
          (Centered at [-31.5, -7.0], Y = +5.40, H = 12.50 m)
         =================================================================== */}
      {/* Octagonal Terrazzo Floor + Inlaid Basalt & Brass Compass Medallion */}
      <mesh position={[octCenter[0], floorY - 0.14, octCenter[1]]} receiveShadow>
        <cylinderGeometry args={[octRadius + 0.5, octRadius + 0.5, 0.28, 8]} />
        <meshPhysicalMaterial
          map={terrazzoPbr.map}
          normalMap={terrazzoPbr.normalMap}
          roughnessMap={terrazzoPbr.roughnessMap}
          color="#e4dac9"
          roughness={0.26}
          clearcoat={0.48}
          clearcoatRoughness={0.14}
        />
      </mesh>
      <mesh position={[-32.5, floorY + 0.004, -7.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[3.75, 4.95, 64]} />
        <meshStandardMaterial map={basaltPbr.map} color="#282a30" roughness={0.42} metalness={0.1} />
      </mesh>
      <mesh position={[-32.5, floorY + 0.006, -7.0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.94, 5.02, 64]} />
        <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.22} />
      </mesh>

      {/* 7 of the 8 Octagonal Rotunda Walls (leaving East face i=0 at X=-22.5 for Zone 5 doors) */}
      {Array.from({ length: 8 }, (_, i) => {
        if (i === 0) return null
        const angle = (i / 8) * Math.PI * 2
        const wx = octCenter[0] + Math.cos(angle) * octRadius
        const wz = octCenter[1] + Math.sin(angle) * octRadius
        return (
          <group key={`oct-wall-${i}`} position={[wx, floorY, wz]} rotation={[0, -angle + Math.PI / 2, 0]}>
            <PbrBox
              size={[octSideLen, rotundaH, 0.44]}
              position={[0, rotundaH / 2, 0]}
              pbr={i === 4 ? limestonePbr : plasterPbr}
              color={i === 4 ? '#e3d8c6' : '#ece4d7'}
            />
            {/* Travertine structural pier at each vertex */}
            <PbrBox
              size={[0.56, rotundaH, 0.56]}
              position={[octSideLen / 2, rotundaH / 2, 0]}
              pbr={travertinePbr}
              color="#ded2bf"
            />
            <BaseboardRun length={octSideLen - 0.3} position={[0, 0, -0.22]} rotationY={Math.PI} pbr={limestonePbr} />
            {i === 3 && <ArchitecturalWallScreen roomId="rotunda" materials={materials} />}
          </group>
        )
      })}

      {/* East Rotunda face wall above/beside Zone 5 doors (closing upper octant Y = 10.0 -> 17.9) */}
      <PbrBox
        size={[0.44, rotundaH - intimacyH, octSideLen]}
        position={[-22.5, floorY + intimacyH + (rotundaH - intimacyH) / 2, -7.0]}
        pbr={plasterPbr}
        color="#ece4d7"
      />

      {/* Monumental Zenithal Oculus Skylight, 8 Coffered Dome Ribs & Dichroic Violet Crown */}
      <mesh position={[octCenter[0], floorY + rotundaH + 0.1, octCenter[1]]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.4, octRadius + 0.6, 8]} />
        <meshStandardMaterial map={plasterPbr.map} color="#ede5d8" side={THREE.DoubleSide} />
      </mesh>
      {/* 8 Radial Limestone Dome Ribs converging toward the oculus lantern */}
      {Array.from({ length: 8 }, (_, i) => {
        const angle = (i / 8) * Math.PI * 2 + Math.PI / 8
        const midR = 6.6
        const rx = octCenter[0] + Math.cos(angle) * midR
        const rz = octCenter[1] + Math.sin(angle) * midR
        return (
          <group key={`rib-${i}`} position={[rx, floorY + rotundaH - 0.22, rz]} rotation={[0, -angle, 0.16]}>
            <PbrBox size={[4.7, 0.34, 0.36]} position={[0, 0, 0]} pbr={travertinePbr} color="#dfd3bf" />
          </group>
        )
      })}
      {/* Molded brass cornice ring at upper drum */}
      <mesh position={[octCenter[0], floorY + rotundaH - 0.45, octCenter[1]]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[8.55, 8.85, 8]} />
        <meshStandardMaterial map={brassPbr.map} metalness={0.92} roughness={0.26} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[octCenter[0], floorY + rotundaH + 0.35, octCenter[1]]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[4.5, 48]} />
        <meshBasicMaterial color="#fff4df" toneMapped={false} />
      </mesh>
      {/* Subtle violet dichroic skylight ring */}
      <mesh position={[octCenter[0], floorY + rotundaH - 0.15, octCenter[1]]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.05, 4.42, 48]} />
        <meshPhysicalMaterial
          color="#a87ce8"
          emissive="#8a5ed4"
          emissiveIntensity={0.45}
          roughness={0.12}
          clearcoat={1}
          transparent
          opacity={0.72}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Zenithal Golden Sunbeam Shaft descending onto the Lectern */}
      <ArchitecturalLightShaft
        position={[-32.0, floorY + 7.2, -7.0]}
        topRadius={2.8}
        bottomRadius={4.6}
        height={10.2}
        color="#fff0d4"
        opacity={activeInRotunda ? 0.055 : 0.015}
      />

      {/* Sculpted Monumental WINA Relief on West Limestone Apse Wall */}
      <ReliefText
        text="WINA"
        size={1.25}
        depth={0.1}
        color="#c6a26d"
        position={[-40.1, floorY + 6.4, -7.0]}
        rotation={[0, Math.PI / 2, 0]}
      />
      <ReliefText
        text="HAPPY BIRTHDAY, MY FAVORITE PERSON."
        size={0.21}
        depth={0.025}
        color="#8a6c44"
        position={[-40.1, floorY + 4.9, -7.0]}
        rotation={[0, Math.PI / 2, 0]}
      />

      {/* Central Architectural Lectern, Interactive Dissolving Portrait & Full Museum Letter */}
      <RotundaLecternAndLetter
        portraitTexture={portraitTexture}
        letterRevealed={letterRevealed}
        onRevealLetter={onRevealLetter}
        materials={materials}
        activeInZone={activeInRotunda}
      />

      <pointLight
        position={[-31.5, floorY + 10.5, -7.0]}
        color="#ffefd6"
        intensity={activeInRotunda ? 28 : 4}
        distance={26}
        decay={2}
      />
    </group>
  )
}
