# Planified

Calendrier et gestionnaire de tâches pour planifier sa journée en quelques secondes. Next.js 16 · React 19 · Tailwind 4 · Zustand.

```bash
npm run dev      # http://localhost:3000
npm run build
```

## Fonctionnalités

Quatre sections, accessibles depuis la barre latérale (ou les onglets en bas sur mobile) : **Accueil** (`/`), **Calendrier** (`/calendrier`), **Tâches** (`/taches`) et **Routines** (`/routines`).

### Accueil

Une page épurée pour la journée, en trois blocs :

- *Aujourd'hui* : le programme du jour dans l'ordre (événements et routines à heure fixe). Ce qui est en cours est mis en avant, ce qui est passé s'estompe. `+` planifie quelque chose au prochain créneau libre.
- *Routines* : les routines du jour à cocher, avec leurs sous-tâches au survol.
- *À faire* : les 5 tâches les plus urgentes (en retard, du jour, puis par échéance) et un champ pour en ajouter une.

### Calendrier

- **Saisie rapide** en langage naturel : `Sport demain 18h`, `Réviser maths 14h-16h`, `Lecture 30min`, `Réunion lundi 10h`, `Dentiste le 15 à 16h30`. Sans heure, l'événement va au prochain créneau libre.
  Une heure seule inférieure à 5h est lue comme une durée (`Sieste 1h`) ; écris `à 1h` pour 01:00.
- **Activités** (Sport, Étudier, Focus…) : clic pour placer au prochain créneau libre, ou glisser sur la grille. Modifiables et personnalisables.
- **Grille horaire** jour / semaine : clic ou cliquer-glisser pour créer, glisser pour déplacer (y compris d'un jour à l'autre en semaine), poignée en bas pour redimensionner.
- **Tâches dans le calendrier** : l'onglet *Tâches* de la barre latérale liste les tâches ouvertes et les sous-tâches de chaque projet. Glisse-les sur la grille, ou clique pour les placer au prochain créneau libre du jour affiché (1h par défaut, redimensionnable).
- **Programme du jour** : progression, cases à cocher, notes du jour.

### Tâches

- **À faire** : tâches sans projet. **Aujourd'hui** : tâches à rendre aujourd'hui et en retard, tous projets confondus.
- **Projets** découpés en sous-tâches, avec barre de progression. Vue d'ensemble en cartes.
- Saisie avec date en langage naturel : `Rendre le rapport vendredi`, `Appeler le garage demain`, `Réviser pour le 15`.
- **Planifier** une tâche ouvre l'éditeur d'événement pré-rempli. L'événement reste lié : cocher l'un coche l'autre.

### Routines

- Ce qui revient sans fin : *tous les jours* (LeetCode), *certains jours* (course lun/mer/ven) ou *entre X et Y fois par semaine* (musculation 3–5×).
- Chaque routine a des **étapes** à cocher jour par jour ; tout cocher la marque faite. Série en cours (jours ou semaines) et compteur de la semaine.
- Cartes : titre, étapes visibles en dessous, bande de la semaine (clic sur un jour passé pour le rattraper).
- Dans le calendrier : avec une heure fixe, elle se place toute seule les jours prévus ; sinon elle s'affiche dans la rangée du haut. Le bloc montre le titre et les étapes en dessous ; **au survol** (ou au toucher), une fenêtre affiche la checklist à cocher.
- **Ajouter une séance au calendrier**, de partout : onglet *Routines* de la barre latérale du calendrier (clic = prochain créneau libre, ou glisser), choix rapides en créant un événement, saisie rapide (`LeetCode 20h`, `Musculation demain 18h`), ou bouton *Ajouter au calendrier* sur la carte. Chaque séance est liée à la routine : la cocher compte pour le jour et la semaine.

### Partout

- Thème clair / sombre, annulation après ajout, complétion ou suppression, données sauvegardées en local (localStorage).

## Raccourcis

| Touche | Action |
| --- | --- |
| `1` / `2` / `3` / `4` | Accueil / Calendrier / Tâches / Routines |
| `/` ou `N` | Saisie rapide (ou nouvelle tâche) |
| `←` `→` | Jour / semaine précédent·e ou suivant·e |
| `T` | Aujourd'hui |
| `D` / `W` | Vue jour / semaine |
| `Ctrl+Entrée` | Enregistrer dans l'éditeur |

## Structure

```
src/
  app/(app)/    routes : / (accueil), /calendrier, /taches, /routines, layout commun
  lib/          logique pure (types, heures, parseur, tâches, routines, mise en page des chevauchements)
  store/        état Zustand (données persistées + état d'interface)
  hooks/        horloge partagée, détection d'hydratation
  components/   interface (shell/*, dashboard/*, planner/*, tasks/*, routines/*, ui/primitives)
```

`lib/` et `store/` ne dépendent pas du DOM : ils sont réutilisables tels quels dans une app React Native (Expo), en remplaçant `localStorage` par `AsyncStorage` dans `store/planner-store.ts`.
