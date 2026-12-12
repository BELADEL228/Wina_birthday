import type { ChapterId } from './content'

export const ROOM_LENGTH = 22
export const ROOM_FLOOR_Y = -2

export type RoomLayout =
  | 'threshold'
  | 'photographs'
  | 'night'
  | 'qualities'
  | 'intimacy'
  | 'letter'

export interface MuseumRoom {
  chapter: ChapterId
  name: string
  inscription: string
  narrative?: string
  layout: RoomLayout
  width: number
  height: number
  wall: string
  floor: string
  ceiling: string
  accent: string
  light: string
}

export const museumRooms: MuseumRoom[] = [
  {
    chapter: 'six-years',
    name: 'Le vestibule des six années',
    inscription: 'SIX ANS / UNE HISTOIRE',
    narrative:
      'Certaines personnes entrent dans nos vies sans qu’on sache encore quelle place elles prendront. Six ans plus tard, c’est ta façon d’être, discrète et vraie, qui donne tout son sens à ce lieu.',
    layout: 'threshold',
    width: 15,
    height: 10,
    wall: '#ab987f',
    floor: '#615448',
    ceiling: '#7d6e5d',
    accent: '#d3b484',
    light: '#f0d2a4',
  },
  {
    chapter: 'little-moments',
    name: 'La grande galerie des souvenirs',
    inscription: 'NOS PETITS MOMENTS',
    layout: 'photographs',
    width: 16,
    height: 9,
    wall: '#a69a87',
    floor: '#49443d',
    ceiling: '#706659',
    accent: '#dfc9a2',
    light: '#f4dfc0',
  },
  {
    chapter: 'twenty-one',
    name: 'Le reposoir à 21:00',
    inscription: "LE TEMPS S'EST ARRETE A 21:00",
    narrative:
      'Assis ensemble jusqu’à 21 heures, à parler de tout et de rien. Ce n’était peut-être rien d’extraordinaire pour quelqu’un d’autre. Pour moi, c’est devenu un souvenir précieux.',
    layout: 'night',
    width: 12,
    height: 8,
    wall: '#39434f',
    floor: '#1b2028',
    ceiling: '#282f39',
    accent: '#a5bad1',
    light: '#b7c9dc',
  },
  {
    chapter: 'qualities',
    name: 'Le cabinet des qualités',
    inscription: "CE QUE J'AIME EN TOI",
    narrative: 'Toutes ces petites attentions, ce mélange de sérieux et de rires d’enfant qui te rendent unique.',
    layout: 'qualities',
    width: 14,
    height: 9.5,
    wall: '#806f6c',
    floor: '#332a28',
    ceiling: '#51413e',
    accent: '#d1a291',
    light: '#f2d3bb',
  },
  {
    chapter: 'my-person',
    name: 'La chambre de sa lumière',
    inscription: 'MA COMPLICE / MON AMIE',
    narrative:
      'Tu es celle qui réfléchit beaucoup, qui veille sur sa famille et déteste décevoir — tout en gardant cette part spontanée qui aime rire et profiter des choses simples.\n\nN’oublie jamais que tu as aussi le droit de choisir pour toi, et de protéger tes propres rêves.',
    layout: 'intimacy',
    width: 12,
    height: 8,
    wall: '#55484b',
    floor: '#211b1e',
    ceiling: '#342a2d',
    accent: '#c69a77',
    light: '#ead0ad',
  },
  {
    chapter: 'for-wina',
    name: 'Le salon de la lettre',
    inscription: 'A TOI WINA',
    layout: 'letter',
    width: 16,
    height: 11,
    wall: '#9b8d7a',
    floor: '#484037',
    ceiling: '#756553',
    accent: '#edcf99',
    light: '#ffe6bc',
  },
]
