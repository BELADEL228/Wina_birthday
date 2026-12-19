import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  SPHERE_EQUATOR_PHOTOS,
  SPHERE_LOWER_VIDEOS,
  SPHERE_UPPER_VIDEOS,
  type MuseumMediaDescriptor,
} from '../../../data/extendedMedia'
import {
  createMediaFallbackTexture,
  extractSingleVideoPosterTexture,
  loadProcessedMuseumTexture,
} from '../audiovisual/museumTextureUtils'
import {
  ArchitecturalLightShaft,
  ContactShadow,
  MuseumPlaque,
  PbrBox,
} from '../pilot/ArchitecturalDetails'
import type { MuseumMaterialLibrary } from '../pilot/materials'

const SPHERE_CENTER: [number, number, number] = [42.0, 6.2, 26.5]
const FLOOR_Y = 4.8
const BAND_RADIUS = 8.95
const PANEL_ASPECT = 0.78

/**
 * Generates an exact double-curved spherical patch facing inward toward (0, 0, 0).
 */
function createCurvedSpherePatchGeometry(
  radius: number,
  latCenter: number,
  angularWidth: number,
  angularHeight: number,
  segX = 10,
  segY = 4,
): THREE.BufferGeometry {
  const cols = segX + 1
  const rows = segY + 1
  const count = cols * rows
  const positions = new Float32Array(count * 3)
  const normals = new Float32Array(count * 3)
  const uvs = new Float32Array(count * 2)
  const indices: number[] = []

  let p = 0
  let uvIdx = 0
  for (let r = 0; r < rows; r += 1) {
    const v = r / segY
    const phi = latCenter + (v - 0.5) * angularHeight
    const cosPhi = Math.cos(phi)
    const sinPhi = Math.sin(phi)

    for (let c = 0; c < cols; c += 1) {
      const u = c / segX
      // Viewer stands at (0,0,0) looking toward +Z: right-hand rule puts left at +X, right at -X
      const theta = (0.5 - u) * angularWidth
      const x = radius * cosPhi * Math.sin(theta)
      const y = radius * sinPhi
      const z = radius * cosPhi * Math.cos(theta)

      positions[p] = x
      positions[p + 1] = y
      positions[p + 2] = z

      const invR = 1 / radius
      normals[p] = -x * invR
      normals[p + 1] = -y * invR
      normals[p + 2] = -z * invR

      uvs[uvIdx] = u
      uvs[uvIdx + 1] = v

      p += 3
      uvIdx += 2
    }
  }

  for (let r = 0; r < segY; r += 1) {
    for (let c = 0; c < segX; c += 1) {
      const bl = r * cols + c
      const br = bl + 1
      const tl = bl + cols
      const tr = tl + 1
      indices.push(bl, br, tl, br, tr, tl)
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  return geo
}

function CurvedSpherePanel({
  item,
  azimuth,
  mediaGeo,
  frameGeo,
  texture,
  brassPbr,
  onSelect,
}: {
  item: MuseumMediaDescriptor
  azimuth: number
  mediaGeo: THREE.BufferGeometry
  frameGeo: THREE.BufferGeometry
  texture: THREE.Texture
  brassPbr: MuseumMaterialLibrary['brass']
  onSelect: (item: MuseumMediaDescriptor) => void
}) {
  const [hovered, setHovered] = useState(false)

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto'
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hovered])

  return (
    <group
      rotation={[0, azimuth, 0]}
      onClick={(e) => {
        e.stopPropagation()
        if (e.delta > 6) return
        onSelect(item)
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Curved brushed-brass & dark bronze perimeter housing */}
      <mesh geometry={frameGeo}>
        <meshStandardMaterial
          map={brassPbr.map}
          metalness={0.86}
          roughness={0.28}
          color={hovered ? '#eed19c' : '#b79766'}
        />
      </mesh>
      {/* Curved memory photo or video preview surface */}
      <mesh geometry={mediaGeo}>
        <meshStandardMaterial
          map={texture}
          emissive="#ffffff"
          emissiveMap={texture}
          emissiveIntensity={hovered ? 0.72 : 0.52}
          roughness={0.26}
          metalness={0.04}
        />
      </mesh>
    </group>
  )
}

function SphericalMediaBand({
  items,
  latCenter,
  angularWidth,
  angularHeight,
  speed,
  paused,
  textures,
  fallbackTex,
  brassPbr,
  onSelect,
}: {
  items: MuseumMediaDescriptor[]
  latCenter: number
  angularWidth: number
  angularHeight: number
  speed: number
  paused: boolean
  textures: Record<string, THREE.Texture>
  fallbackTex: THREE.Texture
  brassPbr: MuseumMaterialLibrary['brass']
  onSelect: (item: MuseumMediaDescriptor) => void
}) {
  const ringRef = useRef<THREE.Group>(null)
  const currentSpeedRef = useRef(speed)

  const { mediaGeo, frameGeo, upperRailY, upperRailR, lowerRailY, lowerRailR } = useMemo(() => {
    const mGeo = createCurvedSpherePatchGeometry(BAND_RADIUS, latCenter, angularWidth, angularHeight, 10, 4)
    const fGeo = createCurvedSpherePatchGeometry(
      BAND_RADIUS + 0.045,
      latCenter,
      angularWidth + 0.022,
      angularHeight + 0.024,
      10,
      4,
    )
    const phiTop = latCenter + angularHeight / 2 + 0.012
    const phiBot = latCenter - angularHeight / 2 - 0.012
    return {
      mediaGeo: mGeo,
      frameGeo: fGeo,
      upperRailY: (BAND_RADIUS + 0.03) * Math.sin(phiTop),
      upperRailR: (BAND_RADIUS + 0.03) * Math.cos(phiTop),
      lowerRailY: (BAND_RADIUS + 0.03) * Math.sin(phiBot),
      lowerRailR: (BAND_RADIUS + 0.03) * Math.cos(phiBot),
    }
  }, [angularHeight, angularWidth, latCenter])

  useEffect(() => {
    return () => {
      mediaGeo.dispose()
      frameGeo.dispose()
    }
  }, [frameGeo, mediaGeo])

  useFrame((_, rawDelta) => {
    if (!ringRef.current) return
    const delta = Math.min(rawDelta, 0.05)
    const targetSpeed = paused ? 0 : speed
    currentSpeedRef.current = THREE.MathUtils.damp(currentSpeedRef.current, targetSpeed, 3.2, delta)
    ringRef.current.rotation.y += currentSpeedRef.current * delta
  })

  return (
    <group>
      {/* Continuous static structural brass & steel rails anchoring the spherical band */}
      <mesh position={[0, upperRailY, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[upperRailR, 0.032, 8, 96]} />
        <meshStandardMaterial color="#2a2623" metalness={0.82} roughness={0.32} />
      </mesh>
      <mesh position={[0, lowerRailY, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[lowerRailR, 0.032, 8, 96]} />
        <meshStandardMaterial map={brassPbr.map} metalness={0.92} roughness={0.24} />
      </mesh>

      {/* Smoothly rotating curved panels arranged evenly around 360 degrees */}
      <group ref={ringRef}>
        {items.map((item, idx) => {
          const azimuth = (idx / items.length) * Math.PI * 2
          return (
            <CurvedSpherePanel
              key={item.id}
              item={item}
              azimuth={azimuth}
              mediaGeo={mediaGeo}
              frameGeo={frameGeo}
              texture={textures[item.id] ?? fallbackTex}
              brassPbr={brassPbr}
              onSelect={onSelect}
            />
          )
        })}
      </group>
    </group>
  )
}

export function SphericalExtendedGalleryWing({
  materials,
  isMobile,
  activeInSphere,
  rotationPaused,
  onSelectPhoto,
  onSelectVideo,
  onReturnToGallery,
}: {
  materials: MuseumMaterialLibrary
  isMobile: boolean
  activeInSphere: boolean
  rotationPaused: boolean
  onSelectPhoto: (item: MuseumMediaDescriptor) => void
  onSelectVideo: (item: MuseumMediaDescriptor) => void
  onReturnToGallery: () => void
}) {
  const {
    plaster: plasterPbr,
    terrazzo: terrazzoPbr,
    limestone: limestonePbr,
    oak: oakPbr,
    basalt: basaltPbr,
    brass: brassPbr,
    travertine: travertinePbr,
    waterNormal,
  } = materials

  const [textures, setTextures] = useState<Record<string, THREE.Texture>>({})
  const texturesRef = useRef<Record<string, THREE.Texture>>({})

  const fallbackTex = useMemo(
    () => createMediaFallbackTexture('Galerie Étendue', 'Chargement…'),
    [],
  )

  useEffect(() => () => fallbackTex.dispose(), [fallbackTex])

  // Load photos & existing video posters progressively; extract new video posters 1-by-1 cleanly
  useEffect(() => {
    let cancelled = false
    const maxPhotoDim = isMobile ? 512 : 768
    const maxPosterDim = isMobile ? 384 : 512

    const staticEntries: MuseumMediaDescriptor[] = [
      ...SPHERE_EQUATOR_PHOTOS,
      ...SPHERE_LOWER_VIDEOS,
    ]

    async function loadAll() {
      // Load photos + known posters in small gentle batches to avoid frame drops
      const batchSize = 4
      for (let i = 0; i < staticEntries.length; i += batchSize) {
        if (cancelled) return
        const slice = staticEntries.slice(i, i + batchSize)
        const loaded = await Promise.all(
          slice.map(async (item) => {
            const tex = await loadProcessedMuseumTexture(item, maxPhotoDim, PANEL_ASPECT)
            return [item.id, tex] as const
          }),
        )
        if (cancelled) {
          loaded.forEach(([, tex]) => tex.dispose())
          return
        }
        loaded.forEach(([id, tex]) => {
          texturesRef.current[id] = tex
        })
        setTextures({ ...texturesRef.current })
      }

      // Sequentially extract 1 frozen frame at a time with gentle 240ms spacing when entering sphere
      if (!activeInSphere) return
      for (const item of SPHERE_UPPER_VIDEOS) {
        if (cancelled) return
        if (texturesRef.current[item.id]) continue
        await new Promise<void>((r) => window.setTimeout(r, 240))
        if (cancelled) return
        const tex = await extractSingleVideoPosterTexture(item, maxPosterDim, PANEL_ASPECT)
        if (cancelled) {
          tex.dispose()
          return
        }
        texturesRef.current[item.id] = tex
        setTextures({ ...texturesRef.current })
      }
    }

    void loadAll()

    return () => {
      cancelled = true
    }
  }, [activeInSphere, isMobile])

  // Dispose every generated texture when the extended sphere wing unmounts
  useEffect(() => {
    return () => {
      Object.values(texturesRef.current).forEach((tex) => tex.dispose())
      texturesRef.current = {}
    }
  }, [])

  // Semicircular glass observation parapet arc around the central deck (leaving North bridge open)
  const parapetSegments = useMemo(() => {
    const segs: number[] = []
    // Bridge enters from North (-Z, angle PI around Y if cos=z -> wait: angle=0 is +Z, angle=PI is -Z)
    const count = 16
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2
      // Skip gap near angle = PI (bridge at -Z, Z = 23.25)
      if (Math.abs(a - Math.PI) < 0.42) continue
      segs.push(a)
    }
    return segs
  }, [])

  return (
    <group>
      {/* ===================================================================
          BELVEDERE BRIDGE FROM ANNEX SOUTH PORTAL (Z = 5.5 -> 23.4, X = 42.0, Y = 4.80)
         =================================================================== */}
      <PbrBox
        size={[2.6, 0.28, 18.0]}
        position={[42.0, FLOOR_Y - 0.14, 14.5]}
        pbr={terrazzoPbr}
        color="#2e2a27"
        roughness={0.34}
        castShadow={false}
      />
      {([-1.18, 1.18] as const).map((rx) => (
        <group key={`sph-bridge-rail-${rx}`} position={[42.0 + rx, FLOOR_Y, 14.5]}>
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[0.022, 0.96, 17.8]} />
            <meshPhysicalMaterial
              color="#dce6ea"
              roughness={0.06}
              metalness={0.12}
              clearcoat={1}
              transparent
              opacity={0.28}
            />
          </mesh>
          <PbrBox size={[0.07, 0.055, 18.0]} position={[0, 1.0, 0]} pbr={oakPbr} color="#4c3525" />
          <mesh position={[0, 0.01, 0]}>
            <boxGeometry args={[0.03, 0.014, 17.8]} />
            <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.22} />
          </mesh>
        </group>
      ))}
      {/* Travertine portal piers & lintel framing the Annex -> Extended Sphere Belvedere entrance */}
      <PbrBox size={[0.36, 3.65, 0.44]} position={[40.25, FLOOR_Y + 1.825, 5.5]} pbr={travertinePbr} color="#dfd3c0" />
      <PbrBox size={[0.36, 3.65, 0.44]} position={[43.75, FLOOR_Y + 1.825, 5.5]} pbr={travertinePbr} color="#dfd3c0" />
      <PbrBox size={[3.86, 0.34, 0.46]} position={[42.0, FLOOR_Y + 3.55, 5.5]} pbr={travertinePbr} color="#dfd3c0" />
      {/* Sculpted Travertine & Brass Circular Portal Ring where Bridge enters Sphere (Z = 15.1) */}
      <mesh position={[42.0, FLOOR_Y + 2.0, 15.15]}>
        <torusGeometry args={[2.15, 0.14, 14, 48]} />
        <meshStandardMaterial map={travertinePbr.map} color="#e5dac7" roughness={0.55} />
      </mesh>
      <mesh position={[42.0, FLOOR_Y + 2.0, 15.2]}>
        <torusGeometry args={[1.98, 0.035, 10, 48]} />
        <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.22} />
      </mesh>

      {/* ===================================================================
          CENTRAL FLOATING OBSERVATION PLATFORM INSIDE THE SPHERE (CENTER [42.0, 4.80, 26.5])
         =================================================================== */}
      <group position={[SPHERE_CENTER[0], FLOOR_Y, SPHERE_CENTER[2]]}>
        <ContactShadow position={[0, 0.004, 0]} scale={[7.2, 7.2]} opacity={0.55} />
        <mesh position={[0, -0.14, 0]} receiveShadow>
          <cylinderGeometry args={[3.3, 3.45, 0.28, 48]} />
          <meshStandardMaterial
            map={terrazzoPbr.map}
            normalMap={terrazzoPbr.normalMap}
            roughnessMap={terrazzoPbr.roughnessMap}
            color="#d8cebe"
            roughness={0.34}
          />
        </mesh>
        <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.35, 3.15, 64]} />
          <meshStandardMaterial map={basaltPbr.map} color="#26282e" roughness={0.44} />
        </mesh>
        <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.14, 3.22, 64]} />
          <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.22} />
        </mesh>
        {/* Observation parapet panels */}
        {parapetSegments.map((a, i) => (
          <group
            key={`parapet-${i}`}
            position={[Math.sin(a) * 3.18, 0, Math.cos(a) * 3.18]}
            rotation={[0, a, 0]}
          >
            <mesh position={[0, 0.5, 0]}>
              <boxGeometry args={[1.18, 0.96, 0.022]} />
              <meshPhysicalMaterial
                color="#dce6ea"
                roughness={0.06}
                metalness={0.12}
                clearcoat={1}
                transparent
                opacity={0.26}
              />
            </mesh>
            <PbrBox size={[1.24, 0.055, 0.075]} position={[0, 1.0, 0]} pbr={oakPbr} color="#4c3525" />
          </group>
        ))}

        {/* Interactive architectural return sign facing visitor from North bridge side */}
        <group
          position={[-1.45, 1.35, -3.1]}
          rotation={[0, 0.35, 0]}
          onClick={(e) => {
            e.stopPropagation()
            onReturnToGallery()
          }}
        >
          <MuseumPlaque
            eyebrow="La Galerie Étendue"
            title="Retour vers la Grande Galerie"
            body="Touchez une photographie ou vidéo autour de vous, ou cliquez ici pour revenir."
            position={[0, 0, 0]}
            rotationY={0}
            width={1.72}
            height={1.0}
            dark
            brassPbr={brassPbr}
          />
        </group>
      </group>

      {/* ===================================================================
          MONUMENTAL ARCHITECTURAL SPHERE DOME & MEDIA RINGS ([42.0, 6.2, 26.5])
         =================================================================== */}
      <group position={SPHERE_CENTER}>
        {/* Honed plaster spherical architectural enclosure */}
        <mesh>
          <sphereGeometry args={[11.4, 42, 28]} />
          <meshStandardMaterial
            map={plasterPbr.map}
            normalMap={plasterPbr.normalMap}
            color="#d8cebe"
            roughness={0.78}
            side={THREE.BackSide}
          />
        </mesh>

        {/* 12 Structural Travertine Meridian Ribs spanning the interior dome */}
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={`meridian-${i}`} rotation={[0, (i / 6) * Math.PI, 0]}>
            <torusGeometry args={[11.15, 0.075, 8, 64]} />
            <meshStandardMaterial
              map={travertinePbr.map}
              color="#cfc2ae"
              roughness={0.62}
            />
          </mesh>
        ))}

        {/* Mirror dark basalt floor basin 6.5 m below center deck */}
        <mesh position={[0, -6.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[9.4, 48]} />
          <meshPhysicalMaterial
            color="#151820"
            normalMap={waterNormal}
            normalScale={new THREE.Vector2(0.12, 0.12)}
            roughness={0.12}
            metalness={0.22}
            clearcoat={0.85}
          />
        </mesh>

        {/* Zenithal Skylight Oculus at top of sphere */}
        <mesh position={[0, 10.95, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[3.2, 36]} />
          <meshBasicMaterial color="#fff4df" toneMapped={false} />
        </mesh>
        <mesh position={[0, 10.85, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.15, 3.35, 48]} />
          <meshStandardMaterial map={brassPbr.map} metalness={0.93} roughness={0.22} side={THREE.DoubleSide} />
        </mesh>
        <ArchitecturalLightShaft
          position={[0, 5.2, 0]}
          topRadius={2.4}
          bottomRadius={4.6}
          height={11.0}
          color="#fff1d8"
          opacity={activeInSphere ? 0.032 : 0.01}
        />

        {/* THREE SLOW-ROTATING CURVED SPHERICAL BANDS (29 unique real media items) */}
        {/* Lower Band (-16 deg): 9 Souvenir Memory Videos */}
        <SphericalMediaBand
          items={SPHERE_LOWER_VIDEOS}
          latCenter={-0.28}
          angularWidth={0.24}
          angularHeight={0.27}
          speed={-0.014}
          paused={rotationPaused}
          textures={textures}
          fallbackTex={fallbackTex}
          brassPbr={brassPbr}
          onSelect={onSelectVideo}
        />

        {/* Equatorial Band (+1 deg): 11 Remaining Unique Photographs */}
        <SphericalMediaBand
          items={SPHERE_EQUATOR_PHOTOS}
          latCenter={0.02}
          angularWidth={0.215}
          angularHeight={0.26}
          speed={0.019}
          paused={rotationPaused}
          textures={textures}
          fallbackTex={fallbackTex}
          brassPbr={brassPbr}
          onSelect={onSelectPhoto}
        />

        {/* Upper Band (+19.5 deg): 9 Newly Added Root Videos */}
        <SphericalMediaBand
          items={SPHERE_UPPER_VIDEOS}
          latCenter={0.34}
          angularWidth={0.24}
          angularHeight={0.27}
          speed={-0.016}
          paused={rotationPaused}
          textures={textures}
          fallbackTex={fallbackTex}
          brassPbr={brassPbr}
          onSelect={onSelectVideo}
        />
      </group>
    </group>
  )
}
