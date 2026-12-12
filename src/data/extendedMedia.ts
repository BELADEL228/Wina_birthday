export type MediaCategory = 'entourage' | 'friends' | 'group' | 'together' | 'wina' | 'video-memory'

export interface CropRect {
  top?: number
  bottom?: number
  left?: number
  right?: number
}

export interface MuseumMediaDescriptor {
  id: string
  kind: 'photo' | 'video'
  category: MediaCategory
  src: string
  fallbackSrc?: string
  posterSrc?: string
  title: string
  caption: string
  rotateDeg?: number
  crop?: CropRect
}

export interface MainGalleryPlacement {
  media: MuseumMediaDescriptor
  position: [number, number, number]
  rotationY: number
}

function mediaUrl(relPath: string): string {
  const parts = relPath.split('/').map((seg) => encodeURIComponent(seg))
  return `/media/${parts.join('/')}`
}

/**
 * 12 curated works hung in the Grande Galerie (Zone 2):
 * balanced between entourage/family moments, friends, collective groups, and varied Wina portraits.
 * Zero invented names or fabricated backstories.
 */
export const MAIN_GALLERY_PLACEMENTS: MainGalleryPlacement[] = [
  // West Wall (X = 19.24, facing East +X)
  {
    media: {
      id: 'entourage-duo-5818',
      kind: 'photo',
      category: 'entourage',
      src: mediaUrl('IMG_5818.jpg'),
      fallbackSrc: mediaUrl('IMG_5818.HEIC'),
      title: 'Présence proche',
      caption: 'Un moment partagé côte à côte.',
    },
    position: [19.24, 6.75, -4.8],
    rotationY: Math.PI / 2,
  },
  {
    media: {
      id: 'friend-portrait-231832',
      kind: 'photo',
      category: 'friends',
      src: mediaUrl('WhatsApp Image 2026-12-07 at 23.18.32.jpeg'),
      title: 'Portrait en extérieur',
      caption: 'Un visage qui compte dans son entourage.',
    },
    position: [19.24, 6.75, 0.8],
    rotationY: Math.PI / 2,
  },
  {
    media: {
      id: 'wina-portrait-01-main',
      kind: 'photo',
      category: 'wina',
      src: mediaUrl('photos/wina/wina-portrait-01.jpg'),
      title: 'Lumière d’après-midi',
      caption: 'Portrait de Wina au calme.',
    },
    position: [19.24, 6.75, 5.5],
    rotationY: Math.PI / 2,
  },
  {
    media: {
      id: 'entourage-youth-54',
      kind: 'photo',
      category: 'entourage',
      src: mediaUrl('WhatsApp Image 2026-12-07 at 23.18.54.jpeg'),
      title: 'Portrait du quotidien',
      caption: 'Un proche photographié sur le pas de la porte.',
    },
    position: [19.24, 6.75, 7.6],
    rotationY: Math.PI / 2,
  },

  // East Wall (X = 37.26, facing West -X)
  {
    media: {
      id: 'together-01-main',
      kind: 'photo',
      category: 'together',
      src: mediaUrl('photos/together/together-moment-01.jpg'),
      title: 'Instant complice',
      caption: 'Un moment de bonne humeur partagé à deux.',
    },
    position: [37.26, 6.75, -5.2],
    rotationY: -Math.PI / 2,
  },
  {
    media: {
      id: 'group-01-main',
      kind: 'photo',
      category: 'group',
      src: mediaUrl('photos/memories/memory-group-01.jpg'),
      title: 'Autour de la table',
      caption: 'Un souvenir partagé ensemble.',
    },
    position: [37.26, 6.75, 7.0],
    rotationY: -Math.PI / 2,
  },

  // North Wall (Z = -6.96, facing South +Z)
  {
    media: {
      id: 'entourage-trio-5822',
      kind: 'photo',
      category: 'entourage',
      src: mediaUrl('IMG_5822.jpg'),
      fallbackSrc: mediaUrl('IMG_5822.HEIC'),
      title: 'Sourires réunis',
      caption: 'Un instant à trois conservé avec soin.',
    },
    position: [21.7, 6.75, -6.96],
    rotationY: 0,
  },
  {
    media: {
      id: 'friend-portrait-231831-1',
      kind: 'photo',
      category: 'friends',
      src: mediaUrl('WhatsApp Image 2026-12-07 at 23.18.31 (1).jpeg'),
      title: 'Portrait en plein air',
      caption: 'Une personne de son cercle proche.',
      crop: { top: 0.03, bottom: 0.03 },
    },
    position: [30.8, 6.75, -6.96],
    rotationY: 0,
  },
  {
    media: {
      id: 'wina-moment-03-main',
      kind: 'photo',
      category: 'wina',
      src: mediaUrl('photos/wina/wina-moment-03.jpg'),
      title: 'Pause tranquille',
      caption: 'Portrait de Wina.',
      crop: { top: 0.06, bottom: 0.06 },
    },
    position: [33.2, 6.75, -6.96],
    rotationY: 0,
  },
  {
    media: {
      id: 'friend-portrait-231831',
      kind: 'photo',
      category: 'friends',
      src: mediaUrl('WhatsApp Image 2026-12-07 at 23.18.31.jpeg'),
      title: 'Portrait en chemise blanche',
      caption: 'Un ami présent dans son parcours.',
      crop: { top: 0.135, bottom: 0.07 },
    },
    position: [35.6, 6.75, -6.96],
    rotationY: 0,
  },

  // South Wall (Z = 8.76, facing North -Z)
  {
    media: {
      id: 'wina-moment-04-main',
      kind: 'photo',
      category: 'wina',
      src: mediaUrl('photos/wina/wina-moment-04.jpg'),
      title: 'Éclat de rire',
      caption: 'Un rire pris sur le vif.',
    },
    position: [22.4, 6.75, 8.76],
    rotationY: Math.PI,
  },
  {
    media: {
      id: 'group-02-main',
      kind: 'photo',
      category: 'group',
      src: mediaUrl('photos/memories/memory-group-02.jpg'),
      title: 'Quatuor réuni',
      caption: 'Un moment collectif entourée des siens.',
      rotateDeg: -90,
    },
    position: [32.8, 6.75, 8.76],
    rotationY: Math.PI,
  },
]

