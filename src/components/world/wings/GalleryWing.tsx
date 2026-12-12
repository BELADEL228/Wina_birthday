import { useEffect, useMemo, useRef, useState } from 'react'
import type { MutableRefObject } from 'react'
import * as THREE from 'three'
import { memories } from '../../../data/content'
import { MAIN_GALLERY_PLACEMENTS, type CropRect } from '../../../data/extendedMedia'
import { mediaManifest } from '../../../data/media'
import { galleryChairPath } from '../PhotorealisticGallery'
import { ArchitecturalWallScreen } from '../audiovisual/ArchitecturalWallScreen'
import {
  createMediaFallbackTexture,
  loadProcessedMuseumTexture,
} from '../audiovisual/museumTextureUtils'
import {
  ArchitecturalLightShaft,
  ArchitecturalWindowBay,
  BaseboardRun,
  ContactShadow,
  FramedMuseumArtwork,
  InteriorSwingDoor,
  LazyLoungeChair,
  MuseumPlaque,
  PbrBox,
  WallSconce,
} from '../pilot/ArchitecturalDetails'
import type { MuseumMaterialLibrary } from '../pilot/materials'

export interface GalleryInspectionItem {
  title: string
  caption: string
  src: string
  fallbackSrc?: string
  rotateDeg?: number
  crop?: CropRect
}

