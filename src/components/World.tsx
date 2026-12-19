import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { MutableRefObject, RefObject } from 'react'
import * as THREE from 'three'
import { galleryTexturePaths } from './world/PhotorealisticGallery'
import {
  createMediaFallbackTexture,
  loadProcessedMuseumTexture,
} from './world/audiovisual/museumTextureUtils'
import { MuseumEnvironment } from './world/pilot/MuseumEnvironment'
import { VestibulePilot } from './world/pilot/VestibulePilot'
import {
  createMuseumMaterialLibrary,
  disposeMuseumMaterialLibrary,
} from './world/pilot/materials'
import {
  GalleryWing,
  type GalleryInspectionItem,
} from './world/wings/GalleryWing'
import { SphericalExtendedGalleryWing } from './world/wings/SphericalExtendedGalleryWing'
import { NightReposoirWing } from './world/wings/NightReposoirWing'
import { CloisterBridgeWing } from './world/wings/CloisterBridgeWing'
import { IntimacyRotundaWing } from './world/wings/IntimacyRotundaWing'
import type { MuseumMediaDescriptor } from '../data/extendedMedia'
import { museumAudiovisual } from '../audio/museumAudiovisual'
import { resolveMediaUrl } from '../data/mediaUrls'
import {
  DOOR_GATES,
  EXTENDED_SPHERE_CAMERA,
  getMuseumZoneInfo,
  sampleMuseumPath,
  VIDEO_ANNEX_CAMERA,
  type DoorKey,
  type MuseumZoneInfo,
} from './world/museumPath'

function preparePhotoTexture(texture: THREE.Texture, anisotropy: number) {
  const image = texture.image as HTMLImageElement | HTMLCanvasElement | undefined
  if (image) {
    const w = image instanceof HTMLImageElement ? image.naturalWidth : image.width
    const h = image instanceof HTMLImageElement ? image.naturalHeight : image.height
    const maxDim = anisotropy <= 2 ? 960 : 1280
    const scale = Math.min(1, maxDim / Math.max(1, w, h))
    if (scale < 1) {
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(w * scale)
      canvas.height = Math.round(h * scale)
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
        texture.image = canvas
        texture.needsUpdate = true
      }
    }
  }
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = anisotropy
}

