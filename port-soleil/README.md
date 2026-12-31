# Rivages d’Ambre — Port-Soleil 4.8

Prototype FPS 3D original en Three.js, indépendant de NeoCraft. Le projet ne reprend aucun personnage, logo, carte ou actif d’un jeu existant.

## Lancer

```bash
cd port-soleil
npm install
npm run dev
```

Ouvrir l’adresse locale affichée par Vite, puis cliquer sur **Entrer dans Port-Soleil**. Pour un build de production :

```bash
npm run build
npm run preview
```

## Commandes

- `Z Q S D` ou `W A S D` : se déplacer / conduire.
- Souris : regarder ; clic gauche : tirer.
- `Maj` : courir.
- `Espace` : sauter à pied.
- `E` : entrer ou sortir d’un véhicule, voler un véhicule occupé, dormir ou interagir.
- `R` : recharger le fusil.
- `F` : lampe du fusil à pied.
- `V` : caméra intérieure ou extérieure en véhicule.
- `Échap` : pause.

## Fonctionnalités du prototype

- Hangar côtier avec béton, briques, rouille, tissu et métal générés procéduralement, cartes de relief, rugosité et occlusion cuite.
- Ciel d’environnement procédural, lumière de fin de journée, ombres douces, rais de soleil, lierre translucide et reflet planaire ondulant dans le hangar.
- Fusil et deux mains gantées en première personne, munitions, rechargement, étincelles, fumée, débris, douilles, tracers et poussière.
- Trois drones attaquants avec mission, récompenses et chute après destruction.
- Carte de 560 × 560 mètres avec routes, côte, port, centre-ville, résidentiel, touristique, commercial, rural et collines.
- Hangar et 24 bâtiments à accès piéton, props, points de vue et maisons avec lit pour dormir.
- Huit catégories de véhicules, conduite IA, phares, gyrophares, entrée/sortie, vol de véhicule et conducteurs qui en sortent.
- Habitants qui se déplacent et fuient le bruit ; policiers qui sortent, poursuivent et retournent à leur véhicule ; chute des personnages mis hors de combat.
- Mer, plage et bateaux animés.
- Mini-carte, HUD, pause, réglages de qualité et sensibilité, sauvegarde locale et cycle jour/nuit simplifié.

## Vérifications

```bash
npm test
npm run build
```

Les tests couvrent les collisions, les zones, la validation des sauvegardes, l’accélération, l’immobilité des véhicules stationnaires et le vol de véhicules.

## Limites assumées

- Prototype solo local : pas de multijoueur réseau.
- Le flou de mouvement utilise une accumulation temporelle `AfterimagePass`, pas une accumulation physique de plusieurs rendus par image.
- L’occlusion ambiante est cuite dans les textures ; ce n’est pas un SSAO/GTAO temps réel.
- La météo complète, les courses, les livraisons, la personnalisation avancée des véhicules et les vêtements ne sont pas encore implémentés.
- Les collisions piéton/véhicules sont en 2D et l’IA de circulation reste simplifiée.
- Le ciel change d’intensité avec le cycle jour/nuit, sans simulation météorologique complète.
