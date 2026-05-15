# Réservation App

Plateforme de location touristique haut de gamme au Sénégal.

## Stack

- **Frontend** : Next.js 15 (App Router), TailwindCSS v4, TanStack Query, Zustand
- **Backend** : NestJS, Prisma, PostgreSQL + PostGIS, Redis, MinIO (S3)
- **Infra** : Docker Compose, pnpm workspaces, Turborepo

## Prérequis

- Node.js >= 20
- pnpm >= 9
- Docker & Docker Compose

## Installation

```bash
# 1. Démarrer les services (PostgreSQL, Redis, MinIO)
docker compose up -d postgres redis minio

# 2. Installer les dépendances
pnpm install

# 3. Copier et configurer les variables d'environnement
cp .env.example .env

# 4. Push du schéma Prisma et seed
pnpm --filter api prisma db push
pnpm --filter api prisma db seed

# 5. Démarrer l'API
pnpm --filter api dev

# 6. Démarrer le frontend (dans un autre terminal)
pnpm --filter web dev
```

## Développement

```bash
# Lancer tout le projet (API + Web)
pnpm dev

# Linter
pnpm lint

# Build
pnpm build
```

## Connexions par défaut

| Rôle   | Email                   | Mot de passe |
|--------|-------------------------|--------------|
| Admin  | admin@reservation.app   | Admin123!    |
| Hôte   | host@reservation.app    | Host123!     |
| Guest  | guest@reservation.app   | Guest123!    |

## Services Docker

| Service    | Port | Accès                    |
|------------|------|--------------------------|
| API        | 3001 | http://localhost:3001     |
| Web        | 3000 | http://localhost:3000     |
| PostgreSQL | 5432 | `reservation / reservation_pass` |
| Redis      | 6379 | -                        |
| MinIO      | 9000 | Console :9001 (minioadmin / minioadmin123) |
| pgAdmin    | 5050 | admin@reservation.app / admin123 |
