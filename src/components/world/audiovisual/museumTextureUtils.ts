import * as THREE from 'three'
import type { CropRect, MuseumMediaDescriptor } from '../../../data/extendedMedia'

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Failed to decode image: ${src}`))
    img.src = src
  })
}

/**
 * Renders a placeholder museum card when a local image format (such as unconverted .HEIC
 * on non-Safari browsers) cannot be decoded natively, preventing any WebGL ErrorBoundary crash.
 */
export function createMediaFallbackTexture(title: string, subtitle = 'Copie .jpg requise pour aperçu'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 680
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#1b1714'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.strokeStyle = '#c6a479'
  ctx.lineWidth = 3
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48)

  ctx.fillStyle = '#c6a479'
  ctx.font = '600 18px Inter, "Segoe UI", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('COLLECTION DU MUSÉE', canvas.width / 2, 260)

  ctx.fillStyle = '#f3ece0'
  ctx.font = '400 32px Georgia, serif'
  ctx.fillText(title, canvas.width / 2, 325)

  ctx.fillStyle = 'rgba(238, 229, 214, 0.68)'
  ctx.font = 'italic 18px Georgia, serif'
  ctx.fillText(subtitle, canvas.width / 2, 385)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.minFilter = THREE.LinearFilter
  tex.magFilter = THREE.LinearFilter
  return tex
}

/**
 * Draws an image onto a downsampled CanvasTexture, applying orientation rotation (-90/90 deg)
 * and UI/letterbox cropping cleanly without modifying any original file on disk.
 */
function imageToProcessedTexture(
  img: HTMLImageElement,
  {
    maxDim,
    rotateDeg = 0,
    crop,
    isVideoBadge = false,
    fitBoxAspect,
  }: {
    maxDim: number
    rotateDeg?: number
    crop?: CropRect
    isVideoBadge?: boolean
    fitBoxAspect?: number
  },
): THREE.CanvasTexture {
  const nw = Math.max(1, img.naturalWidth)
  const nh = Math.max(1, img.naturalHeight)

  const leftPx = Math.round((crop?.left ?? 0) * nw)
  const rightPx = Math.round((crop?.right ?? 0) * nw)
  const topPx = Math.round((crop?.top ?? 0) * nh)
  const bottomPx = Math.round((crop?.bottom ?? 0) * nh)

  const srcW = Math.max(16, nw - leftPx - rightPx)
  const srcH = Math.max(16, nh - topPx - bottomPx)

  const swapped = Math.abs(rotateDeg) % 180 === 90
  const outNatW = swapped ? srcH : srcW
  const outNatH = swapped ? srcW : srcH

  let outW: number
  let outH: number
  let contentW: number
  let contentH: number

  if (fitBoxAspect && fitBoxAspect > 0) {
    if (fitBoxAspect <= 1) {
      outH = maxDim
      outW = Math.max(32, Math.round(maxDim * fitBoxAspect))
    } else {
      outW = maxDim
      outH = Math.max(32, Math.round(maxDim / fitBoxAspect))
    }
    const natAspect = outNatW / Math.max(1, outNatH)
    if (natAspect > outW / outH) {
      contentW = outW
      contentH = Math.max(16, Math.round(outW / natAspect))
    } else {
      contentH = outH
      contentW = Math.max(16, Math.round(outH * natAspect))
    }
  } else {
    const scale = Math.min(1, maxDim / Math.max(outNatW, outNatH))
    outW = Math.max(32, Math.round(outNatW * scale))
    outH = Math.max(32, Math.round(outNatH * scale))
    contentW = outW
    contentH = outH
  }

  const canvas = document.createElement('canvas')
  canvas.width = outW
  canvas.height = outH
  const ctx = canvas.getContext('2d')!

  if (fitBoxAspect) {
    ctx.fillStyle = '#14110f'
    ctx.fillRect(0, 0, outW, outH)
  }

  ctx.save()
  ctx.translate(outW / 2, outH / 2)
  if (rotateDeg !== 0) {
    ctx.rotate((rotateDeg * Math.PI) / 180)
  }
  const drawW = swapped ? contentH : contentW
  const drawH = swapped ? contentW : contentH
  ctx.drawImage(img, leftPx, topPx, srcW, srcH, -drawW / 2, -drawH / 2, drawW, drawH)
  ctx.restore()

  if (isVideoBadge) {
    // Discreet brass-toned play indicator in lower-right corner so video bands stay distinguishable
    const r = Math.max(18, Math.round(outW * 0.075))
    const cx = outW - r - 18
    const cy = outH - r - 18
    ctx.fillStyle = 'rgba(20, 16, 13, 0.72)'
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(198, 164, 121, 0.88)'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.fillStyle = '#f5ead6'
    ctx.beginPath()
    ctx.moveTo(cx - r * 0.25, cy - r * 0.36)
    ctx.lineTo(cx + r * 0.42, cy)
    ctx.lineTo(cx - r * 0.25, cy + r * 0.36)
    ctx.closePath()
    ctx.fill()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

/**
 * Loads a gallery or sphere image texture asynchronously with .jpg -> fallbackSrc resilience,
 * orientation correction, optional crop, and mobile-aware GPU VRAM downsampling.
 */
export async function loadProcessedMuseumTexture(
  item: MuseumMediaDescriptor,
  maxDim: number,
  fitBoxAspect?: number,
): Promise<THREE.CanvasTexture> {
  const imageSrc = item.kind === 'video' ? item.posterSrc : item.src
  if (!imageSrc) {
    return createMediaFallbackTexture(item.title, 'Souvenir filmé')
  }

  let img: HTMLImageElement | null = null
  try {
    img = await loadImageElement(imageSrc)
  } catch {
    if (item.fallbackSrc) {
      try {
        img = await loadImageElement(item.fallbackSrc)
      } catch {
        img = null
      }
    }
  }

  if (!img) {
    return createMediaFallbackTexture(item.title)
  }

  return imageToProcessedTexture(img, {
    maxDim,
    rotateDeg: item.rotateDeg ?? 0,
    crop: item.crop,
    isVideoBadge: item.kind === 'video',
    fitBoxAspect,
  })
}

export function extractSingleVideoPosterTexture(
  item: MuseumMediaDescriptor,
  maxDim: number,
  fitBoxAspect?: number,
): Promise<THREE.CanvasTexture> {
  return new Promise((resolve) => {
    const video = document.createElement('video')
    let settled = false

    const finish = (tex: THREE.CanvasTexture) => {
      if (settled) return
      settled = true
      video.pause()
      video.removeAttribute('src')
      video.load()
      resolve(tex)
    }

    const timer = window.setTimeout(() => {
      finish(createMediaFallbackTexture(item.title, 'Touchez pour lire la vidéo'))
    }, 6500)

    video.muted = true
    video.playsInline = true
    video.preload = 'metadata'
    video.crossOrigin = 'anonymous'

    video.addEventListener('loadeddata', () => {
      try {
        if (Number.isFinite(video.duration) && video.duration > 0.6) {
          video.currentTime = Math.min(0.45, video.duration * 0.2)
        } else {
          drawFrame()
        }
      } catch {
        drawFrame()
      }
    })

    const drawFrame = () => {
      window.clearTimeout(timer)
      const vw = video.videoWidth
      const vh = video.videoHeight
      if (!vw || !vh) {
        finish(createMediaFallbackTexture(item.title, 'Touchez pour lire la vidéo'))
        return
      }
      let outW: number
      let outH: number
      let contentW: number
      let contentH: number
      const vidAspect = vw / Math.max(1, vh)

      if (fitBoxAspect && fitBoxAspect > 0) {
        outH = maxDim
        outW = Math.max(32, Math.round(maxDim * fitBoxAspect))
        if (vidAspect > outW / outH) {
          contentW = outW
          contentH = Math.max(16, Math.round(outW / vidAspect))
        } else {
          contentH = outH
          contentW = Math.max(16, Math.round(outH * vidAspect))
        }
      } else {
        const scale = Math.min(1, maxDim / Math.max(vw, vh))
        outW = Math.max(32, Math.round(vw * scale))
        outH = Math.max(32, Math.round(vh * scale))
        contentW = outW
        contentH = outH
      }

      const canvas = document.createElement('canvas')
      canvas.width = outW
      canvas.height = outH
      const ctx = canvas.getContext('2d')!
      if (fitBoxAspect) {
        ctx.fillStyle = '#14110f'
        ctx.fillRect(0, 0, outW, outH)
      }
      ctx.drawImage(
        video,
        (outW - contentW) / 2,
        (outH - contentH) / 2,
        contentW,
        contentH,
      )

      const r = Math.max(18, Math.round(outW * 0.08))
      const cx = outW - r - 16
      const cy = outH - r - 16
      ctx.fillStyle = 'rgba(20, 16, 13, 0.72)'
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = 'rgba(198, 164, 121, 0.88)'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.fillStyle = '#f5ead6'
      ctx.beginPath()
      ctx.moveTo(cx - r * 0.25, cy - r * 0.36)
      ctx.lineTo(cx + r * 0.42, cy)
      ctx.lineTo(cx - r * 0.25, cy + r * 0.36)
      ctx.closePath()
      ctx.fill()

      const tex = new THREE.CanvasTexture(canvas)
      tex.colorSpace = THREE.SRGBColorSpace
      tex.minFilter = THREE.LinearMipmapLinearFilter
      tex.magFilter = THREE.LinearFilter
      tex.needsUpdate = true
      finish(tex)
    }

    video.addEventListener('seeked', drawFrame, { once: true })
    video.addEventListener(
      'error',
      () => {
        window.clearTimeout(timer)
        finish(createMediaFallbackTexture(item.title, 'Touchez pour lire la vidéo'))
      },
      { once: true },
    )

    video.src = item.src
    video.load()
  })
}
