# Support téléphone avec passage câble — P1S

Support de téléphone minimaliste, à imprimer à plat, sans support, avec un
passage pour le câble de charge intégré dans la base.

## Fichiers

- `phone-stand-cable.stl` — le modèle à importer dans Bambu Studio
- `gen_stl.py` — script Python qui génère le STL (géométrie paramétrique)
- `preview-iso.png` — aperçu du rendu

## Caractéristiques

| Paramètre | Valeur |
|---|---|
| Dimensions | 85 × 70 × 80 mm (profondeur × largeur × hauteur) |
| Inclinaison du téléphone | 30° depuis la verticale (écran à 60°) |
| Volume matière | ≈ 45 g de PLA en 0,20 mm, 2 parois, remplissage 15 % (~111 g à 100 % plein) |
| Passages câble | Fente traversante 31 × 20 mm sous le téléphone + canal 3,5 mm de haut sous la base, ouvert vers l'arrière |

Le téléphone (épaisseur jusqu'à ~9 mm avec coque) repose sur la base, bloqué
par la lèvre avant, adossé à la plaque inclinée. Le port de charge se trouve
au-dessus de la fente : le câble descend à travers le support et ressort
en dessous, ou est routé vers l'arrière par le canal inférieur.

## Impression sur P1S (Bambu Studio)

- Importer `phone-stand-cable.stl`, poser à plat (il est déjà orienté).
- Profili : 0,20 mm Standard, buse 0,4.
- Matière : PLA (PLA Basic fait très bien l'affaire).
- Remplissage : 15 % (gyroïde ou grille).
- Supports : **aucun** — toutes les surfaces sont imprimables sans support.
- Jupe/brim : jupe seule suffit (grande surface de contact).
- Temps estimé : ~1 h à 1 h 15.

Si Bambu Studio affiche un avertissement « multiple parts » à l'import :
c'est normal, le fichier contient plusieurs volumes accolés qui forment une
pièce unique ; cliquer sur « Oui » pour les fusionner en un seul objet.

## Régénérer / modifier

```bash
python3 gen_stl.py
```

Tous les paramètres sont en tête de `gen_stl.py` : angle d'inclinaison
(`LEAN_DEG`), dimensions de la base, épaisseur du téléphone (`PHONE_T`),
taille de la fente (`SLOT_X0`, `SLOT_X1`, `SLOT_W`), hauteur du canal (`CHAN_H`).
