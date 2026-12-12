# WINA: BEYOND WORDS

Expérience numérique privée pour Wina.

## Développement

```powershell
npm install
npm run dev
```

Le site de développement est accessible à l’adresse indiquée par Vite.

## Build de production

```powershell
npm run build
npm run preview
```

Si le serveur de développement affiche des erreurs d’instances React/Three après une mise à jour de dépendances, arrêtez-le puis relancez son prébundle :

```powershell
npm run dev -- --force
```

La configuration active est `vite.config.ts` et déduplique `react`, `react-dom` et `three`. Les scripts npm la sélectionnent explicitement. Vite donne priorité à un éventuel `vite.config.js` placé à côté ; ne conservez pas de copie JavaScript générée et obsolète, car elle pourrait masquer cette configuration.

## Médias

Le manifeste central est situé dans `src/data/media.ts`.

- Audio autorisé : `public/media/audio/birthday-song-placeholder.mp3`
- Photos : `public/media/photos/wina/`, `public/media/photos/memories/`, `public/media/photos/together/`
- Vidéos : `public/media/videos/memories/`
- Modèles : `public/media/models/`
- Textures : `public/media/textures/`

Les fichiers présents dans le manifeste sont affichés dans la galerie. N’ajoutez pas de photographie fabriquée ou téléchargée sans autorisation.

## Organisation et affichage des médias

Les photos et vidéos fournies apparaissent dans le chapitre « The Little Moments », sous les onglets **Wina**, **À deux**, **Souvenirs** et **Vidéos**. Touchez ou cliquez sur une photo pour l’agrandir ; les vidéos s’ouvrent avec leurs contrôles de lecture.

- `public/media/photos/wina/` : portraits et photos seules de Wina.
- `public/media/photos/together/` : photos du couple.
- `public/media/photos/memories/` : photos de groupe.
- `public/media/videos/memories/` : vidéos personnelles et affiches d’aperçu dans `posters/`.

Les huit fichiers HEIC fournis ont été convertis en JPEG sous les noms `wina-portrait-01.jpg` à `wina-portrait-08.jpg`. Ils sont déclarés dans `src/data/media.ts`, qui est le manifeste utilisé par la galerie. Le portrait `wina-portrait-01.jpg` sert également à l’interaction de révélation.

## Plan du musée privé

Le parcours est un axe architectural continu : la caméra commence devant un vestibule, franchit des seuils, puis entre dans les salles sans remplacer une scène par une autre. Le scroll fait avancer la caméra le long de cet axe ; les portes à deux vantaux s’ouvrent à l’approche et peuvent aussi être touchées ou cliquées pour rejoindre le chapitre suivant.

| Chapitre | Espace | Fonction et élément architectural |
| --- | --- | --- |
| I · Six Years, One Story | Vestibule des six années | Entrée monumentale et installation de six lames en laiton |
| II · The Little Moments | Grande galerie des souvenirs | Salle plus large, tirages photographiques réels sur les murs et cartels en relief 3D |
| III · 21:00 | Reposoir à 21:00 | Voûte rythmée, banc sous un faisceau chaud et horloge arrêtée à neuf heures au-dessus du seuil; toucher l’horloge fait circuler une onde lumineuse |
| IV · The Way I Love You | Cabinet des qualités | Salle chaude de dix lames verticales interactives, synchronisées avec les qualités du chapitre |
| V · My Person | Chambre de nos liens | Alcôve plus intime, matériaux bordeaux et laiton |
| VI · For You, Wina | Salon de la lettre | Salle finale plus haute, enveloppe lumineuse, portrait à dissolution particulaire et lettre monumentale |

`src/data/museum.ts` décrit les proportions, les palettes et les inscriptions des salles. `src/components/world/Architecture.tsx` construit leurs sols, plafonds, murs, éclairages, œuvres et portes ; les cadres de seuils successifs donnent de la profondeur aux passages. `src/components/world/MuseumTypography.tsx` crée les lettrages géométriques et la texture de la lettre. `src/components/World.tsx` relie cette architecture au rail de caméra Three.js ; `src/App.tsx` convertit la progression réelle du document en position continue sur ce rail.

La galerie 3D utilise des fichiers déjà présents dans `public/media/photos/`. Les quatre souvenirs connus sont présentés sur des cartels distincts le long des murs de la galerie, sans attribuer arbitrairement une photographie à l’un d’eux. Les murs portent aussi les récits de salle ; titres, qualités, légendes photographiques et seuils sont intégrés aux œuvres et à l’architecture. En mode WebGL, le texte HTML superposé est visuellement masqué pour laisser la scène lisible, tout en restant disponible aux technologies d’assistance. L’archive photo/vidéo reste accessible depuis un bouton compact, les commandes des qualités se révèlent au clavier et l’accès à la lettre reste disponible.

## Salle pilote architecturale PBR

La galerie des souvenirs est le premier espace à utiliser des cartes PBR locales : plâtre pour les murs et terrazzo pour le sol, avec albédo, normal, roughness et ambient occlusion. Les cartes ont été réduites en 1K pour limiter le poids téléchargé. La salle ajoute une baie haute vitrée à meneaux, des moulures, des cadres avec vitrage et éclairage dédié, ainsi qu’un fauteuil glTF posé dans la scène.

