import { useEffect, useMemo } from 'react'
import type { MutableRefObject } from 'react'
import * as THREE from 'three'
import { museumRooms } from '../../../data/museum'
import { galleryChairPath } from '../PhotorealisticGallery'
import {
  ArchitecturalLightShaft,
  ArchitecturalWindowBay,
  BaseboardRun,
  ContactShadow,
  DoubleGlassLandingDoors,
  LazyLoungeChair,
  MonumentalPivotDoor,
  MuseumPlaque,
  PbrBox,
  WallSconce,
} from './ArchitecturalDetails'
import { ArchitecturalWallScreen } from '../audiovisual/ArchitecturalWallScreen'
import { GrandStaircase } from './GrandStaircase'
import {
  type MuseumMaterialLibrary,
  type PbrTextureSet,
} from './materials'

function TravertineStele({
  roman,
  position,
  rotationY = 0,
  travertinePbr,
  brassPbr,
}: {
  roman: string
  position: [number, number, number]
  rotationY?: number
  travertinePbr: PbrTextureSet
  brassPbr: PbrTextureSet
}) {
  const numeralTex = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 128
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#e5dac6'
    ctx.fillRect(0, 0, 256, 128)
    ctx.fillStyle = '#6f5534'
    ctx.font = '400 62px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(roman, 128, 66)
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [roman])

  useEffect(() => () => numeralTex.dispose(), [numeralTex])

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <ContactShadow position={[0, 0.004, 0]} scale={[0.92, 0.68]} opacity={0.62} />
      {/* Blackened steel shadow plinth */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.56, 0.08, 0.34]} />
        <meshStandardMaterial color="#211e1b" metalness={0.72} roughness={0.38} />
      </mesh>
      {/* Travertine monolith */}
      <PbrBox
        size={[0.48, 2.35, 0.24]}
        position={[0, 0.08 + 1.175, 0]}
        pbr={travertinePbr}
        color="#ece2d1"
        roughness={0.62}
      />
      {/* Brass vertical spine inlay */}
      <mesh position={[0, 1.25, 0.123]}>
        <boxGeometry args={[0.018, 2.1, 0.008]} />
        <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.22} />
      </mesh>
      {/* Roman numeral stone-brass medallion */}
      <mesh position={[0, 2.1, 0.124]}>
        <planeGeometry args={[0.32, 0.16]} />
        <meshStandardMaterial map={numeralTex} roughness={0.58} />
      </mesh>
      <mesh position={[0, 2.44, 0]}>
        <boxGeometry args={[0.49, 0.016, 0.25]} />
        <meshStandardMaterial map={brassPbr.map} metalness={0.93} roughness={0.24} />
      </mesh>
    </group>
  )
}

