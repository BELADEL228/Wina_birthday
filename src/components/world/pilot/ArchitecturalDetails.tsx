import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { MutableRefObject } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { PbrTextureSet } from './materials'

export function PbrBox({
  size,
  position,
  rotation,
  pbr,
  color = '#ffffff',
  metalness = 0,
  roughness = 0.88,
  aoMapIntensity = 0.55,
  clearcoat = 0,
  clearcoatRoughness = 0.2,
  envMapIntensity = 0.85,
  castShadow = true,
  receiveShadow = true,
}: {
  size: [number, number, number]
  position: [number, number, number]
  rotation?: [number, number, number]
  pbr: PbrTextureSet
  color?: string
  metalness?: number
  roughness?: number
  aoMapIntensity?: number
  clearcoat?: number
  clearcoatRoughness?: number
  envMapIntensity?: number
  castShadow?: boolean
  receiveShadow?: boolean
}) {
  const geometry = useMemo(() => {
    const geo = new THREE.BoxGeometry(size[0], size[1], size[2])
    geo.setAttribute('uv2', geo.attributes.uv)
    return geo
  }, [size[0], size[1], size[2]])

  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh
      geometry={geometry}
      position={position}
      rotation={rotation}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    >
      {clearcoat > 0 ? (
        <meshPhysicalMaterial
          map={pbr.map}
          normalMap={pbr.normalMap}
          roughnessMap={pbr.roughnessMap}
          aoMap={pbr.aoMap}
          aoMapIntensity={aoMapIntensity}
          color={color}
          metalness={metalness}
          roughness={roughness}
          clearcoat={clearcoat}
          clearcoatRoughness={clearcoatRoughness}
          envMapIntensity={envMapIntensity}
        />
      ) : (
        <meshStandardMaterial
          map={pbr.map}
          normalMap={pbr.normalMap}
          roughnessMap={pbr.roughnessMap}
          aoMap={pbr.aoMap}
          aoMapIntensity={aoMapIntensity}
          color={color}
          metalness={metalness}
          roughness={roughness}
          envMapIntensity={envMapIntensity}
        />
      )}
    </mesh>
  )
}

/**
 * Architectural baseboard with a 2.5 cm recessed shadow-gap reveal at the wall junction.
 */
export function BaseboardRun({
  length,
  position,
  rotationY = 0,
  pbr,
  color = '#d9cfbe',
  height = 0.16,
}: {
  length: number
  position: [number, number, number]
  rotationY?: number
  pbr: PbrTextureSet
  color?: string
  height?: number
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Shadow-gap channel */}
      <mesh position={[0, height + 0.014, 0.01]} receiveShadow>
        <boxGeometry args={[length, 0.028, 0.022]} />
        <meshStandardMaterial color="#1f1c19" roughness={0.7} metalness={0.35} />
      </mesh>
      {/* Stone / oak skirting board */}
      <PbrBox
        size={[length, height, 0.036]}
        position={[0, height / 2, 0.018]}
        pbr={pbr}
        color={color}
        roughness={0.74}
        castShadow={false}
      />
    </group>
  )
}

/**
 * Monumental pivot entrance door at X = 0, Z = 0, Y = 0..3.60 m.
 * Swings inward (+X / -Z) around its real brass pivot axis.
 */
