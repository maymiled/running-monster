# DESIGN.md — Running Monster

Référence de design pour toute personne ou agent qui touche à l'UI (`web/`). Les tokens vivent dans `web/src/styles.css`.

## Le brief en une phrase
Un compagnon d'entraînement perso pour une athlète hybride (course, Hyrox, muscu) qui travaille toute la journée : **« qu'est-ce que je fais aujourd'hui, et est-ce que je l'ai fait ? »**. Utilisé surtout sur iPhone, tôt le matin, à la salle, le soir après 19h.

## Direction : « peinture fluide »
- Inspirée de la palette **Colormix 2026 Anthology** (Sherwin-Williams) : espresso, rouille, cuivre, ocre, argile, sable, denim, crème, et des coulées de peinture marbrée.
- **Élément signature : la semaine en peinture** (`FlowArt`). Une strate par séance « core », dans l'ordre des jours. Faite = la strate prend la couleur pleine de son sport ; à faire = un fantôme pâle. Veines crème entre les strates, bords marbrés (filtre de turbulence), dérive lente vers la gauche. Plus tu t'entraînes, plus le tableau se colore.
- **Typo affiche de course** : Archivo élargie (`wdth 125`), extra-grasse, italique pour les titres (`.display`) ; Archivo étroite tabulaire pour les chiffres (`.bib`) ; Archivo normale pour le texte.
- **Gestes récompensés** : « C'est fait » se remplit de peinture de gauche à droite, des gouttes giclent, la ligne de la séance se teinte, la strate se colore.
- Grain papier très léger sur tout l'écran. Barre d'onglets flottante et givrée.

## Tokens
| Rôle | Sombre (défaut) | Clair |
| --- | --- | --- |
| `--bg` | `#16100D` espresso | `#F3EBE1` papier |
| `--surface` | `#211915` | `#FBF6F0` |
| `--surface-2` | `#2C221D` | `#EADFD2` |
| `--line` | `#3B2F28` | `#DCCDBD` |
| `--text` | `#F5EBDF` crème | `#1D1511` |
| `--muted` | `#A99689` | `#6E5E53` |

Sports : Course denim `#5B8CC0` · Muscu rouille `#D4582C` · Hyrox ocre `#E3A043` · Balance sable `#CDB393` · Pilates argile `#DC8F7B` · Abcore ardoise `#8FA0B2` · Repos `#6E625A` (versions plus foncées en thème clair, voir `styles.css`).

## Règles d'interaction
- Cibles tactiles ≥ 48 px. Actions principales dans la moitié basse. Tab bar en bas.
- Retour au **pointer-down** (`:active` scale 0.97, 100 ms). Pas de délai artificiel.
- Cocher une séance : mise à jour optimiste immédiate ; le segment de l'anneau se remplit.
- Feuilles (détail d'une séance) : glissent du bas, ressort sans rebond.
- `prefers-reduced-motion` : aucune animation de déplacement, seulement des changements d'opacité.
- Accessibilité WCAG AA dans les deux thèmes ; focus visible ; chaque bouton icône a un `aria-label`.

## Ton des textes
Français, direct, court, tutoiement. Les boutons disent ce qu'ils font (« C'est fait », « Sautée »). Un écran vide propose une action. Les erreurs disent quoi faire.
