import { Fragment, useEffect, useRef, useState } from 'react'
import { letterParagraphs } from '../data/content'
import { mediaManifest } from '../data/media'

interface LetterReadingPanelProps {
  onClose: () => void
  playCoverSnap?: boolean
}

interface DustParticle {
  x: number
  y: number
  r: number
  g: number
  b: number
  threshold: number
  vx: number
  vy: number
  size: number
  phase: number
  life: number
  maxLife: number
  active: boolean
  done: boolean
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight)
  const boxRatio = w / Math.max(1, h)
  let dw = w
  let dh = h
  let dx = 0
  let dy = 0

  if (boxRatio > imgRatio) {
    dw = w
    dh = w / imgRatio
    dy = (h - dh) * 0.32
  } else {
    dh = h
    dw = h * imgRatio
    dx = (w - dw) * 0.5
  }

  ctx.drawImage(img, dx, dy, dw, dh)
}

export function LetterReadingPanel({ onClose, playCoverSnap = false }: LetterReadingPanelProps) {
  const closeButton = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  const portraitSrc =
    mediaManifest.find((item) => item.id === 'wina-portrait-03')?.path ??
    '/media/photos/wina/wina-portrait-03.jpg'

  const prefersReduced =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const [coverVisible, setCoverVisible] = useState(playCoverSnap && !prefersReduced)
  const [coverFading, setCoverFading] = useState(false)
  const [snapStarted, setSnapStarted] = useState(false)
  const startRequestedRef = useRef(false)

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeButton.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onCloseRef.current()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      previousFocus?.focus()
    }
  }, [])

  useEffect(() => {
    if (!coverVisible) return
    const panel = panelRef.current
    const canvas = canvasRef.current
    if (!panel || !canvas) return

    let disposed = false
    let rafId = 0
    let autoTimer = 0
    let fadeTimer = 0

    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.src = portraitSrc

    img.onload = () => {
      if (disposed) return

      const rect = panel.getBoundingClientRect()
      const w = Math.max(280, Math.round(rect.width))
      const h = Math.max(360, Math.round(rect.height))
      const dpr = Math.min(2, window.devicePixelRatio || 1)

      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)

      const ctx = canvas.getContext('2d')
      if (!ctx) {
        setCoverVisible(false)
        return
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // Offscreen intact copy progressively eroded from left to right
      const erodeCanvas = document.createElement('canvas')
      erodeCanvas.width = w
      erodeCanvas.height = h
      const erodeCtx = erodeCanvas.getContext('2d')
      if (!erodeCtx) {
        setCoverVisible(false)
        return
      }
      drawCoverImage(erodeCtx, img, w, h)

      // Sample true photo pixels to build sorted left-to-right particle cloud
      const sampleCanvas = document.createElement('canvas')
      sampleCanvas.width = w
      sampleCanvas.height = h
      const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true })
      const particles: DustParticle[] = []

      if (sampleCtx) {
        drawCoverImage(sampleCtx, img, w, h)
        const imgData = sampleCtx.getImageData(0, 0, w, h).data
        const cols = 52
        const rows = 68

        for (let r = 0; r < rows; r += 1) {
          for (let c = 0; c < cols; c += 1) {
            const jitterX = Math.random()
            const jitterY = Math.random()
            const px = Math.min(w - 1, Math.max(0, Math.floor(((c + jitterX) / cols) * w)))
            const py = Math.min(h - 1, Math.max(0, Math.floor(((r + jitterY) / rows) * h)))
            const i = (py * w + px) * 4

            const normX = px / w
            const normY = py / h
            const threshold = normX * 0.78 + normY * 0.1 + Math.random() * 0.16

            particles.push({
              x: px,
              y: py,
              r: imgData[i],
              g: imgData[i + 1],
              b: imgData[i + 2],
              threshold,
              vx: 72 + Math.random() * 145,
              vy: -(24 + Math.random() * 78),
              size: 1.6 + Math.random() * 3.1,
              phase: Math.random() * Math.PI * 2,
              life: 0,
              maxLife: 1.05 + Math.random() * 0.8,
              active: false,
              done: false,
            })
          }
        }
        particles.sort((a, b) => a.threshold - b.threshold)
      }

      let cursor = 0
      let progress = 0
      let snapStartTime: number | null = null
      let lastTime = performance.now()
      let finishing = false

      const triggerSnap = () => {
        if (snapStartTime === null) {
          snapStartTime = performance.now()
          startRequestedRef.current = true
          setSnapStarted(true)
        }
      }

      autoTimer = window.setTimeout(triggerSnap, 420)

      const frame = (now: number) => {
        if (disposed) return
        const dt = Math.min(0.05, (now - lastTime) / 1000)
        lastTime = now

        if (startRequestedRef.current && snapStartTime === null) {
          snapStartTime = now
        }

        ctx.clearRect(0, 0, w, h)

        if (snapStartTime !== null) {
          progress = Math.min(1, (now - snapStartTime) / 2350)
          const front = -0.06 + progress * 1.24

          // Cleanly remove far-left remnant
          const clearRight = Math.floor((front - 0.19) * w)
          if (clearRight > 0) {
            erodeCtx.clearRect(0, 0, clearRight, h)
          }

          // Spawn particles & carve irregular jagged specks along the disintegration front
          erodeCtx.save()
          erodeCtx.globalCompositeOperation = 'destination-out'
          while (cursor < particles.length && particles[cursor].threshold <= front) {
            const p = particles[cursor]
            p.active = true
            const cutR = 7 + (p.size - 1.5) * 3.4
            erodeCtx.beginPath()
            erodeCtx.arc(p.x, p.y, cutR, 0, Math.PI * 2)
            erodeCtx.fill()
            cursor += 1
          }
          erodeCtx.restore()
        }

        // Draw eroding portrait over the real letter text
        ctx.drawImage(erodeCanvas, 0, 0, w, h)

        // Subtle sacred warm glow coming from the left onto the intact portrait
        const leftAura = ctx.createLinearGradient(0, 0, w * 0.72, h * 0.58)
        const auraPower = snapStartTime !== null ? 0.34 : 0.2
        leftAura.addColorStop(0, `rgba(255, 236, 192, ${auraPower})`)
        leftAura.addColorStop(0.45, `rgba(255, 221, 158, ${auraPower * 0.42})`)
        leftAura.addColorStop(1, 'rgba(255, 221, 158, 0)')
        ctx.save()
        ctx.globalCompositeOperation = 'screen'
        ctx.fillStyle = leftAura
        ctx.fillRect(0, 0, w, h)
        ctx.restore()

        // Update & draw evaporating Thanos dust particles illuminated from the left
        let aliveCount = 0
        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i]
          if (!p.active || p.done) continue
          p.life += dt
          if (p.life >= p.maxLife) {
            p.done = true
            continue
          }
          aliveCount += 1
          const t = p.life / p.maxLife
          p.x += p.vx * dt * (0.72 + t * 0.55)
          p.y += (p.vy + Math.sin(p.phase + t * 8.0) * 26) * dt

          const alpha = (1 - t * t) * 0.94
          // Warm golden rim illumination from left-side light beam
          const emberMix = Math.min(1, 0.22 + t * 0.65)
          const r = Math.round(p.r + (255 - p.r) * emberMix)
          const g = Math.round(p.g + (214 - p.g) * emberMix)
          const b = Math.round(p.b + (140 - p.b) * emberMix)

          const radius = p.size * (1 - t * 0.45)
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`
          ctx.beginPath()
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2)
          ctx.fill()
        }

        if (progress >= 1 && aliveCount === 0 && !finishing) {
          finishing = true
          setCoverFading(true)
          fadeTimer = window.setTimeout(() => {
            if (!disposed) setCoverVisible(false)
          }, 320)
          return
        }

        rafId = window.requestAnimationFrame(frame)
      }

      rafId = window.requestAnimationFrame(frame)
    }

    img.onerror = () => {
      if (!disposed) setCoverVisible(false)
    }

    return () => {
      disposed = true
      window.clearTimeout(autoTimer)
      window.clearTimeout(fadeTimer)
      window.cancelAnimationFrame(rafId)
    }
  }, [coverVisible, portraitSrc])

  return (
    <div
      className="letter-reading-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        ref={panelRef}
        className={`letter-reading-panel${coverVisible ? ' has-cover' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="letter-reading-title"
      >
        <button
          ref={closeButton}
          className="letter-reading-close"
          type="button"
          onClick={onClose}
        >
          Fermer la lettre
        </button>
        <p className="eyebrow">Une lettre pour toi</p>
        <h2 id="letter-reading-title">À toi, Wina.</h2>
        <div className="letter-reading-copy">
          {letterParagraphs.map((paragraph, index) => (
            <p key={index}>
              {paragraph.split('\n').map((line, lineIndex) => (
                <Fragment key={`${index}-${lineIndex}`}>
                  {lineIndex > 0 && <><br /><br /></>}
                  {line}
                </Fragment>
              ))}
            </p>
          ))}
        </div>
        <p className="letter-reading-signoff">Joyeux anniversaire, Wina. Garde toujours ta lumière.</p>

        {coverVisible && (
          <div
            className={`letter-thanos-cover${snapStarted ? ' snapping' : ''}${coverFading ? ' fading' : ''}`}
            onClick={() => {
              startRequestedRef.current = true
              setSnapStarted(true)
            }}
          >
            <div className="sacred-left-beam" aria-hidden="true" />
            <canvas ref={canvasRef} className="letter-thanos-canvas" aria-hidden="true" />
            <button
              type="button"
              className="letter-cover-skip"
              onClick={(e) => {
                e.stopPropagation()
                setCoverVisible(false)
              }}
            >
              Passer
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
