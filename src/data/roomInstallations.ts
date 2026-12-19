import type * as THREE from 'three'
import { resolveMediaUrl } from './mediaUrls'

export type RoomInstallationId =
  | 'vestibule'
  | 'gallery'
  | 'annex'
  | 'garden'
  | 'cloister'
  | 'intimacy'
  | 'rotunda'

export type ScreenFrameMaterial = 'travertine' | 'oak' | 'walnut' | 'limestone'

export interface SpatialBounds3D {
  xMin: number
  xMax: number
  yMin: number
  yMax: number
  zMin: number
  zMax: number
}

export interface WallScreenConfig {
  position: [number, number, number]
  rotationY: number
  width: number
  height: number
  frameMaterial: ScreenFrameMaterial
  frameColor?: string
}

export interface RoomInstallationConfig {
  id: RoomInstallationId
  roomNumber: string
  roomTitle: string
  installationTitle: string
  videoFile: string
  videoPath: string
  bounds: SpatialBounds3D
  hysteresisMargin: number
  loop: boolean
  baseVolume: number
  exitBehavior: 'pause' | 'stop'
  screen: WallScreenConfig
}

function audioVideoUrl(fileName: string): string {
  return resolveMediaUrl(`audio/${fileName}`)
}

/**
 * Declarative registry of every museum room's recessed audiovisual installation,
 * its local video/music asset, 3D spatial detection box, hysteresis, and wall placement.
 */