export function VestibulePilot({
  materials,
  doorOpen,
  doorAngleRef,
  onToggleDoor,
  upperDoorOpen,
  upperDoorAngleRef,
  onToggleUpperDoor,
  onAdvanceStairs,
}: {
  materials: MuseumMaterialLibrary
  doorOpen: boolean
  doorAngleRef: MutableRefObject<number>
  onToggleDoor: () => void
  upperDoorOpen: boolean
  upperDoorAngleRef: MutableRefObject<number>
  onToggleUpperDoor: () => void
  onAdvanceStairs: () => void
}) {
  const {
    plaster: plasterPbr,
    terrazzo: terrazzoPbr,
    limestone: limestonePbr,
    oak: oakPbr,
    concrete: concretePbr,
    brass: brassPbr,
    travertine: travertinePbr,
  } = materials

  const chapterNarrative =
    museumRooms[0]?.narrative ??
    'Certaines personnes entrent dans nos vies sans qu’on sache encore quelle place elles finiront par y occuper. Six ans plus tard, je mesure la beauté du chemin parcouru.'

  const roomHeight = 11.5

  return (
    <group>
      {/* ===================================================================
          ZONE 0 — PARVIS COUVERT & SEUIL EXTÉRIEUR (X ∈ [-9.5, 0], Y = 0)
         =================================================================== */}
      {/* Exterior limestone plaza paving */}
      <PbrBox
        size={[10.2, 0.24, 11.0]}
        position={[-5.1, -0.12, 0]}
        pbr={limestonePbr}
        color="#d3c7b4"
        roughness={0.76}
        castShadow={false}
      />
      {/* Architectural dark concrete curb & side bench wall */}
      {([-1, 1] as const).map((side) => (
        <PbrBox
          key={`curb-${side}`}
          size={[9.2, 0.48, 0.46]}
          position={[-4.6, 0.24, side * 4.5]}
          pbr={concretePbr}
          color="#322f2c"
          roughness={0.86}
        />
      ))}
      {/* Cantilevered dark concrete canopy (auvent) with smoked oak soffit */}
      <PbrBox
        size={[7.4, 0.34, 7.6]}
        position={[-3.7, 4.82, 0]}
        pbr={concretePbr}
        color="#2a2725"
        roughness={0.84}
      />
      <PbrBox
        size={[6.9, 0.06, 7.0]}
        position={[-3.55, 4.62, 0]}
        pbr={oakPbr}
        color="#4d3727"
        roughness={0.48}
      />
      {/* Canopy recessed warm linear lights */}
      {[-5.2, -2.2].map((lx) => (
        <mesh key={lx} position={[lx, 4.585, 0]}>
          <boxGeometry args={[0.06, 0.015, 5.2]} />
          <meshStandardMaterial color="#fff3dc" emissive="#ffdba3" emissiveIntensity={1.5} />
        </mesh>
      ))}
      {/* Canopy architectural steel/concrete columns */}
      {([-1, 1] as const).map((side) => (
        <PbrBox
          key={`col-${side}`}
          size={[0.32, 4.64, 0.32]}
          position={[-6.7, 2.32, side * 3.3]}
          pbr={concretePbr}
          color="#2c2927"
          roughness={0.82}
        />
      ))}
      {/* Subtle exterior facade stone return & museum title plaque */}
      <MuseumPlaque
        eyebrow="Musée Privé · Entrée"
        title="WINA : BEYOND WORDS"
        body="Six années d'histoire, d'architecture et de souvenirs."
        position={[-0.28, 1.9, -2.55]}
        rotationY={-Math.PI / 2}
        width={2.15}
        height={1.25}
        dark
        brassPbr={brassPbr}
      />
      <WallSconce position={[-0.28, 2.85, 2.25]} rotationY={-Math.PI / 2} brassPbr={brassPbr} intensity={5} />

      {/* ===================================================================
          FACADE & MONUMENTAL PIVOT ENTRANCE DOOR (X = 0)
         =================================================================== */}
      {/* Exterior/interior dividing facade wall (X = 0, Z ∈ [-6.2, +6.2]) */}
      <PbrBox
        size={[0.54, roomHeight, 5.1]}
        position={[0, roomHeight / 2, -3.65]}
        pbr={limestonePbr}
        color="#d7cbb8"
        roughness={0.78}
      />
      <PbrBox
        size={[0.54, roomHeight, 5.1]}
        position={[0, roomHeight / 2, 3.65]}
        pbr={limestonePbr}
        color="#d7cbb8"
        roughness={0.78}
      />
      <PbrBox
        size={[0.54, roomHeight - 3.6, 2.2]}
        position={[0, 3.6 + (roomHeight - 3.6) / 2, 0]}
        pbr={limestonePbr}
        color="#d7cbb8"
        roughness={0.78}
      />

      <MonumentalPivotDoor
        openTarget={doorOpen}
        doorAngleRef={doorAngleRef}
        onToggle={onToggleDoor}
        oakPbr={oakPbr}
        brassPbr={brassPbr}
        limestonePbr={limestonePbr}
      />

      {/* ===================================================================
          ZONE 1 — VESTIBULE DES SIX ANNÉES (X ∈ [0, 14.5], Z ∈ [-6.2, 6.2])
         =================================================================== */}
      {/* Polished Terrazzo floor with clearcoat reflections */}
      <PbrBox
        size={[14.5, 0.26, 12.4]}
        position={[7.25, -0.13, 0]}
        pbr={terrazzoPbr}
        color="#dfd6c7"
        roughness={0.28}
        clearcoat={0.46}
        clearcoatRoughness={0.14}
        envMapIntensity={1.0}
        castShadow={false}
      />
      {/* Brass floor expansion inlay strips guiding the nave */}
      {([-1.6, 1.6] as const).map((rz) => (
        <mesh key={rz} position={[7.0, 0.003, rz]} receiveShadow>
          <boxGeometry args={[12.8, 0.004, 0.022]} />
          <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.24} />
        </mesh>
      ))}

      {/* --- SOUTH WALL (Z = +6.2) with Recessed Daylight Window Bay --- */}
      {/* Lower ashlar limestone dado (Y = 0..3.2) */}
      <PbrBox
        size={[14.5, 3.2, 0.42]}
        position={[7.25, 1.6, 6.2]}
        pbr={limestonePbr}
        color="#ddd1bf"
        roughness={0.76}
      />
      {/* Upper plaster wall framing the 8.4 m window bay (X ∈ [2.6, 11.0], Y ∈ [4.6, 7.8]) */}
      <PbrBox
        size={[2.6, roomHeight - 3.2, 0.42]}
        position={[1.3, 3.2 + (roomHeight - 3.2) / 2, 6.2]}
        pbr={plasterPbr}
        color="#eae2d5"
        roughness={0.84}
      />
      <PbrBox
        size={[3.5, roomHeight - 3.2, 0.42]}
        position={[12.75, 3.2 + (roomHeight - 3.2) / 2, 6.2]}
        pbr={plasterPbr}
        color="#eae2d5"
        roughness={0.84}
      />
      <PbrBox
        size={[8.4, 1.4, 0.42]}
        position={[6.8, 3.9, 6.2]}
        pbr={plasterPbr}
        color="#eae2d5"
        roughness={0.84}
      />
      <PbrBox
        size={[8.4, roomHeight - 7.8, 0.42]}
        position={[6.8, 7.8 + (roomHeight - 7.8) / 2, 6.2]}
        pbr={plasterPbr}
        color="#eae2d5"
        roughness={0.84}
      />
      <ArchitecturalWindowBay
        position={[6.8, 6.2, 6.2]}
        width={8.4}
        height={3.2}
        limestonePbr={limestonePbr}
        brassPbr={brassPbr}
      />

      {/* --- NORTH WALL (Z = -6.2, X ∈ [0, 5.6]) + STAIR HALL ENCLOSURE --- */}
      <PbrBox
        size={[5.6, roomHeight, 0.42]}
        position={[2.8, roomHeight / 2, -6.2]}
        pbr={plasterPbr}
        color="#e8dfd2"
        roughness={0.84}
      />
      {/* Stair Hall West Wall (X = 5.6, Z ∈ [-11.1, -6.2]) */}
      <PbrBox
        size={[0.42, roomHeight, 4.9]}
        position={[5.6, roomHeight / 2, -8.65]}
        pbr={limestonePbr}
        color="#ded2c0"
        roughness={0.78}
      />
      {/* Stair Hall North Wall (Z = -11.1, split for violet slit window at X = 7.4) */}
      <PbrBox
        size={[1.6, roomHeight, 0.42]}
        position={[6.4, roomHeight / 2, -11.1]}
        pbr={limestonePbr}
        color="#ded2c0"
        roughness={0.78}
      />
      <PbrBox
        size={[9.88, roomHeight, 0.42]}
        position={[12.56, roomHeight / 2, -11.1]}
        pbr={limestonePbr}
        color="#ded2c0"
        roughness={0.78}
      />
      <PbrBox
        size={[0.44, 2.5, 0.42]}
        position={[7.4, 1.25, -11.1]}
        pbr={limestonePbr}
        color="#ded2c0"
        roughness={0.78}
      />
      <PbrBox
        size={[0.44, 2.8, 0.42]}
        position={[7.4, 10.1, -11.1]}
        pbr={limestonePbr}
        color="#ded2c0"
        roughness={0.78}
      />

      {/* --- EAST WALL (X = 14.5, Z ∈ [-4.6, +6.2]) & STAIR HALL EAST WALL (X = 17.5) --- */}
      <PbrBox
        size={[0.42, roomHeight, 10.8]}
        position={[14.5, roomHeight / 2, 0.8]}
        pbr={plasterPbr}
        color="#eae2d5"
        roughness={0.84}
      />
      {/* Return wall closing Mezzanine edge to Stair Hall East Wall */}
      <PbrBox
        size={[3.0, roomHeight, 0.36]}
        position={[16.0, roomHeight / 2, -7.2]}
        pbr={plasterPbr}
        color="#e6ddd0"
        roughness={0.84}
      />
      {/* Stair Hall East Wall around Double Glass Landing Doors (X = 17.5, Z ∈ [-11.1, -7.2]) */}
      <PbrBox
        size={[0.42, 4.8, 4.0]}
        position={[17.5, 2.4, -9.1]}
        pbr={limestonePbr}
        color="#d8ccb9"
        roughness={0.78}
      />
      <PbrBox
        size={[0.42, roomHeight - 4.8, 0.8]}
        position={[17.5, 4.8 + (roomHeight - 4.8) / 2, -10.7]}
        pbr={plasterPbr}
        color="#eae2d5"
        roughness={0.84}
      />
      <PbrBox
        size={[0.42, roomHeight - 4.8, 0.8]}
        position={[17.5, 4.8 + (roomHeight - 4.8) / 2, -7.5]}
        pbr={plasterPbr}
        color="#eae2d5"
        roughness={0.84}
      />
      <PbrBox
        size={[0.42, roomHeight - 8.6, 2.4]}
        position={[17.5, 8.6 + (roomHeight - 8.6) / 2, -9.1]}
        pbr={plasterPbr}
        color="#eae2d5"
        roughness={0.84}
      />
      <DoubleGlassLandingDoors
        position={[17.5, 4.8, -9.1]}
        openTarget={upperDoorOpen}
        doorAngleRef={upperDoorAngleRef}
        onToggle={onToggleUpperDoor}
        oakPbr={oakPbr}
        brassPbr={brassPbr}
        limestonePbr={limestonePbr}
      />

      {/* --- BASEBOARDS & SHADOW-GAP MOULDINGS --- */}
      <BaseboardRun length={14.1} position={[7.25, 0, 5.98]} rotationY={Math.PI} pbr={limestonePbr} />
      <BaseboardRun length={5.3} position={[2.8, 0, -5.98]} rotationY={0} pbr={limestonePbr} />
      <BaseboardRun length={10.4} position={[14.28, 0, 0.8]} rotationY={-Math.PI / 2} pbr={limestonePbr} />
      <BaseboardRun length={4.8} position={[0.28, 0, -3.65]} rotationY={Math.PI / 2} pbr={limestonePbr} />
      <BaseboardRun length={4.8} position={[0.28, 0, 3.65]} rotationY={Math.PI / 2} pbr={limestonePbr} />

      {/* Horizontal brass dado reveal at Y = 3.20 m */}
      <mesh position={[7.25, 3.22, 5.98]}>
        <boxGeometry args={[14.2, 0.025, 0.03]} />
        <meshStandardMaterial map={brassPbr.map} metalness={0.92} roughness={0.26} />
      </mesh>
      <mesh position={[14.28, 3.22, 0.8]}>
        <boxGeometry args={[0.03, 0.025, 10.5]} />
        <meshStandardMaterial map={brassPbr.map} metalness={0.92} roughness={0.26} />
      </mesh>

      {/* --- MONUMENTAL CEILING & SKYLIGHT LOUVERS (Y = 11.5) --- */}
      {/* Solid perimeter ceiling slabs */}
      <PbrBox size={[2.5, 0.35, 12.6]} position={[1.25, roomHeight + 0.17, 0]} pbr={plasterPbr} color="#ede5d9" />
      <PbrBox size={[5.5, 0.35, 17.5]} position={[14.9, roomHeight + 0.17, -2.3]} pbr={plasterPbr} color="#ede5d9" />
      <PbrBox size={[10.5, 0.35, 2.8]} position={[7.5, roomHeight + 0.17, 4.9]} pbr={plasterPbr} color="#ede5d9" />
      <PbrBox size={[10.5, 0.35, 2.6]} position={[7.5, roomHeight + 0.17, -9.9]} pbr={plasterPbr} color="#ede5d9" />
      {/* Skylight glowing sky-glass plenum above louvers */}
      <mesh position={[7.4, roomHeight + 0.55, -2.5]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[10.4, 12.2]} />
        <meshBasicMaterial color="#fff4e0" toneMapped={false} />
      </mesh>
      {/* Smoked oak & limestone ceiling brise-soleil louvers casting shadow stripes */}
      {Array.from({ length: 11 }, (_, i) => {
        const lx = 2.6 + i * 0.96
        return (
          <PbrBox
            key={`louver-${i}`}
            size={[0.14, 0.55, 12.0]}
            position={[lx, roomHeight - 0.18, -2.5]}
            pbr={oakPbr}
            color="#553f2e"
            roughness={0.46}
          />
        )
      })}
      {/* Subtle violet architectural cove strip high on north side */}
      <mesh position={[8.6, roomHeight - 0.62, -10.86]}>
        <boxGeometry args={[9.5, 0.055, 0.04]} />
        <meshStandardMaterial color="#b48de8" emissive="#8f5cd9" emissiveIntensity={1.6} />
      </mesh>

      {/* --- SIX TRAVERTINE & BRASS STELES (CHAPTER I) --- */}
      <TravertineStele roman="I" position={[3.2, 0, -3.55]} rotationY={0} travertinePbr={travertinePbr} brassPbr={brassPbr} />
      <TravertineStele roman="II" position={[3.2, 0, 3.55]} rotationY={Math.PI} travertinePbr={travertinePbr} brassPbr={brassPbr} />
      <TravertineStele roman="III" position={[5.2, 0, -3.55]} rotationY={0} travertinePbr={travertinePbr} brassPbr={brassPbr} />
      <TravertineStele roman="IV" position={[6.2, 0, 3.55]} rotationY={Math.PI} travertinePbr={travertinePbr} brassPbr={brassPbr} />
      <TravertineStele roman="V" position={[9.2, 0, 3.55]} rotationY={Math.PI} travertinePbr={travertinePbr} brassPbr={brassPbr} />
      <TravertineStele roman="VI" position={[11.4, 0, -2.85]} rotationY={0} travertinePbr={travertinePbr} brassPbr={brassPbr} />

      {/* --- CHAPTER I NARRATIVE PLAQUE ON EAST WALL --- */}
      <MuseumPlaque
        eyebrow="Chapitre I · Six Years, One Story"
        title="Le vestibule des six années"
        body={chapterNarrative}
        position={[14.27, 2.25, 0]}
        rotationY={-Math.PI / 2}
        width={4.2}
        height={2.45}
        brassPbr={brassPbr}
      />

      {/* --- ARCHITECTURAL SCONCES (only 1 casts pointLight to keep Frame 1 shader compilation sub-second) --- */}
      <WallSconce position={[2.2, 2.55, -5.98]} rotationY={0} brassPbr={brassPbr} intensity={0} />
      <WallSconce position={[2.2, 2.55, 5.98]} rotationY={Math.PI} brassPbr={brassPbr} intensity={0} />
      <WallSconce position={[12.5, 2.55, 5.98]} rotationY={Math.PI} brassPbr={brassPbr} intensity={0} />
      <WallSconce position={[14.28, 2.55, -3.2]} rotationY={-Math.PI / 2} brassPbr={brassPbr} intensity={6} />
      <WallSconce position={[14.28, 2.55, 3.4]} rotationY={-Math.PI / 2} brassPbr={brassPbr} intensity={0} />

      {/* --- REAL GLTF LOUNGE CHAIR (non-blocking Suspense) & TRAVERTINE SIDE TABLE --- */}
      <LazyLoungeChair modelPath={galleryChairPath} position={[11.8, 0, 4.45]} rotationY={-Math.PI * 0.78} />
      {/* Travertine pedestal side table */}
      <group position={[12.85, 0, 3.9]}>
        <ContactShadow position={[0, 0.004, 0]} scale={[0.95, 0.95]} opacity={0.55} />
        <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.3, 0.34, 0.48, 32]} />
          <meshStandardMaterial
            map={travertinePbr.map}
            normalMap={travertinePbr.normalMap}
            roughnessMap={travertinePbr.roughnessMap}
            color="#e7dccb"
            roughness={0.58}
          />
        </mesh>
        <mesh position={[0, 0.49, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.36, 0.36, 0.025, 36]} />
          <meshStandardMaterial map={brassPbr.map} metalness={0.92} roughness={0.26} />
        </mesh>
      </group>

      {/* Subtle Vestibule daylight shaft descending from skylight louvers */}
      <ArchitecturalLightShaft
        position={[7.2, 6.0, 0.2]}
        rotation={[0, 0, -0.18]}
        topRadius={2.4}
        bottomRadius={4.6}
        height={10.2}
        color="#fff3de"
        opacity={0.048}
      />

      {/* --- ARCHITECTURAL AUDIOVISUAL WALL INSTALLATION (SALLE 1) --- */}
      <ArchitecturalWallScreen roomId="vestibule" materials={materials} />

      {/* --- GRAND STAIRCASE TO NIVEAU +1 --- */}
      <GrandStaircase
        limestonePbr={limestonePbr}
        travertinePbr={travertinePbr}
        oakPbr={oakPbr}
        brassPbr={brassPbr}
        terrazzoPbr={terrazzoPbr}
        concretePbr={concretePbr}
        onClickStairs={onAdvanceStairs}
      />
    </group>
  )
}
