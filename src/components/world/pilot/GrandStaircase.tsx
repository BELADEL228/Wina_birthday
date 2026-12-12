import { useMemo } from 'react'
import * as THREE from 'three'
import type { PbrTextureSet } from './materials'
import { PbrBox, WallSconce } from './ArchitecturalDetails'

interface SlopedBalustradeProps {
  start: [number, number, number]
  end: [number, number, number]
  oakPbr: PbrTextureSet
  brassPbr: PbrTextureSet
}

function SlopedBalustrade({ start, end, oakPbr, brassPbr }: SlopedBalustradeProps) {
  const dx = end[0] - start[0]
  const dy = end[1] - start[1]
  const dz = end[2] - start[2]
  const horizLen = Math.hypot(dx, dz)
  const totalLen = Math.hypot(horizLen, dy)
  const yaw = Math.atan2(-dz, dx)
  const pitch = Math.atan2(dy, horizLen)
  const mid: [number, number, number] = [
    (start[0] + end[0]) / 2,
    (start[1] + end[1]) / 2,
    (start[2] + end[2]) / 2,
  ]
  const railHeight = 1.02

  // Glass parallelogram geometry matching exact stair slope
  const glassGeo = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(-horizLen / 2, -dy / 2 + 0.04)
    shape.lineTo(horizLen / 2, dy / 2 + 0.04)
    shape.lineTo(horizLen / 2, dy / 2 + railHeight - 0.04)
    shape.lineTo(-horizLen / 2, -dy / 2 + railHeight - 0.04)
    shape.closePath()
    return new THREE.ExtrudeGeometry(shape, { depth: 0.018, bevelEnabled: false })
  }, [dy, horizLen])

  const spigotFractions = [0.12, 0.37, 0.63, 0.88]

  return (
    <group position={mid} rotation={[0, yaw, 0]}>
      {/* Laminated architectural glass panel */}
      <mesh geometry={glassGeo} position={[0, 0, -0.009]}>
        <meshPhysicalMaterial
          color="#dce6ea"
          roughness={0.05}
          metalness={0.12}
          clearcoat={1}
          envMapIntensity={1.4}
          transparent
          opacity={0.26}
        />
      </mesh>

      {/* Blackened steel & brass clamp spigots */}
      {spigotFractions.map((f) => {
        const lx = (f - 0.5) * horizLen
        const ly = (f - 0.5) * dy
        return (
          <group key={f} position={[lx, ly + 0.06, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.055, 0.14, 0.046]} />
              <meshStandardMaterial color="#23201d" metalness={0.78} roughness={0.32} />
            </mesh>
            <mesh position={[0, 0.02, 0]}>
              <boxGeometry args={[0.06, 0.025, 0.05]} />
              <meshStandardMaterial map={brassPbr.map} metalness={0.92} roughness={0.24} />
            </mesh>
          </group>
        )
      })}

      {/* Continuous sculpted smoked-oak handrail */}
      <PbrBox
        size={[totalLen + 0.12, 0.052, 0.068]}
        position={[0, railHeight, 0]}
        rotation={[0, 0, pitch]}
        pbr={oakPbr}
        color="#4a3526"
        roughness={0.38}
        clearcoat={0.14}
      />
      {/* Brass handrail brackets */}
      {[0.08, 0.5, 0.92].map((f) => {
        const lx = (f - 0.5) * horizLen
        const ly = (f - 0.5) * dy
        return (
          <mesh key={`cap-${f}`} position={[lx, ly + railHeight - 0.036, 0]}>
            <cylinderGeometry args={[0.011, 0.011, 0.065, 12]} />
            <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.22} />
          </mesh>
        )
      })}
    </group>
  )
}

