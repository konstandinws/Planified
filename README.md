# Planified

Calendrier et gestionnaire de tâches pour planifier sa journée en quelques secondes. Next.js 16 · React 19 · Tailwind 4 · Zustand.

```bash
npm run dev      # http://localhost:3000
npm run build    # site statique dans out/
npm run app      # build + ouvre l'application de bureau (Electron)
npm run dist     # installeur Windows dans dist/
```

## Fonctionnalités

Cinq sections, accessibles depuis la barre latérale (ou les onglets en bas sur mobile) : **Accueil** (`/`), **Calendrier** (`/calendrier`), **Tâches** (`/taches`), **Projets** (`/projets`) et **Routines** (`/routines`).

### Accueil

Une page épurée pour la journée, en trois blocs, puis le temps de travail de la semaine :

- *Aujourd'hui* : le programme du jour dans l'ordre (événements et routines à heure fixe). Ce qui est en cours est mis en avant, ce qui est passé s'estompe. `+` planifie quelque chose au prochain créneau libre.
- *Routines* : les routines du jour à cocher, avec leurs sous-tâches au survol.
- *À faire* : les 5 tâches les plus urgentes (en retard, du jour, puis par échéance) et un champ pour en ajouter une.
- *Temps de travail* : le temps passé sur les tâches, c'est-à-dire les blocs du calendrier liés à une tâche, semaine par semaine (`‹` `›`). Chaque bloc est **accompli** (coché), **manqué** (passé sans être coché) ou **à venir**. Totaux de la semaine et moyenne par jour, une colonne par jour (survol = détail, clic = ouvre le jour dans le calendrier) et le temps par tâche (clic = ouvre la tâche).

### Calendrier

- **Saisie rapide** en langage naturel : `Sport demain 18h`, `Réviser maths 14h-16h`, `Lecture 30min`, `Réunion lundi 10h`, `Dentiste le 15 à 16h30`. Sans heure, l'événement va au prochain créneau libre.
  Une heure seule inférieure à 5h est lue comme une durée (`Sieste 1h`) ; écris `à 1h` pour 01:00.
- **Activités** (Sport, Étudier, Focus…) : clic pour placer au prochain créneau libre, ou glisser sur la grille. Modifiables et personnalisables.
- **Grille horaire** jour / semaine : clic ou cliquer-glisser pour créer, glisser pour déplacer (y compris d'un jour à l'autre en semaine), poignée en bas pour redimensionner.
- **Tâches dans le calendrier** : l'onglet *Tâches* de la barre latérale liste les tâches ouvertes et les sous-tâches de chaque projet. Glisse-les sur la grille, ou clique pour les placer au prochain créneau libre du jour affiché (1h par défaut, redimensionnable). Le bloc affiche le projet (et l'heure si la place le permet), la tâche, puis sa description en bas ; des notes propres à la séance la remplacent. **Au survol**, un aperçu montre la description complète et le dernier commentaire.
- **Programme du jour** : progression, cases à cocher (avec le projet et la description sous chaque tâche), notes du jour.

### Tâches

- **À faire** : tâches sans projet. **Aujourd'hui** : tâches à rendre aujourd'hui et en retard, tous projets confondus.
- Saisie avec date en langage naturel : `Rendre le rapport vendredi`, `Appeler le garage demain`, `Réviser pour le 15`.
- Chaque tâche a une **description** (affichée dans le calendrier) et des **commentaires** optionnels, datés : Entrée pour ajouter, Maj+Entrée pour aller à la ligne.
- **Planifier** une tâche ouvre l'éditeur d'événement pré-rempli. L'événement reste lié : cocher l'un coche l'autre.

### Projets

- Projets découpés en sous-tâches, avec barre de progression. Vue d'ensemble en cartes, et la liste des projets dans la barre latérale.
- Dans un projet, `‹ Projets` (ou Échap, ou le bouton retour du navigateur / du téléphone) ramène à la vue d'ensemble : chaque projet a sa propre adresse (`/projets?id=…`).
- Les sous-tâches fonctionnent comme les autres tâches (échéance, description, commentaires, planification) et apparaissent aussi dans *Tâches › Aujourd'hui*.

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
| `1` … `5` | Accueil / Calendrier / Tâches / Projets / Routines |
| `/` ou `N` | Saisie rapide (ou nouvelle tâche) |
| `←` `→` | Jour / semaine précédent·e ou suivant·e |
| `T` | Aujourd'hui |
| `D` / `W` | Vue jour / semaine |
| `Échap` | Dans un projet : retour à la liste des projets |
| `Ctrl+Entrée` | Enregistrer dans l'éditeur |

## Application Windows

Planified s'installe comme une application de bureau (Electron). `next build` exporte le site statique dans `out/`, et `electron/main.js` l'affiche dans une fenêtre via l'adresse interne `app://planified`. Les données restent dans le localStorage de l'app (dans `%APPDATA%\Planified`) et sont conservées d'une mise à jour à l'autre. Elles sont séparées de celles du navigateur (`localhost:3000`).

### Publier une mise à jour

```bash
npm version patch          # 0.1.0 → 0.1.1 : commit + tag v0.1.1 (minor / major aussi)
git push --follow-tags
```

1. Le tag lance le workflow GitHub *Release* (`.github/workflows/release.yml`). Il construit l'installeur sur Windows et le dépose dans une **release brouillon** (environ 5 min, onglet *Actions*).
2. Sur GitHub › *Releases*, ouvre le brouillon, écris les nouveautés puis clique sur **Publish release**.
3. L'app installée vérifie les mises à jour au démarrage, puis toutes les 4 h. Elle télécharge la nouvelle version en arrière-plan, puis propose **Redémarrer et installer** en affichant les nouveautés. Avec *Plus tard*, la mise à jour s'installe à la fermeture.

Le dépôt doit être **public** : l'app lit les releases sans compte GitHub. L'installeur n'est pas signé, donc au premier lancement Windows SmartScreen affiche un avertissement (*Informations complémentaires › Exécuter quand même*). Les mises à jour, elles, s'installent sans cet avertissement.

Pour changer l'icône, ajoute une image carrée de 512×512 dans `build/icon.png`.

## Structure

```
electron/       processus principal Electron (fenêtre, adresse app://, mises à jour)
src/
  app/(app)/    routes : / (accueil), /calendrier, /taches, /projets, /routines, layout commun
  lib/          logique pure (types, heures, parseur, tâches, routines, mise en page des chevauchements)
  store/        état Zustand (données persistées + état d'interface)
  hooks/        horloge partagée, détection d'hydratation
  components/   interface (shell/*, dashboard/*, planner/*, tasks/*, projects/*, routines/*, ui/*)
```

`lib/` et `store/` ne dépendent pas du DOM : ils sont réutilisables tels quels dans une app React Native (Expo), en remplaçant `localStorage` par `AsyncStorage` dans `store/planner-store.ts`.
