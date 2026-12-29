# Design de BodyForce

Règles d'affichage de l'application, relevées dans le code en décembre 2026. À lire avant de créer ou
de modifier un écran. Quand ce fichier et un composant commun se contredisent, le composant fait foi
et ce fichier est à corriger.

## Principes

- L'application sert au comité, souvent debout avec un téléphone. On dessine d'abord pour 390 px de
  large, puis pour l'ordinateur.
- Un même objet a le même composant et le même comportement sur toutes les pages. Avant d'en écrire
  un nouveau, chercher dans `src/components/ui/` et `src/components/`.
- Le style en place est validé. Une correction ou une refonte ne change ni les ombres, ni les
  couleurs, ni les arrondis sans le dire.
- Chaque écran existe en thème clair et en thème sombre.

## Couleurs

Ce sont celles de Tailwind, sans palette personnalisée. Le thème sombre passe par la classe `dark`
sur `<html>` : chaque couleur posée a sa variante `dark:`.

| Usage | Clair | Sombre |
|---|---|---|
| Fond des pages connectées | `.app-ambient` | `.app-ambient` |
| Cadre | `bg-white` | `dark:bg-gray-800` |
| Bordure de cadre | `border-gray-100` | `dark:border-gray-700` |
| Titre, valeur | `text-gray-900` | `dark:text-white` |
| Texte secondaire | `text-gray-500` | `dark:text-gray-400` |
| Navigation mobile, élément actif | `text-red-700` | `dark:text-red-300` |
| Menu latéral, élément actif | `text-blue-600` | `dark:text-blue-400` |
| Bouton principal | `bg-blue-600 hover:bg-blue-700` | identique |
| Bouton de suppression | `bg-red-600 hover:bg-red-700` | identique |

`.app-ambient` pose des taches de couleur douces derrière les pages, pour que le verre ait quelque
chose à laisser voir. Une page garde donc un fond transparent.

### Couleurs de sens

Elles viennent de `src/components/ui/tones.js` (`getTone`). Une notion garde sa couleur partout.

| Ton | Sens |
|---|---|
| `green` | actif, accepté, à jour |
| `red` | expiré, refusé, erreur |
| `indigo` | hommes |
| `pink` | femmes |
| `yellow` | étudiants |
| `gray` | neutre, maintenance |

Les tons `blue`, `orange` et `purple` existent aussi, pour les autres tuiles et étiquettes.

Tailwind ne voit pas les classes construites par morceaux : écrire `bg-green-50` en entier, jamais
`` `bg-${ton}-50` ``.

## Texte

Police sans empattement du système. Aucune police à télécharger.

| Rôle | Classes |
|---|---|
| Titre de page | `text-2xl font-bold` |
| Titre de cadre | `text-lg font-semibold` |
| Grande valeur | `text-2xl font-bold` (`text-xl` dans une tuile horizontale) |
| Texte courant | `text-sm` |
| Libellé, étiquette | `text-xs font-medium` |

Les textes sont en français, courts, sans emoji ni flèche décorative. Un bouton dit ce qu'il fait
(« Synchroniser », « Enregistrer »).

## Formes et ombres

| Élément | Arrondi | Ombre |
|---|---|---|
| Cadre, widget | `rounded-3xl` | `shadow-lg` |
| Tuile dans un cadre, bouton de fenêtre | `rounded-2xl` | aucune sur la tuile |
| Champ, pastille d'icône | `rounded-xl` | aucune |
| Étiquette, recherche, barre d'onglets, avatar | `rounded-full` | selon le composant |

Le principe : plus un élément est contenu dans un autre, plus son arrondi est petit. `rounded-lg`
reste dans l'ancien code et dans le menu latéral ; ne pas l'employer dans un nouvel écran.

L'ombre des cadres est volontairement marquée. Ne pas l'alléger en `shadow-sm`. Une carte de membre
passe à `shadow-xl` au survol.

## Composants communs

| Besoin | Composant |
|---|---|
| Cadre avec ou sans titre | `Card` |
| Tuile icône, libellé, valeur | `MetricTile` |
| Tuile verticale centrée | `StatBox` |
| Étiquette de statut | `Pill` |
| Passage accepté ou refusé | `AccessTag` |
| Chargement, liste vide | `Skeleton`, `EmptyState` |
| Lancer la synchro, voir la dernière | `SyncButton`, `SyncLastRun` |
| Champ et liste déroulante | `InputField`, `SelectField` (`FormFields.jsx`) |
| Fenêtre, confirmation | `GlassSheet`, `ConfirmDialog` |
| Personne | `MemberIdentity` |
| Photo seule | `Avatar` |

