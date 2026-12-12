import * as THREE from 'three'

export interface PbrTextureSet {
  map: THREE.Texture
  normalMap: THREE.Texture
  roughnessMap: THREE.Texture
  aoMap?: THREE.Texture
}

function seededRandom(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

function createCanvas(size: number) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable for PBR texture generation.')
  return { canvas, ctx }
}

/**
 * Generates a tangent-space normal map from a grayscale height canvas using a Sobel filter.
 */
function buildNormalFromHeight(heightCanvas: HTMLCanvasElement, strength = 2.2): THREE.CanvasTexture {
  const w = heightCanvas.width
  const h = heightCanvas.height
  const srcCtx = heightCanvas.getContext('2d')!
  const src = srcCtx.getImageData(0, 0, w, h).data

  const { canvas, ctx } = createCanvas(w)
  const out = ctx.createImageData(w, h)
  const dst = out.data

  const sample = (x: number, y: number) => {
    const cx = ((x % w) + w) % w
    const cy = ((y % h) + h) % h
    return src[(cy * w + cx) * 4] / 255
  }

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const tl = sample(x - 1, y - 1)
      const t = sample(x, y - 1)
      const tr = sample(x + 1, y - 1)
      const l = sample(x - 1, y)
      const r = sample(x + 1, y)
      const bl = sample(x - 1, y + 1)
      const b = sample(x, y + 1)
      const br = sample(x + 1, y + 1)

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl)
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr)

      let nx = -dx * strength
      let ny = -dy * strength
      let nz = 1.0
      const invLen = 1 / Math.hypot(nx, ny, nz)
      nx *= invLen
      ny *= invLen
      nz *= invLen

      const idx = (y * w + x) * 4
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255)
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255)
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255)
      dst[idx + 3] = 255
    }
  }

  ctx.putImageData(out, 0, 0)
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.NoColorSpace
  tex.anisotropy = 4
  return tex
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  colorSpace: THREE.ColorSpace,
  repeat: [number, number],
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeat[0], repeat[1])
  tex.colorSpace = colorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

/**
 * Generates ashlar limestone blocks with fine pitting, mineral drift, and recessed mortar joints.
 */