export const ROOM_INSTALLATIONS: RoomInstallationConfig[] = [
  {
    id: 'vestibule',
    roomNumber: '01',
    roomTitle: 'Vestibule des Six Ans',
    installationTitle: 'Ouverture · Six Years',
    videoFile: 'WhatsApp Video 2026-12-07 at 07.51.26 (1).mp4',
    videoPath: audioVideoUrl('WhatsApp Video 2026-12-07 at 07.51.26 (1).mp4'),
    bounds: {
      xMin: 0.35,
      xMax: 17.45,
      yMin: -0.5,
      yMax: 7.4,
      zMin: -11.0,
      zMax: 6.1,
    },
    hysteresisMargin: 0.65,
    loop: true,
    baseVolume: 0.72,
    exitBehavior: 'pause',
    screen: {
      position: [7.7, 1.72, 5.95],
      rotationY: Math.PI,
      width: 2.48,
      height: 1.4,
      frameMaterial: 'travertine',
      frameColor: '#e2d7c4',
    },
  },
  {
    id: 'gallery',
    roomNumber: '02',
    roomTitle: 'Grande Galerie des Souvenirs',
    installationTitle: 'Nos petits moments',
    videoFile: 'WhatsApp Video 2026-12-07 at 07.51.26.mp4',
    videoPath: audioVideoUrl('WhatsApp Video 2026-12-07 at 07.51.26.mp4'),
    bounds: {
      xMin: 17.75,
      xMax: 37.35,
      yMin: 3.8,
      yMax: 11.2,
      zMin: -11.0,
      zMax: 8.92,
    },
    hysteresisMargin: 0.65,
    loop: true,
    baseVolume: 0.72,
    exitBehavior: 'pause',
    screen: {
      position: [30.2, 6.75, 8.76],
      rotationY: Math.PI,
      width: 2.56,
      height: 1.44,
      frameMaterial: 'walnut',
      frameColor: '#4c3323',
    },
  },
  {
    id: 'annex',
    roomNumber: '02B',
    roomTitle: 'Cabinet de Projection',
    installationTitle: 'Ses Univers & Échos',
    videoFile: 'WhatsApp Video 2026-12-07 at 07.51.27 (1).mp4',
    videoPath: audioVideoUrl('WhatsApp Video 2026-12-07 at 07.51.27 (1).mp4'),
    bounds: {
      xMin: 37.55,
      xMax: 46.8,
      yMin: 3.8,
      yMax: 9.5,
      zMin: -3.2,
      zMax: 5.7,
    },
    hysteresisMargin: 0.55,
    loop: true,
    baseVolume: 0.78,
    exitBehavior: 'pause',
    screen: {
      position: [46.25, 6.95, 1.1],
      rotationY: -Math.PI / 2,
      width: 4.16,
      height: 2.34,
      frameMaterial: 'walnut',
      frameColor: '#3f2a1d',
    },
  },
  {
    id: 'garden',
    roomNumber: '03',
    roomTitle: 'Jardin du Reposoir (21:00)',
    installationTitle: 'Cour crépusculaire · 21h',
    videoFile: 'WhatsApp Video 2026-12-07 at 07.46.57.mp4',
    videoPath: audioVideoUrl('WhatsApp Video 2026-12-07 at 07.46.57.mp4'),
    bounds: {
      xMin: -1.35,
      xMax: 16.35,
      yMin: -4.8,
      yMax: 2.5,
      zMin: 20.5,
      zMax: 33.6,
    },
    hysteresisMargin: 0.65,
    loop: true,
    baseVolume: 0.72,
    exitBehavior: 'pause',
    screen: {
      position: [11.2, -1.75, 33.18],
      rotationY: Math.PI,
      width: 2.72,
      height: 1.53,
      frameMaterial: 'limestone',
      frameColor: '#dbd0bd',
    },
  },
  {
    id: 'cloister',
    roomNumber: '04',
    roomTitle: 'Cloître des 10 Qualités',
    installationTitle: 'Ce que j’aime chez toi',
    videoFile: 'WhatsApp Video 2026-12-07 at 07.47.28.mp4',
    videoPath: audioVideoUrl('WhatsApp Video 2026-12-07 at 07.47.28.mp4'),
    bounds: {
      xMin: -18.5,
      xMax: -1.55,
      yMin: 4.0,
      yMax: 10.2,
      zMin: 10.15,
      zMax: 20.42,
    },
    hysteresisMargin: 0.65,
    loop: true,
    baseVolume: 0.72,
    exitBehavior: 'pause',
    screen: {
      position: [-1.72, 6.78, 19.05],
      rotationY: -Math.PI / 2,
      width: 2.16,
      height: 1.22,
      frameMaterial: 'travertine',
      frameColor: '#e2d7c4',
    },
  },
  {
    id: 'intimacy',
    roomNumber: '05',
    roomTitle: 'Chambre d’Intimité',
    installationTitle: 'La chambre de nos liens',
    videoFile: 'WhatsApp Video 2026-12-07 at 07.51.27 (2).mp4',
    videoPath: audioVideoUrl('WhatsApp Video 2026-12-07 at 07.51.27 (2).mp4'),
    bounds: {
      xMin: -22.25,
      xMax: -10.1,
      yMin: 4.5,
      yMax: 10.2,
      zMin: -11.9,
      zMax: -2.05,
    },
    hysteresisMargin: 0.65,
    loop: true,
    baseVolume: 0.7,
    exitBehavior: 'pause',
    screen: {
      position: [-19.6, 7.35, -11.76],
      rotationY: 0,
      width: 2.32,
      height: 1.3,
      frameMaterial: 'walnut',
      frameColor: '#4a3222',
    },
  },
  {
    id: 'rotunda',
    roomNumber: '06',
    roomTitle: 'Rotonde Zénithale',
    installationTitle: 'Sanctuaire · Pour toi, Wina',
    videoFile: 'WhatsApp Video 2026-12-07 at 07.51.27.mp4',
    videoPath: audioVideoUrl('WhatsApp Video 2026-12-07 at 07.51.27.mp4'),
    bounds: {
      xMin: -41.2,
      xMax: -22.7,
      yMin: 4.5,
      yMax: 18.0,
      zMin: -16.8,
      zMax: 2.5,
    },
    hysteresisMargin: 0.65,
    loop: true,
    baseVolume: 0.75,
    exitBehavior: 'pause',
    screen: {
      // Mounted locally inside octagonal Rotunda facet i=3 (positioned in IntimacyRotundaWing)
      position: [0, 2.55, -0.25],
      rotationY: Math.PI,
      width: 2.72,
      height: 1.53,
      frameMaterial: 'travertine',
      frameColor: '#e4dac8',
    },
  },
]

export const ROOM_INSTALLATIONS_BY_ID: Record<RoomInstallationId, RoomInstallationConfig> =
  Object.fromEntries(ROOM_INSTALLATIONS.map((room) => [room.id, room])) as Record<
    RoomInstallationId,
    RoomInstallationConfig
  >

function pointInBounds(pos: THREE.Vector3, b: SpatialBounds3D, pad = 0): boolean {
  return (
    pos.x >= b.xMin - pad &&
    pos.x <= b.xMax + pad &&
    pos.y >= b.yMin - pad &&
    pos.y <= b.yMax + pad &&
    pos.z >= b.zMin - pad &&
    pos.z <= b.zMax + pad
  )
}

/**
 * Spatial zone detector tied directly to the 3D camera position with boundary hysteresis
 * so standing near a doorway threshold never oscillates playback.
 */
export function detectRoomInstallation(
  cameraPos: THREE.Vector3,
  currentRoomId: RoomInstallationId | null,
): RoomInstallationId | null {
  for (const room of ROOM_INSTALLATIONS) {
    if (pointInBounds(cameraPos, room.bounds, 0)) {
      return room.id
    }
  }

  if (currentRoomId) {
    const active = ROOM_INSTALLATIONS_BY_ID[currentRoomId]
    if (active && pointInBounds(cameraPos, active.bounds, active.hysteresisMargin)) {
      return currentRoomId
    }
  }

  return null
}
