# PROJECT_CONTEXT.md — Mémoire vivante du projet « Délégation V2 »

> Ce fichier est le journal de bord et la mémoire technique du projet. Il est mis à jour à chaque phase pour documenter l'état d'avancement, les décisions d'architecture, les pièges évités et les scénarios de test.

---

## 1. Vue d'ensemble du projet
- **Nom :** Délégation V2 (Gamme AURA — Africa Pure Lab, Algérie)
- **Utilisateur unique :** Amine (Délégué médico-commercial)
- **Objectif :** PWA mobile offline-first ultra-rapide (< 10s par saisie) pour la saisie des visites médecins et pharmacies et l'exportation du rapport journalier Excel officiel (3 feuilles : `RAPPORT MED`, `RAPPORT COM`, `PF`).
- **Stack :** Vite + JavaScript Vanilla (ES modules, sans framework) + IndexedDB (`idb`) + Supabase (PostgreSQL distant, RLS anon) + ExcelJS (chargé à la demande) + Workbox PWA.

---

## 2. Décisions clés & Règles d'or
1. **Mono-utilisateur sans Auth :** Pas de login, pas de mot de passe, pas de profils, pas de Supabase Auth. Clé publique `anon` côté navigateur.
2. **Offline-first avec Outbox :** L'UI lit et écrit exclusivement dans IndexedDB. Les modifications s'enregistrent dans une table `outbox` locale et sont poussées vers Supabase dès que le réseau est disponible.
3. **Noms de fichiers stricts :** Tous les dossiers et fichiers en `minuscules-avec-tirets`. Vérification par script `check-filenames.mjs` au build.
4. **Dates fiables :** Pas de `toISOString()` pour les dates de calendrier — utilisation stricte de `dates.js` avec fuseau horaire `Africa/Algiers`.
5. **Excel officiel figé :** Feuilles `RAPPORT MED`, `RAPPORT COM`, `PF` respectant la structure historique. Données de visite « photo figée » au moment de l'enregistrement.
6. **Suppression douce :** Aucun `DELETE` physique en base, champ `deleted_at`, toast avec bouton Annuler (6 secondes).
7. **Zéro secrets dans Git :** Seules les clés anonymes dans `.env`. `SUPABASE_SERVICE_ROLE_KEY` uniquement dans `.env.local` pour le script d'import.

---

## 3. État d'avancement des phases

| Phase | Description | Statut | Notes / Livrables |
|---|---|---|---|
| **Phase 0** | Lecture & validation du brief, questions bloquantes | ✅ Terminé | Brief validé. Décision client : départ avec 0 médecin/0 pharmacie pour constitution propre du portefeuille. |
| **Phase 1** | Squelette Vite, PWA, build, vercel.json, check-filenames | ✅ Terminé | Architecture créée, icônes générées, PWA configurée, Vitest OK, build OK, Git initialisé. |
| **Phase 2** | Design tokens, composants UI de base, navigation & coquille | ✅ Terminé | Tokens CSS, Base, Composants (boutons, toggle D/ND, chips, toast, modal, bottom-nav), App-shell Aura, page cachée /#/ui. |
| **Phase 3** | Supabase SQL, script d'import des médecins, exécution | ✅ Terminé | Schéma SQL exécuté avec succès. 9 produits AURA insérés, tables créées, RLS configuré, connexion testée et validée. |
| **Phase 4** | Carnet local, synchro, recherche | ✅ Terminé | IndexedDB (idb), outbox locale anti-accumulation, pull delta automatique, push par lots, recherche en mémoire < 50ms, 15 tests unitaires au vert. |
| **Phase 5** | Écran Médecins complet (Photo 4) | ✅ Terminé | Refonte Photo 4 terminée : header compact bleu, filtres spécialités (PEDL/PED/MG/MGL/VACC/GY/DT), auto-statut CAB/PUB, potentiels [A][B][C], anti-doublon jour. |
| **Phase 6** | Écran Pharmacies complet | 🟡 En cours d'ajustement | Prochaine étape : harmonisation mobile & design selon retours utilisateur. |
| **Phase 7** | Excel et partage | ✅ Terminé | Moteur Excel (excel-config.js + excel-export.js on-demand), format officiel 3 feuilles (RAPPORT MED, RAPPORT COM, PF), Web Share API WhatsApp, tests de layout. |
| **Phase 8** | Écran Réglages | ✅ Terminé | Mes infos, gestion dynamique des produits AURA (couleurs hex, ordre haut/bas, actif/inactif), grossistes & secteurs, mon portefeuille, sauvegarde JSON datée et import/fusion, panneau sync. |

---

## 4. TÂCHE FINALE PLANIFIÉE (RAPPEL EXPLICITE DEMANDÉ PAR L'UTILISATEUR)
> **À DÉPLOYER À LA TOUTE FIN DU PROJET : Système de Licence Unique & Device Lock**
> 1. Création d'une table `licences` sur Supabase (`cle`, `nom_utilisateur`, `device_id`, `actif`).
> 2. Écran d'accueil à la première ouverture demandant la clé d'activation unique.
> 3. Génération d'une empreinte d'appareil unique (*Device Fingerprint*) sans demande d'autorisation invasive.
> 4. Liaison stricte de la clé à l'appareil de l'utilisateur : empêche formellement tout collègue d'utiliser la clé si elle est partagée.
> 5. Possibilité pour l'administrateur de réinitialiser la liaison en 1 clic si le délégué change ou perd son téléphone, pour qu'il récupère automatiquement toutes ses données depuis Supabase.
