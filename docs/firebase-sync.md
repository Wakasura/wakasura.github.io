# Synchronisation des applications Wakasura

Le site réutilise le compte Google et le projet Firestore de l’agenda. Dans chaque profil personnel, ouvrir le nuage et activer la synchronisation. Une activation transfère aussi les bibliothèques de musique locales. La clé TMDB, les jetons Google et les caches de fournisseurs sont exclus. L’agenda et le carnet conservent leurs propres mécanismes de connexion et de sauvegarde.

## Accès Firestore

Les documents sont sous `users/{uid}/wakaSync/{id}`. Si les règles existantes ne couvrent pas ce chemin, ajouter ce bloc à l’intérieur de `match /databases/{database}/documents` dans les règles existantes, en conservant toute restriction supplémentaire de compte. Ne pas remplacer les autres règles.

```
match /users/{uid}/wakaSync/{id} {
  allow get, create, update, delete: if request.auth != null && request.auth.uid == uid;
}
```

Vérifier dans le simulateur que les accès anonymes et ceux d’un autre compte sont refusés, y compris par les éventuelles règles génériques. La synchronisation ne requiert pas de droit de lister la collection.

## Fonctionnement

La synchronisation compare les versions par groupe. Les changements sont envoyés après une courte pause. Le chargement d’une application, son retour au premier plan et le bouton de synchronisation relisent les données. Un conflit demande un choix de version. Exporter une copie avant de remplacer des données importantes. La déconnexion ne supprime pas les copies locales. Utiliser un profil de navigateur distinct par personne.

Chaque groupe est limité à 7 800 000 octets après compression. Un dépassement laisse le groupe sur l’appareil avec un message. Les partitions piano et les tablatures guitare forment deux groupes distincts.

Dans Mes séries, ouvrir une fiche suivie et sélectionner Ajouter à l’agenda. Les épisodes datés sont affichés à la journée dans Agenda à partir de la copie Firestore. TV Time récupère les modifications de TMDB à son ouverture et au retour au premier plan avec un cache de 12 h. Utiliser Actualiser les dates de sortie pour forcer la mise à jour. Aucune tâche serveur ne récupère de dates quand TV Time est fermé.

Tests locaux avec Node 24 via `node tests/sync.mjs`.
