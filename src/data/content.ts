export type ChapterId =
  | 'six-years'
  | 'little-moments'
  | 'twenty-one'
  | 'qualities'
  | 'my-person'
  | 'for-wina'

export interface Memory {
  id: string
  title: string
  text: string
  chapter: ChapterId
  caption?: string
  media?: string
}

export const memories: Memory[] = [
  {
    id: 'angela-party',
    chapter: 'little-moments',
    title: 'La première rencontre',
    text: 'À la fête d’Angèle, organisée pour célébrer l’obtention du BEPC de Wina.',
  },
  {
    id: 'campus',
    chapter: 'little-moments',
    title: 'Une rencontre sur le campus',
    text: 'Lorsque la sœur de Wina était venue suivre son cours.',
  },
  {
    id: 'last-birthday',
    chapter: 'little-moments',
    title: 'Son anniversaire précédent',
    text: 'Un cadeau, une journée passée ensemble avec sa sœur, puis le retour.',
  },
  {
    id: 'university',
    chapter: 'little-moments',
    title: 'La rentrée universitaire',
    text: 'Wina est arrivée pour sa filière de psychologie appliquée.',
  },
]

export const qualities = [
  ['gentleness', 'Sa douceur et son attention sincère envers les siens'],
  ['smile', 'Son sourire, quand la petite fille en elle refait surface'],
  ['humor', 'Sa manière d’être drôle sans même essayer'],
  ['moods', 'Ses petites humeurs, même les plus têtues'],
  ['cheek', 'Lorsqu’elle me tapote la joue'],
  ['voice', 'Sa façon de parler avec calme et douceur'],
  ['family', 'Son attachement profond à sa famille'],
  ['simple-joys', 'Ses plaisirs simples : l’alloco, ses musiques, ses séries'],
  ['maturity', 'Sa maturité réfléchie, même quand elle porte beaucoup'],
  ['stories', 'Le plaisir de l’écouter raconter tout et rien'],
] as const

export const letterParagraphs = [
  `Six ans.

Quand on repense à la première fois qu’on s’est croisés, il y a quelque chose d’étonnant à voir tout le chemin parcouru depuis. Six ans à apprendre à te connaître, à observer tes silences, tes élans, ta façon bien à toi d’être présente pour ceux qui comptent.`,
  `Ce qui frappe chez toi, ce n’est pas une image lisse. C’est ce mélange rare entre la jeune femme posée, réfléchie, parfois très sérieuse, et la petite fille qui continue d’exister juste en dessous — celle qui rit spontanément, qui s’émerveille des choses simples, qui s’anime devant une assiette d’alloco, une chanson qu’elle aime ou un épisode de La Reina del Flow, de Sirf Tum ou de MacGyver.`,
  `Je repense souvent à cette soirée où nous sommes restés assis jusqu’à 21 heures à discuter de tout et de rien. Ce n’était peut-être rien d’extraordinaire vu de l’extérieur. Mais ces moments où l’on oublie l’heure disent exactement qui tu es : quelqu’un avec qui la simplicité devient précieuse.`,
  `Tu aimes profondément ta famille. Tu veux bien faire, tu tiens compte des autres, et tu détestes l’idée de décevoir. C’est une qualité immense — mais je sais aussi combien, à force de porter les attentes de tout le monde, il peut t’arriver de mettre tes propres envies de côté.`,
  `Alors aujourd’hui, pour ton anniversaire, je veux surtout te rappeler ceci : tu as aussi le droit d’exister pour toi-même. Le droit de choisir ce que tu veux vraiment, de changer d’avis, de te tromper parfois, et de garder une place intacte pour tes propres rêves sans avoir à tout porter seule.`,
  `Tu es devenue au fil du temps une personne irremplaçable à mes yeux — mon amie, ma complice, celle avec qui je peux rire, discuter et simplement être vrai. Merci d’être toi, avec tes nuances, tes contradictions, ta douceur et ta lumière.`,
  `Je te souhaite une année à ta mesure : libre, joyeuse, apaisée, fidèle à ce que tu espères au fond de toi. Et s’il fallait recommencer à te découvrir, je prendrais encore plaisir à remarquer chacun de ces petits détails qui font que tu es Wina.`,
]
