# NEOCRAFT

## RIVAGES D’AMBRE — Port-Soleil 4.8

Un nouveau prototype FPS 3D original en Three.js est disponible dans [`port-soleil/`](port-soleil/README.md). Il ne modifie pas le jeu NeoCraft ci-dessous.

```bash
cd port-soleil
npm install
npm run dev
```

### Version Godot 4.x

L’archive **[`port-soleil-godot.zip`](port-soleil-godot.zip)** contient le port GDScript à ouvrir dans Godot 4.8. Décompresse-la, importe `project.godot`, ouvre `scenes/main.tscn` et appuie sur **F5**. Les instructions et les limites du port sont dans [`port-soleil-godot/README.md`](port-soleil-godot/README.md).

### Version Unreal Engine 5.9

L’archive **[`port-soleil-unreal-5.9.zip`](port-soleil-unreal-5.9.zip)** contient le projet source C++ à ouvrir avec Unreal Engine 5.9, puis à compiler. Le GameMode génère la ville au lancement. Unreal n’étant pas disponible dans le sandbox, cette version n’a pas été testée dans l’éditeur ; consulte [`port-soleil-unreal/README.md`](port-soleil-unreal/README.md) et [`port-soleil-unreal/OPEN_ME.txt`](port-soleil-unreal/OPEN_ME.txt).

### Version Unity 2022.3 LTS

L’archive **[`port-soleil-unity.zip`](port-soleil-unity.zip)** contient le projet Unity C# à ouvrir avec Unity Hub. Ouvre le dossier `port-soleil-unity`, attends l’import, puis ouvre `Assets/Scenes/Main.unity` et appuie sur **Play**. Unity n’étant pas disponible dans le sandbox, cette version n’a pas été compilée dans l’éditeur ; consulte [`port-soleil-unity/README.md`](port-soleil-unity/README.md).

## NeoCraft — prototype original

Prototype de jeu de survie en blocs jouable directement dans un navigateur, sans dépendance ni compilation.

## Lancer le jeu

```bash
python3 -m http.server 8080
```

Ouvrez ensuite `http://localhost:8080`. Choisissez une graine et créez ou rejoignez un monde.

## Fonctions

- Terrain déterministe et biomes générés depuis la graine.
- Déplacement en vue 3D, destruction et pose de blocs.
- Inventaire, établi, recettes de planches et d'épée.
- Cycle jour/nuit, faim, points de vie et monstres nocturnes.
- Synchronisation locale entre onglets via `BroadcastChannel` (même graine).
- Sauvegarde de la position, inventaire et modifications du monde dans `localStorage`.
- Interface adaptative pour ordinateur, tablette et téléphone, avec commandes tactiles et prise en charge clavier/souris.

### Jouer sur tous les appareils

Le jeu fonctionne dans un navigateur récent sur ordinateur, tablette et téléphone. Sur écran tactile, utilisez le pavé directionnel en bas à gauche pour vous déplacer, faites glisser le doigt sur le monde pour regarder autour de vous, puis utilisez les boutons à droite pour miner, poser un bloc ou ouvrir l’établi. Le rendu limite automatiquement sa résolution interne sur les écrans très denses pour préserver les performances.

### Paramètres, langues et commandes administrateur

Le bouton **⚙** ouvre les paramètres pendant une partie. L’interface des paramètres est disponible en français, anglais et espagnol ; le choix est conservé dans le navigateur.

L’**espace code** active les commandes administrateur pour l’onglet courant avec le code `2464`. Appuyez sur `Entrée` pour ouvrir la console, puis utilisez notamment :

- `/help` — afficher l’aide des commandes.
- `/day` ou `/night` — régler l’heure.
- `/give <objet> <quantité>` — ajouter jusqu’à 64 objets (`wood`, `stone`, `grass`, `dirt`, `plank`, `sword`, `apple`).
- `/heal`, `/tp <x> <z>` ou `/clear` — soigner, se téléporter ou vider l’inventaire.

L’activation est limitée à la session locale de l’onglet : elle n’est ni sauvegardée ni synchronisée avec les autres joueurs.

### Commandes

`WASD` pour se déplacer, souris pour regarder, clic gauche pour miner/attaquer,
clic droit pour poser, `1` à `7` pour choisir un objet et `E` pour l'établi.
