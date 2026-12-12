export type MediaType = 'photo' | 'video' | 'audio'
export type PhotoCollection = 'wina' | 'friends' | 'together' | 'memories'

export interface MediaItem {
  id: string
  type: MediaType
  path: string
  chapter: string
  caption?: string
  ready: boolean
  collection?: PhotoCollection
  poster?: string
}

const photos: MediaItem[] = [
  ...Array.from({ length: 8 }, (_, index) => {
    const number = String(index + 1).padStart(2, '0')
    return {
      id: `wina-portrait-${number}`,
      type: 'photo' as const,
      path: `/media/photos/wina/wina-portrait-${number}.jpg`,
      chapter: 'little-moments',
      caption: 'Un portrait de Wina',
      ready: true,
      collection: 'wina' as const,
    }
  }),
  ...[
    ['wina-collage-01', 'wina-collage-01.jpg', 'Un collage de portraits de Wina'],
    ['wina-collage-02', 'wina-collage-02.jpg', 'Un collage de portraits de Wina'],
    ['wina-moment-01', 'wina-moment-01.jpg', 'Un moment de Wina'],
    ['wina-moment-02', 'wina-moment-02.jpg', 'Un moment de Wina'],
    ['wina-moment-03', 'wina-moment-03.jpg', 'Un moment de Wina'],
    ['wina-moment-04', 'wina-moment-04.jpg', 'Un moment de Wina'],
  ].map(([id, filename, caption]) => ({
    id,
    type: 'photo' as const,
    path: `/media/photos/wina/${filename}`,
    chapter: 'little-moments',
    caption,
    ready: true,
    collection: 'wina' as const,
  })),
  {
    id: 'together-moment-01',
    type: 'photo',
    path: '/media/photos/together/together-moment-01.jpg',
    chapter: 'little-moments',
    caption: 'Un souvenir à deux',
    ready: true,
    collection: 'together',
  },
  ...Array.from({ length: 3 }, (_, index) => {
    const number = String(index + 1).padStart(2, '0')
    return {
      id: `memory-group-${number}`,
      type: 'photo' as const,
      path: `/media/photos/memories/memory-group-${number}.jpg`,
      chapter: 'little-moments',
      caption: 'Un souvenir partagé',
      ready: true,
      collection: 'memories' as const,
    }
  }),
]

const newFriendsPhotos: MediaItem[] = [
  {
    id: 'friend-231831-1',
    type: 'photo',
    path: `/media/${encodeURIComponent('WhatsApp Image 2026-12-07 at 23.18.31 (1).jpeg')}`,
    chapter: 'little-moments',
    caption: 'Portrait en plein air',
    ready: true,
    collection: 'friends',
  },
  {
    id: 'friend-231831',
    type: 'photo',
    path: `/media/${encodeURIComponent('WhatsApp Image 2026-12-07 at 23.18.31.jpeg')}`,
    chapter: 'little-moments',
    caption: 'Portrait en chemise blanche',
    ready: true,
    collection: 'friends',
  },
  {
    id: 'friend-231832',
    type: 'photo',
    path: `/media/${encodeURIComponent('WhatsApp Image 2026-12-07 at 23.18.32.jpeg')}`,
    chapter: 'little-moments',
    caption: 'Portrait en extérieur',
    ready: true,
    collection: 'friends',
  },
  {
    id: 'entourage-231854',
    type: 'photo',
    path: `/media/${encodeURIComponent('WhatsApp Image 2026-12-07 at 23.18.54.jpeg')}`,
    chapter: 'little-moments',
    caption: 'Portrait devant la porte vitrée',
    ready: true,
    collection: 'friends',
  },
  {
    id: 'entourage-231854-1',
    type: 'photo',
    path: `/media/${encodeURIComponent('WhatsApp Image 2026-12-07 at 23.18.54 (1).jpeg')}`,
    chapter: 'little-moments',
    caption: 'Portrait devant le portail',
    ready: true,
    collection: 'friends',
  },
]

const videos: MediaItem[] = [
  ...Array.from({ length: 9 }, (_, index) => {
    const number = String(index + 1).padStart(2, '0')
    const base = `/media/videos/memories/memory-video-${number}`
    return {
      id: `memory-video-${number}`,
      type: 'video' as const,
      path: `${base}.mp4`,
      poster: `/media/videos/memories/posters/memory-video-${number}.jpg`,
      chapter: 'little-moments',
      caption: `Souvenir filmé ${number}`,
      ready: true,
      collection: 'memories' as const,
    }
  }),
  ...[
    'IMG_5783.MP4',
    'WhatsApp Video 2026-12-07 at 23.18.29.mp4',
    'WhatsApp Video 2026-12-07 at 23.18.43.mp4',
    'WhatsApp Video 2026-12-07 at 23.18.48.mp4',
    'WhatsApp Video 2026-12-07 at 23.18.49.mp4',
    'WhatsApp Video 2026-12-07 at 23.18.53 (1).mp4',
    'WhatsApp Video 2026-12-07 at 23.18.53 (2).mp4',
    'WhatsApp Video 2026-12-07 at 23.18.53.mp4',
    'WhatsApp Video 2026-12-07 at 23.18.54.mp4',
  ].map((fileName, idx) => ({
    id: `extra-video-${String(idx + 1).padStart(2, '0')}`,
    type: 'video' as const,
    path: `/media/${encodeURIComponent(fileName)}`,
    chapter: 'little-moments',
    caption: `Instant filmé ${String(idx + 10).padStart(2, '0')}`,
    ready: true,
    collection: 'memories' as const,
  })),
]

export const mediaManifest: MediaItem[] = [
  ...newFriendsPhotos,
  ...photos,
  ...videos,
]

export const photoCollections: Array<{ id: PhotoCollection; title: string }> = [
  { id: 'friends', title: 'Amis & Proches' },
  { id: 'memories', title: 'Souvenirs' },
  { id: 'together', title: 'À deux' },
  { id: 'wina', title: 'Wina' },
]
