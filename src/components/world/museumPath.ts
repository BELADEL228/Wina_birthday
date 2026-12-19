import * as THREE from 'three'

export type DoorKey =
  | 'entrance'
  | 'upperGlass'
  | 'galleryExit'
  | 'bronzeReposoir'
  | 'intimacyWalnut'
  | 'rotundaMonumental'

export interface MuseumZoneInfo {
  code: string
  title: string
  hint: string
  pendingDoor: DoorKey | null
  doorLabel?: string
  inGallery?: boolean
  inVideoAnnex?: boolean
  inExtendedSphere?: boolean
  atFinale?: boolean
}

const EYE_HEIGHT = 1.62

interface Waypoint {
  t: number
  pos: [number, number, number]
  look: [number, number, number]
}

const WAYPOINTS: Waypoint[] = [
  // Chapter I: Parvis -> Entrance Door -> Vestibule -> Grand Staircase -> Niveau +1
  { t: 0.0, pos: [-6.2, EYE_HEIGHT, 0.0], look: [0.0, 1.85, 0.0] },
  { t: 0.13, pos: [-1.65, EYE_HEIGHT, 0.08], look: [0.0, 1.78, 0.0] },
  { t: 0.23, pos: [1.85, EYE_HEIGHT, 0.06], look: [14.2, 2.35, 0.0] },
  { t: 0.36, pos: [5.4, EYE_HEIGHT, 0.12], look: [14.2, 2.25, 0.0] },
  { t: 0.47, pos: [7.4, EYE_HEIGHT, -0.45], look: [7.4, 2.3, -6.5] },
  { t: 0.56, pos: [7.4, EYE_HEIGHT, -3.2], look: [7.4, 3.15, -9.2] },
  { t: 0.7, pos: [7.4, 2.4 + EYE_HEIGHT, -8.35], look: [8.8, 4.15, -9.6] },
  { t: 0.78, pos: [8.95, 2.4 + EYE_HEIGHT, -9.4], look: [14.8, 6.2, -9.4] },
  { t: 0.91, pos: [13.55, 4.8 + EYE_HEIGHT, -9.32], look: [17.5, 6.5, -9.1] },
  { t: 0.99, pos: [15.85, 4.8 + EYE_HEIGHT, -9.1], look: [17.5, 6.45, -9.1] },

  // Chapter II: Couloir A -> Grande Galerie -> Annexe -> Bridge -> Spherical Gallery 360 -> Exit Door
  { t: 1.1, pos: [19.4, 4.8 + EYE_HEIGHT, -9.1], look: [28.0, 6.55, -9.1] },
  { t: 1.22, pos: [26.5, 4.8 + EYE_HEIGHT, -9.1], look: [26.5, 6.5, -3.0] },
  { t: 1.34, pos: [26.5, 4.8 + EYE_HEIGHT, -4.4], look: [21.5, 6.7, 0.5] },
  { t: 1.46, pos: [24.6, 4.8 + EYE_HEIGHT, 0.6], look: [19.4, 6.75, 1.0] },
  { t: 1.54, pos: [31.5, 4.8 + EYE_HEIGHT, 1.0], look: [41.5, 6.75, 1.0] },
  { t: 1.58, pos: [37.5, 4.8 + EYE_HEIGHT, 1.0], look: [42.0, 6.6, 3.0] },
  { t: 1.62, pos: [42.0, 4.8 + EYE_HEIGHT, 1.4], look: [42.0, 6.5, 18.0] },
  { t: 1.68, pos: [42.0, 4.8 + EYE_HEIGHT, 12.5], look: [42.0, 6.5, 26.5] },
  { t: 1.74, pos: [42.0, 4.8 + EYE_HEIGHT, 26.5], look: [42.0, 6.5, 35.5] },
  { t: 1.79, pos: [42.0, 4.8 + EYE_HEIGHT, 26.5], look: [50.8, 6.5, 26.5] },
  { t: 1.84, pos: [42.0, 4.8 + EYE_HEIGHT, 26.5], look: [33.2, 6.5, 26.5] },
  { t: 1.89, pos: [42.0, 4.8 + EYE_HEIGHT, 12.5], look: [42.0, 6.4, 1.4] },
  { t: 1.93, pos: [42.0, 4.8 + EYE_HEIGHT, 1.4], look: [37.5, 6.4, 1.0] },
  { t: 1.95, pos: [37.5, 4.8 + EYE_HEIGHT, 1.0], look: [30.0, 6.4, 4.5] },
  { t: 1.97, pos: [30.0, 4.8 + EYE_HEIGHT, 5.2], look: [27.0, 6.4, 9.0] },
  { t: 1.99, pos: [27.0, 4.8 + EYE_HEIGHT, 7.5], look: [27.0, 6.3, 9.5] },

  // Chapter III: Couloir B -> 9m Descent -> Turn -> Bronze Door -> Reposoir 21:00 -> Ascent
  { t: 2.08, pos: [27.0, 4.8 + EYE_HEIGHT, 10.6], look: [27.0, 3.8, 17.5] },
  { t: 2.15, pos: [27.0, 2.55 + EYE_HEIGHT, 14.9], look: [27.0, 1.2, 20.0] },
  { t: 2.22, pos: [27.0, 0.3 + EYE_HEIGHT, 19.2], look: [27.0, -1.2, 26.5] },
  { t: 2.29, pos: [27.0, -1.95 + EYE_HEIGHT, 23.6], look: [27.0, -2.5, 28.5] },
  { t: 2.36, pos: [27.0, -4.2 + EYE_HEIGHT, 28.4], look: [21.0, -2.5, 28.4] },
  { t: 2.43, pos: [18.1, -4.2 + EYE_HEIGHT, 28.5], look: [16.5, -2.5, 28.5] },
  { t: 2.56, pos: [13.2, -4.0 + EYE_HEIGHT, 26.0], look: [8.4, -2.0, 25.2] },
  { t: 2.68, pos: [9.0, -4.0 + EYE_HEIGHT, 25.8], look: [1.8, -1.2, 26.6] },
  { t: 2.78, pos: [1.8, -4.2 + EYE_HEIGHT, 26.1], look: [-5.5, -1.6, 26.6] },
  { t: 2.8, pos: [-1.5, -4.2 + EYE_HEIGHT, 26.6], look: [-7.5, -1.2, 26.6] },
  { t: 2.85, pos: [-5.4, -1.95 + EYE_HEIGHT, 26.6], look: [-10.2, 0.6, 25.6] },
  { t: 2.9, pos: [-10.2, 0.3 + EYE_HEIGHT, 24.8], look: [-5.5, 2.8, 22.8] },
  { t: 2.95, pos: [-6.55, 2.55 + EYE_HEIGHT, 22.8], look: [-2.6, 5.2, 22.2] },
  { t: 2.99, pos: [-2.65, 4.8 + EYE_HEIGHT, 22.1], look: [-4.5, 6.4, 17.5] },

  // Chapter IV: Cloister of the 10 Qualities
  { t: 3.12, pos: [-3.8, 4.8 + EYE_HEIGHT, 16.5], look: [-9.0, 6.4, 19.8] },
  { t: 3.36, pos: [-8.6, 4.8 + EYE_HEIGHT, 16.2], look: [-10.8, 6.4, 20.3] },
  { t: 3.62, pos: [-14.2, 4.8 + EYE_HEIGHT, 16.2], look: [-18.3, 6.4, 15.2] },
  { t: 3.86, pos: [-13.4, 4.8 + EYE_HEIGHT, 12.2], look: [-13.4, 6.5, 4.0] },
  { t: 3.99, pos: [-13.4, 4.8 + EYE_HEIGHT, 10.1], look: [-13.4, 6.4, 0.0] },

  // Chapter V: Suspended Bridge over Central Atrium -> Walnut Door -> Intimacy Salon -> Rotunda Doors
  { t: 4.24, pos: [-13.4, 5.1 + EYE_HEIGHT, 4.0], look: [-13.4, 6.1, -2.0] },
  { t: 4.44, pos: [-13.4, 5.4 + EYE_HEIGHT, -0.45], look: [-13.4, 7.0, -2.0] },
  { t: 4.64, pos: [-14.8, 5.4 + EYE_HEIGHT, -5.6], look: [-16.2, 7.4, -10.5] },
  { t: 4.84, pos: [-18.8, 5.4 + EYE_HEIGHT, -7.0], look: [-22.5, 7.3, -7.0] },
  { t: 4.98, pos: [-20.8, 5.4 + EYE_HEIGHT, -7.0], look: [-22.5, 7.3, -7.0] },

  // Chapter VI: Zenithal Rotunda & Letter Sanctuary
  { t: 5.2, pos: [-24.8, 5.4 + EYE_HEIGHT, -7.0], look: [-32.5, 8.2, -7.0] },
  { t: 5.58, pos: [-27.8, 5.4 + EYE_HEIGHT, -7.0], look: [-33.5, 8.1, -7.0] },
  { t: 6.0, pos: [-29.4, 5.4 + EYE_HEIGHT, -7.0], look: [-32.5, 7.85, -7.0] },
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

function remapProgress(t: number): number {
  const clamped = THREE.MathUtils.clamp(t, 0, 6)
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

export function sampleMuseumPath(
  t: number,
  outPos: THREE.Vector3,
  outLook: THREE.Vector3,
) {
  const u = remapProgress(t)
  posCurve.getPoint(u, outPos)
  lookCurve.getPoint(u, outLook)
}

export const VIDEO_ANNEX_CAMERA = {
  pos: new THREE.Vector3(41.4, 4.8 + EYE_HEIGHT, 1.1),
  look: new THREE.Vector3(46.25, 4.8 + 2.15, 1.1),
}

export const EXTENDED_SPHERE_CAMERA = {
  pos: new THREE.Vector3(42.0, 4.8 + EYE_HEIGHT, 26.5),
  look: new THREE.Vector3(42.0, 4.8 + EYE_HEIGHT, 34.5),
}

export const DOOR_GATES: Array<{
  key: DoorKey
  triggerT: number
  holdT: number
}> = [
  { key: 'entrance', triggerT: 0.11, holdT: 0.135 },
  { key: 'upperGlass', triggerT: 0.96, holdT: 0.99 },
  { key: 'galleryExit', triggerT: 1.94, holdT: 1.98 },
  { key: 'bronzeReposoir', triggerT: 2.39, holdT: 2.43 },
  { key: 'intimacyWalnut', triggerT: 4.4, holdT: 4.44 },
  { key: 'rotundaMonumental', triggerT: 4.94, holdT: 4.98 },
]

export function getMuseumZoneInfo(
  t: number,
  doorsOpen: Record<DoorKey, boolean>,
  inVideoAnnex: boolean,
  inExtendedSphere = false,
): MuseumZoneInfo {
  if (inExtendedSphere) {
    return {
      code: 'GALERIE ÉTENDUE · SPHÈRE 360°',
      title: 'La Sphère des Souvenirs',
      hint: 'Glissez à 360° autour de vous · Touchez une photo ou vidéo pour l’ouvrir',
      pendingDoor: null,
      inGallery: true,
      inExtendedSphere: true,
    }
  }
  if (inVideoAnnex) {
    return {
      code: 'ANNEXE · CABINET DE PROJECTION',
      title: 'Archive Vidéo & Souvenirs',
      hint: 'Touchez l’écran ou entrez dans la Galerie Sphérique au sud',
      pendingDoor: null,
      inGallery: true,
      inVideoAnnex: true,
    }
  }
  if (t < 0.16) {
    return {
      code: 'ZONE 0 · PARVIS D’ENTRÉE',
      title: 'Seuil du Musée Privé',
      hint: doorsOpen.entrance ? 'Porte ouverte · avancez dans le vestibule' : 'Touchez la porte pivotante ou faites défiler',
      pendingDoor: doorsOpen.entrance ? null : 'entrance',
      doorLabel: 'Ouvrir la porte d’entrée',
    }
  }
  if (t < 0.52) {
    return {
      code: 'CHAPITRE I · REZ-DE-CHAUSSÉE',
      title: 'Le Vestibule des Six Années',
      hint: 'Tournez à gauche vers le grand escalier',
      pendingDoor: null,
    }
  }
  if (t < 0.96) {
    return {
      code: 'ESCALIER SCULPTURAL · NIVEAU 0 → +1',
      title: 'Montée vers la Galerie Haute',
      hint: 'Ascension vers le palier et la mezzanine',
      pendingDoor: null,
    }
  }
  if (t < 1.04) {
    return {
      code: 'PALIER NIVEAU +1 · SEUIL COULOIR A',
      title: 'Double Porte Vitrée',
      hint: doorsOpen.upperGlass ? 'Porte ouverte · avancez dans le Couloir A' : 'Ouvrez la double porte vitrée pour continuer',
      pendingDoor: doorsOpen.upperGlass ? null : 'upperGlass',
      doorLabel: 'Ouvrir la double porte',
    }
  }
  if (t < 1.32) {
    return {
      code: 'COULOIR A · NIVEAU +1',
      title: 'La Galerie Haute',
      hint: 'Tournez à droite au bout du couloir',
      pendingDoor: null,
    }
  }
  if (t < 1.65) {
    return {
      code: 'CHAPITRE II · GRANDE GALERIE',
      title: 'The Little Moments',
      hint: 'Touchez un tirage pour l’agrandir · Accès Annexe & Sphère Étendue',
      pendingDoor: null,
      inGallery: true,
    }
  }
  if (t < 1.91) {
    return {
      code: 'GALERIE ÉTENDUE · SPHÈRE 360°',
      title: 'La Sphère des Souvenirs',
      hint: 'Glissez pour regarder tout autour · Touchez une photo ou vidéo',
      pendingDoor: null,
      inGallery: true,
      inExtendedSphere: true,
    }
  }
  if (t < 1.95) {
    return {
      code: 'CHAPITRE II · RETOUR GALERIE',
      title: 'Vers la Sortie de la Galerie',
      hint: 'Poursuivez vers la porte de la Descente',
      pendingDoor: null,
      inGallery: true,
    }
  }
  if (t < 2.04) {
    return {
      code: 'SEUIL · FAILLE MINÉRALE',
      title: 'Porte vers la Descente',
      hint: doorsOpen.galleryExit ? 'Porte ouverte · amorcez la descente' : 'Ouvrez la porte vers l’escalier de basalte',
      pendingDoor: doorsOpen.galleryExit ? null : 'galleryExit',
      doorLabel: 'Ouvrir la porte',
      inGallery: true,
    }
  }
  if (t < 2.46) {
    return {
      code: 'COULOIR B · DESCENTE (-9 M)',
      title: 'La Faille Minérale',
      hint: doorsOpen.bronzeReposoir ? 'Porte en bronze ouverte' : 'Descendez jusqu’à la porte en bronze patiné',
      pendingDoor: t > 2.38 && !doorsOpen.bronzeReposoir ? 'bronzeReposoir' : null,
      doorLabel: 'Ouvrir la porte en bronze',
    }
  }
  if (t < 2.78) {
    return {
      code: 'CHAPITRE III · NIVEAU -1 (21:00)',
      title: 'Le Reposoir & Bassin d’Eau',
      hint: 'Touchez l’horloge arrêtée à 21:00 ou poursuivez vers l’escalier ouest',
      pendingDoor: null,
    }
  }
  if (t < 3.02) {
    return {
      code: 'ESCALIER OUEST · NIVEAU -1 → +1',
      title: 'Remontée vers le Cloître',
      hint: 'Ascension vers la galerie des qualités',
      pendingDoor: null,
    }
  }
  if (t < 3.94) {
    return {
      code: 'CHAPITRE IV · NIVEAU +1',
      title: 'Le Cloître des Dix Alcôves',
      hint: 'Touchez une alcôve pour révéler chaque attention',
      pendingDoor: null,
    }
  }
  if (t < 4.48) {
    return {
      code: 'PASSERELLE SUSPENDUE · +9,6 M',
      title: 'Traversée du Grand Atrium',
      hint: doorsOpen.intimacyWalnut ? 'Porte ouverte · entrez dans la chambre' : 'Franchissez la passerelle vers la porte en noyer',
      pendingDoor: t > 4.35 && !doorsOpen.intimacyWalnut ? 'intimacyWalnut' : null,
      doorLabel: 'Ouvrir la porte en noyer',
    }
  }
  if (t < 5.04) {
    return {
      code: 'CHAPITRE V · NIVEAU +1.5',
      title: 'La Chambre d’Intimité',
      hint: doorsOpen.rotundaMonumental ? 'Porte monumentale ouverte' : 'Avancez jusqu’aux grandes portes de la Rotonde',
      pendingDoor: t > 4.88 && !doorsOpen.rotundaMonumental ? 'rotundaMonumental' : null,
      doorLabel: 'Ouvrir la Rotonde',
    }
  }
  return {
    code: 'CHAPITRE VI · ROTONDE ZÉNITHALE',
    title: 'Pour toi, Wina',
    hint: 'Touchez le portrait sur le lutrin pour dévoiler la lettre',
    pendingDoor: null,
    atFinale: true,
  }
}
