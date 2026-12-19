import { useEffect, useRef, useState } from 'react'
import { museumAudiovisual } from '../audio/museumAudiovisual'
import type { MuseumMediaDescriptor } from '../data/extendedMedia'
import type { GalleryInspectionItem } from './world/wings/GalleryWing'

export function InspectedPhotoModal({
  photo,
  onClose,
}: {
  photo: GalleryInspectionItem
  onClose: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [decodeFailed, setDecodeFailed] = useState(false)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  useEffect(() => {
    let cancelled = false
    setDecodeFailed(false)

    function loadImg(src: string): Promise<HTMLImageElement> {
      return new Promise((resolve, reject) => {
        const img = new Image()
        img.crossOrigin = 'anonymous'
        img.onload = () => resolve(img)
        img.onerror = () => reject(new Error('decode error'))
        img.src = src
      })
    }

    async function render() {
      let img: HTMLImageElement | null = null
      try {
        img = await loadImg(photo.src)
      } catch {
        if (photo.fallbackSrc) {
          try {
            img = await loadImg(photo.fallbackSrc)
          } catch {
            img = null
          }
        }
      }

      if (cancelled) return
      if (!img) {
        setDecodeFailed(true)
        return
      }

      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      const nw = Math.max(1, img.naturalWidth)
      const nh = Math.max(1, img.naturalHeight)
      const leftPx = Math.round((photo.crop?.left ?? 0) * nw)
      const rightPx = Math.round((photo.crop?.right ?? 0) * nw)
      const topPx = Math.round((photo.crop?.top ?? 0) * nh)
      const bottomPx = Math.round((photo.crop?.bottom ?? 0) * nh)

      const srcW = Math.max(16, nw - leftPx - rightPx)
      const srcH = Math.max(16, nh - topPx - bottomPx)

      const rot = photo.rotateDeg ?? 0
      const swapped = Math.abs(rot) % 180 === 90
      const outNatW = swapped ? srcH : srcW
      const outNatH = swapped ? srcW : srcH
      const scale = Math.min(1, 1400 / Math.max(outNatW, outNatH))

      const outW = Math.max(32, Math.round(outNatW * scale))
      const outH = Math.max(32, Math.round(outNatH * scale))
      canvas.width = outW
      canvas.height = outH

      ctx.save()
      ctx.translate(outW / 2, outH / 2)
      if (rot !== 0) ctx.rotate((rot * Math.PI) / 180)
      const drawW = swapped ? outH : outW
      const drawH = swapped ? outW : outH
      ctx.drawImage(img, leftPx, topPx, srcW, srcH, -drawW / 2, -drawH / 2, drawW, drawH)
      ctx.restore()
    }

    void render()
    return () => {
      cancelled = true
    }
  }, [photo])

  return (
    <div
      className="museum-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={photo.title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="museum-photo-modal">
        <button
          type="button"
          className="museum-modal-close"
          onClick={onClose}
          aria-label="Fermer la photographie"
        >
          ×
        </button>
        {decodeFailed ? (
          <div className="museum-modal-fallback">
            <p>
              Ce navigateur ne décode pas nativement le fichier <code>.HEIC</code>.
              Convertis-le en <code>.jpg</code> dans <code>public/media/</code> pour l’afficher ici.
            </p>
          </div>
        ) : (
          <canvas ref={canvasRef} className="museum-photo-canvas" />
        )}
        <div className="museum-photo-caption">
          <strong>{photo.title}</strong>
          <span>{photo.caption}</span>
        </div>
      </div>
    </div>
  )
}

export function SphereVideoPlayerModal({
  video,
  onClose,
}: {
  video: MuseumMediaDescriptor
  onClose: () => void
}) {
  const [videoError, setVideoError] = useState(false)

  useEffect(() => {
    museumAudiovisual.suspendForExternalMedia()
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      museumAudiovisual.resumeAfterExternalMedia()
    }
  }, [onClose])

  return (
    <div
      className="museum-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={video.title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="museum-photo-modal sphere-video-modal">
        <button
          type="button"
          className="museum-modal-close"
          onClick={onClose}
          aria-label="Fermer la vidéo"
        >
          ×
        </button>
        {videoError ? (
          <div className="museum-modal-fallback">
            <p>
              Ce fichier vidéo n’a pas pu être lu par le navigateur. Vérifie son encodage (H.264 / AAC).
            </p>
          </div>
        ) : (
          <video
            key={video.src}
            src={video.src}
            poster={video.posterSrc}
            controls
            autoPlay
            playsInline
            onError={() => setVideoError(true)}
          />
        )}
        <div className="museum-photo-caption">
          <strong>{video.title}</strong>
          <span>{video.caption}</span>
        </div>
      </div>
    </div>
  )
}
