export interface UniverseReference {
  id: string
  category: string
  title: string
  subtitle: string
  note: string
  imagePath: string
  credit: string
  license: string
  sourceUrl: string
}

export const winaUniverseReferences: UniverseReference[] = [
  {
    id: 'reina-del-flow',
    category: 'Série · Musique & Élan',
    title: 'La Reina del Flow',
    subtitle: 'Carolina Ramírez · Carlos Torres (Caracol TV)',
    note: 'Des mélodies qui restent, une énergie qui traverse les épreuves et cette façon de garder le rythme même quand tout se complique.',
    imagePath: '/media/references/la-reina-del-flow-carolina-ramirez.png',
    credit: 'Maritza Ariza / Telemundo Internacional',
    license: 'CC BY 3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Carolina_Ram%C3%ADrez_y_Mabel_Moreno_2019.png',
  },
  {
    id: 'reina-del-flow-torres',
    category: 'Série · Univers musical',
    title: 'La Reina del Flow · L’autre versant',
    subtitle: 'Carlos Torres',
    note: 'Les chansons qui tournent en boucle et les soirées où l’on suit chaque épisode avec le même enthousiasme.',
    imagePath: '/media/references/la-reina-del-flow-carlos-torres.jpg',
    credit: 'Wikimedia Commons',
    license: 'CC BY 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Carlos_Torres_foto_Revuelta.jpg',
  },
  {
    id: 'sirf-tum-ranveer',
    category: 'Série · 2021',
    title: 'Sirf Tum — Ranveer',
    subtitle: 'Vivian Dsena (Colors TV)',
    note: 'Une histoire faite de nuances, de regards retenus et de moments où ce que l’on ressent dépasse les grands discours.',
    imagePath: '/media/references/sirf-tum-vivian-dsena.jpg',
    credit: 'Bollywood Hungama',
    license: 'CC BY 3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Vivian_Dsena_in_2016.jpg',
  },
  {
    id: 'sirf-tum-suhani',
    category: 'Série · 2021',
    title: 'Sirf Tum — Suhani',
    subtitle: 'Eisha Singh (Colors TV)',
    note: 'La douceur qui ne plie pas, et cette fidélité aux siens même lorsque les choix deviennent difficiles.',
    imagePath: '/media/references/sirf-tum-eisha-singh.jpg',
    credit: 'Bollywood Hungama',
    license: 'CC BY 3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Eisha-Singh-grace-Zee-Cinema-Awards-2023.jpg',
  },
  {
    id: 'macgyver-classic',
    category: 'Série culte · 1985',
    title: 'MacGyver (version originale)',
    subtitle: 'Richard Dean Anderson',
    note: 'L’ingéniosité tranquille : observer, comprendre et trouver une issue là où personne n’en voyait.',
    imagePath: '/media/references/macgyver-richard-dean-anderson.jpg',
    credit: 'Themightyquill',
    license: 'CC BY-SA 3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Richard-dean-anderson-c1985.jpg',
  },
  {
    id: 'macgyver-reboot',
    category: 'Série · 2016',
    title: 'MacGyver (nouvelle génération)',
    subtitle: 'Lucas Till',
    note: 'Deux époques d’un même esprit débrouillard — regarder sans compter les heures et deviner la suite avant la fin.',
    imagePath: '/media/references/macgyver-lucas-till.jpg',
    credit: 'Gage Skidmore',
    license: 'CC BY-SA 2.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Lucas_Till_(19752863192).jpg',
  },
  {
    id: 'alloco-simple-joys',
    category: 'Plaisirs simples',
    title: 'Alloco, musique & rires spontanés',
    subtitle: 'Ces détails qui ramènent aussitôt la petite fille en elle',
    note: 'Derrière la jeune femme sérieuse et réfléchie : un plat d’alloco partagé, une chanson qu’elle aime, et un éclat de rire qui efface la fatigue.',
    imagePath: '/media/references/wina-alloco.jpg',
    credit: 'Zakouski (Wiki Loves Africa)',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Alloco,_atti%C3%A9k%C3%A9,_sauce.jpg',
  },
]