function CameraRig({
  routePosition,
  doorsOpen,
  doorAngles,
  onOpenDoor,
  inVideoAnnex,
  inExtendedSphere,
  onZoneChange,
  onActiveChapterChange,
  isMobile,
}: {
  routePosition: RefObject<number>
  doorsOpen: Record<DoorKey, boolean>
  doorAngles: Record<DoorKey, MutableRefObject<number>>
  onOpenDoor: (key: DoorKey) => void
  inVideoAnnex: boolean
  inExtendedSphere: boolean
  onZoneChange: (info: MuseumZoneInfo) => void
  onActiveChapterChange: (chapterIdx: number) => void
  isMobile: boolean
}) {
  const { camera, gl } = useThree()
  const hover = useRef({ x: 0, y: 0 })
  const dragLook = useRef({ yaw: 0, pitch: 0 })
  const smoothT = useRef(0)
  const freeSphereRef = useRef(inExtendedSphere)
  const onSpherePath = smoothT.current >= 1.69 && smoothT.current <= 1.86
  freeSphereRef.current = inExtendedSphere || onSpherePath

  useEffect(() => {
    if (!inExtendedSphere) {
      dragLook.current.yaw = THREE.MathUtils.clamp(dragLook.current.yaw, -1.12, 1.12)
      dragLook.current.pitch = THREE.MathUtils.clamp(dragLook.current.pitch, -0.58, 0.68)
    } else {
      dragLook.current.yaw = 0
      dragLook.current.pitch = 0
    }
  }, [inExtendedSphere])
  const dragState = useRef<{ active: boolean; lastX: number; lastY: number; pointerId: number | null }>({
    active: false,
    lastX: 0,
    lastY: 0,
    pointerId: null,
  })
  const walkPhase = useRef(0)
  const targetPos = useMemo(() => new THREE.Vector3(-6.2, 1.62, 0), [])
  const targetLook = useMemo(() => new THREE.Vector3(0, 1.85, 0), [])
  const currentLook = useMemo(() => new THREE.Vector3(0, 1.85, 0), [])
  const forwardVec = useMemo(() => new THREE.Vector3(), [])
  const rotatedLook = useMemo(() => new THREE.Vector3(), [])
  const lastZoneKey = useRef('')
  const lastChapter = useRef(-1)
  const triggeredDoorsRef = useRef<Set<DoorKey>>(new Set())

  useEffect(() => {
    camera.position.set(-6.2, 1.62, 0)
    camera.lookAt(0, 1.85, 0)
  }, [camera])

  useEffect(() => {
    const dom = gl.domElement

    function onPointerDown(event: PointerEvent) {
      dragState.current = {
        active: true,
        lastX: event.clientX,
        lastY: event.clientY,
        pointerId: event.pointerId,
      }
    }

    function onPointerMove(event: PointerEvent) {
      if (dragState.current.active && dragState.current.pointerId === event.pointerId) {
        const dx = event.clientX - dragState.current.lastX
        const dy = event.clientY - dragState.current.lastY
        dragState.current.lastX = event.clientX
        dragState.current.lastY = event.clientY

        const sens = event.pointerType === 'touch' ? 0.0052 : 0.0038
        if (freeSphereRef.current) {
          dragLook.current.yaw = dragLook.current.yaw - dx * sens
          dragLook.current.pitch = THREE.MathUtils.clamp(dragLook.current.pitch + dy * sens, -1.22, 1.22)
        } else {
          dragLook.current.yaw = THREE.MathUtils.clamp(dragLook.current.yaw - dx * sens, -1.12, 1.12)
          if (event.pointerType !== 'touch' || Math.abs(dx) > Math.abs(dy) * 0.4) {
            dragLook.current.pitch = THREE.MathUtils.clamp(dragLook.current.pitch + dy * sens, -0.58, 0.68)
          }
        }
        return
      }

      if (event.pointerType === 'mouse') {
        hover.current.x = (event.clientX / window.innerWidth - 0.5) * 2
        hover.current.y = (event.clientY / window.innerHeight - 0.5) * 2
      }
    }

    function onPointerUp(event: PointerEvent) {
      if (dragState.current.pointerId === event.pointerId) {
        dragState.current.active = false
        dragState.current.pointerId = null
      }
    }

    dom.addEventListener('pointerdown', onPointerDown, { passive: true })
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerup', onPointerUp, { passive: true })
    window.addEventListener('pointercancel', onPointerUp, { passive: true })
    return () => {
      dom.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
    }
  }, [gl])

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const raw = THREE.MathUtils.clamp(routePosition.current, 0, 6)

    // Auto-open doors smoothly as visitor approaches their threshold,
    // holding safely at door without ever pulling the camera backward.
    let allowedT = raw
    for (const gate of DOOR_GATES) {
      if (raw >= gate.triggerT && !doorsOpen[gate.key] && !triggeredDoorsRef.current.has(gate.key)) {
        triggeredDoorsRef.current.add(gate.key)
        onOpenDoor(gate.key)
      }
      const cleared = Math.abs(doorAngles[gate.key].current) >= 0.45
      if (!cleared && raw > gate.holdT && raw <= gate.holdT + 0.45) {
        allowedT = Math.min(allowedT, Math.max(gate.holdT, smoothT.current))
      }
    }

    const prevT = smoothT.current
    const dist = Math.abs(allowedT - smoothT.current)
    const dampSpeed = dist > 1.2 ? 9.5 : 4.8
    smoothT.current = THREE.MathUtils.damp(smoothT.current, allowedT, dampSpeed, delta)

    if (inExtendedSphere) {
      targetPos.copy(EXTENDED_SPHERE_CAMERA.pos)
      targetLook.copy(EXTENDED_SPHERE_CAMERA.look)
    } else if (inVideoAnnex) {
      targetPos.copy(VIDEO_ANNEX_CAMERA.pos)
      targetLook.copy(VIDEO_ANNEX_CAMERA.look)
    } else {
      sampleMuseumPath(smoothT.current, targetPos, targetLook)
    }

    // Subtle human walking cadence when advancing along corridors and stairs
    const onSphereCenter = inExtendedSphere || (smoothT.current >= 1.72 && smoothT.current <= 1.86)
    freeSphereRef.current = onSphereCenter
    const tVelocity = Math.abs(smoothT.current - prevT) / Math.max(0.008, delta)
    const walkWeight = Math.min(1, tVelocity * 2.8)
    if (walkWeight > 0.02) {
      walkPhase.current += delta * (4.4 + walkWeight * 4.0)
      // Ease free look gently back toward architectural axis while walking (unless standing inside Sphere)
      if (!dragState.current.active && !onSphereCenter) {
        dragLook.current.yaw = THREE.MathUtils.damp(dragLook.current.yaw, 0, 1.5, delta)
        dragLook.current.pitch = THREE.MathUtils.damp(dragLook.current.pitch, 0, 1.5, delta)
      }
    }

    forwardVec.copy(targetLook).sub(targetPos).normalize()
    const baseYaw = Math.atan2(forwardVec.x, forwardVec.z)
    const basePitch = Math.asin(THREE.MathUtils.clamp(forwardVec.y, -0.92, 0.92))

    // Apply subtle walking head-bob orthogonally to walking axis
    if (walkWeight > 0.02 && !inVideoAnnex && !onSphereCenter) {
      const bobY = Math.sin(walkPhase.current * 2) * 0.014 * walkWeight
      const bobSide = Math.cos(walkPhase.current) * 0.008 * walkWeight
      targetPos.y += bobY
      targetPos.x += Math.cos(baseYaw) * bobSide
      targetPos.z -= Math.sin(baseYaw) * bobSide
    }

    const hoverYaw = isMobile || dragState.current.active || onSphereCenter ? 0 : -hover.current.x * 0.1
    const hoverPitch = isMobile || dragState.current.active || onSphereCenter ? 0 : -hover.current.y * 0.07

    const totalYaw = baseYaw + dragLook.current.yaw + hoverYaw
    const maxPitch = onSphereCenter ? 1.24 : 0.85
    const totalPitch = THREE.MathUtils.clamp(basePitch + dragLook.current.pitch + hoverPitch, -maxPitch, maxPitch)
    const cosP = Math.cos(totalPitch)

    rotatedLook.set(
      targetPos.x + Math.sin(totalYaw) * cosP * 5,
      targetPos.y + Math.sin(totalPitch) * 5,
      targetPos.z + Math.cos(totalYaw) * cosP * 5,
    )

    const camLerp = 1 - Math.exp(-8.5 * delta)
    camera.position.lerp(targetPos, camLerp)
    currentLook.lerp(rotatedLook, 1 - Math.exp(-8.0 * delta))
    camera.lookAt(currentLook)

    const chapterIdx = Math.min(5, Math.floor(smoothT.current + 0.02))
    if (chapterIdx !== lastChapter.current) {
      lastChapter.current = chapterIdx
      onActiveChapterChange(chapterIdx)
    }

    const info = getMuseumZoneInfo(smoothT.current, doorsOpen, inVideoAnnex, inExtendedSphere)
    const zoneFingerprint = `${info.code}|${info.pendingDoor ?? ''}|${inVideoAnnex}|${inExtendedSphere}`
    if (zoneFingerprint !== lastZoneKey.current) {
      lastZoneKey.current = zoneFingerprint
      onZoneChange(info)
    }

    // Spatial audiovisual trigger driven strictly by real 3D camera world position
    museumAudiovisual.updateCameraPosition(camera.position)
  })

  return null
}

