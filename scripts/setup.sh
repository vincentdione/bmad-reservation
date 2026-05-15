#!/bin/bash
set -euo pipefail

echo "🚀 Configuration du projet reservation-app..."

# Vérifier pnpm
if ! command -v pnpm &> /dev/null; then
  echo "📦 Installation de pnpm..."
  corepack enable
  corepack prepare pnpm@9 --activate
fi

# Copier .env si absent
if [ ! -f .env ]; then
  echo "📝 Création du fichier .env depuis .env.example..."
  cp .env.example .env
fi

# Installer les dépendances
echo "📦 Installation des dépendances..."
pnpm install

# Générer Prisma client
echo "🗄️  Génération du client Prisma..."
pnpm --filter api prisma generate

# Push du schéma (dev)
echo "🗄️  Push du schéma Prisma..."
pnpm --filter api prisma db push

# Seed
echo "🌱 Seed de la base de données..."
pnpm --filter api prisma db seed

echo ""
echo "✅ Configuration terminée !"
echo ""
echo "📋 Démarrer l'API:          pnpm --filter api dev"
echo "🐳 Démarrer Docker:        docker compose up -d"
echo "📖 Documentation API:       http://localhost:4000/api/docs"
echo ""
