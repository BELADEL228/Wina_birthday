import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { letterParagraphs } from '../data/content'
import { mediaManifest } from '../data/media'

const vertexShader = `
  attribute vec2 aPosition;
  attribute vec2 aUv;
  varying vec2 vUv;

  void main() {
    vUv = aUv;
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`

const fragmentShader = `
  precision mediump float;
  uniform sampler2D uPhoto;
  uniform sampler2D uMask;
  uniform vec2 uResolution;
  uniform vec2 uPhotoSize;
  uniform float uTime;
  varying vec2 vUv;

  float hash(vec2 point) {
    return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 point) {
    vec2 cell = floor(point);
    vec2 fraction = fract(point);
    fraction = fraction * fraction * (3.0 - 2.0 * fraction);
    float a = hash(cell);
    float b = hash(cell + vec2(1.0, 0.0));
    float c = hash(cell + vec2(0.0, 1.0));
    float d = hash(cell + vec2(1.0, 1.0));
    return mix(mix(a, b, fraction.x), mix(c, d, fraction.x), fraction.y);
  }

  void main() {
    vec2 photoUv = vUv;
    float photoAspect = uPhotoSize.x / uPhotoSize.y;
    float stageAspect = uResolution.x / uResolution.y;

    if (stageAspect > photoAspect) {
      photoUv.y = (vUv.y - 0.5) * (photoAspect / stageAspect) + 0.5;
    } else {
      photoUv.x = (vUv.x - 0.5) * (stageAspect / photoAspect) + 0.5;
    }

    float mask = texture2D(uMask, vUv).r;
    float turbulence = noise(vUv * 230.0 + vec2(uTime * 0.018, -uTime * 0.012));
    float reveal = smoothstep(0.34, 0.76, mask + (turbulence - 0.5) * 0.24);
    float edge = smoothstep(0.2, 0.47, mask) * (1.0 - smoothstep(0.5, 0.82, mask));
    vec2 distortion = vec2(
      noise(vUv * 18.0 + uTime * 0.035) - 0.5,
      noise(vUv * 22.0 - uTime * 0.028) - 0.5
    ) * edge * 0.018;
    vec3 color = texture2D(uPhoto, photoUv + distortion).rgb;
    float grain = hash(floor(vUv * 720.0) + uTime * 0.02);
    color += vec3(0.13, 0.045, 0.018) * edge * 0.42;
    color += (grain - 0.5) * 0.018;

    gl_FragColor = vec4(color, 1.0 - reveal);
  }
`

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
) {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('Le navigateur n’a pas pu créer le shader.')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) ?? 'Erreur inconnue de compilation GLSL.'
    gl.deleteShader(shader)
    throw new Error(log)
  }
  return shader
}

function createTexture(gl: WebGLRenderingContext, source: TexImageSource) {
  const texture = gl.createTexture()
  if (!texture) throw new Error('Le navigateur n’a pas pu créer une texture.')
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
  return texture
}