- **Personne** : photo, nom et étiquette de type, toujours par `MemberIdentity`. Pour un
  administrateur, la photo et le nom ouvrent la fiche. Ne pas remplacer la photo par des initiales
  pour alléger la page : les photos se chargent à part avec `useMemberPhotos`, jamais dans une liste.
- **Tuile de statistique** : cliquable, elle filtre la liste. État actif par `ring-2` de sa couleur.
- **Notification** : `react-toastify`, jamais `alert()`.
- **Icônes** : `lucide-react` pour les nouveaux écrans. La navigation utilise `react-icons/fa`.

## Verre

Le verre est réservé à ce qui flotte au-dessus de la page : barre du bas, menu « Plus », fenêtres.
Jamais sur une liste, un tableau ou un cadre.

| Composant | Emploi |
|---|---|
| `LiquidPill` | pastille de l'élément actif (barre du bas, Actifs / Total) |
| `GlassPanel` | fond du menu « Plus » |
| `.liquid-glass` | surface de la barre et des fenêtres |

- La loupe vient de la bibliothèque `vaso` et ne marche que sur Chromium. Sur iPhone, on affiche un
  verre flouté et une pastille claire. Ne pas imiter la loupe en CSS.
- Un parent avec `backdrop-filter` rend la loupe aveugle : le verre se place dans un `div` voisin,
  sous le contenu.
- Prévoir le fond plein quand l'appareil demande moins de transparence.

### Barre du bas

- Hauteur 52 px, largeur de l'écran moins 2 rem, 28 rem au plus.
- Au repos, la pastille tient dans la barre, à 4 px des bords qu'elle touche, à gauche comme à droite.
- Pendant un déplacement (appui ou doigt), elle gonfle de 8 px de chaque côté, dépasse de la barre,
  puis reprend sa taille.
- Les écarts entre onglets sont égaux. Seul l'onglet actif montre son nom, déplié une fois la
  pastille arrivée.
- La barre reste au-dessus du voile du menu « Plus » : on peut faire glisser la pastille menu ouvert.

## Mise en page

- Aucun défilement horizontal sur mobile, y compris à l'intérieur d'un cadre. Les onglets passent en
  grille, les filtres à la ligne (`flex-wrap`), les tableaux en cartes.
- Zone tactile de 44 px au moins.
- Barre du bas sur mobile (moins de 768 px), menu latéral sur grand écran (`lg`, 1024 px).
- Garder la marge basse des pages, qui évite que le contenu passe sous la barre, et
  `safe-area-bottom` pour les iPhone à encoche.
- La zone des pages est animée par `transform` : une fenêtre en `position: fixed` s'y cale sur la
  page et sort de l'écran. Toujours la rendre dans `document.body` avec `createPortal`, ce que
  `GlassSheet` fait déjà.

## Mouvement

- Un mouvement montre d'où vient un élément ou ce qui vient de changer. Pas d'animation décorative.
- Les boutons s'enfoncent légèrement sous le doigt (réglé dans `App.css`).
- Respecter `prefers-reduced-motion`, avec `prefersReducedMotion()` de `src/utils/motion.js` en
  JavaScript.

## Accessibilité

- Un bouton sans texte a un `aria-label`.
- Un `div` cliquable passe par `keyboardClickable` (`src/utils/a11y.js`), qui gère Entrée et Espace.
- Une couleur ne porte jamais seule une information : ajouter un mot ou une icône.

## Écarts connus

À reprendre à l'occasion d'une modification de la page, pas en masse.

- Titres de page de tailles et de couleurs différentes selon les pages.
- Cadres blancs en `rounded-xl` ou `rounded-2xl` dans des pages anciennes.
- Couleurs écrites en dur dans les graphiques des statistiques.
- La pastille Actifs / Total dépasse de son support même au repos, contrairement à la barre du bas.

## Avant de livrer un écran

1. Rendu vérifié à 390 px et sur ordinateur, en clair et en sombre.
2. Aucun défilement horizontal (`node check-mobile.mjs`, `node tour-bf.mjs`).
3. États vide, chargement et erreur présents.
4. Composants communs utilisés, sans copie locale.