export function createLimestonePbr(repeat: [number, number] = [3, 2]): PbrTextureSet {
  const size = 128
  const rand = seededRandom(4207)
  const color = createCanvas(size)
  const height = createCanvas(size)
  const rough = createCanvas(size)
  const ao = createCanvas(size)

  color.ctx.fillStyle = '#ddd3c3'
  color.ctx.fillRect(0, 0, size, size)
  height.ctx.fillStyle = '#d8d8d8'
  height.ctx.fillRect(0, 0, size, size)
  rough.ctx.fillStyle = '#c4c4c4'
  rough.ctx.fillRect(0, 0, size, size)
  ao.ctx.fillStyle = '#ffffff'
  ao.ctx.fillRect(0, 0, size, size)

  const rows = 4
  const cols = 2
  const rowH = size / rows
  const colW = size / cols

  for (let r = 0; r < rows; r += 1) {
    const offset = (r % 2) * (colW * 0.5)
    for (let c = -1; c <= cols; c += 1) {
      const bx = c * colW + offset
      const by = r * rowH
      const shade = Math.round((rand() - 0.5) * 14)
      color.ctx.fillStyle = `rgb(${222 + shade}, ${212 + shade}, ${196 + shade})`
      color.ctx.fillRect(bx + 2, by + 2, colW - 4, rowH - 4)

      const rVal = 178 + Math.round((rand() - 0.5) * 28)
      rough.ctx.fillStyle = `rgb(${rVal},${rVal},${rVal})`
      rough.ctx.fillRect(bx + 2, by + 2, colW - 4, rowH - 4)

      const hVal = 212 + Math.round((rand() - 0.5) * 16)
      height.ctx.fillStyle = `rgb(${hVal},${hVal},${hVal})`
      height.ctx.fillRect(bx + 2, by + 2, colW - 4, rowH - 4)
    }
  }

  // Sedimentary pores & mineral flecks
  for (let i = 0; i < 950; i += 1) {
    const x = rand() * size
    const y = rand() * size
    const rad = 0.6 + rand() * 2.1
    const dark = rand() > 0.35
    color.ctx.fillStyle = dark ? 'rgba(130, 118, 102, 0.085)' : 'rgba(255, 250, 240, 0.09)'
    color.ctx.fillRect(x, y, rad, rad * 0.7)
    height.ctx.fillStyle = dark ? 'rgba(95, 95, 95, 0.16)' : 'rgba(245, 245, 245, 0.1)'
    height.ctx.fillRect(x, y, rad, rad * 0.7)
  }

  // Recessed mortar / shadow joints
  const drawJoint = (x: number, y: number, w: number, h: number) => {
    color.ctx.fillStyle = '#9f9484'
    color.ctx.fillRect(x, y, w, h)
    height.ctx.fillStyle = '#404040'
    height.ctx.fillRect(x, y, w, h)
    rough.ctx.fillStyle = '#ededed'
    rough.ctx.fillRect(x, y, w, h)
    ao.ctx.fillStyle = '#8b8b8b'
    ao.ctx.fillRect(x - 1, y - 1, w + 2, h + 2)
  }

  for (let r = 0; r < rows; r += 1) {
    const y = r * rowH
    drawJoint(0, y, size, 3)
    const offset = (r % 2) * (colW * 0.5)
    for (let c = 0; c <= cols; c += 1) {
      const x = (c * colW + offset) % size
      drawJoint(x, y, 3, rowH)
    }
  }

  const normalMap = buildNormalFromHeight(height.canvas, 2.4)
  normalMap.repeat.set(repeat[0], repeat[1])
  return {
    map: finalizeTexture(color.canvas, THREE.SRGBColorSpace, repeat),
    normalMap,
    roughnessMap: finalizeTexture(rough.canvas, THREE.NoColorSpace, repeat),
    aoMap: finalizeTexture(ao.canvas, THREE.NoColorSpace, repeat),
  }
}

/**
 * Generates smoked architectural oak with longitudinal grain, cathedrals, and pore detail.
 */
export function createSmokedOakPbr(repeat: [number, number] = [1, 2]): PbrTextureSet {
  const size = 128
  const rand = seededRandom(8813)
  const color = createCanvas(size)
  const height = createCanvas(size)
  const rough = createCanvas(size)

  color.ctx.fillStyle = '#3b2b20'
  color.ctx.fillRect(0, 0, size, size)
  height.ctx.fillStyle = '#b4b4b4'
  height.ctx.fillRect(0, 0, size, size)
  rough.ctx.fillStyle = '#6c6c6c'
  rough.ctx.fillRect(0, 0, size, size)

  // Wood fibers
  for (let i = 0; i < 220; i += 1) {
    const x = rand() * size
    const w = 1 + rand() * 3.5
    const tone = rand()
    color.ctx.fillStyle =
      tone > 0.55
        ? `rgba(76, 56, 40, ${0.14 + rand() * 0.16})`
        : `rgba(28, 19, 13, ${0.16 + rand() * 0.2})`
    color.ctx.fillRect(x, 0, w, size)

    height.ctx.fillStyle =
      tone > 0.55 ? 'rgba(215, 215, 215, 0.15)' : 'rgba(95, 95, 95, 0.22)'
    height.ctx.fillRect(x, 0, w, size)

    rough.ctx.fillStyle =
      tone > 0.55 ? 'rgba(90, 90, 90, 0.25)' : 'rgba(135, 135, 135, 0.25)'
    rough.ctx.fillRect(x, 0, w, size)
  }

  // Fine pores
  for (let i = 0; i < 550; i += 1) {
    const x = rand() * size
    const y = rand() * size
    const len = 8 + rand() * 28
    color.ctx.fillStyle = 'rgba(20, 14, 9, 0.22)'
    color.ctx.fillRect(x, y, 1, len)
    height.ctx.fillStyle = 'rgba(40, 40, 40, 0.45)'
    height.ctx.fillRect(x, y, 1, len)
  }

  const normalMap = buildNormalFromHeight(height.canvas, 1.9)
  normalMap.repeat.set(repeat[0], repeat[1])
  return {
    map: finalizeTexture(color.canvas, THREE.SRGBColorSpace, repeat),
    normalMap,
    roughnessMap: finalizeTexture(rough.canvas, THREE.NoColorSpace, repeat),
  }
}

