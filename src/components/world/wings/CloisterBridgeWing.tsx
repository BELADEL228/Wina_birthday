import { useEffect, useMemo, useState } from 'react'
import type { MutableRefObject } from 'react'
import * as THREE from 'three'
import { qualities } from '../../../data/content'
import { museumRooms } from '../../../data/museum'
import {
  ArchitecturalLightShaft,
  BaseboardRun,
  InteriorSwingDoor,
  MuseumPlaque,
  PbrBox,
  WallSconce,
} from '../pilot/ArchitecturalDetails'
import { ArchitecturalWallScreen } from '../audiovisual/ArchitecturalWallScreen'
import type { MuseumMaterialLibrary } from '../pilot/materials'

function createQualityPlateTexture(index: number, label: string, selected: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = selected ? '#2a2133' : '#ece4d7'
  ctx.fillRect(0, 0, 512, 256)
  ctx.strokeStyle = selected ? '#c49cf0' : '#b89b6e'
  ctx.lineWidth = 4
  ctx.strokeRect(18, 18, 476, 220)

  ctx.fillStyle = selected ? '#d6b6ff' : '#7b603e'
  ctx.font = '600 24px Inter, "Segoe UI", sans-serif'
  ctx.fillText(String(index + 1).padStart(2, '0'), 44, 72)

  ctx.fillStyle = selected ? '#f7f1ff' : '#26201b'
  ctx.font = '400 32px Georgia, serif'
  const words = label.split(/\s+/)
  let line = ''
  let y = 128
  for (const word of words) {
    const cand = line ? `${line} ${word}` : word
    if (ctx.measureText(cand).width > 420 && line) {
      ctx.fillText(line, 44, y)
      y += 42
      line = word
    } else {
      line = cand
    }
  }
  if (line) ctx.fillText(line, 44, y)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function QualityAlcove({
  index,
  label,
  position,
  rotationY,
  selected,
  onSelect,
  materials,
}: {
  index: number
  label: string
  position: [number, number, number]
  rotationY: number
  selected: boolean
  onSelect: () => void
  materials: MuseumMaterialLibrary
}) {
  const [hovered, setHovered] = useState(false)
  const plateTex = useMemo(() => createQualityPlateTexture(index, label, selected), [index, label, selected])
  useEffect(() => () => plateTex.dispose(), [plateTex])

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto'
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hovered])

  const { travertine, brass, linen, oak } = materials

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation()
        onSelect()
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Travertine architectural niche casing */}
      <PbrBox size={[1.54, 2.85, 0.24]} position={[0, 1.42, 0.06]} pbr={travertine} color="#e4d9c6" />
      {/* Recessed dark shadow backing */}
      <mesh position={[0, 1.56, 0.185]}>
        <planeGeometry args={[1.28, 2.38]} />
        <meshStandardMaterial color={selected ? '#292133' : '#2a2521'} roughness={0.86} />
      </mesh>
      {/* Pedestal inside niche */}
      <PbrBox size={[0.56, 0.96, 0.38]} position={[0, 0.48, 0.24]} pbr={travertine} color="#ebe0ce" />

      {/* Tactile museum artifact tailored per niche variant */}
      {index % 4 === 0 && (
        <mesh position={[0, 1.18, 0.26]} castShadow>
          <cylinderGeometry args={[0.14, 0.18, 0.4, 28]} />
          <meshPhysicalMaterial
            color={selected ? '#a274de' : '#855bb8'}
            roughness={0.12}
            metalness={0.14}
            clearcoat={1}
            transparent
            opacity={0.78}
          />
        </mesh>
      )}
      {index % 4 === 1 && (
        <mesh position={[0, 1.24, 0.26]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.16, 0.025, 18, 42]} />
          <meshStandardMaterial map={brass.map} metalness={0.94} roughness={0.22} />
        </mesh>
      )}
      {index % 4 === 2 && (
        <PbrBox
          size={[0.3, 0.34, 0.22]}
          position={[0, 1.14, 0.26]}
          pbr={linen}
          color="#e8dfd2"
          roughness={0.92}
        />
      )}
      {index % 4 === 3 && (
        <PbrBox
          size={[0.24, 0.42, 0.24]}
          position={[0, 1.18, 0.26]}
          pbr={oak}
          color="#4f3727"
          roughness={0.42}
        />
      )}

      {/* Engraved quality plaque above artifact */}
      <mesh position={[0, 2.15, 0.195]}>
        <planeGeometry args={[1.16, 0.58]} />
        <meshStandardMaterial map={plateTex} roughness={0.55} />
      </mesh>

      {/* Niche ceiling brass downlight */}
      <mesh position={[0, 2.72, 0.28]}>
        <cylinderGeometry args={[0.045, 0.045, 0.02, 16]} />
        <meshStandardMaterial
          color="#fff3dc"
          emissive={selected ? '#c79ef5' : '#ffdca6'}
          emissiveIntensity={selected || hovered ? 2.2 : 1.1}
        />
      </mesh>
    </group>
  )
}