function FlatBalustrade({
  start,
  end,
  oakPbr,
  brassPbr,
}: {
  start: [number, number, number]
  end: [number, number, number]
  oakPbr: PbrTextureSet
  brassPbr: PbrTextureSet
}) {
  const dx = end[0] - start[0]
  const dz = end[2] - start[2]
  const length = Math.hypot(dx, dz)
  const yaw = Math.atan2(-dz, dx)
  const mid: [number, number, number] = [
    (start[0] + end[0]) / 2,
    start[1],
    (start[2] + end[2]) / 2,
  ]
  const height = 1.04
  const spigotCount = Math.max(2, Math.round(length / 1.15))

  return (
    <group position={mid} rotation={[0, yaw, 0]}>
      <mesh position={[0, height / 2 + 0.02, 0]}>
        <boxGeometry args={[length, height - 0.08, 0.018]} />
        <meshPhysicalMaterial
          color="#dce6ea"
          roughness={0.05}
          metalness={0.12}
          clearcoat={1}
          envMapIntensity={1.4}
          transparent
          opacity={0.26}
        />
      </mesh>
      {Array.from({ length: spigotCount }, (_, i) => {
        const x = ((i + 0.5) / spigotCount - 0.5) * length
        return (
          <group key={i} position={[x, 0.07, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.055, 0.14, 0.046]} />
              <meshStandardMaterial color="#23201d" metalness={0.78} roughness={0.32} />
            </mesh>
            <mesh position={[0, 0.02, 0]}>
              <boxGeometry args={[0.06, 0.025, 0.05]} />
              <meshStandardMaterial map={brassPbr.map} metalness={0.92} roughness={0.24} />
            </mesh>
          </group>
        )
      })}
      <PbrBox
        size={[length + 0.06, 0.052, 0.068]}
        position={[0, height, 0]}
        pbr={oakPbr}
        color="#4a3526"
        roughness={0.38}
        clearcoat={0.14}
      />
    </group>
  )
}

/**
 * Two-flight sculptural architectural staircase rising from Vestibule floor (Y = 0)
 * to Niveau +1 landing & mezzanine overlook (Y = +4.80 m).
 */
