import * as THREE from 'three'

export interface PilotZoneInfo {
  code: string
  title: string
  hint: string
  atDoor: boolean
  atEnd: boolean
}

const EYE_HEIGHT = 1.62

interface Waypoint {
  t: number
  pos: [number, number, number]
  look: [number, number, number]
}

const WAYPOINTS: Waypoint[] = [
  { t: 0.0, pos: [-6.2, EYE_HEIGHT, 0.0], look: [0.0, 1.85, 0.0] },
  { t: 0.13, pos: [-1.65, EYE_HEIGHT, 0.08], look: [0.0, 1.78, 0.0] },
  { t: 0.23, pos: [1.85, EYE_HEIGHT, 0.06], look: [14.2, 2.35, 0.0] },
  { t: 0.36, pos: [5.4, EYE_HEIGHT, 0.12], look: [14.2, 2.25, 0.0] },
  { t: 0.47, pos: [7.4, EYE_HEIGHT, -0.45], look: [7.4, 2.3, -6.5] },
  { t: 0.56, pos: [7.4, EYE_HEIGHT, -3.2], look: [7.4, 3.15, -9.2] },
  { t: 0.7, pos: [7.4, 2.4 + EYE_HEIGHT, -8.35], look: [8.8, 4.15, -9.6] },
  { t: 0.78, pos: [8.95, 2.4 + EYE_HEIGHT, -9.4], look: [14.8, 6.2, -9.4] },
  { t: 0.91, pos: [13.55, 4.8 + EYE_HEIGHT, -9.32], look: [17.5, 6.5, -9.1] },
  { t: 1.0, pos: [15.55, 4.8 + EYE_HEIGHT, -9.1], look: [17.5, 6.45, -9.1] },
]

const posCurve = new THREE.CatmullRomCurve3(
  WAYPOINTS.map((w) => new THREE.Vector3(...w.pos)),
  false,
  'centripetal',
  0.35,
)

const lookCurve = new THREE.CatmullRomCurve3(
  WAYPOINTS.map((w) => new THREE.Vector3(...w.look)),
  false,
  'centripetal',
  0.35,
)

/**
 * Maps normalized progress t ∈ [0, 1] along the non-uniform waypoint timestamps
 * onto the Catmull-Rom architectural curves so speed stays natural on turns and stairs.
 */
function remapProgress(t: number): number {
  const clamped = THREE.MathUtils.clamp(t, 0, 1)
  for (let i = 0; i < WAYPOINTS.length - 1; i += 1) {
    const a = WAYPOINTS[i]
    const b = WAYPOINTS[i + 1]
    if (clamped <= b.t) {
      const local = (clamped - a.t) / Math.max(0.0001, b.t - a.t)
      return (i + local) / (WAYPOINTS.length - 1)
    }
  }
  return 1
}

export function sampleArchitecturalPath(
  t: number,
  outPos: THREE.Vector3,
  outLook: THREE.Vector3,
) {
  const u = remapProgress(t)
  posCurve.getPoint(u, outPos)
  lookCurve.getPoint(u, outLook)
}

export function getPilotZoneInfo(t: number, doorOpen: boolean): PilotZoneInfo {
  if (t < 0.16) {
    return {
      code: 'ZONE 0 · EXTÉRIEUR',
      title: 'Le Parvis & Seuil d’Entrée',
      hint: doorOpen
        ? 'Porte ouverte · avancez ou faites défiler pour entrer'
        : 'Touchez la porte ou faites défiler pour entrer dans le musée',
      atDoor: true,
      atEnd: false,
    }
  }
  if (t < 0.5) {
    return {
      code: 'ZONE 1 · REZ-DE-CHAUSSÉE',
      title: 'Le Vestibule des Six Années',
      hint: 'Faites défiler ou utilisez les flèches · tournez à gauche vers l’escalier',
      atDoor: false,
      atEnd: false,
    }
  }
  if (t < 0.74) {
    return {
      code: 'ESCALIER · 1RE VOLÉE',
      title: 'Montée vers le Niveau +1',
      hint: 'Ascension vers le palier intermédiaire',
      atDoor: false,
      atEnd: false,
    }
  }
  if (t < 0.94) {
    return {
      code: 'ESCALIER · 2E VOLÉE',
      title: 'Palier & Balcon du Niveau +1',
      hint: 'Arrivée sur la mezzanine surplombant le vestibule',
      atDoor: false,
      atEnd: false,
    }
  }
  return {
    code: 'NIVEAU +1 · SEUIL COULOIR A',
    title: 'Double Porte vers la Grande Galerie',
    hint: 'Zone pilote terminée · suite du musée en attente de validation',
    atDoor: false,
    atEnd: true,
  }
}
