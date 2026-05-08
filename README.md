**TransGo Frontend**

Application Next.js 14 pour la plateforme de gestion de demandes de transport.

## Démarrage

```bash
npm install
npm run dev
```

L'application sera disponible à `http://localhost:3000`

## Variables d'environnement (.env.local)

```
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## Pages principales

- `/login` - Connexion
- `/register` - Inscription
- `/dashboard` - Tableau de bord
- `/dashboard/new-request` - Créer une demande
- `/dashboard/requests` - Mes demandes
- `/dashboard/requests/[id]` - Détail d'une demande
- `/dashboard/settings` - Paramètres

## Architecture

- **App Router** (Next.js 14)
- **Zustand** pour l'auth store
- **react-hook-form + Zod** pour les formulaires
- **Tailwind CSS** pour le styling
- **Axios** avec intercepteurs JWT
# frontend-ihm
# frontend-ihm