export function MonumentalPivotDoor({
  openTarget,
  doorAngleRef,
  onToggle,
  oakPbr,
  brassPbr,
  limestonePbr,
}: {
  openTarget: boolean
  doorAngleRef: MutableRefObject<number>
  onToggle: () => void
  oakPbr: PbrTextureSet
  brassPbr: PbrTextureSet
  limestonePbr: PbrTextureSet
}) {
  const leafGroupRef = useRef<THREE.Group>(null)
  const handleGroupRef = useRef<THREE.Group>(null)
  const [hovered, setHovered] = useState(false)

  const doorWidth = 2.2
  const doorHeight = 3.6
  const doorThick = 0.11
  const pivotOffsetZ = 0.96 // Pivot pin inset from edge (typical monumental pivot door)

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto'
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hovered])

  useFrame((_, delta) => {
    const targetAngle = openTarget ? -1.54 : 0 // ~88.2 deg inward swing toward -Z wall
    doorAngleRef.current = THREE.MathUtils.damp(doorAngleRef.current, targetAngle, 6.2, delta)
    if (leafGroupRef.current) {
      leafGroupRef.current.rotation.y = doorAngleRef.current
    }
    if (handleGroupRef.current) {
      // Subtle mechanical latch pull feedback when opening
      const latch = openTarget ? 0.06 : hovered ? 0.025 : 0
      handleGroupRef.current.position.x = THREE.MathUtils.damp(
        handleGroupRef.current.position.x,
        latch,
        8,
        delta,
      )
    }
  })

  return (
    <group position={[0, 0, 0]}>
      {/* Limestone threshold sill & brass weather strip */}
      <PbrBox
        size={[0.78, 0.036, doorWidth + 0.44]}
        position={[0, 0.018, 0]}
        pbr={limestonePbr}
        color="#d5cab8"
        roughness={0.68}
      />
      <mesh position={[-0.08, 0.039, 0]} receiveShadow>
        <boxGeometry args={[0.04, 0.008, doorWidth + 0.04]} />
        <meshStandardMaterial
          map={brassPbr.map}
          normalMap={brassPbr.normalMap}
          roughnessMap={brassPbr.roughnessMap}
          metalness={0.92}
          roughness={0.26}
        />
      </mesh>

      {/* Deep architectural stone portal casing (chambranle) */}
      {([-1, 1] as const).map((side) => (
        <PbrBox
          key={`jamb-${side}`}
          size={[0.66, doorHeight + 0.18, 0.16]}
          position={[0, doorHeight / 2 + 0.09, side * (doorWidth / 2 + 0.08)]}
          pbr={limestonePbr}
          color="#cfc3b0"
          roughness={0.76}
        />
      ))}
      {/* Molded oak inner frame */}
      {([-1, 1] as const).map((side) => (
        <PbrBox
          key={`oak-jamb-${side}`}
          size={[0.24, doorHeight + 0.04, 0.055]}
          position={[0, doorHeight / 2, side * (doorWidth / 2 + 0.01)]}
          pbr={oakPbr}
          color="#463325"
          roughness={0.44}
        />
      ))}
      {/* Portal header & recessed warm threshold downlight */}
      <PbrBox
        size={[0.68, 0.24, doorWidth + 0.48]}
        position={[0, doorHeight + 0.12, 0]}
        pbr={limestonePbr}
        color="#cfc3b0"
        roughness={0.76}
      />
      <mesh position={[-0.14, doorHeight - 0.005, 0]}>
        <boxGeometry args={[0.08, 0.012, doorWidth - 0.3]} />
        <meshStandardMaterial color="#fff3dc" emissive="#ffd9a0" emissiveIntensity={1.6} />
      </mesh>

      {/* Floor & ceiling brass pivot shoes */}
      <mesh position={[0, 0.045, -pivotOffsetZ]} castShadow>
        <cylinderGeometry args={[0.055, 0.06, 0.02, 24]} />
        <meshStandardMaterial
          map={brassPbr.map}
          normalMap={brassPbr.normalMap}
          metalness={0.92}
          roughness={0.24}
        />
      </mesh>
      <mesh position={[0, doorHeight - 0.015, -pivotOffsetZ]}>
        <cylinderGeometry args={[0.05, 0.05, 0.03, 24]} />
        <meshStandardMaterial
          map={brassPbr.map}
          normalMap={brassPbr.normalMap}
          metalness={0.92}
          roughness={0.24}
        />
      </mesh>

      {/* Rotating pivot door assembly */}
      <group
        ref={leafGroupRef}
        position={[0, 0, -pivotOffsetZ]}
        onClick={(e) => {
          e.stopPropagation()
          onToggle()
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
      >
        {/* Solid smoked-oak lower/main leaf */}
        <PbrBox
          size={[doorThick, doorHeight - 0.04, doorWidth - 0.42]}
          position={[0, doorHeight / 2, pivotOffsetZ - 0.21]}
          pbr={oakPbr}
          color={hovered ? '#553e2d' : '#4a3526'}
          roughness={0.4}
          clearcoat={0.14}
          clearcoatRoughness={0.32}
        />
        {/* Outer stile beyond vision slit */}
        <PbrBox
          size={[doorThick, doorHeight - 0.04, 0.24]}
          position={[0, doorHeight / 2, pivotOffsetZ + doorWidth / 2 - 0.12]}
          pbr={oakPbr}
          color={hovered ? '#553e2d' : '#4a3526'}
          roughness={0.4}
          clearcoat={0.14}
        />
        {/* Top & bottom rails framing the vision slit */}
        <PbrBox
          size={[doorThick, 0.42, 0.18]}
          position={[0, 0.21, pivotOffsetZ + doorWidth / 2 - 0.33]}
          pbr={oakPbr}
          color="#4a3526"
          roughness={0.4}
        />
        <PbrBox
          size={[doorThick, 0.42, 0.18]}
          position={[0, doorHeight - 0.21, pivotOffsetZ + doorWidth / 2 - 0.33]}
          pbr={oakPbr}
          color="#4a3526"
          roughness={0.4}
        />
        {/* Architectural vertical vision slit with blackened steel frame + physical glass */}
        <mesh position={[0, doorHeight / 2, pivotOffsetZ + doorWidth / 2 - 0.33]}>
          <boxGeometry args={[0.018, doorHeight - 0.88, 0.16]} />
          <meshPhysicalMaterial
            color="#e7eef2"
            roughness={0.05}
            metalness={0.12}
            clearcoat={1}
            envMapIntensity={1.4}
            transparent
            opacity={0.34}
          />
        </mesh>
        {/* Brass vertical inlay strip on exterior & interior faces */}
        {([-1, 1] as const).map((face) => (
          <mesh
            key={`inlay-${face}`}
            position={[face * (doorThick / 2 + 0.002), doorHeight / 2, pivotOffsetZ - 0.12]}
          >
            <boxGeometry args={[0.004, doorHeight - 0.28, 0.018]} />
            <meshStandardMaterial
              map={brassPbr.map}
              normalMap={brassPbr.normalMap}
              metalness={0.94}
              roughness={0.22}
            />
          </mesh>
        ))}

        {/* Architectural vertical brass pull handles (both sides) + standoffs */}
        <group ref={handleGroupRef}>
          {([-1, 1] as const).map((side) => {
            const hx = side * (doorThick / 2 + 0.065)
            const hz = pivotOffsetZ + 0.66
            return (
              <group key={`handle-${side}`}>
                <mesh position={[hx, 1.38, hz]} castShadow>
                  <cylinderGeometry args={[0.018, 0.018, 1.45, 20]} />
                  <meshStandardMaterial
                    map={brassPbr.map}
                    normalMap={brassPbr.normalMap}
                    roughnessMap={brassPbr.roughnessMap}
                    metalness={0.95}
                    roughness={0.2}
                    color={hovered ? '#ecd09b' : '#d2b27c'}
                  />
                </mesh>
                {[0.82, 1.94].map((sy) => (
                  <mesh
                    key={sy}
                    position={[side * (doorThick / 2 + 0.032), sy, hz]}
                    rotation={[0, 0, Math.PI / 2]}
                    castShadow
                  >
                    <cylinderGeometry args={[0.014, 0.014, 0.066, 16]} />
                    <meshStandardMaterial color="#b89763" metalness={0.92} roughness={0.26} />
                  </mesh>
                ))}
              </group>
            )
          })}
          {/* Mortise lock faceplate */}
          <mesh position={[0, 1.05, pivotOffsetZ + doorWidth / 2 - 0.002]}>
            <boxGeometry args={[0.036, 0.24, 0.006]} />
            <meshStandardMaterial color="#c4a36e" metalness={0.92} roughness={0.25} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

/**
 * Double steel-and-oak framed glass doors at the Niveau +1 landing (entrance to Couloir A).
 * Both leaves swing smoothly into Couloir A (+X) on their outer brass hinges.
 */
export function DoubleGlassLandingDoors({
  position,
  openTarget,
  doorAngleRef,
  onToggle,
  oakPbr,
  brassPbr,
  limestonePbr,
}: {
  position: [number, number, number]
  openTarget: boolean
  doorAngleRef: MutableRefObject<number>
  onToggle: () => void
  oakPbr: PbrTextureSet
  brassPbr: PbrTextureSet
  limestonePbr: PbrTextureSet
}) {
  const leftLeafRef = useRef<THREE.Group>(null)
  const rightLeafRef = useRef<THREE.Group>(null)
  const [hovered, setHovered] = useState(false)

  const width = 2.4
  const doorHeight = 2.85
  const totalHeight = 3.8
  const leafW = width / 2 - 0.02

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto'
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hovered])

  useFrame((_, delta) => {
    const target = openTarget ? 1.48 : 0
    doorAngleRef.current = THREE.MathUtils.damp(doorAngleRef.current, target, 6.4, delta)
    if (leftLeafRef.current) leftLeafRef.current.rotation.y = -doorAngleRef.current
    if (rightLeafRef.current) rightLeafRef.current.rotation.y = doorAngleRef.current
  })

  return (
    <group position={position}>
      {/* Limestone threshold */}
      <PbrBox
        size={[0.42, 0.03, width + 0.3]}
        position={[0, 0.015, 0]}
        pbr={limestonePbr}
        color="#d8cebd"
        roughness={0.65}
      />
      {/* Oak outer casing */}
      {([-1, 1] as const).map((side) => (
        <PbrBox
          key={`frame-${side}`}
          size={[0.32, totalHeight, 0.12]}
          position={[0, totalHeight / 2, side * (width / 2 + 0.06)]}
          pbr={oakPbr}
          color="#463325"
          roughness={0.44}
        />
      ))}
      <PbrBox
        size={[0.32, 0.12, width + 0.24]}
        position={[0, doorHeight + 0.06, 0]}
        pbr={oakPbr}
        color="#463325"
        roughness={0.44}
      />
      <PbrBox
        size={[0.32, 0.12, width + 0.24]}
        position={[0, totalHeight - 0.06, 0]}
        pbr={oakPbr}
        color="#463325"
        roughness={0.44}
      />

      {/* Glazed transom (imposte) */}
      <mesh position={[0, doorHeight + (totalHeight - doorHeight) / 2, 0]}>
        <boxGeometry args={[0.02, totalHeight - doorHeight - 0.18, width - 0.06]} />
        <meshPhysicalMaterial
          color="#e4edf0"
          roughness={0.05}
          metalness={0.12}
          clearcoat={1}
          envMapIntensity={1.4}
          transparent
          opacity={0.28}
        />
      </mesh>

      {/* Two hinged framed glass leaves */}
      {([-1, 1] as const).map((side) => {
        const hingeZ = side * (width / 2 - 0.01)
        const dir = -side // toward center Z = 0
        const innerOffset = dir * leafW
        const leafCenterZ = dir * (leafW / 2)
        const handleZ = dir * (leafW - 0.11)
        return (
          <group
            key={`leaf-${side}`}
            ref={side < 0 ? leftLeafRef : rightLeafRef}
            position={[0, 0, hingeZ]}
            onClick={(e) => {
              e.stopPropagation()
              onToggle()
            }}
            onPointerOver={(e) => {
              e.stopPropagation()
              setHovered(true)
            }}
            onPointerOut={() => setHovered(false)}
          >
            {/* Outer & inner stiles */}
            <mesh position={[0, doorHeight / 2, dir * 0.045]} castShadow>
              <boxGeometry args={[0.065, doorHeight - 0.04, 0.09]} />
              <meshStandardMaterial color={hovered ? '#332e2a' : '#252220'} metalness={0.72} roughness={0.34} />
            </mesh>
            <mesh position={[0, doorHeight / 2, innerOffset - dir * 0.035]} castShadow>
              <boxGeometry args={[0.065, doorHeight - 0.04, 0.07]} />
              <meshStandardMaterial color={hovered ? '#332e2a' : '#252220'} metalness={0.72} roughness={0.34} />
            </mesh>
            {/* Top & bottom rails */}
            <mesh position={[0, 0.09, leafCenterZ]} castShadow>
              <boxGeometry args={[0.065, 0.18, leafW]} />
              <meshStandardMaterial color="#252220" metalness={0.72} roughness={0.34} />
            </mesh>
            <mesh position={[0, doorHeight - 0.07, leafCenterZ]} castShadow>
              <boxGeometry args={[0.065, 0.14, leafW]} />
              <meshStandardMaterial color="#252220" metalness={0.72} roughness={0.34} />
            </mesh>
            {/* Clear laminated glass */}
            <mesh position={[0, doorHeight / 2, leafCenterZ]}>
              <boxGeometry args={[0.018, doorHeight - 0.34, leafW - 0.15]} />
              <meshPhysicalMaterial
                color="#e5edf0"
                roughness={0.05}
                metalness={0.12}
                clearcoat={1}
                envMapIntensity={1.4}
                transparent
                opacity={0.28}
              />
            </mesh>
            {/* Brass hinges */}
            {[0.38, 1.42, 2.48].map((hy) => (
              <mesh key={hy} position={[-0.036, hy, dir * 0.01]}>
                <cylinderGeometry args={[0.012, 0.012, 0.11, 14]} />
                <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.22} />
              </mesh>
            ))}
            {/* Brass vertical pull handles (both faces) */}
            {([-1, 1] as const).map((face) => (
              <group key={face}>
                <mesh position={[face * 0.072, 1.25, handleZ]} castShadow>
                  <cylinderGeometry args={[0.014, 0.014, 0.95, 16]} />
                  <meshStandardMaterial
                    map={brassPbr.map}
                    metalness={0.95}
                    roughness={0.2}
                    color={hovered ? '#eed29c' : '#d2b27c'}
                  />
                </mesh>
                {[0.88, 1.62].map((sy) => (
                  <mesh key={sy} position={[face * 0.042, sy, handleZ]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.01, 0.01, 0.06, 12]} />
                    <meshStandardMaterial color="#bfa06c" metalness={0.92} roughness={0.24} />
                  </mesh>
                ))}
              </group>
            ))}
          </group>
        )
      })}
    </group>
  )
}

function createSkyBackdropTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  const sky = ctx.createLinearGradient(0, 0, 0, 512)
  sky.addColorStop(0, '#8baac1')
  sky.addColorStop(0.5, '#d6dce0')
  sky.addColorStop(0.85, '#ead8bf')
  sky.addColorStop(1, '#d1c2af')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 1024, 512)

  // Soft distant museum wing / courtyard wall silhouette
  ctx.fillStyle = 'rgba(105, 98, 90, 0.28)'
  ctx.fillRect(0, 380, 1024, 132)
  ctx.fillStyle = 'rgba(155, 145, 132, 0.34)'
  ctx.fillRect(120, 325, 310, 55)
  ctx.fillRect(610, 340, 290, 40)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Recessed architectural window bay with stone sill, blackened steel mullions, physical glass,
 * and subtle amethyst-violet upper transom glass.
 */
export function ArchitecturalWindowBay({
  position,
  width,
  height,
  limestonePbr,
  brassPbr,
}: {
  position: [number, number, number]
  width: number
  height: number
  limestonePbr: PbrTextureSet
  brassPbr: PbrTextureSet
}) {
  const skyTex = useMemo(createSkyBackdropTexture, [])
  useEffect(() => () => skyTex.dispose(), [skyTex])

  const bays = 4
  const bayW = width / bays

  return (
    <group position={position}>
      {/* Exterior daylight sky backdrop outside the glazing */}
      <mesh position={[0, 0, 0.65]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[width + 1.4, height + 0.8]} />
        <meshBasicMaterial map={skyTex} toneMapped={false} />
      </mesh>

      {/* Stone sill & head reveal */}
      <PbrBox
        size={[width + 0.4, 0.16, 0.56]}
        position={[0, -height / 2 - 0.08, -0.06]}
        pbr={limestonePbr}
        color="#d7cbb9"
        roughness={0.62}
      />
      <PbrBox
        size={[width + 0.4, 0.16, 0.52]}
        position={[0, height / 2 + 0.08, -0.04]}
        pbr={limestonePbr}
        color="#d7cbb9"
        roughness={0.74}
      />

      {/* Perimeter blackened-steel frame */}
      {([-1, 1] as const).map((side) => (
        <mesh key={`jamb-${side}`} position={[side * (width / 2), 0, 0.06]} castShadow>
          <boxGeometry args={[0.1, height, 0.18]} />
          <meshStandardMaterial color="#242220" metalness={0.75} roughness={0.34} />
        </mesh>
      ))}

      {/* Vertical steel mullions with thin interior brass glazing bead */}
      {[-1, 0, 1].map((idx) => (
        <group key={`mullion-${idx}`} position={[idx * bayW, 0, 0.06]}>
          <mesh castShadow>
            <boxGeometry args={[0.07, height, 0.2]} />
            <meshStandardMaterial color="#242220" metalness={0.78} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0, -0.105]}>
            <boxGeometry args={[0.024, height, 0.014]} />
            <meshStandardMaterial
              map={brassPbr.map}
              metalness={0.92}
              roughness={0.24}
            />
          </mesh>
        </group>
      ))}

      {/* Horizontal transom bar separating lower clear glass from upper violet-tinted band */}
      <mesh position={[0, height * 0.28, 0.06]} castShadow>
        <boxGeometry args={[width, 0.065, 0.18]} />
        <meshStandardMaterial color="#242220" metalness={0.75} roughness={0.34} />
      </mesh>

      {/* Main clear glass panes */}
      <mesh position={[0, -height * 0.11, 0.06]}>
        <planeGeometry args={[width - 0.08, height * 0.76]} />
        <meshPhysicalMaterial
          color="#e2edf0"
          roughness={0.05}
          metalness={0.12}
          clearcoat={1}
          envMapIntensity={1.45}
          transparent
          opacity={0.24}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Subtle violet dichroic upper transom band */}
      <mesh position={[0, height * 0.39, 0.06]}>
        <planeGeometry args={[width - 0.08, height * 0.2]} />
        <meshPhysicalMaterial
          color="#8f63cf"
          roughness={0.08}
          metalness={0.14}
          clearcoat={1}
          envMapIntensity={1.3}
          transparent
          opacity={0.48}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  )
}

