import { useMemo } from 'react'
import * as THREE from 'three'
import { FontLoader } from 'three/addons/loaders/FontLoader.js'
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js'
import typeface from 'three/examples/fonts/helvetiker_regular.typeface.json'
import { letterParagraphs } from '../../data/content'

const font = new FontLoader().parse(typeface)

interface ReliefTextProps {
  text: string
  position: [number, number, number]
  rotation?: [number, number, number]
  size: number
  depth?: number
  color: string
}

export function ReliefText({
  text,
  position,
  rotation = [0, 0, 0],
  size,
  depth = 0.025,
  color,
}: ReliefTextProps) {
  const geometry = useMemo(() => {
    const printableText = text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[’‘]/g, "'")
      .toUpperCase()
    const textGeometry = new TextGeometry(printableText, {
      font,
      size,
      depth,
      curveSegments: 3,
      bevelEnabled: true,
      bevelThickness: Math.min(depth * 0.2, 0.006),
      bevelSize: Math.min(size * 0.025, 0.006),
      bevelSegments: 1,
    })
    textGeometry.center()
    return textGeometry
  }, [depth, size, text])

  return (
    <mesh geometry={geometry} position={position} rotation={rotation}>
      <meshStandardMaterial color={color} metalness={0.38} roughness={0.42} />
    </mesh>
  )
}

export function createMuseumLetterTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1365
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Impossible de composer la lettre du musée.')

  context.scale(1024 / 1536, 1365 / 2048)

  context.fillStyle = '#e9dfcf'
  context.fillRect(0, 0, 1536, 2048)
  context.strokeStyle = '#b5966d'
  context.lineWidth = 3
  context.strokeRect(54, 54, 1536 - 108, 2048 - 108)
  context.fillStyle = '#71543a'
  context.font = '56px Georgia, serif'
  context.fillText('À toi, Wina.', 112, 150)

  context.fillStyle = '#342a21'
  context.font = '28px Georgia, serif'
  const maxWidth = 1536 - 224
  const lineHeight = 38
  let y = 228

  for (const paragraph of letterParagraphs) {
    for (const block of paragraph.split('\n')) {
      if (!block.trim()) {
        y += lineHeight * 0.55
        continue
      }

      let line = ''
      for (const word of block.split(/\s+/)) {
        const candidate = line ? `${line} ${word}` : word
        if (context.measureText(candidate).width > maxWidth && line) {
          context.fillText(line, 112, y)
          y += lineHeight
          line = word
        } else {
          line = candidate
        }
      }
      if (line) {
        context.fillText(line, 112, y)
        y += lineHeight
      }
    }
    y += lineHeight * 0.6
  }

  context.fillStyle = '#71543a'
  context.font = 'italic 31px Georgia, serif'
  context.fillText('Joyeux anniversaire, Wina. Garde toujours ta lumière.', 112, Math.min(y + 20, canvas.height - 110))

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export function createNarrativeTexture(body: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 768
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Impossible de composer un cartel du musée.')

  context.fillStyle = '#e9dfcf'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.strokeStyle = '#b5966d'
  context.lineWidth = 4
  context.strokeRect(22, 22, canvas.width - 44, canvas.height - 44)
  context.fillStyle = '#342a21'
  context.font = '32px Georgia, serif'
  const maxWidth = canvas.width - 144
  const lineHeight = 42
  let y = 104

  for (const block of body.split('\n')) {
    if (!block.trim()) {
      y += lineHeight * 0.6
      continue
    }

    let line = ''
    for (const word of block.split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word
      if (context.measureText(candidate).width > maxWidth && line) {
        context.fillText(line, 72, y)
        y += lineHeight
        line = word
      } else {
        line = candidate
      }
    }
    if (line) {
      context.fillText(line, 72, y)
      y += lineHeight
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
