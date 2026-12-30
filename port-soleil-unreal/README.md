# Rivages d’Ambre — Port-Soleil pour Unreal Engine

Projet source **Unreal Engine 5 / C++** original. Le GameMode génère la ville procéduralement au lancement ; aucun asset `.uasset` ou `.umap` personnalisé n’est requis.

## Ouvrir et compiler

1. Installer Unreal Engine 5.3 ou une version supérieure avec le composant C++.
2. Ouvrir `PortSoleil.uproject`.
3. Laisser Unreal compiler le module `PortSoleil`, ou compiler la cible `PortSoleilEditor` dans l’IDE.
4. Appuyer sur **Play**. `DefaultEngine.ini` utilise la map Engine `Entry` et le GameMode `PortSoleilGameMode`, qui construit le monde et prend possession du joueur.

Le sandbox ne contient pas Unreal Engine : les sources n’ont pas pu être compilées dans Unreal ici. Cette archive n’est donc pas une version binaire testée.

## Commandes

- `Z Q S D` ou `W A S D` : marcher ou conduire.
- Souris : regarder ; clic gauche : tirer.
- `Espace` : sauter.
- `E` : entrer ou sortir d’un véhicule, ou en voler un occupé.
- `R` : recharger ; `F` : lampe du fusil.

## Contenu du prototype

- Monde côtier en cubes avec routes, hangar, bâtiments avec portes, props et bateaux.
- Personnage à la première personne, fusil, munitions, tir par raycast et drones destructibles.
- Véhicules avec conduite joueur/IA, entrée/sortie et conducteurs qui sortent quand le joueur les vole.
- PNJ qui se déplacent, police qui poursuit et chute des personnages.
- HUD en français avec mission, santé, munitions, argent et viseur.

## Limites

- Version blockout C++ : les graphismes détaillés, normal maps, HDRI, réflexions planaires, lumières volumétriques, flou de mouvement et étalonnage du prototype Three.js ne sont pas reproduits.
- Pas de sauvegarde, de sommeil, de mini-carte, de météo avancée, de courses, de livraisons, de personnalisation avancée ou de multijoueur dans ce port.
- L’asset Unreal de base `Cube` est utilisé pour le blockout ; aucune ressource externe n’est nécessaire.

## Vérifications effectuées ici

- Structure `.uproject`, modules C++, configuration et mappings vérifiés statiquement.
- Compilation Unreal non disponible dans le sandbox.