export function RevealPortrait() {
  const portrait = mediaManifest.find((item) => item.id === 'wina-portrait-02')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const maskContextRef = useRef<CanvasRenderingContext2D | null>(null)
  const maskDirtyRef = useRef(false)
  const coverageGridRef = useRef(new Uint8Array(32 * 48))
  const coveredCellsRef = useRef(0)
  const drawingRef = useRef(false)
  const previousPointRef = useRef<{ x: number; y: number } | null>(null)
  const [imageLoaded, setImageLoaded] = useState(false)
  const [shaderReady, setShaderReady] = useState(false)
  const [shaderError, setShaderError] = useState<string | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [gestureStarted, setGestureStarted] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const image = imageRef.current
    if (!imageLoaded || !canvas || !image || !portrait?.ready) return

    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
    })
    if (!gl) {
      setShaderError('Le rendu WebGL est indisponible sur cet appareil. Tu peux tout de même afficher la lettre complète.')
      return
    }

    let program: WebGLProgram | null = null
    let photoTexture: WebGLTexture | null = null
    let maskTexture: WebGLTexture | null = null
    let vertexBuffer: WebGLBuffer | null = null
    let frameId = 0
    let maskCanvas: HTMLCanvasElement | null = null
    let resizeObserver: ResizeObserver | null = null
    let visibilityObserver: IntersectionObserver | null = null
    let disposed = false
    let visible = false
    let lastFrameTime = 0

    try {
      const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexShader)
      const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentShader)
      const linkedProgram = gl.createProgram()
      if (!linkedProgram) throw new Error('Le navigateur n’a pas pu créer le programme WebGL.')
      program = linkedProgram
      gl.attachShader(linkedProgram, vertex)
      gl.attachShader(linkedProgram, fragment)
      gl.deleteShader(vertex)
      gl.deleteShader(fragment)
      gl.linkProgram(linkedProgram)
      if (!gl.getProgramParameter(linkedProgram, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(linkedProgram) ?? 'Erreur inconnue lors de la liaison GLSL.')
      }

      const maxDimension = 1600
      const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight))
      const photoCanvas = document.createElement('canvas')
      photoCanvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      photoCanvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      const photoContext = photoCanvas.getContext('2d')
      if (!photoContext) throw new Error('Impossible de préparer la photographie pour le shader.')
      photoContext.drawImage(image, 0, 0, photoCanvas.width, photoCanvas.height)

      maskCanvas = document.createElement('canvas')
      maskCanvas.width = 512
      maskCanvas.height = 768
      const maskContext = maskCanvas.getContext('2d')
      if (!maskContext) throw new Error('Impossible de créer le masque dynamique.')
      maskContextRef.current = maskContext
      maskCanvasRef.current = maskCanvas
      maskDirtyRef.current = true
      coverageGridRef.current = new Uint8Array(32 * 48)
      coveredCellsRef.current = 0

      const vertices = new Float32Array([
        -1, -1, 0, 0,
        1, -1, 1, 0,
        -1, 1, 0, 1,
        -1, 1, 0, 1,
        1, -1, 1, 0,
        1, 1, 1, 1,
      ])
      vertexBuffer = gl.createBuffer()
      if (!vertexBuffer) throw new Error('Le navigateur n’a pas pu créer le buffer du shader.')
      gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer)
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW)
      gl.useProgram(linkedProgram)

      const positionLocation = gl.getAttribLocation(linkedProgram, 'aPosition')
      const uvLocation = gl.getAttribLocation(linkedProgram, 'aUv')
      gl.enableVertexAttribArray(positionLocation)
      gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 16, 0)
      gl.enableVertexAttribArray(uvLocation)
      gl.vertexAttribPointer(uvLocation, 2, gl.FLOAT, false, 16, 8)

      photoTexture = createTexture(gl, photoCanvas)
      maskTexture = createTexture(gl, maskCanvas)
      gl.uniform1i(gl.getUniformLocation(linkedProgram, 'uPhoto'), 0)
      gl.uniform1i(gl.getUniformLocation(linkedProgram, 'uMask'), 1)
      gl.uniform2f(gl.getUniformLocation(linkedProgram, 'uPhotoSize'), photoCanvas.width, photoCanvas.height)

      const resize = () => {
        const bounds = canvas.getBoundingClientRect()
        const ratio = Math.min(window.devicePixelRatio || 1, 1.4)
        const width = Math.max(1, Math.round(bounds.width * ratio))
        const height = Math.max(1, Math.round(bounds.height * ratio))
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width
          canvas.height = height
          gl.viewport(0, 0, width, height)
        }
      }
      resizeObserver = new ResizeObserver(resize)
      resizeObserver.observe(canvas)
      resize()
      gl.clearColor(0, 0, 0, 0)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      setShaderReady(true)

      const render = (time: number) => {
        if (disposed || !visible) return
        frameId = window.requestAnimationFrame(render)
        if (time - lastFrameTime < 30) return
        lastFrameTime = time

        resize()
        gl.useProgram(linkedProgram)
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, photoTexture)
        gl.activeTexture(gl.TEXTURE1)
        gl.bindTexture(gl.TEXTURE_2D, maskTexture)
        if (maskDirtyRef.current && maskCanvas) {
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1)
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, maskCanvas)
          maskDirtyRef.current = false
        }
        gl.uniform2f(gl.getUniformLocation(linkedProgram, 'uResolution'), canvas.width, canvas.height)
        gl.uniform1f(gl.getUniformLocation(linkedProgram, 'uTime'), time * 0.001)
        gl.clear(gl.COLOR_BUFFER_BIT)
        gl.drawArrays(gl.TRIANGLES, 0, 6)
      }
      visibilityObserver = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting
        window.cancelAnimationFrame(frameId)
        if (visible) frameId = window.requestAnimationFrame(render)
      }, { rootMargin: '100px' })
      visibilityObserver.observe(canvas)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur inconnue du shader.'
      console.error('Échec de l’initialisation du shader de révélation :', error)
      setShaderError(`L’effet shader n’a pas pu démarrer (${message}). La lettre complète reste accessible.`)
    }

    return () => {
      disposed = true
      window.cancelAnimationFrame(frameId)
      resizeObserver?.disconnect()
      visibilityObserver?.disconnect()
      if (photoTexture) gl.deleteTexture(photoTexture)
      if (maskTexture) gl.deleteTexture(maskTexture)
      if (vertexBuffer) gl.deleteBuffer(vertexBuffer)
      if (program) gl.deleteProgram(program)
      maskContextRef.current = null
      maskCanvasRef.current = null
    }
  }, [imageLoaded, portrait?.path, portrait?.ready])

  function drawBrush(event: ReactPointerEvent<HTMLCanvasElement>) {
    const context = maskContextRef.current
    const maskCanvas = maskCanvasRef.current
    const bounds = event.currentTarget.getBoundingClientRect()
    if (!context || !maskCanvas || bounds.width === 0 || bounds.height === 0) return

    const point = {
      x: ((event.clientX - bounds.left) / bounds.width) * maskCanvas.width,
      y: ((event.clientY - bounds.top) / bounds.height) * maskCanvas.height,
    }
    const radius = Math.max(22, (34 / bounds.width) * maskCanvas.width)
    const previous = previousPointRef.current
    const distance = previous ? Math.hypot(point.x - previous.x, point.y - previous.y) : 0
    const steps = Math.max(1, Math.ceil(distance / (radius * 0.22)))
    const columns = 32
    const rows = 48
    const cellWidth = maskCanvas.width / columns
    const cellHeight = maskCanvas.height / rows

    for (let step = 0; step <= steps; step += 1) {
      const progress = step / steps
      const x = previous ? previous.x + (point.x - previous.x) * progress : point.x
      const y = previous ? previous.y + (point.y - previous.y) * progress : point.y
      const gradient = context.createRadialGradient(x, y, radius * 0.08, x, y, radius)
      gradient.addColorStop(0, 'rgba(255,255,255,1)')
      gradient.addColorStop(0.68, 'rgba(255,255,255,.92)')
      gradient.addColorStop(1, 'rgba(255,255,255,0)')
      context.fillStyle = gradient
      context.beginPath()
      context.arc(x, y, radius, 0, Math.PI * 2)
      context.fill()

      const minColumn = Math.max(0, Math.floor((x - radius) / cellWidth))
      const maxColumn = Math.min(columns - 1, Math.floor((x + radius) / cellWidth))
      const minRow = Math.max(0, Math.floor((y - radius) / cellHeight))
      const maxRow = Math.min(rows - 1, Math.floor((y + radius) / cellHeight))
      for (let row = minRow; row <= maxRow; row += 1) {
        for (let column = minColumn; column <= maxColumn; column += 1) {
          const centerX = (column + 0.5) * cellWidth
          const centerY = (row + 0.5) * cellHeight
          const normalizedX = (centerX - x) / radius
          const normalizedY = (centerY - y) / radius
          const cellIndex = row * columns + column
          if (
            normalizedX * normalizedX + normalizedY * normalizedY <= 1 &&
            coverageGridRef.current[cellIndex] === 0
          ) {
            coverageGridRef.current[cellIndex] = 1
            coveredCellsRef.current += 1
          }
        }
      }
    }

    previousPointRef.current = point
    maskDirtyRef.current = true
    if (coveredCellsRef.current / coverageGridRef.current.length >= 0.18) revealAll()
  }

  function revealAll() {
    const context = maskContextRef.current
    const maskCanvas = maskCanvasRef.current
    if (context && maskCanvas) {
      context.fillStyle = '#fff'
      context.fillRect(0, 0, maskCanvas.width, maskCanvas.height)
      maskDirtyRef.current = true
    }
    setRevealed(true)
    drawingRef.current = false
  }

  if (!portrait?.ready) {
    return (
      <aside className="portrait-reveal portrait-placeholder" aria-label="Zone de révélation interactive">
        <p>Portrait à fournir dans <code>public/media/photos/wina/wina-portrait-02.jpg</code></p>
      </aside>
    )
  }

  return (
    <aside className={`portrait-reveal${shaderReady ? ' shader-ready' : ''}${gestureStarted ? ' gesture-started' : ''}${revealed ? ' letter-unveiled' : ''}`}>
      <div className="reveal-letter-underlay" aria-label="Lettre personnelle à Wina">
        {!revealed ? (
          <div className="reveal-letter-preview" aria-hidden="true">
            <p className="reveal-fragment fragment-opening">Six ans.</p>
            <p className="reveal-fragment fragment-thanks">Tu es précieuse à mes yeux.</p>
            <p className="reveal-fragment fragment-love">Je t’aime.</p>
          </div>
        ) : (
          <article className="reveal-letter-full">
            <p className="letter-salutation">À toi, Wina.</p>
            {letterParagraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            <p className="letter-signoff">Joyeux anniversaire, mon amour.<br /><strong>Je t’aime.</strong></p>
          </article>
        )}
      </div>
      <img
        ref={imageRef}
        className={revealed ? 'portrait-image fading' : 'portrait-image'}
        src={portrait.path}
        alt={portrait.caption ?? 'Portrait de Wina'}
        onLoad={() => setImageLoaded(true)}
      />
      <canvas
        ref={canvasRef}
        className={`reveal-canvas${revealed ? ' revealed' : ''}`}
        onPointerDown={(event) => {
          if (!shaderReady || revealed) return
          drawingRef.current = true
          setGestureStarted(true)
          previousPointRef.current = null
          event.currentTarget.setPointerCapture(event.pointerId)
          drawBrush(event)
        }}
        onPointerMove={(event) => {
          if (drawingRef.current) drawBrush(event)
        }}
        onPointerUp={() => {
          drawingRef.current = false
          previousPointRef.current = null
        }}
        onPointerCancel={() => {
          drawingRef.current = false
          previousPointRef.current = null
        }}
        aria-hidden="true"
      />
      {!revealed && (
        <div className="reveal-instructions">
          <span>Le dernier chapitre · Une lettre pour toi</span>
          <strong>Fais glisser ton doigt sur la photo pour découvrir les mots derrière.</strong>
          {shaderError && <small role="status">{shaderError}</small>}
        </div>
      )}
      {!revealed ? (
        <button type="button" className="reveal-button" onClick={revealAll}>
          Lire la lettre entière
        </button>
      ) : (
        <p className="reveal-complete" role="status">La lettre est à toi.</p>
      )}
    </aside>
  )
}