/**
 * Remaining unique real photos for the equatorial spherical band in La Galerie Étendue
 * (omitting near-identical cafe duplicates wina-portrait-06 and wina-moment-02).
 */
export const SPHERE_EQUATOR_PHOTOS: MuseumMediaDescriptor[] = [
  {
    id: 'sphere-wina-02',
    kind: 'photo',
    category: 'wina',
    src: mediaUrl('photos/wina/wina-portrait-02.jpg'),
    title: 'Portrait de Wina',
    caption: 'Série lumineuse d’après-midi.',
  },
  {
    id: 'sphere-wina-03',
    kind: 'photo',
    category: 'wina',
    src: mediaUrl('photos/wina/wina-portrait-03.jpg'),
    title: 'Portrait de Wina',
    caption: 'Instant posé.',
  },
  {
    id: 'sphere-wina-04',
    kind: 'photo',
    category: 'wina',
    src: mediaUrl('photos/wina/wina-portrait-04.jpg'),
    title: 'Portrait de Wina',
    caption: 'Lumière naturelle.',
  },
  {
    id: 'sphere-wina-05',
    kind: 'photo',
    category: 'wina',
    src: mediaUrl('photos/wina/wina-portrait-05.jpg'),
    title: 'Portrait de Wina',
    caption: 'Sourire discret.',
  },
  {
    id: 'sphere-wina-07',
    kind: 'photo',
    category: 'wina',
    src: mediaUrl('photos/wina/wina-portrait-07.jpg'),
    title: 'Portrait de Wina',
    caption: 'Instantané d’un moment calme.',
  },
  {
    id: 'sphere-wina-08',
    kind: 'photo',
    category: 'wina',
    src: mediaUrl('photos/wina/wina-portrait-08.jpg'),
    title: 'Portrait de Wina',
    caption: 'Table du café.',
  },
  {
    id: 'sphere-wina-moment-01',
    kind: 'photo',
    category: 'wina',
    src: mediaUrl('photos/wina/wina-moment-01.jpg'),
    title: 'Travail & quotidien',
    caption: 'Un instant du quotidien.',
  },
  {
    id: 'sphere-wina-collage-01',
    kind: 'photo',
    category: 'wina',
    src: mediaUrl('photos/wina/wina-collage-01.jpg'),
    title: 'Quatre expressions',
    caption: 'Montage de portraits.',
  },
  {
    id: 'sphere-wina-collage-02',
    kind: 'photo',
    category: 'wina',
    src: mediaUrl('photos/wina/wina-collage-02.jpg'),
    title: 'Portrait & vignette',
    caption: 'Souvenir composé.',
  },
  {
    id: 'sphere-group-03',
    kind: 'photo',
    category: 'group',
    src: mediaUrl('photos/memories/memory-group-03.jpg'),
    title: 'Autre instant du quatuor',
    caption: 'Souvenir de groupe.',
    rotateDeg: -90,
  },
  {
    id: 'sphere-entourage-54-1',
    kind: 'photo',
    category: 'entourage',
    src: mediaUrl('WhatsApp Image 2026-12-07 at 23.18.54 (1).jpeg'),
    title: 'Portrait devant le portail',
    caption: 'Un proche de son entourage.',
  },
]

/**
 * 9 existing souvenir videos with pre-extracted poster frames for the lower spherical ring.
 */
export const SPHERE_LOWER_VIDEOS: MuseumMediaDescriptor[] = Array.from({ length: 9 }, (_, idx) => {
  const num = String(idx + 1).padStart(2, '0')
  return {
    id: `sphere-mem-vid-${num}`,
    kind: 'video',
    category: 'video-memory',
    src: mediaUrl(`videos/memories/memory-video-${num}.mp4`),
    posterSrc: mediaUrl(`videos/memories/posters/memory-video-${num}.jpg`),
    title: `Souvenir filmé ${num}`,
    caption: 'Séquence vidéo issue des souvenirs.',
  }
})

const NEW_ROOT_VIDEOS = [
  'IMG_5783.MP4',
  'WhatsApp Video 2026-12-07 at 23.18.29.mp4',
  'WhatsApp Video 2026-12-07 at 23.18.43.mp4',
  'WhatsApp Video 2026-12-07 at 23.18.48.mp4',
  'WhatsApp Video 2026-12-07 at 23.18.49.mp4',
  'WhatsApp Video 2026-12-07 at 23.18.53 (1).mp4',
  'WhatsApp Video 2026-12-07 at 23.18.53 (2).mp4',
  'WhatsApp Video 2026-12-07 at 23.18.53.mp4',
  'WhatsApp Video 2026-12-07 at 23.18.54.mp4',
]

/**
 * 9 newly added personal & friend videos for the upper spherical ring.
 */
export const SPHERE_UPPER_VIDEOS: MuseumMediaDescriptor[] = NEW_ROOT_VIDEOS.map((fileName, idx) => ({
  id: `sphere-new-vid-${String(idx + 1).padStart(2, '0')}`,
  kind: 'video',
  category: 'video-memory',
  src: mediaUrl(fileName),
  title: `Instant filmé ${String(idx + 10).padStart(2, '0')}`,
  caption: 'Vidéo issue de la collection personnelle.',
}))
