# Rivages d’Ambre — Port-Soleil pour Unity

Prototype original **Unity 2022.3 LTS / C#**. La scène `Main.unity` contient un objet `PortSoleilGame` dont le script construit la ville et le gameplay au lancement.

## Ouvrir dans Unity

1. Installer Unity **2022.3 LTS** avec le module Linux/Mac/Windows de ton choix et le module de compilation C#.
2. Dans Unity Hub, choisir **Open** et sélectionner le dossier `port-soleil-unity` (celui qui contient `Assets` et `Packages`).
3. Attendre l’import initial ; Unity générera les dossiers `Library`, `Temp` et les settings manquants.
4. Ouvrir `Assets/Scenes/Main.unity` si la scène ne s’ouvre pas automatiquement.
5. Appuyer sur **Play**.

Aucune dépendance externe n’est nécessaire. Le projet n’a pas été compilé dans Unity dans le sandbox : la structure et le C# ont seulement été vérifiés statiquement.

## Commandes

- `Z Q S D` ou `W A S D` : marcher ou conduire.
- Souris : regarder ; clic gauche : tirer.
- `Espace` : sauter ; `Maj` : courir.
- `E` : entrer/sortir d’un véhicule, en voler un ou interagir.
- `R` : recharger ; `F` : lampe.
- `Échap` : pause ; `F5` : sauvegarder ; `F9` : charger.
- Près d’un lit, appuyer sur `E` pour dormir et sauvegarder.

## Contenu du prototype

- Monde côtier avec routes, hangar, 25 bâtiments avec portes, props, arbres, lampadaires et bateaux.
- Joueur à la première personne, fusil, munitions, tir par raycast et trois drones destructibles.
- Véhicules avec conduite joueur/IA, entrée/sortie et conducteurs qui sortent quand le joueur les vole.
- PNJ qui se déplacent, police qui poursuit et chute des personnages.
- Maisons avec sommeil, point de vue récompensé, cycle jour/nuit simplifié.
- HUD en Immediate Mode avec mission, santé, munitions, argent, viseur et messages.
- Sauvegarde simple dans `PlayerPrefs`.

## Limites

- Version blockout : les graphismes détaillés, normal maps, HDRI, réflexions planaires, lumières volumétriques, flou de mouvement et étalonnage du prototype Three.js ne sont pas reproduits.
- Pas de mini-carte, de météo avancée, de courses, de livraisons, de personnalisation avancée ou de multijoueur.
- La sauvegarde ne restaure pas l’état individuel de chaque drone/PNJ.
- Les collisions des véhicules sont simplifiées et le monde est généré en primitives Unity.

## Vérifications effectuées ici

- Structure Unity, GUID de la scène et du script, scène de build et manifeste JSON vérifiés statiquement.
- Compilation Unity non disponible dans le sandbox.
