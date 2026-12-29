# Rivages d’Ambre — Port-Soleil pour Godot

Prototype 3D original construit en GDScript pour Godot 4.x. Le projet est compatible avec Godot 4.8 et a été validé en headless avec Godot 4.4.1.

## Ouvrir le jeu

1. Décompresser `port-soleil-godot.zip`.
2. Ouvrir Godot et importer `project.godot`.
3. Ouvrir `scenes/main.tscn`, puis appuyer sur **F5**.

Aucune ressource externe, aucun plugin et aucune compilation ne sont nécessaires.

## Commandes

- `Z Q S D` ou `W A S D` : se déplacer ou conduire.
- Souris : regarder ; clic gauche : tirer.
- `Maj` : courir ; `Espace` : sauter.
- `E` : entrer/sortir d’un véhicule, en voler un ou interagir.
- `R` : recharger ; `F` : lampe ; `V` : caméra du véhicule.
- `Échap` : pause ; `F5` : sauvegarder ; `F9` : charger.
- Dans une maison, approcher du lit et appuyer sur `E` pour dormir.

## Contenu du port Godot

- Ville côtière de 560 × 560 mètres avec routes, hangar, 24 bâtiments à accès piéton, props et points de vue.
- Joueur en première personne, fusil et gants, munitions, tir par raycast, drones et mission.
- Véhicules avec conduite joueur/IA, phares, gyrophares, entrée/sortie et vol.
- Habitants, police qui sort et retourne à son véhicule, chute des personnages.
- Mer, plage, bateaux animés, maisons avec sommeil et sauvegarde dans `user://port_soleil_save.json`.
- HUD en français, mini-carte, pause et cycle jour/nuit simplifié.

## Vérifications

```bash
godot --headless --path . --editor --quit
godot --headless --path . --quit-after 180
godot --headless --path . --script res://tests/smoke.gd
```

Le test de fumée vérifie le tir, la destruction d’un drone et l’entrée/sortie d’un véhicule.

## Limites de ce port

Il s’agit d’un port GDScript du prototype, pas d’une conversion automatique du code Three.js. Les effets propres à Three.js ne sont pas reproduits à l’identique : cartes normal/AO multi-échelles, HDRI, réflexion planaire, lumières volumétriques, flou de mouvement et étalonnage cinéma restent simplifiés ou absents. La météo avancée, les courses, les livraisons, la personnalisation avancée et le multijoueur ne sont pas inclus.