export function GalleryWing({
  materials,
  isMobile,
  exitDoorOpen,
  exitDoorAngleRef,
  onToggleExitDoor,
  onInspectPhoto,
  onOpenVideoAnnex,
  onOpenExtendedSphere,
  onOpenArchiveModal,
  activeInZone,
}: {
  materials: MuseumMaterialLibrary
  isMobile: boolean
  exitDoorOpen: boolean
  exitDoorAngleRef: MutableRefObject<number>
  onToggleExitDoor: () => void
  onInspectPhoto: (item: GalleryInspectionItem) => void
  onOpenVideoAnnex: () => void
  onOpenExtendedSphere: () => void
  onOpenArchiveModal: () => void
  activeInZone: boolean
}) {
  const {
    plaster: plasterPbr,
    terrazzo: terrazzoPbr,
    limestone: limestonePbr,
    oak: oakPbr,
    walnut: walnutPbr,
    basalt: basaltPbr,
    brass: brassPbr,
    travertine: travertinePbr,
    linen: linenPbr,
  } = materials

  const floorY = 4.8
  const corridorHeight = 4.2
  const galleryHeight = 6.4

  const [textures, setTextures] = useState<Record<string, THREE.Texture>>({})
  const texturesRef = useRef<Record<string, THREE.Texture>>({})
  const fallbackTex = useMemo(() => createMediaFallbackTexture('Galerie', 'Chargement…'), [])

  useEffect(() => () => fallbackTex.dispose(), [fallbackTex])

  useEffect(() => {
    let cancelled = false
    const maxDim = isMobile ? 512 : 896

    async function loadGalleryFrames() {
      const batchSize = 4
      for (let i = 0; i < MAIN_GALLERY_PLACEMENTS.length; i += batchSize) {
        if (cancelled) return
        const slice = MAIN_GALLERY_PLACEMENTS.slice(i, i + batchSize)
        const loaded = await Promise.all(
          slice.map(async ({ media }) => {
            const tex = await loadProcessedMuseumTexture(media, maxDim)
            return [media.id, tex] as const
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
    }

    void loadGalleryFrames()

    return () => {
      cancelled = true
    }
  }, [isMobile])

  useEffect(() => {
    return () => {
      Object.values(texturesRef.current).forEach((tex) => tex.dispose())
      texturesRef.current = {}
    }
  }, [])

  const videoCount = useMemo(
    () => mediaManifest.filter((m) => m.ready && m.type === 'video').length,
    [],
  )

  return (
    <group>
      {/* ===================================================================
          COULOIR A — GALERIE HAUTE (X ∈ [17.5, 29.0], Z ∈ [-11.1, -7.2], Y = +4.80)
         =================================================================== */}
      <PbrBox
        size={[11.5, 0.28, 3.9]}
        position={[23.25, floorY - 0.14, -9.15]}
        pbr={terrazzoPbr}
        color="#ddd2c1"
        roughness={0.3}
        clearcoat={0.44}
        clearcoatRoughness={0.15}
        castShadow={false}
      />
      {/* Brass floor runner */}
      <mesh position={[22.8, floorY + 0.003, -9.15]}>
        <boxGeometry args={[10.4, 0.004, 0.022]} />
        <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.24} />
      </mesh>
      {/* Ceiling */}
      <PbrBox
        size={[11.5, 0.3, 4.1]}
        position={[23.25, floorY + corridorHeight + 0.15, -9.15]}
        pbr={plasterPbr}
        color="#ece4d8"
      />
      {/* North Wall (Z = -11.1) with 3 vertical slit windows */}
      <PbrBox
        size={[11.5, 1.5, 0.36]}
        position={[23.25, floorY + 0.75, -11.1]}
        pbr={limestonePbr}
        color="#ddd1bf"
        roughness={0.76}
      />
      <PbrBox
        size={[11.5, 0.7, 0.36]}
        position={[23.25, floorY + corridorHeight - 0.35, -11.1]}
        pbr={plasterPbr}
        color="#eae2d5"
      />
      {[17.5, 20.8, 23.8, 26.8].map((sx, idx) => {
        const segW = idx === 0 ? 2.5 : idx === 3 ? 2.2 : 2.2
        const centerX = idx === 0 ? 18.75 : sx + 0.4 + segW / 2
        return (
          <PbrBox
            key={`cwall-${idx}`}
            size={[segW, 2.0, 0.36]}
            position={[centerX, floorY + 2.5, -11.1]}
            pbr={plasterPbr}
            color="#eae2d5"
          />
        )
      })}
      {[20.4, 23.4, 26.4].map((wx) => (
        <group key={`slit-${wx}`} position={[wx, floorY + 2.5, -11.1]}>
          <mesh position={[0, 0, -0.1]}>
            <planeGeometry args={[0.9, 2.1]} />
            <meshBasicMaterial color="#e9eef2" toneMapped={false} />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.78, 1.96, 0.04]} />
            <meshPhysicalMaterial
              color="#dfeaf0"
              roughness={0.06}
              metalness={0.12}
              clearcoat={1}
              transparent
              opacity={0.28}
            />
          </mesh>
          {/* Violet upper glass strip */}
          <mesh position={[0, 0.78, 0.01]}>
            <boxGeometry args={[0.78, 0.38, 0.04]} />
            <meshPhysicalMaterial color="#8f63cf" roughness={0.08} clearcoat={1} transparent opacity={0.48} />
          </mesh>
        </group>
      ))}
      {/* Corridor East End Wall (X = 29.0) */}
      <PbrBox
        size={[0.38, corridorHeight, 4.1]}
        position={[29.0, floorY + corridorHeight / 2, -9.15]}
        pbr={limestonePbr}
        color="#ded2c0"
        roughness={0.78}
      />
      <MuseumPlaque
        eyebrow="Direction · Niveau +1"
        title="Grande Galerie"
        body="Tournez à droite pour entrer dans les petits moments."
        position={[28.78, floorY + 1.85, -9.15]}
        rotationY={-Math.PI / 2}
        width={1.9}
        height={1.1}
        brassPbr={brassPbr}
      />
      {/* Corridor South Wall (X ∈ [17.5, 24.4]) leaving X ∈ [24.4, 28.6] open into Zone 2 */}
      <PbrBox
        size={[6.9, corridorHeight, 0.38]}
        position={[20.95, floorY + corridorHeight / 2, -7.2]}
        pbr={plasterPbr}
        color="#eae2d5"
      />
      <BaseboardRun length={11.2} position={[23.2, floorY, -10.9]} rotationY={0} pbr={limestonePbr} />
      <BaseboardRun length={6.7} position={[20.95, floorY, -7.4]} rotationY={Math.PI} pbr={limestonePbr} />
      <WallSconce position={[21.5, floorY + 2.35, -7.4]} rotationY={Math.PI} brassPbr={brassPbr} intensity={activeInZone ? 6 : 1.5} />
      <WallSconce position={[25.8, floorY + 2.35, -10.9]} rotationY={0} brassPbr={brassPbr} intensity={activeInZone ? 6 : 1.5} />

      {/* ===================================================================
          ZONE 2 — GRANDE GALERIE DES SOUVENIRS (X ∈ [19.0, 37.5], Z ∈ [-7.2, +9.0])
         =================================================================== */}
      <PbrBox
        size={[18.5, 0.28, 16.2]}
        position={[28.25, floorY - 0.14, 0.9]}
        pbr={terrazzoPbr}
        color="#e1d7c7"
        roughness={0.28}
        clearcoat={0.44}
        clearcoatRoughness={0.15}
        envMapIntensity={0.95}
        castShadow={false}
      />
      {/* Brass floor gallery border */}
      <mesh position={[28.25, floorY + 0.003, 0.9]}>
        <boxGeometry args={[14.8, 0.004, 0.024]} />
        <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.24} />
      </mesh>

      {/* North Wall (Z = -7.2) flanking the 4.2m entry portal X ∈ [24.4, 28.6] */}
      <PbrBox
        size={[5.4, galleryHeight, 0.42]}
        position={[21.7, floorY + galleryHeight / 2, -7.2]}
        pbr={plasterPbr}
        color="#ebe3d6"
      />
      <PbrBox
        size={[8.9, galleryHeight, 0.42]}
        position={[33.05, floorY + galleryHeight / 2, -7.2]}
        pbr={plasterPbr}
        color="#ebe3d6"
      />
      <PbrBox
        size={[4.2, galleryHeight - 4.2, 0.42]}
        position={[26.5, floorY + 4.2 + (galleryHeight - 4.2) / 2, -7.2]}
        pbr={plasterPbr}
        color="#ebe3d6"
      />
      {/* Portal oak & brass surround */}
      {[24.4, 28.6].map((px) => (
        <PbrBox key={`np-${px}`} size={[0.16, 4.2, 0.5]} position={[px, floorY + 2.1, -7.2]} pbr={oakPbr} color="#483324" />
      ))}
      <PbrBox size={[4.36, 0.18, 0.5]} position={[26.5, floorY + 4.25, -7.2]} pbr={oakPbr} color="#483324" />

      {/* West Wall (X = 19.0, Z ∈ [-7.2, +9.0]) */}
      <PbrBox
        size={[0.42, galleryHeight, 16.2]}
        position={[19.0, floorY + galleryHeight / 2, 0.9]}
        pbr={plasterPbr}
        color="#ebe3d6"
      />
      <BaseboardRun length={15.8} position={[19.22, floorY, 0.9]} rotationY={Math.PI / 2} pbr={limestonePbr} />

      {/* East Wall (X = 37.5, Z ∈ [-7.2, +9.0]) with Video Annex Portal (Z ∈ [-0.9, +2.9]) & High Clerestory */}
      <PbrBox
        size={[0.42, 3.6, 6.3]}
        position={[37.5, floorY + 1.8, -4.05]}
        pbr={limestonePbr}
        color="#ddd1bf"
        roughness={0.76}
      />
      <PbrBox
        size={[0.42, 3.6, 6.1]}
        position={[37.5, floorY + 1.8, 5.95]}
        pbr={limestonePbr}
        color="#ddd1bf"
        roughness={0.76}
      />
      <PbrBox
        size={[0.42, 0.8, 16.2]}
        position={[37.5, floorY + galleryHeight - 0.4, 0.9]}
        pbr={plasterPbr}
        color="#ebe3d6"
      />
      {/* Wall piers around Video Annex portal */}
      <PbrBox size={[0.42, 2.0, 2.2]} position={[37.5, floorY + 4.6, -6.1]} pbr={plasterPbr} color="#ebe3d6" />
      <PbrBox size={[0.42, 2.0, 2.2]} position={[37.5, floorY + 4.6, 7.9]} pbr={plasterPbr} color="#ebe3d6" />
      <PbrBox size={[0.42, 2.0, 3.8]} position={[37.5, floorY + 4.6, 1.0]} pbr={plasterPbr} color="#ebe3d6" />
      {/* High East Clerestory Windows */}
      <group position={[37.5, floorY + 4.6, -2.9]} rotation={[0, -Math.PI / 2, 0]}>
        <ArchitecturalWindowBay
          position={[0, 0, 0]}
          width={4.0}
          height={1.9}
          limestonePbr={limestonePbr}
          brassPbr={brassPbr}
        />
      </group>
      <group position={[37.5, floorY + 4.6, 4.9]} rotation={[0, -Math.PI / 2, 0]}>
        <ArchitecturalWindowBay
          position={[0, 0, 0]}
          width={4.0}
          height={1.9}
          limestonePbr={limestonePbr}
          brassPbr={brassPbr}
        />
      </group>

      {/* South Wall (Z = +9.0, X ∈ [19.0, 37.5]) with exit door at X = 27.0 */}
      <PbrBox
        size={[6.9, galleryHeight, 0.42]}
        position={[22.45, floorY + galleryHeight / 2, 9.0]}
        pbr={plasterPbr}
        color="#ebe3d6"
      />
      <PbrBox
        size={[9.4, galleryHeight, 0.42]}
        position={[32.8, floorY + galleryHeight / 2, 9.0]}
        pbr={plasterPbr}
        color="#ebe3d6"
      />
      <PbrBox
        size={[2.2, galleryHeight - 3.2, 0.42]}
        position={[27.0, floorY + 3.2 + (galleryHeight - 3.2) / 2, 9.0]}
        pbr={plasterPbr}
        color="#ebe3d6"
      />
      <InteriorSwingDoor
        position={[27.0, floorY, 9.0]}
        rotationY={Math.PI / 2}
        width={2.2}
        height={3.2}
        doubleLeaf
        openTarget={exitDoorOpen}
        doorAngleRef={exitDoorAngleRef}
        onToggle={onToggleExitDoor}
        leafPbr={oakPbr}
        leafColor="#3c2b20"
        brassPbr={brassPbr}
        thresholdPbr={limestonePbr}
        swingDir={1}
      />

      {/* Gallery Ceiling & Skylight Louvers */}
      <PbrBox size={[18.8, 0.32, 3.8]} position={[28.25, floorY + galleryHeight + 0.16, -5.3]} pbr={plasterPbr} color="#efe7db" />
      <PbrBox size={[18.8, 0.32, 3.8]} position={[28.25, floorY + galleryHeight + 0.16, 7.1]} pbr={plasterPbr} color="#efe7db" />
      <PbrBox size={[3.6, 0.32, 8.8]} position={[20.8, floorY + galleryHeight + 0.16, 0.9]} pbr={plasterPbr} color="#efe7db" />
      <PbrBox size={[3.6, 0.32, 8.8]} position={[35.7, floorY + galleryHeight + 0.16, 0.9]} pbr={plasterPbr} color="#efe7db" />
      <mesh position={[28.25, floorY + galleryHeight + 0.48, 0.9]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[11.4, 8.8]} />
        <meshBasicMaterial color="#fff5e4" toneMapped={false} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <PbrBox
          key={`gal-louver-${i}`}
          size={[0.14, 0.46, 8.6]}
          position={[23.2 + i * 1.25, floorY + galleryHeight - 0.14, 0.9]}
          pbr={oakPbr}
          color="#553f2e"
          roughness={0.46}
        />
      ))}

      {/* Framed Real Photographs (12 balanced works: entourage, friends, group & Wina) */}
      {MAIN_GALLERY_PLACEMENTS.map(({ media, position, rotationY }) => (
        <FramedMuseumArtwork
          key={media.id}
          texture={textures[media.id] ?? fallbackTex}
          position={position}
          rotationY={rotationY}
          walnutPbr={walnutPbr}
          brassPbr={brassPbr}
          linenPbr={linenPbr}
          pictureLight
          cartelLabel={media.title}
          onInspect={() =>
            onInspectPhoto({
              title: media.title,
              caption: media.caption,
              src: media.src,
              fallbackSrc: media.fallbackSrc,
              rotateDeg: media.rotateDeg,
              crop: media.crop,
            })
          }
        />
      ))}

      {/* Four Authentic Chapter II Milestone Plaques */}
      <MuseumPlaque
        eyebrow="Souvenir 01"
        title={memories[0].title}
        body={memories[0].text}
        position={[19.24, floorY + 1.85, -1.4]}
        rotationY={Math.PI / 2}
        width={2.15}
        height={1.35}
        brassPbr={brassPbr}
      />
      <MuseumPlaque
        eyebrow="Souvenir 02"
        title={memories[1].title}
        body={memories[1].text}
        position={[19.24, floorY + 1.85, 3.0]}
        rotationY={Math.PI / 2}
        width={2.15}
        height={1.35}
        brassPbr={brassPbr}
      />
      <MuseumPlaque
        eyebrow="Souvenir 03"
        title={memories[2].title}
        body={memories[2].text}
        position={[37.26, floorY + 1.85, -2.2]}
        rotationY={-Math.PI / 2}
        width={2.05}
        height={1.35}
        brassPbr={brassPbr}
      />
      <MuseumPlaque
        eyebrow="Souvenir 04"
        title={memories[3].title}
        body={memories[3].text}
        position={[37.26, floorY + 1.85, 4.2]}
        rotationY={-Math.PI / 2}
        width={2.05}
        height={1.35}
        brassPbr={brassPbr}
      />

      {/* Central Sculpted Travertine & Walnut Gallery Bench + Lounge Chair + Contact Shadows */}
      <group position={[28.0, floorY, 0.9]}>
        <ContactShadow position={[0, 0.004, 0]} scale={[3.2, 1.4]} opacity={0.62} />
        <PbrBox size={[2.6, 0.12, 0.78]} position={[0, 0.44, 0]} pbr={walnutPbr} color="#4e3423" roughness={0.42} />
        {([-0.95, 0.95] as const).map((bx) => (
          <PbrBox key={bx} size={[0.24, 0.38, 0.72]} position={[bx, 0.19, 0]} pbr={travertinePbr} color="#e5dac7" />
        ))}
      </group>
      <LazyLoungeChair modelPath={galleryChairPath} position={[22.4, floorY, 5.8]} rotationY={Math.PI * 0.72} />

      {/* Architectural Audiovisual Wall Installation (Salle 2) */}
      <ArchitecturalWallScreen roomId="gallery" materials={materials} />

      {/* Gallery Daylight & Subtle Skylight Light Shaft */}
      <ArchitecturalLightShaft
        position={[28.25, floorY + 3.4, 0.9]}
        rotation={[0, 0, -0.14]}
        topRadius={2.4}
        bottomRadius={4.8}
        height={6.2}
        color="#fff4e0"
        opacity={activeInZone ? 0.048 : 0.015}
      />

      {/* Gallery Daylight & Accent Lighting */}
      <pointLight position={[23.2, floorY + 4.8, 0.8]} color="#fff0d8" intensity={activeInZone ? 16 : 3} distance={15} decay={2} />
      <pointLight position={[32.8, floorY + 4.8, 0.8]} color="#fff0d8" intensity={activeInZone ? 16 : 3} distance={15} decay={2} />

      {/* ===================================================================
          INTERSECTION EST — CABINET DE PROJECTION / ANNEXE VIDÉO
          (X ∈ [37.5, 46.5], Z ∈ [-3.0, +5.5], Y = +4.80)
         =================================================================== */}
      {/* Interactive portal sign */}
      <group
        position={[37.25, floorY + 3.65, 1.0]}
        onClick={(e) => {
          e.stopPropagation()
          onOpenVideoAnnex()
        }}
      >
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.08, 0.42, 2.2]} />
          <meshStandardMaterial color="#25201c" metalness={0.65} roughness={0.38} />
        </mesh>
        <mesh position={[-0.045, 0, 0]}>
          <boxGeometry args={[0.01, 0.02, 1.9]} />
          <meshStandardMaterial map={brassPbr.map} metalness={0.94} roughness={0.22} />
        </mesh>
      </group>

      {/* Dark honed basalt floor */}
      <PbrBox
        size={[9.0, 0.28, 8.5]}
        position={[42.0, floorY - 0.14, 1.25]}
        pbr={basaltPbr}
        color="#23252a"
        roughness={0.44}
        castShadow={false}
      />
      {/* Walnut & dark plaster ceiling */}
      <PbrBox
        size={[9.0, 0.28, 8.5]}
        position={[42.0, floorY + 4.2 + 0.14, 1.25]}
        pbr={walnutPbr}
        color="#38261b"
      />
      {/* North, South (open portal to Extended Sphere at X ∈ [40.75, 43.25]) & East walls */}
      <PbrBox size={[9.0, 4.2, 0.38]} position={[42.0, floorY + 2.1, -3.0]} pbr={walnutPbr} color="#453022" />
      <PbrBox size={[3.25, 4.2, 0.38]} position={[39.125, floorY + 2.1, 5.5]} pbr={walnutPbr} color="#453022" />
      <PbrBox size={[3.25, 4.2, 0.38]} position={[44.875, floorY + 2.1, 5.5]} pbr={walnutPbr} color="#453022" />
      <PbrBox size={[2.5, 1.0, 0.38]} position={[42.0, floorY + 3.7, 5.5]} pbr={walnutPbr} color="#453022" />
      <PbrBox size={[0.38, 4.2, 8.5]} position={[46.5, floorY + 2.1, 1.25]} pbr={walnutPbr} color="#3a271c" />
      {/* Acoustic vertical walnut slats along North & South sides (skipping South Sphere portal) */}
      {Array.from({ length: 14 }, (_, i) => {
        const sx = 38.4 + i * 0.56
        const skipSouth = sx >= 40.45 && sx <= 43.55
        return (
          <group key={`slat-${i}`}>
            <PbrBox size={[0.07, 3.8, 0.08]} position={[sx, floorY + 2.0, -2.76]} pbr={walnutPbr} color="#5e402d" />
            {!skipSouth && (
              <PbrBox size={[0.07, 3.8, 0.08]} position={[sx, floorY + 2.0, 5.26]} pbr={walnutPbr} color="#5e402d" />
            )}
          </group>
        )
      })}
      {/* Cinema bench */}
      <PbrBox size={[1.1, 0.44, 3.2]} position={[41.4, floorY + 0.22, 1.0]} pbr={linenPbr} color="#3a3330" roughness={0.88} />
      <PbrBox size={[1.18, 0.08, 3.28]} position={[41.4, floorY + 0.04, 1.0]} pbr={walnutPbr} color="#463022" />
      {/* Large Recessed Walnut & Brass Projection Screen (Salle 2B — Annexe) */}
      <ArchitecturalWallScreen roomId="annex" materials={materials} />
      {/* Clickable Archive Plaque on North Walnut Wall beside Cinema Screen */}
      <group
        position={[44.5, floorY + 2.05, -2.72]}
        rotation={[0, 0, 0]}
        onClick={(e) => {
          e.stopPropagation()
          onOpenArchiveModal()
        }}
      >
        <MuseumPlaque
          eyebrow="Collection · Archive"
          title="Ouvrir les 9 vidéos & 18 photos"
          body="Touchez ce cartel pour consulter les souvenirs filmés et photographies privées."
          position={[0, 0, 0]}
          rotationY={0}
          width={1.75}
          height={1.15}
          dark
          brassPbr={brassPbr}
        />
      </group>
      {/* Subtle violet acoustic cove in Video Annex */}
      <mesh position={[42.0, floorY + 4.08, -2.75]}>
        <boxGeometry args={[7.8, 0.04, 0.04]} />
        <meshStandardMaterial color="#a67be4" emissive="#8452ce" emissiveIntensity={1.5} />
      </mesh>
      {/* Curated Universe Plaques inside the Walnut Projection Annex */}
      <MuseumPlaque
        eyebrow="Ses Univers · Séries & Musique"
        title="La Reina del Flow & Sirf Tum"
        body="Les histoires intenses, la musique qui reste en tête et les soirées où l’on suit chaque épisode avec émotion."
        position={[41.6, floorY + 2.05, -2.72]}
        rotationY={0}
        width={2.5}
        height={1.45}
        dark
        brassPbr={brassPbr}
      />
      <MuseumPlaque
        eyebrow="Ses Univers · Plaisirs Simples"
        title="MacGyver, l’alloco & les rires"
        body="L’ingéniosité calme d’un classique, un plat d’alloco partagé et la spontanéité de la petite fille en elle."
        position={[39.1, floorY + 2.05, 5.22]}
        rotationY={Math.PI}
        width={2.15}
        height={1.35}
        dark
        brassPbr={brassPbr}
      />
      <group
        position={[44.85, floorY + 2.05, 5.22]}
        rotation={[0, Math.PI, 0]}
        onClick={(e) => {
          e.stopPropagation()
          onOpenExtendedSphere()
        }}
      >
        <MuseumPlaque
          eyebrow="Nouvelle salle · Immersion 360°"
          title="Entrer dans la Galerie Sphérique"
          body="Touchez ce cartel pour découvrir l’ensemble des photos et vidéos sur les anneaux courbes."
          position={[0, 0, 0]}
          rotationY={0}
          width={2.05}
          height={1.3}
          dark
          brassPbr={brassPbr}
        />
      </group>
      <pointLight
        position={[42.0, floorY + 3.6, 1.1]}
        color="#ffe6c7"
        intensity={activeInZone ? 11 + videoCount * 0.2 : 2}
        distance={12}
        decay={2}
      />
    </group>
  )
}