function IntimacyRotundaWingLoader({
  isMobile,
  ...props
}: Omit<Parameters<typeof IntimacyRotundaWing>[0], 'portraitTexture'> & { isMobile: boolean }) {
  const [portraitTexture, setPortraitTexture] = useState<THREE.Texture>(() =>
    createMediaFallbackTexture('Pour toi, Wina', 'Chargement…'),
  )

  useEffect(() => {
    let cancelled = false
    void loadProcessedMuseumTexture(
      {
        id: 'rotunda-portrait-cover',
        kind: 'photo',
        category: 'wina',
        src: resolveMediaUrl('photos/wina/wina-portrait-01.jpg'),
        title: 'Pour toi, Wina',
        caption: '',
      },
      isMobile ? 768 : 1024,
    ).then((tex) => {
      if (cancelled) {
        tex.dispose()
        return
      }
      setPortraitTexture((prev) => {
        prev.dispose()
        return tex
      })
    })
    return () => {
      cancelled = true
    }
  }, [isMobile])

  useEffect(() => () => portraitTexture.dispose(), [portraitTexture])

  return <IntimacyRotundaWing {...props} portraitTexture={portraitTexture} />
}

function MuseumScene({
  routePosition,
  doorsOpen,
  doorAngles,
  onToggleDoor,
  onOpenDoor,
  onAdvanceStairs,
  inVideoAnnex,
  onOpenVideoAnnex,
  inExtendedSphere,
  onOpenExtendedSphere,
  onReturnToGallery,
  spherePaused,
  onInspectPhoto,
  onSelectSphereVideo,
  onOpenArchiveModal,
  selectedQuality,
  onQualitySelect,
  letterRevealed,
  onRevealLetter,
  onZoneChange,
  onSceneReady,
  isMobile,
}: {
  routePosition: RefObject<number>
  doorsOpen: Record<DoorKey, boolean>
  doorAngles: Record<DoorKey, MutableRefObject<number>>
  onToggleDoor: (key: DoorKey) => void
  onOpenDoor: (key: DoorKey) => void
  onAdvanceStairs: () => void
  inVideoAnnex: boolean
  onOpenVideoAnnex: () => void
  inExtendedSphere: boolean
  onOpenExtendedSphere: () => void
  onReturnToGallery: () => void
  spherePaused: boolean
  onInspectPhoto: (item: GalleryInspectionItem) => void
  onSelectSphereVideo: (item: MuseumMediaDescriptor) => void
  onOpenArchiveModal: () => void
  selectedQuality: number | null
  onQualitySelect: (index: number) => void
  letterRevealed: boolean
  onRevealLetter: () => void
  onZoneChange: (info: MuseumZoneInfo) => void
  onSceneReady?: () => void
  isMobile: boolean
}) {
  const galleryTextures = useLoader(THREE.TextureLoader, galleryTexturePaths)

  const [activeChapter, setActiveChapter] = useState(0)
  const [localReady, setLocalReady] = useState(false)
  const [mountStage, setMountStage] = useState(0)

  const materials = useMemo(() => createMuseumMaterialLibrary(galleryTextures), [galleryTextures])

  useEffect(() => {
    return () => {
      museumAudiovisual.stopAll()
      disposeMuseumMaterialLibrary(materials)
    }
  }, [materials])

  useEffect(() => {
    let raf2 = 0
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setLocalReady(true)
        onSceneReady?.()
      })
    })
    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
    }
  }, [onSceneReady])

  // Stagger mounting the remaining wings cleanly in the background (1 per 320ms) so every
  // room is already built and GPU-ready before the visitor reaches it — zero transitions freezes.
  useEffect(() => {
    if (!localReady || mountStage >= 5) return
    const timer = window.setTimeout(() => {
      setMountStage((s) => Math.min(5, s + 1))
    }, 320)
    return () => window.clearTimeout(timer)
  }, [localReady, mountStage])

  // Ensure jumping directly to any chapter via Sommaire mounts that wing immediately
  useEffect(() => {
    if (!localReady) return
    const needed = inExtendedSphere ? 2 : Math.min(5, activeChapter + 1)
    if (mountStage < needed) setMountStage(needed)
  }, [activeChapter, inExtendedSphere, localReady, mountStage])

  return (
    <>
      <MuseumEnvironment activeChapter={inExtendedSphere ? 1 : activeChapter} isMobile={isMobile} />
      <CameraRig
        routePosition={routePosition}
        doorsOpen={doorsOpen}
        doorAngles={doorAngles}
        onOpenDoor={onOpenDoor}
        inVideoAnnex={inVideoAnnex}
        inExtendedSphere={inExtendedSphere}
        onZoneChange={onZoneChange}
        onActiveChapterChange={setActiveChapter}
        isMobile={isMobile}
      />

      <group visible={activeChapter <= 1 && !inExtendedSphere}>
        <VestibulePilot
          materials={materials}
          doorOpen={doorsOpen.entrance}
          doorAngleRef={doorAngles.entrance}
          onToggleDoor={() => onToggleDoor('entrance')}
          upperDoorOpen={doorsOpen.upperGlass}
          upperDoorAngleRef={doorAngles.upperGlass}
          onToggleUpperDoor={() => onToggleDoor('upperGlass')}
          onAdvanceStairs={onAdvanceStairs}
        />
      </group>

      {localReady && mountStage >= 1 && (
        <group visible={activeChapter <= 2 || inExtendedSphere}>
          <GalleryWing
            materials={materials}
            isMobile={isMobile}
            exitDoorOpen={doorsOpen.galleryExit}
            exitDoorAngleRef={doorAngles.galleryExit}
            onToggleExitDoor={() => onToggleDoor('galleryExit')}
            onInspectPhoto={onInspectPhoto}
            onOpenVideoAnnex={onOpenVideoAnnex}
            onOpenExtendedSphere={onOpenExtendedSphere}
            onOpenArchiveModal={onOpenArchiveModal}
            activeInZone={activeChapter === 1 && !inExtendedSphere}
          />
        </group>
      )}

      {localReady && mountStage >= 2 && (
        <group visible={(activeChapter >= 1 && activeChapter <= 2) || inExtendedSphere}>
          <SphericalExtendedGalleryWing
            materials={materials}
            isMobile={isMobile}
            activeInSphere={inExtendedSphere || activeChapter === 1}
            rotationPaused={spherePaused}
            onSelectPhoto={(item) =>
              onInspectPhoto({
                title: item.title,
                caption: item.caption,
                src: item.src,
                fallbackSrc: item.fallbackSrc,
                rotateDeg: item.rotateDeg,
                crop: item.crop,
              })
            }
            onSelectVideo={onSelectSphereVideo}
            onReturnToGallery={onReturnToGallery}
          />
        </group>
      )}

      {localReady && mountStage >= 3 && (
        <group visible={!inExtendedSphere && activeChapter >= 1 && activeChapter <= 3}>
          <NightReposoirWing
            materials={materials}
            bronzeDoorOpen={doorsOpen.bronzeReposoir}
            bronzeDoorAngleRef={doorAngles.bronzeReposoir}
            onToggleBronzeDoor={() => onToggleDoor('bronzeReposoir')}
            activeInZone={activeChapter === 2}
          />
        </group>
      )}

      {localReady && mountStage >= 4 && (
        <group visible={!inExtendedSphere && activeChapter >= 2 && activeChapter <= 5}>
          <CloisterBridgeWing
            materials={materials}
            selectedQuality={selectedQuality}
            onQualitySelect={onQualitySelect}
            intimacyDoorOpen={doorsOpen.intimacyWalnut}
            intimacyDoorAngleRef={doorAngles.intimacyWalnut}
            onToggleIntimacyDoor={() => onToggleDoor('intimacyWalnut')}
            activeInCloister={activeChapter === 3}
            activeOnBridge={activeChapter === 4}
          />
        </group>
      )}

      {localReady && mountStage >= 5 && (
        <group visible={!inExtendedSphere && activeChapter >= 3}>
          <IntimacyRotundaWingLoader
            isMobile={isMobile}
            materials={materials}
            rotundaDoorOpen={doorsOpen.rotundaMonumental}
            rotundaDoorAngleRef={doorAngles.rotundaMonumental}
            onToggleRotundaDoor={() => onToggleDoor('rotundaMonumental')}
            letterRevealed={letterRevealed}
            onRevealLetter={onRevealLetter}
            activeInIntimacy={activeChapter === 4}
            activeInRotunda={activeChapter === 5}
          />
        </group>
      )}

      <color attach="background" args={[activeChapter === 2 ? '#2b3656' : '#cfc7bc']} />
      <fog attach="fog" args={[activeChapter === 2 ? '#2b3656' : '#cfc7bc', 48, 120]} />
    </>
  )
}