export function GrandStaircase({
  limestonePbr,
  travertinePbr,
  oakPbr,
  brassPbr,
  terrazzoPbr,
  concretePbr,
  onClickStairs,
}: {
  limestonePbr: PbrTextureSet
  travertinePbr: PbrTextureSet
  oakPbr: PbrTextureSet
  brassPbr: PbrTextureSet
  terrazzoPbr: PbrTextureSet
  concretePbr: PbrTextureSet
  onClickStairs?: () => void
}) {
  const stepsPerFlight = 14
  const stepRise = 2.4 / stepsPerFlight // 0.1714 m
  const stepRun = 0.32 // 14 * 0.32 = 4.48 m

  const f1CenterX = 7.4
  const f1Width = 2.2
  const f1StartZ = -3.6
  const f1EndZ = f1StartZ - stepsPerFlight * stepRun // -8.08

  const f2CenterZ = -9.4
  const f2Width = 2.4
  const f2StartX = 9.0
  const f2EndX = f2StartX + stepsPerFlight * stepRun // 13.48

  const flightLen = Math.hypot(stepsPerFlight * stepRun, 2.4)
  const flightPitch = Math.atan2(2.4, stepsPerFlight * stepRun)

  return (
    <group
      onClick={(e) => {
        if (!onClickStairs) return
        e.stopPropagation()
        onClickStairs()
      }}
    >
      {/* --- FLIGHT 1: Vestibule Y=0 -> Intermediate Landing Y=+2.40 (-Z) --- */}
      {Array.from({ length: stepsPerFlight }, (_, i) => {
        const treadTopY = (i + 1) * stepRise
        const treadCenterZ = f1StartZ - (i + 0.5) * stepRun
        return (
          <group key={`f1-step-${i}`}>
            {/* Limestone tread with 1.5 cm nosing overhang */}
            <PbrBox
              size={[f1Width, 0.065, stepRun + 0.025]}
              position={[f1CenterX, treadTopY - 0.0325, treadCenterZ]}
              pbr={travertinePbr}
              color="#ebe0cf"
              roughness={0.58}
            />
            {/* Shadow-gap dark riser */}
            <mesh position={[f1CenterX, treadTopY - stepRise / 2 - 0.02, treadCenterZ + stepRun / 2 - 0.015]} castShadow receiveShadow>
              <boxGeometry args={[f1Width - 0.04, stepRise - 0.03, 0.03]} />
              <meshStandardMaterial color="#2a2623" roughness={0.78} />
            </mesh>
            {/* Inlaid brushed brass anti-slip nosing */}
            <mesh position={[f1CenterX, treadTopY + 0.002, treadCenterZ + stepRun / 2 - 0.018]}>
              <boxGeometry args={[f1Width - 0.08, 0.006, 0.022]} />
              <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.22} />
            </mesh>
          </group>
        )
      })}

      {/* Flight 1 twin blackened-steel stringers (limons) */}
      {([-1, 1] as const).map((side) => (
        <mesh
          key={`f1-stringer-${side}`}
          position={[f1CenterX + side * (f1Width / 2 - 0.06), 1.08, (f1StartZ + f1EndZ) / 2]}
          rotation={[flightPitch, 0, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.09, 0.34, flightLen + 0.15]} />
          <meshStandardMaterial color="#25221f" metalness={0.72} roughness={0.38} />
        </mesh>
      ))}

      {/* Flight 1 glass balustrades */}
      <SlopedBalustrade
        start={[f1CenterX - f1Width / 2 + 0.04, 0, f1StartZ]}
        end={[f1CenterX - f1Width / 2 + 0.04, 2.4, f1EndZ]}
        oakPbr={oakPbr}
        brassPbr={brassPbr}
      />
      <SlopedBalustrade
        start={[f1CenterX + f1Width / 2 - 0.04, 0, f1StartZ]}
        end={[f1CenterX + f1Width / 2 - 0.04, 2.4, f1EndZ]}
        oakPbr={oakPbr}
        brassPbr={brassPbr}
      />

      {/* --- INTERMEDIATE LANDING (Y = +2.40 m) --- */}
      <PbrBox
        size={[6.2, 0.28, 2.74]}
        position={[9.1, 2.4 - 0.14, -9.45]}
        pbr={limestonePbr}
        color="#e4d8c6"
        roughness={0.56}
      />
      {/* Perimeter dark concrete structural fascia under landing */}
      <PbrBox
        size={[6.24, 0.12, 2.78]}
        position={[9.1, 2.4 - 0.24, -9.45]}
        pbr={concretePbr}
        color="#312d29"
        roughness={0.84}
      />
      {/* Brass inlay joint on landing */}
      <mesh position={[9.1, 2.403, -9.45]}>
        <boxGeometry args={[5.8, 0.005, 0.02]} />
        <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.22} />
      </mesh>
      {/* Landing balustrade along south void edge */}
      <FlatBalustrade
        start={[8.5, 2.4, -8.12]}
        end={[9.02, 2.4, -8.12]}
        oakPbr={oakPbr}
        brassPbr={brassPbr}
      />
      <FlatBalustrade
        start={[6.05, 2.4, -10.75]}
        end={[6.05, 2.4, -8.12]}
        oakPbr={oakPbr}
        brassPbr={brassPbr}
      />

      {/* Subtle amethyst-violet slit window illuminating the stair landing */}
      <group position={[7.4, 5.6, -10.95]}>
        <mesh position={[0, 0, -0.08]}>
          <planeGeometry args={[0.56, 6.2]} />
          <meshBasicMaterial color="#b79ae8" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.42, 6.0, 0.04]} />
          <meshPhysicalMaterial
            color="#8a5fd1"
            roughness={0.08}
            metalness={0.12}
            clearcoat={1}
            transparent
            opacity={0.52}
          />
        </mesh>
        {[-1.5, 0, 1.5].map((ty) => (
          <mesh key={ty} position={[0, ty, 0.03]}>
            <boxGeometry args={[0.46, 0.045, 0.06]} />
            <meshStandardMaterial color="#24211e" metalness={0.75} roughness={0.34} />
          </mesh>
        ))}
        <pointLight position={[0, 0.4, 0.9]} color="#b48de8" intensity={5.5} distance={8.5} decay={2} />
      </group>

      {/* Landing sconce */}
      <WallSconce position={[6.05, 4.15, -9.45]} rotationY={Math.PI / 2} brassPbr={brassPbr} intensity={5} />

      {/* --- FLIGHT 2: Intermediate Landing Y=+2.40 -> Niveau +1 Y=+4.80 (+X) --- */}
      {Array.from({ length: stepsPerFlight }, (_, i) => {
        const treadTopY = 2.4 + (i + 1) * stepRise
        const treadCenterX = f2StartX + (i + 0.5) * stepRun
        return (
          <group key={`f2-step-${i}`}>
            <PbrBox
              size={[stepRun + 0.025, 0.065, f2Width]}
              position={[treadCenterX, treadTopY - 0.0325, f2CenterZ]}
              pbr={travertinePbr}
              color="#ebe0cf"
              roughness={0.58}
            />
            <mesh position={[treadCenterX - stepRun / 2 + 0.015, treadTopY - stepRise / 2 - 0.02, f2CenterZ]} castShadow receiveShadow>
              <boxGeometry args={[0.03, stepRise - 0.03, f2Width - 0.04]} />
              <meshStandardMaterial color="#2a2623" roughness={0.78} />
            </mesh>
            <mesh position={[treadCenterX - stepRun / 2 + 0.018, treadTopY + 0.002, f2CenterZ]}>
              <boxGeometry args={[0.022, 0.006, f2Width - 0.08]} />
              <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.22} />
            </mesh>
          </group>
        )
      })}

      {/* Flight 2 twin steel stringers */}
      {([-1, 1] as const).map((side) => (
        <mesh
          key={`f2-stringer-${side}`}
          position={[(f2StartX + f2EndX) / 2, 3.48, f2CenterZ + side * (f2Width / 2 - 0.06)]}
          rotation={[0, 0, flightPitch]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[flightLen + 0.15, 0.34, 0.09]} />
          <meshStandardMaterial color="#25221f" metalness={0.72} roughness={0.38} />
        </mesh>
      ))}

      {/* Flight 2 south balustrade (overlooking stairwell & vestibule) */}
      <SlopedBalustrade
        start={[f2StartX, 2.4, f2CenterZ + f2Width / 2 - 0.04]}
        end={[f2EndX, 4.8, f2CenterZ + f2Width / 2 - 0.04]}
        oakPbr={oakPbr}
        brassPbr={brassPbr}
      />

      {/* --- UPPER LANDING & MEZZANINE BALCONY (Niveau +1, Y = +4.80 m) --- */}
      {/* Upper corridor landing leading to Couloir A double glass doors at X=17.5 */}
      <PbrBox
        size={[4.02, 0.28, 3.8]}
        position={[15.49, 4.8 - 0.14, -9.1]}
        pbr={terrazzoPbr}
        color="#d7ccb9"
        roughness={0.34}
        clearcoat={0.44}
        clearcoatRoughness={0.16}
      />
      {/* Mezzanine overlook balcony projecting over Vestibule */}
      <PbrBox
        size={[5.1, 0.28, 2.7]}
        position={[11.95, 4.8 - 0.14, -5.95]}
        pbr={terrazzoPbr}
        color="#d7ccb9"
        roughness={0.34}
        clearcoat={0.44}
        clearcoatRoughness={0.16}
      />
      {/* Structural limestone soffit/fascia under Mezzanine */}
      <PbrBox
        size={[5.14, 0.14, 2.74]}
        position={[11.95, 4.8 - 0.24, -5.95]}
        pbr={limestonePbr}
        color="#cfc3b0"
        roughness={0.76}
      />
      {/* Mezzanine & upper landing glass balustrades */}
      <FlatBalustrade
        start={[9.45, 4.8, -8.2]}
        end={[9.45, 4.8, -4.65]}
        oakPbr={oakPbr}
        brassPbr={brassPbr}
      />
      <FlatBalustrade
        start={[9.45, 4.8, -4.65]}
        end={[14.45, 4.8, -4.65]}
        oakPbr={oakPbr}
        brassPbr={brassPbr}
      />
      {/* Upper landing sconce near Couloir A doors */}
      <WallSconce position={[16.2, 6.65, -10.94]} rotationY={0} brassPbr={brassPbr} intensity={7} />
    </group>
  )
}