/**
 * Architectural museum wall sconce casting upward and downward warm light cones.
 */
export function WallSconce({
  position,
  rotationY = 0,
  brassPbr,
  intensity = 6,
}: {
  position: [number, number, number]
  rotationY?: number
  brassPbr: PbrTextureSet
  intensity?: number
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Backplate */}
      <mesh position={[0, 0, 0.012]} castShadow>
        <boxGeometry args={[0.11, 0.34, 0.024]} />
        <meshStandardMaterial color="#24211e" metalness={0.72} roughness={0.36} />
      </mesh>
      {/* Brass body */}
      <mesh position={[0, 0, 0.065]} castShadow>
        <cylinderGeometry args={[0.042, 0.042, 0.28, 20]} />
        <meshStandardMaterial
          map={brassPbr.map}
          normalMap={brassPbr.normalMap}
          metalness={0.93}
          roughness={0.24}
        />
      </mesh>
      {/* Top & bottom warm diffusers */}
      {([-1, 1] as const).map((dir) => (
        <mesh key={dir} position={[0, dir * 0.142, 0.065]}>
          <cylinderGeometry args={[0.036, 0.036, 0.01, 16]} />
          <meshStandardMaterial color="#fff1d8" emissive="#ffd9a0" emissiveIntensity={1.8} />
        </mesh>
      ))}
      {intensity >= 4 && (
        <pointLight position={[0, 0, 0.24]} color="#ffe6c2" intensity={intensity} distance={7.5} decay={2} />
      )}
    </group>
  )
}