/**
 * Generates dark architectural board-formed concrete with subtle tie-holes and matte mineral variation.
 */
export function createDarkConcretePbr(repeat: [number, number] = [2, 2]): PbrTextureSet {
  const size = 128
  const rand = seededRandom(1909)
  const color = createCanvas(size)
  const height = createCanvas(size)
  const rough = createCanvas(size)

  color.ctx.fillStyle = '#2d2b2a'
  color.ctx.fillRect(0, 0, size, size)
  height.ctx.fillStyle = '#b8b8b8'
  height.ctx.fillRect(0, 0, size, size)
  rough.ctx.fillStyle = '#dcdcdc'
  rough.ctx.fillRect(0, 0, size, size)

  const panels = 4
  const panelH = size / panels
  for (let p = 0; p < panels; p += 1) {
    const y = p * panelH
    const shade = Math.round((rand() - 0.5) * 10)
    color.ctx.fillStyle = `rgb(${45 + shade}, ${43 + shade}, ${42 + shade})`
    color.ctx.fillRect(0, y + 1, size, panelH - 2)
    color.ctx.fillStyle = '#1f1d1c'
    color.ctx.fillRect(0, y, size, 2)
    height.ctx.fillStyle = '#606060'
    height.ctx.fillRect(0, y, size, 2)

    // Formwork tie recesses
    for (const tx of [size * 0.25, size * 0.75]) {
      const ty = y + panelH * 0.5
      color.ctx.beginPath()
      color.ctx.arc(tx, ty, 4, 0, Math.PI * 2)
      color.ctx.fillStyle = '#1d1b1a'
      color.ctx.fill()
      height.ctx.beginPath()
      height.ctx.arc(tx, ty, 4, 0, Math.PI * 2)
      height.ctx.fillStyle = '#404040'
      height.ctx.fill()
    }
  }

  for (let i = 0; i < 950; i += 1) {
    const x = rand() * size
    const y = rand() * size
    const r = 0.8 + rand() * 2.4
    color.ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.06)'
    color.ctx.fillRect(x, y, r, r)
    height.ctx.fillStyle = rand() > 0.5 ? 'rgba(210,210,210,0.1)' : 'rgba(85,85,85,0.12)'
    height.ctx.fillRect(x, y, r, r)
  }

  const normalMap = buildNormalFromHeight(height.canvas, 1.8)
  normalMap.repeat.set(repeat[0], repeat[1])
  return {
    map: finalizeTexture(color.canvas, THREE.SRGBColorSpace, repeat),
    normalMap,
    roughnessMap: finalizeTexture(rough.canvas, THREE.NoColorSpace, repeat),
  }
}

/**
 * Generates brushed architectural brass with fine directional micro-striations.
 */
export function createBrushedBrassPbr(repeat: [number, number] = [1, 1]): PbrTextureSet {
  const size = 128
  const rand = seededRandom(5501)
  const color = createCanvas(size)
  const height = createCanvas(size)
  const rough = createCanvas(size)

  color.ctx.fillStyle = '#c8a974'
  color.ctx.fillRect(0, 0, size, size)
  height.ctx.fillStyle = '#808080'
  height.ctx.fillRect(0, 0, size, size)
  rough.ctx.fillStyle = '#484848'
  rough.ctx.fillRect(0, 0, size, size)

  for (let i = 0; i < 320; i += 1) {
    const y = rand() * size
    const alpha = 0.05 + rand() * 0.1
    color.ctx.fillStyle = rand() > 0.5 ? `rgba(232, 206, 158, ${alpha})` : `rgba(148, 118, 72, ${alpha})`
    color.ctx.fillRect(0, y, size, 1)
    height.ctx.fillStyle = rand() > 0.5 ? 'rgba(200,200,200,0.16)' : 'rgba(65,65,65,0.16)'
    height.ctx.fillRect(0, y, size, 1)
    rough.ctx.fillStyle = rand() > 0.5 ? 'rgba(54,54,54,0.2)' : 'rgba(92,92,92,0.2)'
    rough.ctx.fillRect(0, y, size, 1)
  }

  const normalMap = buildNormalFromHeight(height.canvas, 0.8)
  normalMap.repeat.set(repeat[0], repeat[1])
  return {
    map: finalizeTexture(color.canvas, THREE.SRGBColorSpace, repeat),
    normalMap,
    roughnessMap: finalizeTexture(rough.canvas, THREE.NoColorSpace, repeat),
  }
}

