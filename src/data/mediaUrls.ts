/**
 * Central media URL resolver supporting local `/media/...` files in development
 * and external free cloud hosting (e.g. Cloudinary) via environment variables or exact URL map.
 *
 * Priority for a relative path under `public/media/` (e.g. `"audio/WhatsApp Video ...mp4"`):
 *  1. Exact override in `REMOTE_MEDIA_URLS[relPath]` (for per-file links from Cloudinary/etc.)
 *  2. `VITE_VIDEO_BASE_URL` (for `.mp4` / `.MP4` files) or `VITE_PHOTO_BASE_URL` (for images)
 *  3. `VITE_MEDIA_BASE_URL` (single CDN root hosting all of `public/media/`)
 *  4. Default local path `/media/<encoded>`
 */

export const REMOTE_MEDIA_URLS: Record<string, string> = {
  // --- Salles audiovisuelles (`public/media/audio/`) : 7/7 (vérifiées 200 OK) ---
  // Salle 01 — Vestibule des Six Ans
  'audio/WhatsApp Video 2026-12-07 at 07.51.26 (1).mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/v1797690667/WhatsApp_Video_2026-12-07_at_07.51.26_1.mp4',
  // Salle 02 — Grande Galerie des Souvenirs
  'audio/WhatsApp Video 2026-12-07 at 07.51.26.mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/WhatsApp_Video_2026-12-07_at_07.51.26.mp4',
  // Salle 02B — Cabinet de Projection
  'audio/WhatsApp Video 2026-12-07 at 07.51.27 (1).mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/v1797690286/WhatsApp_Video_2026-12-07_at_07.51.27_1.mp4',
  // Salle 03 — Jardin du Reposoir (21:00)
  'audio/WhatsApp Video 2026-12-07 at 07.46.57.mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/v1797692627/WhatsApp_Video_2026-12-07_at_07.46.57.mp4',
  // Salle 04 — Cloître des 10 Qualités
  'audio/WhatsApp Video 2026-12-07 at 07.47.28.mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/v1797690959/WhatsApp_Video_2026-12-07_at_07.47.28.mp4',
  // Salle 05 — Chambre d'Intimité
  'audio/WhatsApp Video 2026-12-07 at 07.51.27 (2).mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/v1797690064/WhatsApp_Video_2026-12-07_at_07.51.27_2.mp4',
  // Salle 06 — Rotonde Zénithale
  'audio/WhatsApp Video 2026-12-07 at 07.51.27.mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/v1797689955/WhatsApp_Video_2026-12-07_at_07.51.27.mp4',

  // --- Vidéos souvenirs (`public/media/videos/memories/`) : 9/9 (vérifiées 200 OK) ---
  'videos/memories/memory-video-01.mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/memory-video-01.mp4',
  'videos/memories/memory-video-02.mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/memory-video-02.mp4',
  'videos/memories/memory-video-03.mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/memory-video-03.mp4',
  'videos/memories/memory-video-04.mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/memory-video-04.mp4',
  'videos/memories/memory-video-05.mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/memory-video-05.mp4',
  'videos/memories/memory-video-06.mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/memory-video-06.mp4',
  'videos/memories/memory-video-07.mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/memory-video-07.mp4',
  'videos/memories/memory-video-08.mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/memory-video-08.mp4',
  'videos/memories/memory-video-09.mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/memory-video-09.mp4',

  // --- Nouvelles vidéos racine (`public/media/`) : 9/9 (vérifiées 200 OK) ---
  'IMG_5783.MP4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/IMG_5783.MP4',
  'WhatsApp Video 2026-12-07 at 23.18.29.mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/WhatsApp_Video_2026-12-07_at_23.18.29.mp4',
  'WhatsApp Video 2026-12-07 at 23.18.43.mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/WhatsApp_Video_2026-12-07_at_23.18.43.mp4',
  'WhatsApp Video 2026-12-07 at 23.18.48.mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/WhatsApp_Video_2026-12-07_at_23.18.48.mp4',
  'WhatsApp Video 2026-12-07 at 23.18.49.mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/WhatsApp_Video_2026-12-07_at_23.18.49.mp4',
  'WhatsApp Video 2026-12-07 at 23.18.53 (1).mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/WhatsApp_Video_2026-12-07_at_23.18.53_1.mp4',
  'WhatsApp Video 2026-12-07 at 23.18.53 (2).mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/WhatsApp_Video_2026-12-07_at_23.18.53_2.mp4',
  'WhatsApp Video 2026-12-07 at 23.18.53.mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/WhatsApp_Video_2026-12-07_at_23.18.53.mp4',
  'WhatsApp Video 2026-12-07 at 23.18.54.mp4':
    'https://res.cloudinary.com/yl2hb7lk/video/upload/v1797697301/WhatsApp_Video_2026-12-07_at_23.18.54.mp4',

  // --- Photos souvenirs & groupe (`public/media/photos/`) : 18/18 (vérifiées 200 OK) ---
  'photos/memories/memory-group-01.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/memory-group-01.jpg',
  'photos/memories/memory-group-02.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/memory-group-02.jpg',
  'photos/memories/memory-group-03.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/v1797696603/memory-group-03.jpg',
  'photos/together/together-moment-01.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/together-moment-01.jpg',
  'photos/wina/wina-collage-01.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/wina-collage-01.jpg',
  'photos/wina/wina-collage-02.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/wina-collage-02.jpg',
  'photos/wina/wina-moment-01.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/wina-moment-01.jpg',
  'photos/wina/wina-moment-02.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/wina-moment-02.jpg',
  'photos/wina/wina-moment-03.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/wina-moment-03.jpg',
  'photos/wina/wina-moment-04.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/wina-moment-04.jpg',
  'photos/wina/wina-portrait-01.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/wina-portrait-01.jpg',
  'photos/wina/wina-portrait-02.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/wina-portrait-02.jpg',
  'photos/wina/wina-portrait-03.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/wina-portrait-03.jpg',
  'photos/wina/wina-portrait-04.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/wina-portrait-04.jpg',
  'photos/wina/wina-portrait-05.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/wina-portrait-05.jpg',
  'photos/wina/wina-portrait-06.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/wina-portrait-06.jpg',
  'photos/wina/wina-portrait-07.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/wina-portrait-07.jpg',
  'photos/wina/wina-portrait-08.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/wina-portrait-08.jpg',

  // --- Photos amis & entourage racine (`public/media/`) : 7/7 (vérifiées 200 OK) ---
  'WhatsApp Image 2026-12-07 at 23.18.31 (1).jpeg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/WhatsApp_Image_2026-12-07_at_23.18.31_1.jpeg',
  'WhatsApp Image 2026-12-07 at 23.18.31.jpeg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/WhatsApp_Image_2026-12-07_at_23.18.31.jpeg',
  'WhatsApp Image 2026-12-07 at 23.18.32.jpeg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/WhatsApp_Image_2026-12-07_at_23.18.32.jpeg',
  'WhatsApp Image 2026-12-07 at 23.18.54 (1).jpeg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/WhatsApp_Image_2026-12-07_at_23.18.54_1.jpeg',
  'WhatsApp Image 2026-12-07 at 23.18.54.jpeg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/WhatsApp_Image_2026-12-07_at_23.18.54.jpeg',
  'IMG_5818.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/IMG_5818.jpg',
  'IMG_5818.HEIC':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/IMG_5818.jpg',
  'IMG_5822.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/IMG_5822.jpg',
  'IMG_5822.HEIC':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/IMG_5822.jpg',

  // --- Posters des vidéos souvenirs (`public/media/videos/memories/posters/`) : 9/9 (vérifiées 200 OK) ---
  'videos/memories/posters/memory-video-01.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/memory-video-01.jpg',
  'videos/memories/posters/memory-video-02.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/memory-video-02.jpg',
  'videos/memories/posters/memory-video-03.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/memory-video-03.jpg',
  'videos/memories/posters/memory-video-04.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/memory-video-04.jpg',
  'videos/memories/posters/memory-video-05.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/memory-video-05.jpg',
  'videos/memories/posters/memory-video-06.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/memory-video-06.jpg',
  'videos/memories/posters/memory-video-07.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/memory-video-07.jpg',
  'videos/memories/posters/memory-video-08.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/memory-video-08.jpg',
  'videos/memories/posters/memory-video-09.jpg':
    'https://res.cloudinary.com/yl2hb7lk/image/upload/memory-video-09.jpg',
}

function normalizeBaseUrl(raw: string | undefined): string {
  return (raw ?? '').trim().replace(/\/+$/, '')
}

function encodeRelPath(relPath: string): string {
  return relPath
    .replace(/^\/+/, '')
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/')
}

export function resolveMediaUrl(relPath: string): string {
  const cleanRel = relPath.replace(/^\/?media\/+/, '').replace(/^\/+/, '')
  const direct = REMOTE_MEDIA_URLS[cleanRel]
  if (direct) return direct

  const isVideo = /\.(mp4|mov|webm)$/i.test(cleanRel)
  const env = import.meta.env as Record<string, string | undefined>

  const specificBase = isVideo
    ? normalizeBaseUrl(env.VITE_VIDEO_BASE_URL)
    : normalizeBaseUrl(env.VITE_PHOTO_BASE_URL)
  const sharedBase = normalizeBaseUrl(env.VITE_MEDIA_BASE_URL)
  const base = specificBase || sharedBase

  if (!base) {
    return `/media/${encodeRelPath(cleanRel)}`
  }

  return `${base}/${encodeRelPath(cleanRel)}`
}