export function World({
  routePosition,
  letterRevealed,
  onRevealLetter,
  selectedQuality,
  onQualitySelect,
  onStepProgress,
  onZoneChange,
  doorOpenSignal,
  inVideoAnnex,
  onToggleVideoAnnex,
  inExtendedSphere,
  onToggleExtendedSphere,
  spherePaused,
  onInspectPhoto,
  onSelectSphereVideo,
  onOpenArchiveModal,
  onSceneReady,
}: {
  routePosition: RefObject<number>
  letterRevealed: boolean
  onAdvance?: (chapterIndex: number) => void
  onRevealLetter: () => void
  selectedQuality: number | null
  onQualitySelect: (index: number) => void
  onStepProgress?: (targetProgress: number) => void
  onZoneChange?: (info: MuseumZoneInfo) => void
  doorOpenSignal?: { key: DoorKey; seq: number } | null
  inVideoAnnex: boolean
  onToggleVideoAnnex: (open: boolean) => void
  inExtendedSphere: boolean
  onToggleExtendedSphere: (open: boolean) => void
  spherePaused: boolean
  onInspectPhoto: (item: GalleryInspectionItem) => void
  onSelectSphereVideo: (item: MuseumMediaDescriptor) => void
  onOpenArchiveModal: () => void
  onSceneReady?: () => void
}) {
  const [doorsOpen, setDoorsOpen] = useState<Record<DoorKey, boolean>>({
    entrance: false,
    upperGlass: false,
    galleryExit: false,
    bronzeReposoir: false,
    intimacyWalnut: false,
    rotundaMonumental: false,
  })

  const entranceAngle = useRef(0)
  const upperGlassAngle = useRef(0)
  const galleryExitAngle = useRef(0)
  const bronzeReposoirAngle = useRef(0)
  const intimacyWalnutAngle = useRef(0)
  const rotundaMonumentalAngle = useRef(0)

  const doorAngles = useMemo<Record<DoorKey, MutableRefObject<number>>>(
    () => ({
      entrance: entranceAngle,
      upperGlass: upperGlassAngle,
      galleryExit: galleryExitAngle,
      bronzeReposoir: bronzeReposoirAngle,
      intimacyWalnut: intimacyWalnutAngle,
      rotundaMonumental: rotundaMonumentalAngle,
    }),
    [],
  )

  useEffect(() => {
    if (!doorOpenSignal) return
    setDoorsOpen((prev) => ({ ...prev, [doorOpenSignal.key]: true }))
  }, [doorOpenSignal])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return
      if (event.key === 'ArrowDown' || event.key === 's' || event.key === 'S') {
        window.scrollBy({ top: Math.round(window.innerHeight * 0.44), behavior: 'smooth' })
      } else if (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
        window.scrollBy({ top: -Math.round(window.innerHeight * 0.44), behavior: 'smooth' })
      } else if (event.key === 'Enter') {
        const cur = routePosition.current
        const nearGate = DOOR_GATES.find((g) => Math.abs(cur - g.holdT) < 0.22 && !doorsOpen[g.key])
        if (nearGate) {
          setDoorsOpen((prev) => ({ ...prev, [nearGate.key]: true }))
          onStepProgress?.(nearGate.triggerT + 0.1)
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [doorsOpen, onStepProgress, routePosition])

  function handleOpenDoor(key: DoorKey) {
    setDoorsOpen((prev) => (prev[key] ? prev : { ...prev, [key]: true }))
  }

  function handleToggleDoor(key: DoorKey) {
    setDoorsOpen((prev) => {
      const next = !prev[key]
      if (next) {
        const gate = DOOR_GATES.find((g) => g.key === key)
        if (gate && routePosition.current < gate.triggerT + 0.08) {
          onStepProgress?.(gate.triggerT + 0.1)
        }
      }
      return { ...prev, [key]: next }
    })
  }

  function handleAdvanceStairs() {
    const cur = routePosition.current
    if (cur < 0.6) onStepProgress?.(0.68)
    else if (cur < 0.85) onStepProgress?.(0.85)
    else onStepProgress?.(1.08)
  }

  const isMobile = useMemo(
    () =>
      typeof window !== 'undefined' &&
      (window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 820),
    [],
  )

  return (
    <Canvas
      className={inExtendedSphere ? 'world-canvas sphere-mode' : 'world-canvas'}
      dpr={isMobile ? [1, 1] : [1, 1.25]}
      shadows
      camera={{ position: [-6.2, 1.62, 0], fov: isMobile ? 64 : 58, near: 0.1, far: 160 }}
      gl={{ antialias: !isMobile, alpha: false, powerPreference: 'high-performance' }}
    >
      <MuseumScene
        routePosition={routePosition}
        doorsOpen={doorsOpen}
        doorAngles={doorAngles}
        onToggleDoor={handleToggleDoor}
        onOpenDoor={handleOpenDoor}
        onAdvanceStairs={handleAdvanceStairs}
        inVideoAnnex={inVideoAnnex}
        onOpenVideoAnnex={() => onToggleVideoAnnex(true)}
        inExtendedSphere={inExtendedSphere}
        onOpenExtendedSphere={() => onToggleExtendedSphere(true)}
        onReturnToGallery={() => onToggleExtendedSphere(false)}
        spherePaused={spherePaused}
        onInspectPhoto={onInspectPhoto}
        onSelectSphereVideo={onSelectSphereVideo}
        onOpenArchiveModal={onOpenArchiveModal}
        selectedQuality={selectedQuality}
        onQualitySelect={onQualitySelect}
        letterRevealed={letterRevealed}
        onRevealLetter={onRevealLetter}
        onZoneChange={(info) => onZoneChange?.(info)}
        onSceneReady={onSceneReady}
        isMobile={isMobile}
      />
    </Canvas>
  )
}