/**
 * Generates warm banded sedimentary travertine for architectural steles and plinths.
 */
export function createTravertinePbr(repeat: [number, number] = [1, 2]): PbrTextureSet {
  const size = 128
  const rand = seededRandom(3319)
  const color = createCanvas(size)
  const height = createCanvas(size)
  const rough = createCanvas(size)

  color.ctx.fillStyle = '#e5dac6'
  color.ctx.fillRect(0, 0, size, size)
  height.ctx.fillStyle = '#c8c8c8'
  height.ctx.fillRect(0, 0, size, size)
  rough.ctx.fillStyle = '#a0a0a0'
  rough.ctx.fillRect(0, 0, size, size)

  for (let y = 0; y < size; y += 3) {
    const drift = Math.sin(y * 0.04) * 6 + (rand() - 0.5) * 8
    color.ctx.fillStyle = `rgb(${228 + drift}, ${216 + drift}, ${196 + drift})`
    color.ctx.fillRect(0, y, size, 3)
  }

  for (let i = 0; i < 450; i += 1) {
    const x = rand() * size
    const y = rand() * size
    const w = 3 + rand() * 14
    color.ctx.fillStyle = 'rgba(154, 136, 112, 0.14)'
    color.ctx.fillRect(x, y, w, 1.5)
    height.ctx.fillStyle = 'rgba(72, 72, 72, 0.28)'
    height.ctx.fillRect(x, y, w, 1.5)
    rough.ctx.fillStyle = 'rgba(190, 190, 190, 0.3)'
    rough.ctx.fillRect(x, y, w, 1.5)
  }

  const normalMap = buildNormalFromHeight(height.canvas, 1.7)
  normalMap.repeat.set(repeat[0], repeat[1])
  return {
    map: finalizeTexture(color.canvas, THREE.SRGBColorSpace, repeat),
    normalMap,
    roughnessMap: finalizeTexture(rough.canvas, THREE.NoColorSpace, repeat),
  }
}

/**
 * Generates dark honed basalt slabs for the descent fault and 21:00 nocturnal basin.
 */
export function createBasaltPbr(repeat: [number, number] = [3, 3]): PbrTextureSet {
  const size = 128
  const rand = seededRandom(7703)
  const color = createCanvas(size)
  const height = createCanvas(size)
  const rough = createCanvas(size)

  color.ctx.fillStyle = '#202226'
  color.ctx.fillRect(0, 0, size, size)
  height.ctx.fillStyle = '#b4b4b4'
  height.ctx.fillRect(0, 0, size, size)
  rough.ctx.fillStyle = '#929292'
  rough.ctx.fillRect(0, 0, size, size)

  const tiles = 2
  const step = size / tiles
  for (let r = 0; r < tiles; r += 1) {
    for (let c = 0; c < tiles; c += 1) {
      const shade = Math.round((rand() - 0.5) * 8)
      color.ctx.fillStyle = `rgb(${32 + shade}, ${34 + shade}, ${38 + shade})`
      color.ctx.fillRect(c * step + 2, r * step + 2, step - 4, step - 4)
    }
  }

  for (let i = 0; i < 900; i += 1) {
    const x = rand() * size
    const y = rand() * size
    const s = 0.8 + rand() * 2.2
    color.ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.024)' : 'rgba(0,0,0,0.08)'
    color.ctx.fillRect(x, y, s, s)
    height.ctx.fillStyle = rand() > 0.5 ? 'rgba(210,210,210,0.08)' : 'rgba(70,70,70,0.12)'
    height.ctx.fillRect(x, y, s, s)
  }

  for (let i = 0; i < tiles; i += 1) {
    color.ctx.fillStyle = '#121316'
    color.ctx.fillRect(0, i * step, size, 2)
    color.ctx.fillRect(i * step, 0, 2, size)
    height.ctx.fillStyle = '#383838'
    height.ctx.fillRect(0, i * step, size, 2)
    height.ctx.fillRect(i * step, 0, 2, size)
  }

  const normalMap = buildNormalFromHeight(height.canvas, 1.9)
  normalMap.repeat.set(repeat[0], repeat[1])
  return {
    map: finalizeTexture(color.canvas, THREE.SRGBColorSpace, repeat),
    normalMap,
    roughnessMap: finalizeTexture(rough.canvas, THREE.NoColorSpace, repeat),
  }
}

