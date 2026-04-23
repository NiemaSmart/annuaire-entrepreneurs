# Oui Connect - PRD

## Vision
Annuaire professionnel et marketplace mobile pour entreprises formelles et informelles du Burkina Faso, Sénégal, et Niger. Paiements hors-ligne via Orange Money / Moov Money en passant par WhatsApp.

## Tech Stack
- **Backend**: FastAPI + MongoDB (Motor async)
- **Frontend**: Expo React Native (SDK 54) with Expo Router
- **Auth**: JWT Bearer token + httpOnly cookie fallback
- **Storage**: AsyncStorage (token), MongoDB (data), base64 (images)

## Roles
- **Admin Central**: Gestion globale, modération toutes fiches/utilisateurs
- **Relais Local**: Modère uniquement son pays (BF/SN/NE)
- **Vendeur**: Crée entreprises + produits (soumis à modération)
- **Membre**: Explore, filtre, achète via WhatsApp

## Core Features Implemented
- [x] Auth JWT (login/register/me/logout)
- [x] Role-based access
- [x] Annuaire des entreprises avec filtres (pays/ville/secteur/recherche)
- [x] Fiche entreprise détaillée + catalogue produits
- [x] Bouton WhatsApp direct pour contact
- [x] Marketplace globale des produits
- [x] Panier d'achat groupé par entreprise
- [x] Checkout → génère message WhatsApp pré-rempli avec Orange Money / Moov Money
- [x] Espace vendeur (créer entreprise + produits)
- [x] Dashboard modération (admin + relais par pays)
- [x] Notifications centre (infra prête pour push géolocalisé)
- [x] Mes commandes (historique)
- [x] Seed: 16 entreprises + produits sur BF/SN/NE

## Business Enhancement
**Zero-friction monetization**: Le workflow WhatsApp+Orange Money supprime les frais de passerelle de paiement et respecte les habitudes locales, ce qui augmente drastiquement les taux de conversion sur un marché où 70%+ des transactions sont informelles.
