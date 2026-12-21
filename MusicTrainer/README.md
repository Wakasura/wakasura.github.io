# Music Trainer — Piano & Guitare

Deux pages autonomes, accessibles directement depuis le tableau de bord Wakasura :

- `/MusicTrainer/piano/` : lecture, accords, exercices, partitions MusicXML, MIDI, micro et pupitre.
- `/MusicTrainer/guitar/` : manche, accords, exercices, tablatures MusicXML/Guitar Pro, micro et accordeur.
- `/MusicTrainer/` : ancien lien, conservé comme choix d'instrument.

## Organisation

- `piano/` : code, interface, détection et styles spécifiques au piano. VexFlow et OSMD ne se chargent que sur cette page.
- `guitar/` : code, interface, détection et styles spécifiques à la guitare. alphaTab se charge à la demande lors d'un import Guitar Pro.
- `shared/` : utilitaires musicaux, FFT/RMS, décompression et normalisation MusicXML, lecture audio, réglages communs, styles de base.
- `tests/micro.cjs guitar` et `tests/micro.cjs piano` : tests synthétiques séparés (node). Le test piano expose encore la limite préexistante sur l’accord MIDI 48, 55, 60, 64 ; l’algorithme de détection n’est pas modifié dans cette réorganisation.
- `tests/smoke.cjs` : test navigateur des deux pages, de la navigation, du stockage et du pupitre (Playwright facultatif : `npm install --no-save playwright`, `npx playwright install chromium`, puis `node MusicTrainer/tests/smoke.cjs`). Firebase et le matériel audio physique ne font pas partie de ce test.

Les fichiers JavaScript sont des scripts classiques ; l'ordre de chargement est défini dans chaque index.html.
Les deux pages gardent les clés de stockage existantes (pt, ptg, ptq, ptqg) et les bases IndexedDB piano-trainer / guitar-trainer. Les préférences son, solfège et correction de la guitare héritent de celles du piano tant qu'elles n'ont pas été enregistrées dans ptg, puis deviennent indépendantes. Le thème du site reste commun et la synchronisation Firebase garde les mêmes groupes et formats.

Pour lancer localement depuis la racine du dépôt : `python -m http.server 8000`, puis ouvrir http://localhost:8000/.
Chrome/Edge recommandé pour le MIDI ; connexion Internet nécessaire pour les bibliothèques et les sons externes. Micro : HTTPS ou localhost et autorisation du navigateur.