/**
 * Generates warm architectural walnut timber for acoustic slats, frames, and intimate paneling.
 */
export function createWalnutPbr(repeat: [number, number] = [1, 2]): PbrTextureSet {
  const size = 128
  const rand = seededRandom(6121)
  const color = createCanvas(size)
  const height = createCanvas(size)
  const rough = createCanvas(size)

  color.ctx.fillStyle = '#533828'
  color.ctx.fillRect(0, 0, size, size)
  height.ctx.fillStyle = '#b0b0b0'
  height.ctx.fillRect(0, 0, size, size)
  rough.ctx.fillStyle = '#747474'
  rough.ctx.fillRect(0, 0, size, size)

  for (let i = 0; i < 220; i += 1) {
    const x = rand() * size
    const w = 1 + rand() * 3.2
    color.ctx.fillStyle =
      rand() > 0.5
        ? `rgba(102, 70, 48, ${0.14 + rand() * 0.16})`
        : `rgba(42, 26, 17, ${0.18 + rand() * 0.18})`
    color.ctx.fillRect(x, 0, w, size)
    height.ctx.fillStyle = rand() > 0.5 ? 'rgba(205,205,205,0.14)' : 'rgba(85,85,85,0.2)'
    height.ctx.fillRect(x, 0, w, size)
  }

  const normalMap = buildNormalFromHeight(height.canvas, 1.6)
  normalMap.repeat.set(repeat[0], repeat[1])
  return {
    map: finalizeTexture(color.canvas, THREE.SRGBColorSpace, repeat),
    normalMap,
    roughnessMap: finalizeTexture(rough.canvas, THREE.NoColorSpace, repeat),
  }
}

/**
 * Generates fine woven architectural linen for curtains, acoustic panels, and rugs.
 */
export function createLinenPbr(repeat: [number, number] = [4, 4]): PbrTextureSet {
  const size = 128
  const rand = seededRandom(9941)
  const color = createCanvas(size)
  const height = createCanvas(size)
  const rough = createCanvas(size)

  color.ctx.fillStyle = '#dcd3c4'
  color.ctx.fillRect(0, 0, size, size)
  height.ctx.fillStyle = '#9a9a9a'
  height.ctx.fillRect(0, 0, size, size)
  rough.ctx.fillStyle = '#e2e2e2'
  rough.ctx.fillRect(0, 0, size, size)

  for (let i = 0; i < size; i += 4) {
    const a = 0.06 + rand() * 0.08
    color.ctx.fillStyle = `rgba(92, 80, 66, ${a})`
    color.ctx.fillRect(i, 0, 1.5, size)
    color.ctx.fillRect(0, i, size, 1.5)
    height.ctx.fillStyle = 'rgba(220, 220, 220, 0.25)'
    height.ctx.fillRect(i, 0, 1.5, size)
    height.ctx.fillRect(0, i, size, 1.5)
  }

  const normalMap = buildNormalFromHeight(height.canvas, 1.2)
  normalMap.repeat.set(repeat[0], repeat[1])
  return {
    map: finalizeTexture(color.canvas, THREE.SRGBColorSpace, repeat),
    normalMap,
    roughnessMap: finalizeTexture(rough.canvas, THREE.NoColorSpace, repeat),
  }
}

