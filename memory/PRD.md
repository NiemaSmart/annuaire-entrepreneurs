# Oui Connect - PRD

## Vision
Annuaire professionnel et marketplace mobile pour entreprises formelles et informelles du Burkina Faso, Sénégal, et Niger. Paiements hors-ligne via Orange Money / Moov Money en passant par WhatsApp.

## Branding
- Couleur primaire: **#b11f20** (Rouge Bordeaux)
- Logo officiel: `/app/frontend/assets/images/logo.png` (intégré splash, login, header)
- Design mobile-first, épuré

## Tech Stack
- **Backend**: FastAPI + MongoDB (Motor async)
- **Frontend**: Expo React Native (SDK 54), Expo Router
- **Auth**: JWT Bearer token + httpOnly cookie fallback
- **Map**: OpenStreetMap via WebView + Leaflet (pas de clé API)

## Roles
- **Admin Central**: Gestion globale + activation du badge "Membre Vérifié" (exclusif)
- **Relais Local**: Modère son pays (BF/SN/NE) + stats scopées
- **Vendeur**: Crée entreprises + produits (soumis à modération)
- **Membre**: Explore, filtre, achète via WhatsApp, s'abonne aux alertes

## Core Features (v2)
- [x] Auth JWT (4 rôles)
- [x] Annuaire avec filtres pays/ville/quartier/secteur/recherche
- [x] Fiche entreprise (Nom, Secteur, Photo, GPS, Formel/Informel, Badge Vérifié)
- [x] Catalogue produits
- [x] Bouton "Commander via WhatsApp" → message pré-rempli Orange Money/Moov Money
- [x] **Badge "Membre Vérifié"** activable uniquement par l'admin
- [x] **Carte interactive** OpenStreetMap avec markers colorés (bleu=vérifié, rouge=formel, orange=informel)
- [x] **Tracking clics WhatsApp** par entreprise
- [x] **Stats admin** : total entreprises, vérifiés, clics WhatsApp, répartition par pays, top 5 WhatsApp
- [x] **Abonnements d'alertes** par pays/secteur/quartier (ex: Recrutement à Tampouy)
- [x] Dashboard Admin/Relais avec 4 onglets : Stats / Entreprises / Vendeurs / Vérifications
- [x] Seed: 16 entreprises sur BF/SN/NE avec 5 comptes vérifiés

## Business Enhancement
**Badge Vérifié + Stats** : Le badge créé un nouveau tier de confiance monétisable (abonnement "Premium Vérifié" pour les vendeurs sérieux), tandis que les stats clics WhatsApp par entreprise donnent aux Relais Locaux un levier de pitch commercial concret ("votre fiche a généré X contacts ce mois") pour fidéliser les vendeurs payants.

## Test Credentials
Voir `/app/memory/test_credentials.md`.