- Textures Poly Haven : [White Plaster 02](https://polyhaven.com/a/white_plaster_02) et [Terrazzo Tiles](https://polyhaven.com/a/terrazzo_tiles).
- Fauteuil glTF : [Modern Arm Chair 01](https://polyhaven.com/a/modern_arm_chair_01).
- Les modèles et textures Poly Haven sont distribués sous [CC0](https://polyhaven.com/license). Les cartes 1K du projet sont des versions locales redimensionnées des cartes 2K téléchargées.
- `src/components/world/PhotorealisticGallery.tsx` prépare les matériaux, la baie et le mobilier ; `src/components/World.tsx` charge les textures et le glTF ; `src/components/world/Architecture.tsx` les intègre à la galerie. Le chargement du modèle utilise le [`GLTFLoader` de Three.js](https://threejs.org/docs/pages/GLTFLoader.html).

Ce pilote établit le pipeline et les matériaux, mais n’est pas encore une reconstruction photogrammétrique ni une scène Blender photoréaliste. La vue extérieure de la fenêtre est une composition générée localement. Aucune photo personnelle n’a été envoyée à un service externe.

### Choix du pipeline 3D

| Méthode | Usage recommandé ici | Limites et coût |
| --- | --- | --- |
| Blender → GLB | Construire les pièces, portes, moulures et accessoires avec une géométrie maîtrisée, puis exporter des modules glTF/GLB. Blender est gratuit ; Blender n’étant pas installé sur ce poste, le pilote actuel est assemblé dans Three.js. |
| Photogrammétrie (Meshroom/AliceVision) | Capturer une pièce ou un objet réel à partir de nombreuses photos nettes et chevauchantes ; le pipeline produit un maillage texturé. Meshroom/AliceVision est libre et gratuit, mais demande une capture dédiée, du temps de calcul et du nettoyage du maillage. Une seule photo ne révèle pas les surfaces cachées. |
| Gaussian Splatting (Nerfstudio) | Donner une apparence très fidèle à un lieu capturé, utilisé comme décor observé depuis un chemin contrôlé. Nerfstudio exporte des splats `.ply` ; sa documentation indique environ 6 Go de mémoire pour `splatfacto`, 12 Go pour `splatfacto-big`. Ce n’est pas une géométrie architecturale éditable : portes, collisions et interactions restent à modéliser séparément. |
| Image-to-3D | Générer des accessoires à partir d’images de référence, puis les inspecter et les corriger dans Blender avant intégration. Meshy propose un niveau gratuit avec licence CC BY 4.0 et un plan Pro affiché à 20 $/mois ; les licences et tarifs peuvent évoluer. La génération n’est pas assez fiable pour remplacer des mesures ou reconstruire une pièce complète. Ne pas y téléverser de photo personnelle de Wina. |
| glTF/GLB dans Three.js | Format d’échange et de livraison du navigateur : charger les assets avec `GLTFLoader`, puis contrôler matériaux, échelle, éclairage, ombres et interactions côté scène. Le format n’ajoute pas de frais de licence ; le poids et la complexité des assets conditionnent les performances. |

Pipeline retenu : modéliser l’architecture interactive dans Blender ou Three.js, utiliser la photogrammétrie uniquement avec une vraie série de prises de vue, réserver les splats aux arrière-plans capturés, puis optimiser et livrer les assets en GLB/glTF. Les photos privées restent locales ; toute reconstruction à partir de celles-ci doit se faire avec un outil local et un jeu de vues approprié.

## Musique

Le lecteur reste désactivé jusqu’à ce qu’une piste locale autorisée soit ajoutée. Dans `src/data/media.ts`, définissez `ready: true` uniquement après avoir placé le fichier au chemin indiqué.

## Portrait et lettre interactifs

Le dernier chapitre utilise `public/media/photos/wina/wina-portrait-01.jpg`. Dans `src/components/world/LetterExhibit.tsx`, l’approche du fond de salle éclaire l’enveloppe, ouvre son rabat et révèle le portrait. Un shader GLSL dissout ensuite l’image selon un masque procédural ; un nuage de particules reprend ses couleurs tandis que la lettre apparaît sur le panneau mural.

Le survol ou le clic déclenche la dissolution sur ordinateur ; un toucher suffit sur mobile. À la fin, le cadrage se rapproche du panneau et ouvre `src/components/LetterReadingPanel.tsx`, qui affiche le texte intégral sous forme de HTML lisible. Le bouton « Lire la lettre complète » permet aussi d’y accéder sans WebGL ou avec la réduction des animations activée ; dans ces cas, l’ancien révélateur HTML `src/components/RevealPortrait.tsx` reste le recours interactif.

## QR code

Le bouton fixe « QR privé » génère localement un QR correspondant à l’URL saisie. Il peut être téléchargé au format SVG. Ce QR ne constitue pas une authentification : ajoutez une protection d’accès sur l’hébergement privé.

## Confidentialité

Le projet ajoute `noindex, nofollow` et refuse l’indexation dans `robots.txt`. Ces mécanismes ne constituent pas une authentification.

N’activez un déploiement public qu’après accord explicite. Pour une diffusion privée, utilisez idéalement un hébergement avec protection par mot de passe ou une plateforme réservée aux invités.
#   W i n a _ b i r t h d a y  
 #   W i n a _ b i r t h d a y  
 