export function CloisterBridgeWing({
  materials,
  selectedQuality,
  onQualitySelect,
  intimacyDoorOpen,
  intimacyDoorAngleRef,
  onToggleIntimacyDoor,
  activeInCloister,
  activeOnBridge,
}: {
  materials: MuseumMaterialLibrary
  selectedQuality: number | null
  onQualitySelect: (index: number) => void
  intimacyDoorOpen: boolean
  intimacyDoorAngleRef: MutableRefObject<number>
  onToggleIntimacyDoor: () => void
  activeInCloister: boolean
  activeOnBridge: boolean
}) {
  const {
    plaster: plasterPbr,
    terrazzo: terrazzoPbr,
    limestone: limestonePbr,
    travertine: travertinePbr,
    oak: oakPbr,
    walnut: walnutPbr,
    concrete: concretePbr,
    basalt: basaltPbr,
    brass: brassPbr,
    waterNormal,
  } = materials

  const floorY = 4.8
  const cloisterH = 5.2

  const alcovePlacements: Array<{ pos: [number, number, number]; rot: number }> = [
    // South wall (Z = 20.4, facing -Z)
    { pos: [-6.0, floorY, 20.32], rot: Math.PI },
    { pos: [-8.4, floorY, 20.32], rot: Math.PI },
    { pos: [-10.8, floorY, 20.32], rot: Math.PI },
    { pos: [-13.2, floorY, 20.32], rot: Math.PI },
    { pos: [-15.6, floorY, 20.32], rot: Math.PI },
    // West wall (X = -18.4, facing +X)
    { pos: [-18.32, floorY, 17.8], rot: Math.PI / 2 },
    { pos: [-18.32, floorY, 15.2], rot: Math.PI / 2 },
    { pos: [-18.32, floorY, 12.6], rot: Math.PI / 2 },
    // East wall (X = -1.6, facing -X)
    { pos: [-1.68, floorY, 16.8], rot: -Math.PI / 2 },
    { pos: [-1.68, floorY, 13.0], rot: -Math.PI / 2 },
  ]

  const qualitiesIntro =
    museumRooms[3]?.narrative ?? 'Toutes ces petites choses que tu fais sans même t’en rendre compte.'

  // Suspended bridge spans Z = +10.0 -> -2.0 (12 m), ramping Y = +4.80 -> +5.40
  const bridgeLen = 12.0
  const bridgeSlope = Math.atan2(0.6, bridgeLen)
  const bridgeMidY = 5.1

  return (
    <group>
      {/* ===================================================================
          ZONE 4 — CLOÎTRE DES DIX ALCÔVES (X ∈ [-18.5, -1.5], Z ∈ [10.0, 20.5], Y = +4.80)
         =================================================================== */}
      <PbrBox
        size={[17.0, 0.28, 10.5]}
        position={[-10.0, floorY - 0.14, 15.25]}
        pbr={terrazzoPbr}
        color="#e2d8c8"
        roughness={0.28}
        clearcoat={0.44}
        clearcoatRoughness={0.15}
        castShadow={false}
      />
      <PbrBox
        size={[17.2, 0.32, 10.7]}
        position={[-10.0, floorY + cloisterH + 0.16, 15.25]}
        pbr={plasterPbr}
        color="#eee6da"
      />
      {/* West, East, and South walls (South leaves X ∈ [-3.8, -1.5] open to Escalier 3 top landing) */}
      <PbrBox size={[0.4, cloisterH, 10.5]} position={[-18.5, floorY + cloisterH / 2, 15.25]} pbr={plasterPbr} color="#eae2d5" />
      <PbrBox size={[0.4, cloisterH, 10.5]} position={[-1.5, floorY + cloisterH / 2, 15.25]} pbr={plasterPbr} color="#eae2d5" />
      <PbrBox size={[14.7, cloisterH, 0.4]} position={[-11.15, floorY + cloisterH / 2, 20.5]} pbr={plasterPbr} color="#eae2d5" />
      {/* Travertine & brass architrave framing arrival from Escalier 3 */}
      <PbrBox size={[0.32, cloisterH, 0.52]} position={[-3.8, floorY + cloisterH / 2, 20.5]} pbr={travertinePbr} color="#e2d6c3" />
      <PbrBox size={[2.7, 0.32, 0.54]} position={[-2.65, floorY + cloisterH - 0.16, 20.5]} pbr={travertinePbr} color="#e2d6c3" />
      {/* North Wall overlooking Atrium Void (Z = 10.0) with open Bridge Portal X ∈ [-15.2, -11.6] */}
      <PbrBox size={[3.3, cloisterH, 0.4]} position={[-16.85, floorY + cloisterH / 2, 10.0]} pbr={plasterPbr} color="#eae2d5" />
      <PbrBox size={[10.1, 1.0, 0.4]} position={[-6.55, floorY + 0.5, 10.0]} pbr={limestonePbr} color="#dcd0bd" />
      {/* Glazed colonnade overlook onto Central Atrium */}
      {[-9.8, -6.6, -3.4].map((px) => (
        <PbrBox key={`col-cloister-${px}`} size={[0.38, cloisterH, 0.42]} position={[px, floorY + cloisterH / 2, 10.0]} pbr={limestonePbr} color="#ddd1bf" />
      ))}
      <mesh position={[-6.55, floorY + 3.0, 10.0]}>
        <boxGeometry args={[10.0, 3.8, 0.03]} />
        <meshPhysicalMaterial color="#e0ebf0" roughness={0.06} metalness={0.12} clearcoat={1} transparent opacity={0.24} />
      </mesh>
      <BaseboardRun length={10.1} position={[-18.28, floorY, 15.25]} rotationY={Math.PI / 2} pbr={limestonePbr} />
      <BaseboardRun length={10.1} position={[-1.72, floorY, 15.25]} rotationY={-Math.PI / 2} pbr={limestonePbr} />

      <MuseumPlaque
        eyebrow="Chapitre IV · The Way I Love You"
        title="Le cloître des qualités"
        body={qualitiesIntro}
        position={[-16.85, floorY + 2.1, 10.24]}
        rotationY={0}
        width={2.65}
        height={1.55}
        brassPbr={brassPbr}
      />

      {qualities.map(([, label], idx) => (
        <QualityAlcove
          key={label}
          index={idx}
          label={label}
          position={alcovePlacements[idx].pos}
          rotationY={alcovePlacements[idx].rot}
          selected={selectedQuality === idx}
          onSelect={() => onQualitySelect(idx)}
          materials={materials}
        />
      ))}

      {/* Recessed Travertine & Brass Audiovisual Installation (Salle 4 — Cloître) */}
      <ArchitecturalWallScreen roomId="cloister" materials={materials} />

      <pointLight position={[-10.0, floorY + 4.3, 15.2]} color="#fff0db" intensity={activeInCloister ? 18 : 3} distance={18} decay={2} />

      {/* ===================================================================
          LE GRAND ATRIUM CENTRAL VIDE (X ∈ [-20.5, -10.0], Z ∈ [-2.0, 10.0], Y = -4.20 -> +14.0)
         =================================================================== */}
      {/* Atrium basalt floor & mirror water court 9.6 m below the bridge */}
      <PbrBox size={[10.8, 0.3, 12.4]} position={[-15.25, -4.35, 4.0]} pbr={basaltPbr} color="#1f2126" castShadow={false} />
      <mesh position={[-15.25, -4.17, 4.0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[8.8, 10.2]} />
        <meshPhysicalMaterial
          color="#11151d"
          normalMap={waterNormal}
          normalScale={new THREE.Vector2(0.14, 0.14)}
          roughness={0.08}
          metalness={0.16}
          clearcoat={0.92}
        />
      </mesh>
      {/* Full-height Atrium enclosure walls */}
      <PbrBox size={[0.42, 18.4, 12.4]} position={[-10.0, 4.9, 4.0]} pbr={concretePbr} color="#2d2b2a" />
      <PbrBox size={[0.42, 18.4, 12.4]} position={[-20.5, 4.9, 4.0]} pbr={limestonePbr} color="#d7cbb8" />
      {/* South Atrium wall below Cloister (Y = -4.20 -> +4.80) */}
      <PbrBox size={[10.8, 9.0, 0.42]} position={[-15.25, 0.3, 10.0]} pbr={concretePbr} color="#2c2a29" />
      {/* North Atrium wall below Intimacy Salon (Y = -4.20 -> +5.40) */}
      <PbrBox size={[10.8, 9.6, 0.42]} position={[-15.25, 0.6, -2.0]} pbr={concretePbr} color="#2c2a29" />
      {/* High Atrium skylight canopy & violet clerestory at Y = +14.0 */}
      <mesh position={[-15.25, 14.2, 4.0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[10.6, 12.2]} />
        <meshBasicMaterial color="#f8eedc" toneMapped={false} />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => (
        <PbrBox
          key={`atr-louver-${i}`}
          size={[10.4, 0.48, 0.16]}
          position={[-15.25, 13.7, -1.0 + i * 1.65]}
          pbr={oakPbr}
          color="#4d3828"
        />
      ))}
      <mesh position={[-10.24, 12.6, 4.0]}>
        <boxGeometry args={[0.04, 0.16, 11.4]} />
        <meshStandardMaterial color="#a67be4" emissive="#8856d6" emissiveIntensity={1.6} />
      </mesh>
      <ArchitecturalLightShaft
        position={[-14.6, 7.6, 4.0]}
        topRadius={2.6}
        bottomRadius={4.9}
        height={11.8}
        color="#f8ebd6"
        opacity={activeOnBridge ? 0.048 : 0.015}
      />

      {/* ===================================================================
          LA PASSERELLE SUSPENDUE (X ∈ [-15.2, -11.6], Z = 10.0 -> -2.0, Y = +4.80 -> +5.40)
         =================================================================== */}
      <group position={[-13.4, bridgeMidY, 4.0]} rotation={[bridgeSlope, 0, 0]}>
        {/* Twin exposed blackened-steel box girders */}
        {([-1.68, 1.68] as const).map((gx) => (
          <mesh key={`girder-${gx}`} position={[gx, -0.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.18, 0.42, bridgeLen + 0.4]} />
            <meshStandardMaterial color="#22201e" metalness={0.82} roughness={0.34} />
          </mesh>
        ))}
        {/* Smoked oak deck planking */}
        <PbrBox
          size={[3.4, 0.12, bridgeLen + 0.3]}
          position={[0, -0.06, 0]}
          pbr={oakPbr}
          color="#4e3727"
          roughness={0.42}
        />
        {/* Brass deck edge trim */}
        {([-1.62, 1.62] as const).map((bx) => (
          <mesh key={`btrim-${bx}`} position={[bx, 0.005, 0]}>
            <boxGeometry args={[0.025, 0.01, bridgeLen]} />
            <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.22} />
          </mesh>
        ))}
        {/* Laminated amethyst-violet tinted glass balustrades + oak handrails */}
        {([-1.66, 1.66] as const).map((rx) => (
          <group key={`rail-${rx}`} position={[rx, 0, 0]}>
            <mesh position={[0, 0.52, 0]}>
              <boxGeometry args={[0.02, 0.98, bridgeLen]} />
              <meshPhysicalMaterial
                color="#b392e6"
                roughness={0.06}
                metalness={0.14}
                clearcoat={1}
                transparent
                opacity={0.38}
              />
            </mesh>
            <PbrBox size={[0.07, 0.055, bridgeLen + 0.1]} position={[0, 1.04, 0]} pbr={oakPbr} color="#463223" />
          </group>
        ))}
      </group>

      {/* North Atrium Wall above Bridge (Z = -2.0, Y = 5.40 -> 14.0) with Walnut Door to Zone 5 */}
      <PbrBox size={[6.1, 8.6, 0.4]} position={[-17.45, 9.7, -2.0]} pbr={plasterPbr} color="#e7ded0" />
      <PbrBox size={[2.4, 8.6, 0.4]} position={[-11.2, 9.7, -2.0]} pbr={plasterPbr} color="#e7ded0" />
      <PbrBox size={[2.0, 5.5, 0.4]} position={[-13.4, 11.25, -2.0]} pbr={plasterPbr} color="#e7ded0" />
      <InteriorSwingDoor
        position={[-13.4, 5.4, -2.0]}
        rotationY={Math.PI / 2}
        width={2.0}
        height={3.1}
        doubleLeaf
        openTarget={intimacyDoorOpen}
        doorAngleRef={intimacyDoorAngleRef}
        onToggle={onToggleIntimacyDoor}
        leafPbr={walnutPbr}
        leafColor="#4d3525"
        brassPbr={brassPbr}
        thresholdPbr={limestonePbr}
        swingDir={-1}
      />

      <WallSconce position={[-10.25, 7.2, 4.0]} rotationY={-Math.PI / 2} brassPbr={brassPbr} intensity={activeOnBridge ? 7 : 1.5} />
      <pointLight
        position={[-15.2, 11.5, 4.0]}
        color="#f6e7d4"
        intensity={activeOnBridge ? 22 : 4}
        distance={26}
        decay={2}
      />
    </group>
  )
}