function createPlaqueCanvasTexture(eyebrow: string, title: string, body: string, dark = false) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 640
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = dark ? '#1f1c19' : '#efe7da'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.strokeStyle = dark ? '#b89864' : '#b79b6f'
  ctx.lineWidth = 3
  ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56)

  ctx.fillStyle = dark ? '#d7b982' : '#7b5f3d'
  ctx.font = '600 22px Inter, "Segoe UI", sans-serif'
  ctx.fillText(eyebrow.toUpperCase(), 76, 102)

  ctx.fillStyle = dark ? '#f4ede1' : '#26201b'
  ctx.font = '400 50px Georgia, serif'
  ctx.fillText(title, 76, 174)

  ctx.fillStyle = dark ? '#d8cfc0' : '#3a3128'
  ctx.font = '400 29px Georgia, serif'
  const maxWidth = canvas.width - 152
  const lineHeight = 44
  let y = 256

  for (const para of body.split('\n')) {
    if (!para.trim()) {
      y += 22
      continue
    }
    let line = ''
    for (const word of para.split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word
      if (ctx.measureText(candidate).width > maxWidth && line) {
        ctx.fillText(line, 76, y)
        y += lineHeight
        line = word
      } else {
        line = candidate
      }
    }
    if (line) {
      ctx.fillText(line, 76, y)
      y += lineHeight
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

/**
 * Framed architectural wall plaque behind museum glass.
 */
export function MuseumPlaque({
  eyebrow,
  title,
  body,
  position,
  rotationY = 0,
  width = 3.2,
  height = 2.0,
  dark = false,
  brassPbr,
}: {
  eyebrow: string
  title: string
  body: string
  position: [number, number, number]
  rotationY?: number
  width?: number
  height?: number
  dark?: boolean
  brassPbr: PbrTextureSet
}) {
  const tex = useMemo(
    () => createPlaqueCanvasTexture(eyebrow, title, body, dark),
    [body, dark, eyebrow, title],
  )
  useEffect(() => () => tex.dispose(), [tex])

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Brass bevel frame */}
      <mesh position={[0, 0, 0.025]} castShadow receiveShadow>
        <boxGeometry args={[width + 0.09, height + 0.09, 0.05]} />
        <meshStandardMaterial
          map={brassPbr.map}
          normalMap={brassPbr.normalMap}
          metalness={0.86}
          roughness={0.28}
        />
      </mesh>
      {/* Printed linen / dark plate */}
      <mesh position={[0, 0, 0.053]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={tex} roughness={0.68} metalness={0.02} />
      </mesh>
      {/* Museum glass sheet */}
      <mesh position={[0, 0, 0.068]}>
        <planeGeometry args={[width + 0.02, height + 0.02]} />
        <meshPhysicalMaterial
          color="#ffffff"
          roughness={0.06}
          metalness={0.05}
          clearcoat={0.9}
          transparent
          opacity={0.09}
        />
      </mesh>
    </group>
  )
}

/**
 * Reusable solid architectural interior door (single or double leaf) with casing,
 * threshold sill, brass hinges, vertical pull handles, and real damped swing.
 */
export function InteriorSwingDoor({
  position,
  rotationY = 0,
  width = 2.0,
  height = 3.0,
  doubleLeaf = true,
  openTarget,
  doorAngleRef,
  onToggle,
  leafPbr,
  leafColor = '#4a3526',
  leafMetalness = 0.05,
  leafRoughness = 0.42,
  brassPbr,
  thresholdPbr,
  swingDir = 1,
}: {
  position: [number, number, number]
  rotationY?: number
  width?: number
  height?: number
  doubleLeaf?: boolean
  openTarget: boolean
  doorAngleRef: MutableRefObject<number>
  onToggle: () => void
  leafPbr: PbrTextureSet
  leafColor?: string
  leafMetalness?: number
  leafRoughness?: number
  brassPbr: PbrTextureSet
  thresholdPbr: PbrTextureSet
  swingDir?: 1 | -1
}) {
  const leafARef = useRef<THREE.Group>(null)
  const leafBRef = useRef<THREE.Group>(null)
  const [hovered, setHovered] = useState(false)
  const thick = 0.085

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto'
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hovered])

  useFrame((_, delta) => {
    const target = openTarget ? 1.48 : 0
    doorAngleRef.current = THREE.MathUtils.damp(doorAngleRef.current, target, 6.4, delta)
    if (doubleLeaf) {
      if (leafARef.current) leafARef.current.rotation.y = -doorAngleRef.current * swingDir
      if (leafBRef.current) leafBRef.current.rotation.y = doorAngleRef.current * swingDir
    } else if (leafARef.current) {
      leafARef.current.rotation.y = -doorAngleRef.current * swingDir
    }
  })

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Stone threshold & brass strip */}
      <PbrBox
        size={[0.42, 0.028, width + 0.28]}
        position={[0, 0.014, 0]}
        pbr={thresholdPbr}
        color="#cfc4b2"
        roughness={0.68}
      />
      <mesh position={[0, 0.03, 0]}>
        <boxGeometry args={[0.025, 0.005, width]} />
        <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.22} />
      </mesh>
      {/* Jambs & lintel casing */}
      {([-1, 1] as const).map((side) => (
        <PbrBox
          key={side}
          size={[0.38, height + 0.14, 0.12]}
          position={[0, height / 2 + 0.07, side * (width / 2 + 0.06)]}
          pbr={thresholdPbr}
          color="#bfb3a0"
          roughness={0.74}
        />
      ))}
      <PbrBox
        size={[0.4, 0.16, width + 0.24]}
        position={[0, height + 0.08, 0]}
        pbr={thresholdPbr}
        color="#bfb3a0"
        roughness={0.74}
      />

      {doubleLeaf ? (
        ([-1, 1] as const).map((side) => {
          const leafW = width / 2 - 0.015
          const hingeZ = side * (width / 2 - 0.01)
          const dir = -side
          return (
            <group
              key={side}
              ref={side < 0 ? leafARef : leafBRef}
              position={[0, 0, hingeZ]}
              onClick={(e) => {
                e.stopPropagation()
                onToggle()
              }}
              onPointerOver={(e) => {
                e.stopPropagation()
                setHovered(true)
              }}
              onPointerOut={() => setHovered(false)}
            >
              <PbrBox
                size={[thick, height - 0.03, leafW]}
                position={[0, height / 2, dir * (leafW / 2)]}
                pbr={leafPbr}
                color={leafColor}
                metalness={leafMetalness}
                roughness={leafRoughness}
              />
              {/* Brass hinges */}
              {[0.38, height * 0.5, height - 0.35].map((hy) => (
                <mesh key={hy} position={[swingDir * (thick / 2 + 0.006), hy, dir * 0.01]}>
                  <cylinderGeometry args={[0.012, 0.012, 0.1, 12]} />
                  <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.22} />
                </mesh>
              ))}
              {/* Pull handles on both faces */}
              {([-1, 1] as const).map((face) => (
                <mesh key={face} position={[face * (thick / 2 + 0.048), 1.25, dir * (leafW - 0.12)]} castShadow>
                  <cylinderGeometry args={[0.013, 0.013, 0.9, 14]} />
                  <meshStandardMaterial
                    map={brassPbr.map}
                    metalness={0.95}
                    roughness={0.2}
                    color={hovered ? '#eed29c' : '#d2b27c'}
                  />
                </mesh>
              ))}
            </group>
          )
        })
      ) : (
        <group
          ref={leafARef}
          position={[0, 0, -(width / 2 - 0.01)]}
          onClick={(e) => {
            e.stopPropagation()
            onToggle()
          }}
          onPointerOver={(e) => {
            e.stopPropagation()
            setHovered(true)
          }}
          onPointerOut={() => setHovered(false)}
        >
          <PbrBox
            size={[thick, height - 0.03, width - 0.02]}
            position={[0, height / 2, (width - 0.02) / 2]}
            pbr={leafPbr}
            color={leafColor}
            metalness={leafMetalness}
            roughness={leafRoughness}
          />
          {[0.38, height * 0.5, height - 0.35].map((hy) => (
            <mesh key={hy} position={[swingDir * (thick / 2 + 0.006), hy, 0.01]}>
              <cylinderGeometry args={[0.012, 0.012, 0.1, 12]} />
              <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.22} />
            </mesh>
          ))}
          {([-1, 1] as const).map((face) => (
            <mesh key={face} position={[face * (thick / 2 + 0.048), 1.25, width - 0.16]} castShadow>
              <cylinderGeometry args={[0.014, 0.014, 0.95, 14]} />
              <meshStandardMaterial
                map={brassPbr.map}
                metalness={0.95}
                roughness={0.2}
                color={hovered ? '#eed29c' : '#d2b27c'}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  )
}

let sharedContactShadowTex: THREE.CanvasTexture | null = null
function getContactShadowTexture() {
  if (sharedContactShadowTex) return sharedContactShadowTex
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62)
  grad.addColorStop(0, 'rgba(14, 10, 8, 0.55)')
  grad.addColorStop(0.55, 'rgba(14, 10, 8, 0.24)')
  grad.addColorStop(1, 'rgba(14, 10, 8, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  sharedContactShadowTex = new THREE.CanvasTexture(canvas)
  return sharedContactShadowTex
}

/**
 * Soft architectural ground contact shadow under furniture, steles, benches, and pedestals.
 */
export function ContactShadow({
  position,
  scale = [1.4, 1.0],
  opacity = 0.65,
}: {
  position: [number, number, number]
  scale?: [number, number]
  opacity?: number
}) {
  const tex = useMemo(getContactShadowTexture, [])
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <planeGeometry args={scale} />
      <meshBasicMaterial
        map={tex}
        transparent
        opacity={opacity}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-1}
      />
    </mesh>
  )
}

