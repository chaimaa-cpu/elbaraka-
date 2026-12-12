# Al Baraka — plateforme de gestion commerciale

Plateforme française de démonstration pour le grossiste Al Baraka. Le projet contient l’interface, une API Vercel, une base PostgreSQL Neon, des comptes par rôle et les données de démonstration.

## Démonstration locale

Ouvrez `index.html` directement, ou lancez `node server.js` et visitez `http://127.0.0.1:4173`. En local, les comptes sont simulés par le sélecteur du profil et les données sont conservées dans le navigateur.

## Préparer un déploiement Vercel

1. Créez ou importez le projet Vercel avec ce dossier comme racine. Vercel détecte `vercel.json` et les fonctions dans `api/`.
2. Dans le Marketplace Vercel, connectez une base PostgreSQL Neon au projet. La connexion doit fournir `DATABASE_URL`.
3. Depuis un terminal, exécutez `npm run users:setup`. Le script génère neuf mots de passe aléatoires et leurs empreintes. Ajoutez `APP_USERS_JSON` et `AUTH_SESSION_SECRET` aux variables d’environnement Vercel, puis gardez les mots de passe affichés pour les comptes de démonstration.
4. Déployez le projet. En ligne, la connexion est requise et les modifications sont partagées via PostgreSQL. Les sessions expirent après 12 heures.

Ne publiez jamais les mots de passe ni les variables d’environnement dans Git. Les comptes sont Patron `patron`, Superviseur `superviseur`, Commerciaux `commercial1` à `commercial4`, et Livreurs `livreur1` à `livreur3`.

## Parcours de démonstration par rôle

1. **Patron — Chaimaa Baddar** : consultez Performance, modifiez les objectifs et vérifiez commissions, zones, ABC/Pareto, Promotions et Tendances.
2. **Superviseur — Mohamed Elhabib Annejar** : validez une commande en attente puis affectez-la à un livreur. Gérez aussi les prix du catalogue.
3. **Commercial — Doaa Balali (Centre)** : créez un client et une commande dans la zone, vérifiez le calcul de la remise et consultez Mes résultats.
4. **Livreur — Hiba Ahdy** : choisissez le livreur affecté, confirmez la livraison avec le paiement ou signalez un incident. La facture se crée automatiquement.

Sur Vercel, déconnectez-vous avec le nom du profil pour essayer un autre compte. Sur localhost, utilisez le sélecteur de compte de démonstration.

## Fonctions

- 12 produits, 20 clients et 17 commandes de démonstration
- Calcul HT, remise, TVA 20 %, TTC et marge après remise
- Validation, affectation, livraison, encaissement et facturation immuable côté API
- Risque d’impayé calculé selon l’âge et le solde des factures
- Objectifs mensuels, réalisation et commissions de 2 % du HT encaissé
- Comparaison des zones et classements ABC avec Pareto
- Suggestions de promotions sans vente à perte
- Indices Google Trends de démonstration, ventes, décisions selon la moyenne, graphique comparatif et import CSV `produit;indice_tendance;variation_pct`

Les factures ne disposent d’aucune route API d’édition ou de suppression. Le backend contrôle les droits de chaque rôle et retire les prix d’achat de l’espace livreur. La publication Facebook n’est pas configurée. Les données de Google Trends peuvent être importées par CSV ; aucune récupération directe n’est branchée.
