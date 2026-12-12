import { useEffect, useMemo, useRef, useState } from 'react'
import type { MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { museumRooms } from '../../../data/museum'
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
import {
  InstancedGardenPlantings,
  RealisticGardenTree,
  type BedRect,
} from './BotanicalGarden'

function createEveningSkyTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  const sky = ctx.createLinearGradient(0, 0, 0, 512)
  sky.addColorStop(0, '#16213e')
  sky.addColorStop(0.55, '#27345a')
  sky.addColorStop(0.84, '#433862')
  sky.addColorStop(1, '#5d4a6c')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 1024, 512)

  // Soft evening cloud wisps catching 21:00 horizon glow
  ctx.fillStyle = 'rgba(205, 185, 224, 0.08)'
  ctx.beginPath()
  ctx.ellipse(320, 220, 240, 32, 0.06, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(720, 175, 210, 26, -0.04, 0, Math.PI * 2)
  ctx.fill()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function StraightStairRun({
  count,
  rise,
  run,
  startPos,
  dirAxis,
  width,
  treadPbr,
  brassPbr,
}: {
  count: number
  rise: number
  run: number
  startPos: [number, number, number]
  dirAxis: '+z' | '+x' | '-x'
  width: number
  treadPbr: MuseumMaterialLibrary['travertine']
  brassPbr: MuseumMaterialLibrary['brass']
}) {
  return (
    <group>
      {Array.from({ length: count }, (_, i) => {
        const y = startPos[1] + (i + 0.5) * rise
        const d = (i + 0.5) * run
        let x = startPos[0]
        let z = startPos[2]
        let size: [number, number, number] = [width, Math.abs(rise), run + 0.02]
        let nosingPos: [number, number, number] = [0, 0, 0]
        let nosingSize: [number, number, number] = [width - 0.08, 0.008, 0.022]

        if (dirAxis === '+z') {
          z += d
          nosingPos = [x, startPos[1] + (i + (rise > 0 ? 1 : 0)) * rise + 0.002, z - run / 2 + 0.015]
        } else if (dirAxis === '+x') {
          x += d
          size = [run + 0.02, Math.abs(rise), width]
          nosingSize = [0.022, 0.008, width - 0.08]
          nosingPos = [x - run / 2 + 0.015, startPos[1] + (i + (rise > 0 ? 1 : 0)) * rise + 0.002, z]
        } else {
          x -= d
          size = [run + 0.02, Math.abs(rise), width]
          nosingSize = [0.022, 0.008, width - 0.08]
          nosingPos = [x + run / 2 - 0.015, startPos[1] + (i + (rise > 0 ? 1 : 0)) * rise + 0.002, z]
        }

        return (
          <group key={i}>
            <PbrBox
              size={size}
              position={[x, y, z]}
              pbr={treadPbr}
              color="#ddd2bf"
              roughness={0.62}
            />
            <mesh position={nosingPos}>
              <boxGeometry args={nosingSize} />
              <meshStandardMaterial map={brassPbr.map} metalness={0.92} roughness={0.24} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

function GardenBollardLight({
  position,
  brassPbr,
  activeInZone,
}: {
  position: [number, number, number]
  brassPbr: MuseumMaterialLibrary['brass']
  activeInZone: boolean
}) {
  return (
    <group position={position}>
      <ContactShadow position={[0, 0.004, 0]} scale={[0.55, 0.55]} opacity={0.55} />
      <mesh position={[0, 0.34, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.065, 0.68, 16]} />
        <meshStandardMaterial color="#272421" metalness={0.78} roughness={0.34} />
      </mesh>
      <mesh position={[0, 0.64, 0]}>
        <cylinderGeometry args={[0.058, 0.058, 0.08, 16]} />
        <meshStandardMaterial color="#fff3dc" emissive="#ffd89e" emissiveIntensity={1.6} />
      </mesh>
      <mesh position={[0, 0.69, 0]} castShadow>
        <cylinderGeometry args={[0.068, 0.068, 0.03, 16]} />
        <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.22} />
      </mesh>
      <pointLight
        position={[0, 0.68, 0]}
        color="#ffdba6"
        intensity={activeInZone ? 3.8 : 0.6}
        distance={6.5}
        decay={2}
      />
    </group>
  )
}

function ArchitecturalClock21({
  position,
  brassPbr,
  limestonePbr,
  pulseRef,
  onTriggerPulse,
}: {
  position: [number, number, number]
  brassPbr: MuseumMaterialLibrary['brass']
  limestonePbr: MuseumMaterialLibrary['limestone']
  pulseRef: MutableRefObject<number>
  onTriggerPulse: () => void
}) {
  const [hovered, setHovered] = useState(false)
  const glowMatRef = useRef<THREE.MeshStandardMaterial>(null)

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto'
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hovered])

  useFrame((_, delta) => {
    pulseRef.current = Math.max(0, pulseRef.current - delta * 0.45)
    if (glowMatRef.current) {
      glowMatRef.current.emissiveIntensity = 0.25 + Math.sin(pulseRef.current * Math.PI) * 1.4
    }
  })

  return (
    <group
      position={position}
      rotation={[0, Math.PI / 2, 0]}
      onClick={(e) => {
        e.stopPropagation()
        pulseRef.current = 1
        onTriggerPulse()
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
      }}
      onPointerOut={() => setHovered(false)}
    >
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[1.08, 1.08, 0.08, 48]} />
        <meshStandardMaterial
          map={brassPbr.map}
          metalness={0.93}
          roughness={0.24}
          color={hovered ? '#eed29c' : '#c8a974'}
        />
      </mesh>
      <mesh position={[0, 0, 0.042]}>
        <circleGeometry args={[1.0, 48]} />
        <meshStandardMaterial
          map={limestonePbr.map}
          normalMap={limestonePbr.normalMap}
          color="#dfd3c0"
          roughness={0.62}
        />
      </mesh>
      <mesh position={[0, 0, 0.048]}>
        <ringGeometry args={[0.94, 0.96, 48]} />
        <meshStandardMaterial
          ref={glowMatRef}
          color="#a886db"
          emissive="#8d62d1"
          emissiveIntensity={0.25}
        />
      </mesh>
      {Array.from({ length: 12 }, (_, h) => {
        const angle = (h / 12) * Math.PI * 2
        const r = 0.82
        return (
          <mesh
            key={h}
            position={[Math.sin(angle) * r, Math.cos(angle) * r, 0.052]}
            rotation={[0, 0, -angle]}
          >
            <boxGeometry args={[h % 3 === 0 ? 0.032 : 0.014, h % 3 === 0 ? 0.13 : 0.07, 0.01]} />
            <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.22} />
          </mesh>
        )
      })}
      {/* Hour hand stopped at 9 (21:00) */}
      <mesh position={[-0.28, 0, 0.062]}>
        <boxGeometry args={[0.56, 0.034, 0.015]} />
        <meshStandardMaterial color="#3c2f24" metalness={0.5} roughness={0.36} />
      </mesh>
      {/* Minute hand stopped at 12 (21:00) */}
      <mesh position={[0, 0.37, 0.072]}>
        <boxGeometry args={[0.024, 0.74, 0.015]} />
        <meshStandardMaterial color="#3c2f24" metalness={0.5} roughness={0.36} />
      </mesh>
      <mesh position={[0, 0, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.03, 20]} />
        <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.22} />
      </mesh>
    </group>
  )
}

export function NightReposoirWing({
  materials,
  bronzeDoorOpen,
  bronzeDoorAngleRef,
  onToggleBronzeDoor,
  activeInZone,
}: {
  materials: MuseumMaterialLibrary
  bronzeDoorOpen: boolean
  bronzeDoorAngleRef: MutableRefObject<number>
  onToggleBronzeDoor: () => void
  activeInZone: boolean
}) {
  const {
    plaster: plasterPbr,
    concrete: concretePbr,
    basalt: basaltPbr,
    travertine: travertinePbr,
    oak: oakPbr,
    walnut: walnutPbr,
    brass: brassPbr,
    limestone: limestonePbr,
    linen: linenPbr,
    bark: barkPbr,
    soil: soilPbr,
    waterNormal,
  } = materials

  const eveningSkyTex = useMemo(createEveningSkyTexture, [])
  useEffect(() => () => eveningSkyTex.dispose(), [eveningSkyTex])

  const clockPulseRef = useRef(0)

  useFrame((_, delta) => {
    waterNormal.offset.x += delta * 0.012
    waterNormal.offset.y += delta * 0.008
  })

  const nightNarrative =
    museumRooms[2]?.narrative ??
    'Assis ensemble jusqu’à 21 heures, à parler de tout et de rien. Ce n’était peut-être rien d’extraordinaire pour quelqu’un d’autre. Pour moi, c’est devenu un souvenir précieux.'

  const flowerBeds = useMemo<BedRect[]>(
    () => [
      // North raised garden bed (east of pool, around the tree)
      { xMin: 7.4, xMax: 14.8, zMin: 21.1, zMax: 24.7, y: -3.86 },
      // North-west lush bed beside pool
      { xMin: 0.4, xMax: 2.3, zMin: 21.1, zMax: 24.7, y: -3.86 },
      // South raised flower bed behind & beside bench walkway
      { xMin: 4.5, xMax: 14.8, zMin: 29.8, zMax: 33.0, y: -3.86 },
    ],
    [],
  )

  return (
    <group>
      {/* ===================================================================
          COULOIR B & ESCALIER 2 — DESCENTE VERS LE JARDIN (Y = +4.80 -> -4.20)
         =================================================================== */}
      <PbrBox size={[4.4, 0.28, 2.4]} position={[27.0, 4.8 - 0.14, 10.2]} pbr={limestonePbr} color="#d6cab6" />

      <PbrBox size={[0.42, 15.6, 21.4]} position={[24.8, 3.5, 19.7]} pbr={concretePbr} color="#3a3734" />
      <PbrBox size={[0.42, 15.6, 21.4]} position={[29.2, 3.5, 19.7]} pbr={concretePbr} color="#3a3734" />
      <PbrBox size={[4.8, 15.6, 0.42]} position={[27.0, 3.5, 30.4]} pbr={limestonePbr} color="#d2c6b3" />
      <PbrBox size={[4.8, 0.34, 21.4]} position={[27.0, 11.3, 19.7]} pbr={plasterPbr} color="#e4dbcd" />

      {/* Warm-violet architectural vertical skylight slot on descent */}
      <mesh position={[27.0, 3.2, 30.16]}>
        <planeGeometry args={[0.42, 12.2]} />
        <meshBasicMaterial color="#b48fe8" toneMapped={false} />
      </mesh>
      <pointLight position={[27.0, 4.5, 29.0]} color="#c4a6ed" intensity={activeInZone ? 7 : 1.5} distance={14} decay={2} />

      <StraightStairRun
        count={24}
        rise={-0.1875}
        run={0.29}
        startPos={[27.0, 4.8, 11.4]}
        dirAxis="+z"
        width={4.0}
        treadPbr={travertinePbr}
        brassPbr={brassPbr}
      />
      <PbrBox size={[4.0, 0.28, 1.7]} position={[27.0, 0.3 - 0.14, 19.21]} pbr={limestonePbr} color="#d9cebc" />
      <StraightStairRun
        count={24}
        rise={-0.1875}
        run={0.29}
        startPos={[27.0, 0.3, 20.06]}
        dirAxis="+z"
        width={4.0}
        treadPbr={travertinePbr}
        brassPbr={brassPbr}
      />

      {/* Bottom corridor turning West toward Garden Bronze Door */}
      <PbrBox size={[12.7, 0.28, 3.6]} position={[22.85, -4.2 - 0.14, 28.5]} pbr={limestonePbr} color="#cfc3b0" />
      <PbrBox size={[8.5, 4.0, 0.4]} position={[20.75, -2.2, 26.7]} pbr={plasterPbr} color="#ded4c4" />
      <PbrBox size={[8.5, 4.0, 0.4]} position={[20.75, -2.2, 30.3]} pbr={plasterPbr} color="#ded4c4" />
      <PbrBox size={[8.5, 0.3, 4.0]} position={[20.75, -0.2, 28.5]} pbr={plasterPbr} color="#e5dcd0" />
      <WallSconce position={[21.5, -2.0, 26.92]} rotationY={0} brassPbr={brassPbr} intensity={activeInZone ? 6 : 1.5} />

      {/* ===================================================================
          ZONE 3 — LE JARDIN DU REPOSOIR À 21:00
          (X ∈ [-1.5, 16.5], Z ∈ [20.5, 33.5], Y = -4.20, open sky up to Y = +10.0)
         =================================================================== */}
      {/* East Garden Wall with Patinated Bronze & Glass Garden Door at X = 16.5, Z = 28.5 */}
      <PbrBox size={[0.44, 14.2, 7.0]} position={[16.5, 2.9, 24.0]} pbr={limestonePbr} color="#d9cebc" />
      <PbrBox size={[0.44, 14.2, 4.0]} position={[16.5, 2.9, 31.5]} pbr={limestonePbr} color="#d9cebc" />
      <PbrBox size={[0.44, 11.1, 2.1]} position={[16.5, 4.45, 28.5]} pbr={limestonePbr} color="#d9cebc" />
      <InteriorSwingDoor
        position={[16.5, -4.2, 28.5]}
        rotationY={Math.PI}
        width={2.1}
        height={3.1}
        doubleLeaf
        openTarget={bronzeDoorOpen}
        doorAngleRef={bronzeDoorAngleRef}
        onToggle={onToggleBronzeDoor}
        leafPbr={oakPbr}
        leafColor="#4d3828"
        brassPbr={brassPbr}
        thresholdPbr={limestonePbr}
        swingDir={1}
      />

      {/* Courtyard Limestone Flagstone Paving */}
      <PbrBox
        size={[18.0, 0.3, 13.0]}
        position={[7.5, -4.35, 27.0]}
        pbr={limestonePbr}
        color="#d8ccb8"
        roughness={0.72}
        castShadow={false}
      />
      {/* Warm Smoked-Oak Garden Terrace Platform around the Reposoir Bench */}
      <PbrBox
        size={[5.6, 0.08, 3.6]}
        position={[7.6, -4.16, 27.3]}
        pbr={oakPbr}
        color="#563e2c"
        roughness={0.5}
      />

      {/* --- RAISED LIMESTONE GARDEN PLANTER BEDS & SOIL --- */}
      {/* North-East Bed (houses Tree & Flowers) */}
      <PbrBox size={[8.2, 0.36, 4.0]} position={[11.2, -4.02, 22.9]} pbr={limestonePbr} color="#d4c7b4" />
      <PbrBox size={[7.8, 0.04, 3.6]} position={[11.2, -3.86, 22.9]} pbr={soilPbr} color="#3a2f26" roughness={0.95} />
      {/* North-West Bed beside Reflecting Pool */}
      <PbrBox size={[2.3, 0.36, 4.0]} position={[1.35, -4.02, 22.9]} pbr={limestonePbr} color="#d4c7b4" />
      <PbrBox size={[1.95, 0.04, 3.6]} position={[1.35, -3.86, 22.9]} pbr={soilPbr} color="#3a2f26" roughness={0.95} />
      {/* South Garden Bed */}
      <PbrBox size={[11.2, 0.36, 3.6]} position={[9.8, -4.02, 31.4]} pbr={limestonePbr} color="#d4c7b4" />
      <PbrBox size={[10.8, 0.04, 3.2]} position={[9.8, -3.86, 31.4]} pbr={soilPbr} color="#3a2f26" roughness={0.95} />

      {/* Calm Mirror Garden Reflecting Pool nestled between North Beds (X ∈ [2.5, 7.1], Z ∈ [21.1, 24.7]) */}
      <PbrBox size={[4.8, 0.32, 3.8]} position={[4.8, -4.04, 22.9]} pbr={basaltPbr} color="#26282e" />
      <mesh position={[4.8, -3.86, 22.9]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.4, 3.4]} />
        <meshStandardMaterial
          color="#1e283b"
          normalMap={waterNormal}
          normalScale={new THREE.Vector2(0.14, 0.14)}
          roughness={0.07}
          metalness={0.28}
          envMapIntensity={1.3}
        />
      </mesh>

      {/* --- REAL MULTI-BRANCHING COURTYARD TREE & INSTANCED FLOWERS --- */}
      <RealisticGardenTree
        position={[10.6, -3.86, 23.4]}
        barkPbr={barkPbr}
        activeInZone={activeInZone}
      />
      <InstancedGardenPlantings beds={flowerBeds} />

      {/* Low Brass Garden Bollard Lights illuminating flowers and stone walkway */}
      <GardenBollardLight position={[3.2, -4.2, 25.0]} brassPbr={brassPbr} activeInZone={activeInZone} />
      <GardenBollardLight position={[12.8, -4.2, 25.0]} brassPbr={brassPbr} activeInZone={activeInZone} />
      <GardenBollardLight position={[4.8, -4.2, 29.4]} brassPbr={brassPbr} activeInZone={activeInZone} />
      <GardenBollardLight position={[12.8, -4.2, 29.4]} brassPbr={brassPbr} activeInZone={activeInZone} />

      {/* --- THE REPOSOIR BENCH UNDER THE TREE CANOPY (X = 7.4, Z = 27.4) --- */}
      <group position={[7.4, -4.12, 27.4]}>
        <ContactShadow position={[0, 0.004, 0]} scale={[3.4, 1.5]} opacity={0.62} />
        <PbrBox size={[2.9, 0.11, 0.95]} position={[0, 0.44, 0]} pbr={walnutPbr} color="#523726" roughness={0.42} />
        <PbrBox size={[2.68, 0.09, 0.78]} position={[0, 0.54, -0.04]} pbr={linenPbr} color="#dfd5c5" roughness={0.92} />
        <PbrBox size={[2.68, 0.34, 0.1]} position={[0, 0.74, 0.33]} pbr={linenPbr} color="#dfd5c5" roughness={0.92} />
        <PbrBox size={[2.9, 0.38, 0.09]} position={[0, 0.68, 0.43]} pbr={walnutPbr} color="#523726" />
        {([-1.1, 1.1] as const).map((lx) => (
          <PbrBox key={lx} size={[0.26, 0.38, 0.88]} position={[lx, 0.19, 0]} pbr={limestonePbr} color="#d6cab6" />
        ))}
        {/* Garden Reading Lamp beside the bench */}
        <group position={[-1.95, 0, -0.35]}>
          <ContactShadow position={[0, 0.004, 0]} scale={[0.75, 0.75]} opacity={0.55} />
          <mesh position={[0, 0.02, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.24, 0.04, 24]} />
            <meshStandardMaterial color="#272421" metalness={0.78} roughness={0.34} />
          </mesh>
          <mesh position={[0, 1.12, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.018, 2.2, 16]} />
            <meshStandardMaterial map={brassPbr.map} metalness={0.92} roughness={0.26} />
          </mesh>
          <mesh position={[0, 2.22, 0]}>
            <cylinderGeometry args={[0.24, 0.3, 0.32, 24, 1, true]} />
            <meshStandardMaterial color="#f5ebda" emissive="#ffdba4" emissiveIntensity={1.0} side={THREE.DoubleSide} />
          </mesh>
          <pointLight
            position={[0, 2.0, 0]}
            color="#ffe0ad"
            intensity={activeInZone ? 14 : 2.5}
            distance={14}
            decay={2}
          />
        </group>
      </group>

      {/* --- COURTYARD ARCHITECTURE: IVORY LIMESTONE WALLS, CEDAR BATTENS & OPEN 21:00 SKY --- */}
      {/* North Courtyard Colonnade Wall & Evening Sky Horizon */}
      <mesh position={[7.5, 4.2, 20.15]}>
        <planeGeometry args={[18.0, 12.6]} />
        <meshBasicMaterial map={eveningSkyTex} toneMapped={false} />
      </mesh>
      <PbrBox size={[18.0, 3.2, 0.42]} position={[7.5, -2.6, 20.5]} pbr={limestonePbr} color="#dbd0bd" />
      {Array.from({ length: 7 }, (_, i) => (
        <PbrBox
          key={`pier-n-${i}`}
          size={[0.48, 14.2, 0.54]}
          position={[0.4 + i * 2.4, 2.9, 20.5]}
          pbr={limestonePbr}
          color="#dfd4c2"
        />
      ))}

      {/* South Courtyard Wall (Z = 33.5) with Cedar Timber Trellis Battens */}
      <PbrBox size={[18.2, 14.2, 0.44]} position={[7.5, 2.9, 33.5]} pbr={plasterPbr} color="#e2d8c8" />
      <BaseboardRun length={17.6} position={[7.5, -4.2, 33.24]} rotationY={Math.PI} pbr={limestonePbr} />
      {Array.from({ length: 18 }, (_, i) => {
        const tx = 0.6 + i * 0.85
        if (tx >= 9.65 && tx <= 12.75) return null
        return (
          <PbrBox
            key={`trellis-${i}`}
            size={[0.08, 6.2, 0.08]}
            position={[tx, -0.8, 33.22]}
            pbr={oakPbr}
            color="#5c422e"
          />
        )
      })}
      {/* Recessed Garden Courtyard Audiovisual Installation (Salle 3) */}
      <ArchitecturalWallScreen roomId="garden" materials={materials} />

      {/* Open Evening Sky Glass Canopy Overhead (Y = +10.0) */}
      <mesh position={[7.5, 10.25, 27.0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[18.0, 13.0]} />
        <meshBasicMaterial map={eveningSkyTex} toneMapped={false} />
      </mesh>
      {/* Slender Blackened-Steel Courtyard Roof Trusses */}
      {[-0.2, 3.8, 7.8, 11.8, 15.6].map((tx) => (
        <mesh key={`truss-${tx}`} position={[tx, 9.85, 27.0]} castShadow>
          <boxGeometry args={[0.14, 0.34, 13.0]} />
          <meshStandardMaterial color="#2b2826" metalness={0.76} roughness={0.36} />
        </mesh>
      ))}
      <ArchitecturalLightShaft
        position={[8.4, 3.2, 26.8]}
        topRadius={3.2}
        bottomRadius={5.8}
        height={13.0}
        color="#c6bce8"
        opacity={activeInZone ? 0.036 : 0.01}
      />

      {/* West Limestone Garden Wall (X = -1.5) with Monumental 21:00 Clock & Framed Stair Portal */}
      <PbrBox size={[0.44, 14.2, 5.2]} position={[-1.5, 2.9, 23.1]} pbr={limestonePbr} color="#ddd1bf" />
      <PbrBox size={[0.44, 14.2, 4.4]} position={[-1.5, 2.9, 31.3]} pbr={limestonePbr} color="#ddd1bf" />
      <PbrBox size={[0.44, 10.6, 3.4]} position={[-1.5, 4.7, 27.2]} pbr={limestonePbr} color="#ddd1bf" />
      {/* Travertine piers & oak-brass lintel framing the Garden -> Escalier 3 archway */}
      <PbrBox size={[0.56, 3.6, 0.34]} position={[-1.5, -2.4, 25.32]} pbr={travertinePbr} color="#e5dac7" />
      <PbrBox size={[0.56, 3.6, 0.34]} position={[-1.5, -2.4, 27.88]} pbr={travertinePbr} color="#e5dac7" />
      <PbrBox size={[0.62, 0.28, 3.0]} position={[-1.5, -0.58, 26.6]} pbr={oakPbr} color="#4d3626" />
      <ArchitecturalClock21
        position={[-1.24, -0.3, 27.2]}
        brassPbr={brassPbr}
        limestonePbr={limestonePbr}
        pulseRef={clockPulseRef}
        onTriggerPulse={() => {
          clockPulseRef.current = 1
        }}
      />
      <MuseumPlaque
        eyebrow="Chapitre III · 21:00"
        title="Le jardin du reposoir"
        body={nightNarrative}
        position={[2.0, -2.1, 33.2]}
        rotationY={Math.PI}
        width={4.1}
        height={2.35}
        brassPbr={brassPbr}
      />

      {/* Overhead Evening Courtyard Fill Light */}
      <pointLight
        position={[7.8, 5.6, 26.8]}
        color="#e6e0f8"
        intensity={activeInZone ? 16 : 3}
        distance={24}
        decay={2}
      />

      {/* ===================================================================
          ESCALIER 3 — REMONTÉE ARCHITECTURALE DU JARDIN VERS LE CLOÎTRE
          (X ∈ [-11.5, -1.5], Z ∈ [20.5, 29.0], Y = -4.20 -> +4.80)
         =================================================================== */}
      <PbrBox size={[10.4, 14.2, 0.44]} position={[-6.5, 2.9, 29.0]} pbr={limestonePbr} color="#dcd0be" />
      <PbrBox size={[0.44, 14.2, 8.6]} position={[-11.5, 2.9, 24.7]} pbr={limestonePbr} color="#dcd0be" />
      <PbrBox size={[7.7, 9.0, 0.44]} position={[-7.65, 0.3, 20.5]} pbr={limestonePbr} color="#dcd0be" />
      {/* Baseboard trim along stairwell outer walls */}
      <BaseboardRun length={9.6} position={[-6.5, -4.2, 28.76]} rotationY={Math.PI} pbr={travertinePbr} />

      {/* Luminous Glazed Zenithal Skylight Coffer overhead (Y = +10.0) */}
      <PbrBox size={[10.4, 0.34, 1.5]} position={[-6.5, 10.0, 21.25]} pbr={plasterPbr} color="#e6ddd0" />
      <PbrBox size={[10.4, 0.34, 1.5]} position={[-6.5, 10.0, 28.25]} pbr={plasterPbr} color="#e6ddd0" />
      <PbrBox size={[1.7, 0.34, 5.6]} position={[-10.65, 10.0, 24.75]} pbr={plasterPbr} color="#e6ddd0" />
      <PbrBox size={[1.7, 0.34, 5.6]} position={[-2.35, 10.0, 24.75]} pbr={plasterPbr} color="#e6ddd0" />
      <mesh position={[-6.5, 10.18, 24.75]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[6.8, 5.6]} />
        <meshBasicMaterial color="#f6ecda" toneMapped={false} />
      </mesh>
      {[-8.4, -6.5, -4.6].map((lx) => (
        <PbrBox
          key={`sky-louver-${lx}`}
          size={[0.14, 0.32, 5.6]}
          position={[lx, 9.92, 24.75]}
          pbr={oakPbr}
          color="#513928"
        />
      ))}
      <ArchitecturalLightShaft
        position={[-6.5, 4.5, 24.7]}
        topRadius={2.0}
        bottomRadius={4.2}
        height={10.8}
        color="#fff1d8"
        opacity={activeInZone ? 0.045 : 0.012}
      />

      {/* Central Sculpted Travertine & Oak Spine Balustrade separating the two stair flights */}
      <PbrBox size={[6.0, 9.4, 0.46]} position={[-5.4, 0.45, 24.7]} pbr={travertinePbr} color="#e1d5c2" />
      <PbrBox size={[6.1, 0.1, 0.56]} position={[-5.4, 5.18, 24.7]} pbr={oakPbr} color="#4e3726" />

      {/* FLIGHT 1: Garden (-1.5, -4.2) -> Mid-landing (-9.3, +0.3), pitch -atan2(4.5, 7.8) */}
      <StraightStairRun
        count={25}
        rise={0.18}
        run={0.312}
        startPos={[-1.5, -4.2, 26.6]}
        dirAxis="-x"
        width={2.4}
        treadPbr={travertinePbr}
        brassPbr={brassPbr}
      />
      {/* Solid sloped limestone soffit beneath Flight 1 */}
      <PbrBox
        size={[9.1, 0.32, 2.36]}
        position={[-5.4, -2.18, 26.6]}
        rotation={[0, 0, -Math.atan2(4.5, 7.8)]}
        pbr={limestonePbr}
        color="#d5c9b6"
      />
      {/* Sloped Glass Balustrade + Smoked-Oak Handrail on inner edge of Flight 1 */}
      <group position={[-5.4, -1.95, 25.36]} rotation={[0, 0, -Math.atan2(4.5, 7.8)]}>
        <mesh position={[0, 0.52, 0]}>
          <boxGeometry args={[9.0, 0.96, 0.02]} />
          <meshPhysicalMaterial color="#dce6ea" roughness={0.06} metalness={0.1} clearcoat={1} transparent opacity={0.28} />
        </mesh>
        <PbrBox size={[9.1, 0.055, 0.075]} position={[0, 1.02, 0]} pbr={oakPbr} color="#4b3525" roughness={0.38} />
        <mesh position={[0, 0.985, 0]}>
          <boxGeometry args={[9.08, 0.016, 0.04]} />
          <meshStandardMaterial map={brassPbr.map} metalness={0.93} roughness={0.24} />
        </mesh>
      </group>
      {/* Sloped Glass Balustrade + Smoked-Oak Handrail on outer edge of Flight 1 */}
      <group position={[-5.4, -1.95, 27.84]} rotation={[0, 0, -Math.atan2(4.5, 7.8)]}>
        <mesh position={[0, 0.52, 0]}>
          <boxGeometry args={[9.0, 0.96, 0.02]} />
          <meshPhysicalMaterial color="#dce6ea" roughness={0.06} metalness={0.1} clearcoat={1} transparent opacity={0.28} />
        </mesh>
        <PbrBox size={[9.1, 0.055, 0.075]} position={[0, 1.02, 0]} pbr={oakPbr} color="#4b3525" roughness={0.38} />
        <mesh position={[0, 0.985, 0]}>
          <boxGeometry args={[9.08, 0.016, 0.04]} />
          <meshStandardMaterial map={brassPbr.map} metalness={0.93} roughness={0.24} />
        </mesh>
      </group>

      {/* MID-LANDING (X ∈ [-11.5, -9.3], Z ∈ [21.5, 28.1], Y = +0.30) */}
      <PbrBox size={[2.2, 0.32, 6.7]} position={[-10.4, 0.3 - 0.16, 24.85]} pbr={limestonePbr} color="#dfd3c1" />
      <PbrBox size={[0.3, 4.4, 2.2]} position={[-11.2, 2.2, 24.85]} pbr={travertinePbr} color="#e6dbc9" />

      {/* FLIGHT 2: Mid-landing (-9.3, +0.3) -> Top Landing (-3.8, +4.8), 22 steps, ZERO overlap */}
      <StraightStairRun
        count={22}
        rise={4.5 / 22}
        run={0.25}
        startPos={[-9.3, 0.3, 22.8]}
        dirAxis="+x"
        width={2.4}
        treadPbr={travertinePbr}
        brassPbr={brassPbr}
      />
      {/* Solid sloped limestone soffit beneath Flight 2 */}
      <PbrBox
        size={[7.2, 0.32, 2.36]}
        position={[-6.55, 2.32, 22.8]}
        rotation={[0, 0, Math.atan2(4.5, 5.5)]}
        pbr={limestonePbr}
        color="#d5c9b6"
      />
      {/* Sloped Glass Balustrade + Smoked-Oak Handrail on inner edge of Flight 2 */}
      <group position={[-6.55, 2.55, 24.04]} rotation={[0, 0, Math.atan2(4.5, 5.5)]}>
        <mesh position={[0, 0.52, 0]}>
          <boxGeometry args={[7.1, 0.96, 0.02]} />
          <meshPhysicalMaterial color="#dce6ea" roughness={0.06} metalness={0.1} clearcoat={1} transparent opacity={0.28} />
        </mesh>
        <PbrBox size={[7.2, 0.055, 0.075]} position={[0, 1.02, 0]} pbr={oakPbr} color="#4b3525" roughness={0.38} />
        <mesh position={[0, 0.985, 0]}>
          <boxGeometry args={[7.18, 0.016, 0.04]} />
          <meshStandardMaterial map={brassPbr.map} metalness={0.93} roughness={0.24} />
        </mesh>
      </group>
      {/* Sloped Glass Balustrade + Smoked-Oak Handrail on outer edge of Flight 2 */}
      <group position={[-6.55, 2.55, 21.56]} rotation={[0, 0, Math.atan2(4.5, 5.5)]}>
        <mesh position={[0, 0.52, 0]}>
          <boxGeometry args={[7.1, 0.96, 0.02]} />
          <meshPhysicalMaterial color="#dce6ea" roughness={0.06} metalness={0.1} clearcoat={1} transparent opacity={0.28} />
        </mesh>
        <PbrBox size={[7.2, 0.055, 0.075]} position={[0, 1.02, 0]} pbr={oakPbr} color="#4b3525" roughness={0.38} />
        <mesh position={[0, 0.985, 0]}>
          <boxGeometry args={[7.18, 0.016, 0.04]} />
          <meshStandardMaterial map={brassPbr.map} metalness={0.93} roughness={0.24} />
        </mesh>
      </group>

      {/* TOP LANDING FLUSH WITH FLIGHT 2 & CLOÎTRE PORTAL (X ∈ [-3.8, -1.5], Z ∈ [20.5, 24.4], Y = +4.80) */}
      <PbrBox size={[2.3, 0.3, 3.9]} position={[-2.65, 4.8 - 0.15, 22.45]} pbr={limestonePbr} color="#e4d9c7" />
      {/* Glass & oak guard balustrade overlooking the central stairwell from top landing */}
      <group position={[-2.65, 4.8, 24.36]}>
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[2.24, 0.94, 0.02]} />
          <meshPhysicalMaterial color="#dce6ea" roughness={0.06} metalness={0.1} clearcoat={1} transparent opacity={0.28} />
        </mesh>
        <PbrBox size={[2.3, 0.055, 0.075]} position={[0, 0.99, 0]} pbr={oakPbr} color="#4b3525" />
      </group>

      {/* Warm brass sconces & stairwell lighting along the full climb */}
      <WallSconce position={[-3.2, -1.5, 28.76]} rotationY={Math.PI} brassPbr={brassPbr} intensity={activeInZone ? 6.5 : 1.5} />
      <WallSconce position={[-11.03, 2.25, 24.85]} rotationY={Math.PI / 2} brassPbr={brassPbr} intensity={activeInZone ? 7.5 : 1.5} />
      <WallSconce position={[-7.2, 4.6, 20.74]} rotationY={0} brassPbr={brassPbr} intensity={activeInZone ? 6.5 : 1.5} />
      <pointLight
        position={[-6.5, 8.8, 24.75]}
        color="#ffefd6"
        intensity={activeInZone ? 16 : 3}
        distance={22}
        decay={2}
      />
    </group>
  )
}