let sharedLightShaftTex: THREE.CanvasTexture | null = null
function getLightShaftTexture() {
  if (sharedLightShaftTex) return sharedLightShaftTex
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.0)')
  grad.addColorStop(0.14, 'rgba(255, 255, 255, 0.9)')
  grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.35)')
  grad.addColorStop(1, 'rgba(255, 255, 255, 0.0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 64, 256)
  sharedLightShaftTex = new THREE.CanvasTexture(canvas)
  return sharedLightShaftTex
}

/**
 * Subtle volumetric skylight/oculus light shaft in real interior air.
 */
export function ArchitecturalLightShaft({
  position,
  rotation = [0, 0, 0],
  topRadius = 1.6,
  bottomRadius = 3.8,
  height = 9.0,
  color = '#fff2dc',
  opacity = 0.048,
}: {
  position: [number, number, number]
  rotation?: [number, number, number]
  topRadius?: number
  bottomRadius?: number
  height?: number
  color?: string
  opacity?: number
}) {
  const tex = useMemo(getLightShaftTexture, [])
  return (
    <mesh position={position} rotation={rotation} renderOrder={2}>
      <cylinderGeometry args={[topRadius, bottomRadius, height, 24, 1, true]} />
      <meshBasicMaterial
        map={tex}
        color={color}
        transparent
        opacity={opacity}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

function createCartelTexture(label: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#efe7da'
  ctx.fillRect(0, 0, 512, 128)
  ctx.strokeStyle = '#b99d70'
  ctx.lineWidth = 3
  ctx.strokeRect(8, 8, 496, 112)
  ctx.fillStyle = '#332a22'
  ctx.font = '400 32px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, 256, 66)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Gallery photograph in a deep walnut & brass frame with textured passe-partout,
 * anti-reflective museum glass, optional brass picture-rail lamp, and mini wall cartel.
 */
export function FramedMuseumArtwork({
  texture,
  position,
  rotationY = 0,
  width = 1.65,
  height = 2.05,
  walnutPbr,
  brassPbr,
  linenPbr,
  pictureLight = true,
  cartelLabel,
  onInspect,
}: {
  texture: THREE.Texture
  position: [number, number, number]
  rotationY?: number
  width?: number
  height?: number
  walnutPbr: PbrTextureSet
  brassPbr: PbrTextureSet
  linenPbr: PbrTextureSet
  pictureLight?: boolean
  cartelLabel?: string
  onInspect?: () => void
}) {
  const [hovered, setHovered] = useState(false)
  const cartelTex = useMemo(() => (cartelLabel ? createCartelTexture(cartelLabel) : null), [cartelLabel])
  useEffect(() => () => cartelTex?.dispose(), [cartelTex])

  useEffect(() => {
    if (!onInspect) return
    document.body.style.cursor = hovered ? 'pointer' : 'auto'
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hovered, onInspect])

  const image = texture.image as HTMLImageElement | undefined
  const aspect = image && image.naturalWidth && image.naturalHeight ? image.naturalWidth / image.naturalHeight : 0.78
  const innerW = width - 0.34
  const innerH = height - 0.34
  const printW = aspect >= innerW / innerH ? innerW : innerH * aspect
  const printH = aspect >= innerW / innerH ? innerW / aspect : innerH

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        if (!onInspect) return
        e.stopPropagation()
        onInspect()
      }}
      onPointerOver={(e) => {
        if (!onInspect) return
        e.stopPropagation()
        setHovered(true)
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Walnut shadow-box frame */}
      <PbrBox
        size={[width + 0.14, height + 0.14, 0.075]}
        position={[0, 0, 0.038]}
        pbr={walnutPbr}
        color={hovered ? '#6b4934' : '#513726'}
        roughness={0.4}
      />
      {/* Brass inner fillet */}
      <mesh position={[0, 0, 0.068]}>
        <boxGeometry args={[width - 0.04, height - 0.04, 0.02]} />
        <meshStandardMaterial map={brassPbr.map} metalness={0.92} roughness={0.26} />
      </mesh>
      {/* Museum linen passe-partout */}
      <PbrBox
        size={[width - 0.08, height - 0.08, 0.015]}
        position={[0, 0, 0.074]}
        pbr={linenPbr}
        color="#f0e9dd"
        roughness={0.92}
        castShadow={false}
      />
      {/* Photographic print */}
      <mesh position={[0, 0, 0.084]}>
        <planeGeometry args={[printW, printH]} />
        <meshStandardMaterial map={texture} roughness={0.42} metalness={0.02} />
      </mesh>
      {/* Anti-reflective museum glass */}
      <mesh position={[0, 0, 0.095]}>
        <planeGeometry args={[width - 0.06, height - 0.06]} />
        <meshPhysicalMaterial
          color="#ffffff"
          roughness={0.05}
          metalness={0.05}
          clearcoat={0.9}
          transparent
          opacity={0.08}
        />
      </mesh>
      {/* Brushed brass gallery picture-rail light */}
      {pictureLight && (
        <group position={[0, height / 2 + 0.22, 0]}>
          <mesh position={[0, 0, 0.02]} castShadow>
            <boxGeometry args={[0.18, 0.05, 0.04]} />
            <meshStandardMaterial map={brassPbr.map} metalness={0.92} roughness={0.24} />
          </mesh>
          <mesh position={[0, 0, 0.15]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 0.26, 12]} />
            <meshStandardMaterial map={brassPbr.map} metalness={0.92} roughness={0.24} />
          </mesh>
          <mesh position={[0, 0, 0.28]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.024, 0.024, Math.min(0.85, width * 0.56), 16]} />
            <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.22} />
          </mesh>
          <mesh position={[0, -0.022, 0.28]}>
            <boxGeometry args={[Math.min(0.8, width * 0.52), 0.008, 0.024]} />
            <meshStandardMaterial color="#fff3dc" emissive="#ffd9a0" emissiveIntensity={1.9} />
          </mesh>
        </group>
      )}
      {/* Mini museum cartel beside lower edge */}
      {cartelTex && (
        <mesh position={[0, -height / 2 - 0.19, 0.012]}>
          <planeGeometry args={[0.72, 0.18]} />
          <meshStandardMaterial map={cartelTex} roughness={0.62} />
        </mesh>
      )}
    </group>
  )
}

function LoadedLoungeChair({ modelPath }: { modelPath: string }) {
  const gltf = useLoader(GLTFLoader, modelPath)
  const { chair, scale, offset } = useMemo(() => {
    const cloned = gltf.scene.clone(true)
    cloned.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true
        obj.receiveShadow = true
      }
    })
    const box = new THREE.Box3().setFromObject(cloned)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    const s = 0.86 / Math.max(0.01, size.y)
    return {
      chair: cloned,
      scale: s,
      offset: [-center.x * s, -box.min.y * s, -center.z * s] as [number, number, number],
    }
  }, [gltf.scene])

  return <primitive object={chair} scale={scale} position={offset} />
}

/**
 * Non-blocking GLTF museum armchair wrapped in its own Suspense boundary so Frame 1 renders immediately.
 */
export function LazyLoungeChair({
  modelPath,
  position,
  rotationY = 0,
}: {
  modelPath: string
  position: [number, number, number]
  rotationY?: number
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <ContactShadow position={[0, 0.004, 0]} scale={[1.45, 1.45]} opacity={0.58} />
      <Suspense fallback={null}>
        <LoadedLoungeChair modelPath={modelPath} />
      </Suspense>
    </group>
  )
}
