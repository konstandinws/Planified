# Planified

Calendrier pour planifier sa journée en quelques secondes. Next.js 16 · React 19 · Tailwind 4 · Zustand.

```bash
npm run dev      # http://localhost:3000
npm run build
```

## Fonctionnalités

- **Saisie rapide** en langage naturel : `Sport demain 18h`, `Réviser maths 14h-16h`, `Lecture 30min`, `Réunion lundi 10h`, `Dentiste le 15 à 16h30`. Sans heure, l'événement va au prochain créneau libre.
  Une heure seule inférieure à 5h est lue comme une durée (`Sieste 1h`) ; écris `à 1h` pour 01:00.
- **Activités** (Sport, Étudier, Focus…) : clic pour placer au prochain créneau libre, ou glisser sur la grille. Modifiables et personnalisables.
- **Grille horaire** jour / semaine : clic ou cliquer-glisser pour créer, glisser pour déplacer (y compris d'un jour à l'autre en semaine), poignée en bas pour redimensionner.
- **Programme du jour** : progression, cases à cocher, notes du jour.
- Thème clair / sombre, annulation après ajout ou suppression, données sauvegardées en local (localStorage).

## Raccourcis

| Touche | Action |
| --- | --- |
| `/` ou `N` | Saisie rapide |
| `←` `→` | Jour / semaine précédent·e ou suivant·e |
| `T` | Aujourd'hui |
| `D` / `W` | Vue jour / semaine |
| `Ctrl+Entrée` | Enregistrer dans l'éditeur |

## Structure

```
src/
  lib/          logique pure (types, heures, parseur, mise en page des chevauchements)
  store/        état Zustand (données persistées + état d'interface)
  hooks/        horloge partagée, détection d'hydratation
  components/   interface (planner/*, ui/primitives)
```

`lib/` et `store/` ne dépendent pas du DOM : ils sont réutilisables tels quels dans une app React Native (Expo), en remplaçant `localStorage` par `AsyncStorage` dans `store/planner-store.ts`.
