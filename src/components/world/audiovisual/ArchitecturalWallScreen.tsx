import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { museumAudiovisual, useMuseumAudiovisual, type PlaybackStatus } from '../../../audio/museumAudiovisual'
import { ROOM_INSTALLATIONS_BY_ID, type RoomInstallationConfig, type RoomInstallationId } from '../../../data/roomInstallations'
import { PbrBox } from '../pilot/ArchitecturalDetails'
import type { MuseumMaterialLibrary } from '../pilot/materials'

function createStandbyTexture(
  room: RoomInstallationConfig,
  statusLabel: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 576
  const ctx = canvas.getContext('2d')!

  const bgGrad = ctx.createLinearGradient(0, 0, 1024, 576)
  bgGrad.addColorStop(0, '#181412')
  bgGrad.addColorStop(1, '#100e0d')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, 1024, 576)

  // Subtle architectural double hairline border
  ctx.strokeStyle = 'rgba(198, 164, 121, 0.45)'
  ctx.lineWidth = 2
  ctx.strokeRect(32, 32, 960, 512)
  ctx.strokeStyle = 'rgba(198, 164, 121, 0.16)'
  ctx.strokeRect(46, 46, 932, 484)

  ctx.fillStyle = '#c6a479'
  ctx.font = '600 20px Inter, "Segoe UI", sans-serif'
  ctx.fillText(`INSTALLATION ${room.roomNumber} · ${room.roomTitle.toUpperCase()}`, 76, 118)

  ctx.fillStyle = '#efe7da'
  ctx.font = '400 50px Georgia, serif'
  ctx.fillText(room.installationTitle, 76, 198)

  // Minimalist acoustic wave motif
  ctx.strokeStyle = 'rgba(198, 164, 121, 0.55)'
  ctx.lineWidth = 2.5
  for (let i = 0; i < 28; i += 1) {
    const x = 78 + i * 20
    const amp = 8 + Math.abs(Math.sin(i * 0.55)) * 28
    ctx.beginPath()
    ctx.moveTo(x, 322 - amp)
    ctx.lineTo(x, 322 + amp)
    ctx.stroke()
  }

  ctx.fillStyle = 'rgba(238, 229, 214, 0.72)'
  ctx.font = '400 24px Georgia, serif'
  ctx.fillText(statusLabel, 76, 468)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function getStandbyLabel(isActive: boolean, status: PlaybackStatus): string {
  if (!isActive) return 'En veille · Approchez pour déclencher l’installation'
  if (status === 'loading') return 'Chargement de l’installation audiovisuelle…'
  if (status === 'blocked') return 'Son bloqué · Touchez l’écran ou le contrôle audio'
  if (status === 'paused') return 'En pause · Touchez l’écran pour reprendre'
  if (status === 'error') return 'Vidéo locale introuvable dans public/media/audio'
  return 'Installation prête'
}

export function ArchitecturalWallScreen({
  roomId,
  materials,
  position,
  rotationY,
}: {
  roomId: RoomInstallationId
  materials: MuseumMaterialLibrary
  position?: [number, number, number]
  rotationY?: number
}) {
  const room = ROOM_INSTALLATIONS_BY_ID[roomId]
  const av = useMuseumAudiovisual()
  const [hovered, setHovered] = useState(false)

  const isActive = av.activeRoomId === roomId
  const videoTex = isActive && av.videoReady ? museumAudiovisual.getVideoTexture() : null
  const standbyStatusText = getStandbyLabel(isActive, av.status)

  const standbyTex = useMemo(
    () => createStandbyTexture(room, standbyStatusText),
    [room, standbyStatusText],
  )

  useEffect(() => () => standbyTex.dispose(), [standbyTex])

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto'
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hovered])

  const pos = position ?? room.screen.position
  const rotY = rotationY ?? room.screen.rotationY
  const { width, height, frameMaterial, frameColor } = room.screen
  const { brass: brassPbr } = materials
  const surroundPbr = materials[frameMaterial]

  const apertureW = width - 0.12
  const apertureH = height - 0.12

  // Compute aspect-correct inner display quad when live video metadata is known
  const [displayW, displayH] = useMemo(() => {
    if (!videoTex || !av.videoDimensions) return [apertureW, apertureH]
    const vidAspect = av.videoDimensions.width / Math.max(1, av.videoDimensions.height)
    const boxAspect = apertureW / Math.max(0.01, apertureH)
    if (vidAspect > boxAspect) {
      return [apertureW, apertureW / vidAspect]
    }
    return [apertureH * vidAspect, apertureH]
  }, [apertureH, apertureW, av.videoDimensions, videoTex])

  const activeTex = videoTex ?? standbyTex
  const isPlayingHere = isActive && av.status === 'playing'

  return (
    <group
      position={pos}
      rotation={[0, rotY, 0]}
      onClick={(e) => {
        e.stopPropagation()
        if (!isActive) return
        if (av.status === 'blocked' || !av.unlocked) {
          museumAudiovisual.unlockFromUserGesture()
        } else {
          void museumAudiovisual.togglePlayPause()
        }
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        if (isActive) setHovered(true)
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Architectural carved stone / hardwood wall casing */}
      <PbrBox
        size={[width + 0.34, height + 0.34, 0.08]}
        position={[0, 0, -0.02]}
        pbr={surroundPbr}
        color={frameColor ?? '#dfd4c2'}
        roughness={0.62}
      />

      {/* Brushed brass perimeter bezel surrounding screen aperture */}
      <mesh position={[0, 0, 0.025]} castShadow>
        <boxGeometry args={[width + 0.04, height + 0.04, 0.045]} />
        <meshStandardMaterial
          map={brassPbr.map}
          metalness={0.92}
          roughness={0.24}
          color={hovered ? '#eed29c' : '#c6a479'}
        />
      </mesh>

      {/* Deep obsidian museum shadow backing behind aspect-fitted screen */}
      <mesh position={[0, 0, 0.05]}>
        <planeGeometry args={[apertureW + 0.02, apertureH + 0.02]} />
        <meshStandardMaterial color="#0e0c0b" roughness={0.85} metalness={0.08} />
      </mesh>

      {/* Active video / standby display plane */}
      <mesh position={[0, 0, 0.054]}>
        <planeGeometry args={[displayW, displayH]} />
        <meshStandardMaterial
          map={activeTex}
          emissive="#ffffff"
          emissiveMap={activeTex}
          emissiveIntensity={isPlayingHere ? 0.9 : isActive ? 0.45 : 0.24}
          roughness={0.24}
          metalness={0.04}
        />
      </mesh>

      {/* Architectural gallery hood / brass wash light bar above installation */}
      <mesh position={[0, height / 2 + 0.14, 0.11]} castShadow>
        <boxGeometry args={[width * 0.48, 0.032, 0.14]} />
        <meshStandardMaterial map={brassPbr.map} metalness={0.93} roughness={0.22} />
      </mesh>

      {/* Subtle dynamic ambient glow cast onto the room only when this installation is active */}
      {isActive && (
        <pointLight
          position={[0, 0.1, 1.05]}
          color={isPlayingHere ? '#fff0d8' : '#e6d8c5'}
          intensity={isPlayingHere ? 4.2 : 1.8}
          distance={7.5}
          decay={2}
        />
      )}
    </group>
  )
}