/**
 * Generates a tileable water ripple normal map for calm interior architectural basins.
 */
export function createWaterNormalMap(repeat: [number, number] = [4, 4]): THREE.CanvasTexture {
  const size = 128
  const height = createCanvas(size)
  const img = height.ctx.createImageData(size, size)
  const d = img.data
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = (x / size) * Math.PI * 2
      const v = (y / size) * Math.PI * 2
      const h =
        0.5 +
        0.18 * Math.sin(u * 2 + Math.cos(v * 3)) +
        0.14 * Math.cos(v * 3 - Math.sin(u * 2)) +
        0.08 * Math.sin((u + v) * 5)
      const val = Math.max(0, Math.min(255, Math.round(h * 255)))
      const idx = (y * size + x) * 4
      d[idx] = val
      d[idx + 1] = val
      d[idx + 2] = val
      d[idx + 3] = 255
    }
  }
  height.ctx.putImageData(img, 0, 0)
  const tex = buildNormalFromHeight(height.canvas, 0.75)
  tex.repeat.set(repeat[0], repeat[1])
  return tex
}

/**
 * Generates deeply furrowed organic tree bark PBR maps.
 */
export function createBarkPbr(repeat: [number, number] = [2, 3]): PbrTextureSet {
  const size = 128
  const rand = seededRandom(4199)
  const color = createCanvas(size)
  const height = createCanvas(size)
  const rough = createCanvas(size)

  color.ctx.fillStyle = '#473a2f'
  color.ctx.fillRect(0, 0, size, size)
  height.ctx.fillStyle = '#909090'
  height.ctx.fillRect(0, 0, size, size)
  rough.ctx.fillStyle = '#e0e0e0'
  rough.ctx.fillRect(0, 0, size, size)

  for (let i = 0; i < 240; i += 1) {
    const x = rand() * size
    const y = rand() * size
    const w = 1.5 + rand() * 5
    const h = 24 + rand() * 90
    const dark = rand() > 0.45
    color.ctx.fillStyle = dark ? 'rgba(38, 29, 22, 0.55)' : 'rgba(98, 84, 69, 0.35)'
    color.ctx.fillRect(x, y, w, h)
    height.ctx.fillStyle = dark ? 'rgba(40, 40, 40, 0.65)' : 'rgba(220, 220, 220, 0.45)'
    height.ctx.fillRect(x, y, w, h)
  }

  const normalMap = buildNormalFromHeight(height.canvas, 2.5)
  normalMap.repeat.set(repeat[0], repeat[1])
  return {
    map: finalizeTexture(color.canvas, THREE.SRGBColorSpace, repeat),
    normalMap,
    roughnessMap: finalizeTexture(rough.canvas, THREE.NoColorSpace, repeat),
  }
}

/**
 * Generates rich dark garden loam soil & mossy speckles for raised flower beds.
 */
export function createGardenSoilPbr(repeat: [number, number] = [4, 4]): PbrTextureSet {
  const size = 128
  const rand = seededRandom(5281)
  const color = createCanvas(size)
  const height = createCanvas(size)
  const rough = createCanvas(size)

  color.ctx.fillStyle = '#2d241c'
  color.ctx.fillRect(0, 0, size, size)
  height.ctx.fillStyle = '#909090'
  height.ctx.fillRect(0, 0, size, size)
  rough.ctx.fillStyle = '#ececec'
  rough.ctx.fillRect(0, 0, size, size)

  for (let i = 0; i < 1200; i += 1) {
    const x = rand() * size
    const y = rand() * size
    const r = 1 + rand() * 3.2
    const pick = rand()
    color.ctx.fillStyle =
      pick > 0.85
        ? 'rgba(66, 86, 48, 0.35)'
        : pick > 0.45
          ? 'rgba(58, 46, 35, 0.5)'
          : 'rgba(22, 17, 13, 0.55)'
    color.ctx.fillRect(x, y, r, r)
    height.ctx.fillStyle = pick > 0.5 ? 'rgba(205,205,205,0.28)' : 'rgba(55,55,55,0.32)'
    height.ctx.fillRect(x, y, r, r)
  }

  const normalMap = buildNormalFromHeight(height.canvas, 2.0)
  normalMap.repeat.set(repeat[0], repeat[1])
  return {
    map: finalizeTexture(color.canvas, THREE.SRGBColorSpace, repeat),
    normalMap,
    roughnessMap: finalizeTexture(rough.canvas, THREE.NoColorSpace, repeat),
  }
}

/**
 * Generates an alpha-cutout botanical tree leaf spray sprite texture.
 */
export function createFoliageClusterTexture(): THREE.CanvasTexture {
  const size = 256
  const rand = seededRandom(9012)
  const { canvas, ctx } = createCanvas(size)
  ctx.clearRect(0, 0, size, size)

  // Delicate twigs
  ctx.strokeStyle = '#3f3428'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(128, 242)
  ctx.quadraticCurveTo(124, 150, 128, 52)
  ctx.moveTo(126, 170)
  ctx.quadraticCurveTo(85, 135, 58, 95)
  ctx.moveTo(128, 155)
  ctx.quadraticCurveTo(170, 125, 198, 86)
  ctx.stroke()

  const greens = ['#3b5e34', '#4b713f', '#2f4e2a', '#5d824d', '#436738']
  for (let i = 0; i < 34; i += 1) {
    const angle = rand() * Math.PI * 2
    const dist = 12 + rand() * 88
    const cx = 128 + Math.cos(angle) * dist * 0.92
    const cy = 122 + Math.sin(angle) * dist * 0.86
    const leafLen = 22 + rand() * 20
    const leafW = 9 + rand() * 7
    const rot = angle + (rand() - 0.5) * 0.9

    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(rot)
    ctx.fillStyle = greens[Math.floor(rand() * greens.length)]
    ctx.beginPath()
    ctx.moveTo(0, -leafLen / 2)
    ctx.quadraticCurveTo(leafW, 0, 0, leafLen / 2)
    ctx.quadraticCurveTo(-leafW, 0, 0, -leafLen / 2)
    ctx.fill()

    // Subtle midrib vein
    ctx.strokeStyle = 'rgba(170, 200, 140, 0.28)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, -leafLen * 0.4)
    ctx.lineTo(0, leafLen * 0.42)
    ctx.stroke()
    ctx.restore()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Generates an alpha-cutout flowering garden cluster (ivory, blush-cream, and soft violet blooms).
 */
export function createFlowerClusterTexture(): THREE.CanvasTexture {
  const size = 256
  const rand = seededRandom(6420)
  const { canvas, ctx } = createCanvas(size)
  ctx.clearRect(0, 0, size, size)

  // Stems & base leaves
  for (let i = 0; i < 7; i += 1) {
    const sx = 54 + i * 24 + (rand() - 0.5) * 10
    const topY = 48 + rand() * 55
    ctx.strokeStyle = '#3f6134'
    ctx.lineWidth = 3.2
    ctx.beginPath()
    ctx.moveTo(128 + (i - 3) * 8, 250)
    ctx.quadraticCurveTo((128 + sx) / 2, 165, sx, topY)
    ctx.stroke()

    // Leaves along stem
    for (const ly of [145, 185]) {
      ctx.save()
      ctx.translate((128 + sx) / 2 + (rand() - 0.5) * 16, ly)
      ctx.rotate((rand() - 0.5) * 1.4)
      ctx.fillStyle = rand() > 0.5 ? '#3c6132' : '#4d7340'
      ctx.beginPath()
      ctx.ellipse(0, 0, 16, 7, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    // Layered blossom at stem tip
    const isViolet = i % 2 === 0
    const petalColor = isViolet ? '#b592e8' : '#f4ece0'
    const innerColor = isViolet ? '#d8c2f8' : '#fff8ee'
    const petals = 6
    for (let p = 0; p < petals; p += 1) {
      const a = (p / petals) * Math.PI * 2 + rand() * 0.25
      ctx.save()
      ctx.translate(sx + Math.cos(a) * 10, topY + Math.sin(a) * 10)
      ctx.rotate(a)
      ctx.fillStyle = petalColor
      ctx.beginPath()
      ctx.ellipse(0, 0, 11, 7.5, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = innerColor
      ctx.beginPath()
      ctx.ellipse(-2, 0, 6, 4.5, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
    ctx.fillStyle = '#e7c278'
    ctx.beginPath()
    ctx.arc(sx, topY, 4.5, 0, Math.PI * 2)
    ctx.fill()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Generates arching ornamental grasses & fern fronds for raised garden beds.
 */
export function createGrassTuftTexture(): THREE.CanvasTexture {
  const size = 256
  const rand = seededRandom(3188)
  const { canvas, ctx } = createCanvas(size)
  ctx.clearRect(0, 0, size, size)

  const shades = ['#34572d', '#446b39', '#2b4924', '#557d47']
  for (let i = 0; i < 20; i += 1) {
    const baseX = 92 + rand() * 72
    const tipX = 18 + rand() * 220
    const tipY = 26 + rand() * 110
    ctx.strokeStyle = shades[Math.floor(rand() * shades.length)]
    ctx.lineWidth = 4 + rand() * 3.5
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(baseX, 252)
    ctx.quadraticCurveTo((baseX + tipX) / 2, 130 + rand() * 30, tipX, tipY)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export interface MuseumMaterialLibrary {
  plaster: PbrTextureSet
  terrazzo: PbrTextureSet
  limestone: PbrTextureSet
  oak: PbrTextureSet
  walnut: PbrTextureSet
  concrete: PbrTextureSet
  basalt: PbrTextureSet
  brass: PbrTextureSet
  travertine: PbrTextureSet
  linen: PbrTextureSet
  bark: PbrTextureSet
  soil: PbrTextureSet
  waterNormal: THREE.CanvasTexture
}

export function createMuseumMaterialLibrary(galleryTextures: THREE.Texture[]): MuseumMaterialLibrary {
  return {
    plaster: configurePolyHavenSet(galleryTextures.slice(0, 4), [4, 2.5]),
    terrazzo: configurePolyHavenSet(galleryTextures.slice(4, 8), [7, 6]),
    limestone: createLimestonePbr([3, 2]),
    oak: createSmokedOakPbr([1, 2]),
    walnut: createWalnutPbr([1, 2]),
    concrete: createDarkConcretePbr([2, 2]),
    basalt: createBasaltPbr([3, 3]),
    brass: createBrushedBrassPbr([1, 1]),
    travertine: createTravertinePbr([1, 2]),
    linen: createLinenPbr([4, 4]),
    bark: createBarkPbr([2, 3]),
    soil: createGardenSoilPbr([4, 4]),
    waterNormal: createWaterNormalMap([4, 4]),
  }
}

export function disposeMuseumMaterialLibrary(lib: MuseumMaterialLibrary) {
  disposePbrSet(lib.limestone)
  disposePbrSet(lib.oak)
  disposePbrSet(lib.walnut)
  disposePbrSet(lib.concrete)
  disposePbrSet(lib.basalt)
  disposePbrSet(lib.brass)
  disposePbrSet(lib.travertine)
  disposePbrSet(lib.linen)
  disposePbrSet(lib.bark)
  disposePbrSet(lib.soil)
  lib.waterNormal.dispose()
}

export function disposePbrSet(set: PbrTextureSet) {
  set.map.dispose()
  set.normalMap.dispose()
  set.roughnessMap.dispose()
  set.aoMap?.dispose()
}

export function configurePolyHavenSet(
  textures: THREE.Texture[],
  repeat: [number, number],
): PbrTextureSet {
  const [diff, nor, rough, ao] = textures
  textures.forEach((tex, idx) => {
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(repeat[0], repeat[1])
    tex.anisotropy = 4
    tex.colorSpace = idx === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace
    tex.needsUpdate = true
  })
  return {
    map: diff,
    normalMap: nor,
    roughnessMap: rough,
    aoMap: ao,
  }
}
