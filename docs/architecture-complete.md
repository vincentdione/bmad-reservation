# Architecture Complète — Plateforme de Location Touristique

> **Projet:** reservation-app  
> **Architecte:** Winston  
> **Stack:** Next.js 15 · React 19 · TypeScript · TailwindCSS · NestJS · PostgreSQL · Prisma · Redis · Docker  
> **Date:** 2026-05-14

---

## Table des Matières

1. [Vision & Principes](#1-vision--principes)
2. [System Architecture](#2-system-architecture)
3. [Frontend Architecture](#3-frontend-architecture)
4. [Backend Modular Architecture](#4-backend-modular-architecture)
5. [Database Architecture](#5-database-architecture)
6. [Authentication Strategy](#6-authentication-strategy)
7. [Folder Structures](#7-folder-structures)
8. [API Strategy](#8-api-strategy)
9. [Caching Strategy](#9-caching-strategy)
10. [Deployment Architecture](#10-deployment-architecture)
11. [Development Roadmap](#11-development-roadmap)
12. [MVP Scope](#12-mvp-scope)
13. [Scalable Future Architecture](#13-scalable-future-architecture)

---

## 1. Vision & Principes

### Principes Architecturaux

| Principe | Application |
|---|---|
| **Clean Architecture** | Dependency inversion — les modules métier ne dépendent pas de l'infrastructure |
| **Modular Monolith** | Domaines faiblement couplés dans un seul déploiement, prêts à éclater |
| **Convention over Configuration** | Structure prévisible, nommage standardisé |
| **API First** | Le backend expose une API REST que le frontend et les clients mobiles consomment |
| **Security by Design** | Authentification, autorisation, rate limiting, input validation dès le premier jour |
| **Observability** | Logging structuré, métriques, tracing distribué |
| **Startup-ready** | Monolithe modulaire pour itérer vite, chemin clair vers microservices |

---

## 2. System Architecture

### Diagramme de Haut Niveau

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CDN (CloudFront / Vercel)                   │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                   Next.js 15 Application                       │ │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐ │ │
│  │  │  RSC (Server) │  │  Client      │  │  API Routes / BFF    │ │ │
│  │  │  Components   │  │  Components  │  │  (Server Actions)    │ │ │
│  │  └──────────────┘  └──────────────┘  └──────────────────────┘ │ │
│  └────────────────────────────────────────────────────────────────┘ │
│                           │ HTTPS                                   │
│                           ▼                                         │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                    API Gateway (NestJS)                        │ │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐ │ │
│  │  │ Rate     │ │ Auth     │ │ Logging  │ │ Validation       │ │ │
│  │  │ Limiting │ │ Guard    │ │          │ │ (Zod / class-v)  │ │ │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘ │ │
│  └────────────────────────────────────────────────────────────────┘ │
│                           │                                         │
│                           ▼                                         │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │              NestJS Modular Monolith Backend                   │ │
│  │                                                                │ │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐ │ │
│  │  │ Auth     │ │ Users   │ │Properties│ │ Bookings         │ │ │
│  │  │ Module   │ │ Module  │ │ Module   │ │ Module           │ │ │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘ │ │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐ │ │
│  │  │ Payments │ │Reviews  │ │Messages  │ │ Search           │ │ │
│  │  │ Module   │ │ Module  │ │ Module   │ │ Module           │ │ │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘ │ │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐ │ │
│  │  │ Media    │ │ Notif.   │ │Admin     │ │ Notification     │ │ │
│  │  │ Module   │ │ Module   │ │ Module   │ │ Module           │ │ │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘ │ │
│  └────────────────────────────────────────────────────────────────┘ │
│                           │                                         │
│              ┌────────────┼────────────┬────────────────┐          │
│              ▼            ▼            ▼                ▼          │
│  ┌──────────────┐ ┌──────────┐ ┌────────────┐ ┌──────────────────┐│
│  │ PostgreSQL   │ │  Redis   │ │  S3/S3     │ │  External APIs   ││
│  │ + PostGIS    │ │          │ │  Comp.     │ │  (Stripe,        ││
│  │              │ │          │ │  Storage   │ │   Google,        ││
│  │              │ │          │ │            │ │   SendGrid, etc) ││
│  └──────────────┘ └──────────┘ └────────────┘ └──────────────────┘│
└─────────────────────────────────────────────────────────────────────┘
```

### Flux de Données

```
Client Browser
    │
    ├──► Next.js RSC ──► API Gateway ──► NestJS Module ──► Prisma ──► PostgreSQL
    │       │                                │
    │       └──► Redis Cache ◄───────────────┘
    │
    ├──► Next.js Client Components
    │       │
    │       └──► Server Actions / API Routes ──► NestJS
    │
    └──► CDN (images, static assets)
```

---

## 3. Frontend Architecture

### Stack Détaillée

| Couche | Technologie | Justification |
|---|---|---|
| Framework | Next.js 15 App Router | RSC, Server Actions, streaming SSR |
| Langage | TypeScript 5 | Strict mode, exhaustive type safety |
| Styling | TailwindCSS v4 | Utility-first, build-time purging |
| State Management | React Context + TanStack Query | État serveur géré par TanStack Query |
| Forms | React Hook Form + Zod | Validation côté client + serveur |
| HTTP Client | fetch + TanStack Query | Caching, deduplication, refetch |
| Maps | MapLibre GL (open-source) | Géolocalisation sans dépendance payante |
| Testing | Vitest + Playwright | Unit + E2E |
| Linting | Biome / ESLint + Prettier | |

### Component Hierarchy

```
app/
├── (public)/                    # Layout public (guest browsing)
│   ├── page.tsx                 # Landing page / search
│   ├── search/                  # Résultats de recherche
│   ├── properties/[id]/         # Détail d'une annonce
│   └── auth/                    # Login / Register
│
├── (guest)/                     # Dashboard voyageur
│   ├── bookings/                # Mes réservations
│   ├── wishlists/               # Favoris
│   ├── trips/                   # Voyages à venir / passés
│   └── profile/                 # Profil, vérifications
│
├── (host)/                      # Dashboard hôte
│   ├── dashboard/               # Vue d'ensemble
│   ├── properties/              # Gestion des annonces
│   ├── reservations/            # Réservations reçues
│   ├── calendar/                # Calendrier de disponibilité
│   ├── earnings/                # Revenus et paiements
│   └── reviews/                 # Avis reçus
│
└── (admin)/                     # Dashboard admin
    ├── users/                   # Gestion utilisateurs
    ├── properties/              # Modération des annonces
    ├── bookings/                # Toutes les réservations
    ├── disputes/                # Litiges
    └── analytics/               # Statistiques
```

### Design System (Shared Components)

```
shared/
├── ui/                          # Primitive UI (shadcn/ui)
│   ├── Button.tsx
│   ├── Input.tsx
│   ├── Card.tsx
│   ├── Modal.tsx
│   ├── Calendar.tsx
│   ├── DatePicker.tsx
│   ├── PriceInput.tsx
│   ├── ImageGallery.tsx
│   ├── Map.tsx
│   ├── Rating.tsx
│   ├── Select.tsx
│   ├── Pagination.tsx
│   └── Skeleton.tsx
│
├── forms/                       # Formulaires réutilisables
│   ├── PropertyForm.tsx
│   ├── BookingForm.tsx
│   ├── ReviewForm.tsx
│   └── ProfileForm.tsx
│
├── layouts/                     # Layouts réutilisables
│   ├── Header.tsx
│   ├── Footer.tsx
│   ├── Sidebar.tsx
│   └── MobileNav.tsx
│
└── providers/                   # Providers React
    ├── AuthProvider.tsx
    ├── ThemeProvider.tsx
    ├── QueryProvider.tsx
    └── ToastProvider.tsx
```

### State Management Strategy

| Type d'état | Solution | Usage |
|---|---|---|
| État serveur | TanStack Query | Listings, bookings, users, search |
| État client global | React Context | Auth, thème, préférences |
| État local | `useState` / `useReducer` | Formulaires, modales, UI locale |
| URL / Router | `useSearchParams` | Filtres, pagination, slugs |
| Formulaires | React Hook Form + Zod | Validation déportée |

### Server Components vs Client Components

```
RSC (Server Components)          Client Components
│                                    │
├── PropertyDetailPage              ├── PropertyGallery (carousel)
│   ├── PropertyInfo                ├── BookingWidget (calendar, prix)
│   ├── HostInfo                    ├── ReviewList (pagination client)
│   ├── AmenitiesList               ├── SearchFilters (interactif)
│   └── LocationMap                   ├── MapView (carte interactive)
│                                    ├── BookingForm
├── SearchPage                      ├── ImageUploader
│   └── PropertyCards               └── ChatWidget
│
├── UserProfilePage
│   └── VerifiedBadges
│
└── LandingPage
    └── FeaturedListings
```

---

## 4. Backend Modular Architecture

### NestJS Module Map

```
src/
├── main.ts                        # Entry point + Swagger bootstrap
├── app.module.ts                  # Root module (importe tous les modules)
│
├── core/                          # Cross-cutting concerns
│   ├── config/                    # Configuration (env, validation)
│   ├── database/                  # Prisma service, migrations
│   ├── redis/                     # Redis client, cache service
│   ├── logger/                    # Logger structuré (Pino)
│   ├── filters/                   # Global exception filters
│   ├── interceptors/              # Logging, transformation, timing
│   ├── guards/                    # Auth guard, Roles guard
│   ├── pipes/                     # Validation pipe (Zod)
│   ├── decorators/                # @CurrentUser, @Roles, @Public
│   └── common/                    # DTOs, interfaces, constants
│
├── modules/                       # Domain modules
│   ├── auth/                      # Authentification
│   ├── users/                     # Gestion utilisateurs
│   ├── profiles/                  # Profils publics
│   ├── properties/                # Annonces
│   ├── bookings/                  # Réservations
│   ├── payments/                  # Paiements (Stripe)
│   ├── reviews/                   # Avis et notations
│   ├── messages/                  # Messagerie interne
│   ├── search/                    # Recherche et filtres
│   ├── media/                     # Upload et traitement d'images
│   ├── notifications/             # Notifications multi-canal
│   ├── wishlists/                 # Listes de souhaits
│   ├── admin/                     # Administration
│   └── webhooks/                  # Webhooks Stripe, calendrier
│
├── common/                        # Cross-module shared code
│   ├── dto/                       # DTOs partagés (pagination, etc.)
│   ├── interfaces/                # Interfaces partagées
│   ├── types/                     # Types globaux
│   └── utils/                     # Helpers
│
└── queue/                         # BullMQ processors
    ├── email.processor.ts
    ├── notification.processor.ts
    ├── image.processor.ts
    └── cleanup.processor.ts
```

### Module Structure (Pattern Standard)

Chaque module suit une structure strictement identique:

```
modules/properties/
├── properties.module.ts           # @Module decorator, imports, exports
├── properties.controller.ts       # Routes REST (versionnées)
├── properties.service.ts          # Logique métier pure
├── properties.repository.ts       # Accès données (Prisma)
├── dto/                           # Zod schemas + inferred types
│   ├── create-property.dto.ts
│   ├── update-property.dto.ts
│   ├── search-property.dto.ts
│   └── property-response.dto.ts
├── entities/                      # Domain entities (si besoin)
│   └── property.entity.ts
├── interfaces/                    # Ports (contracts)
│   └── property-service.interface.ts
├── mappers/                       # Transformations domaine → DTO
│   └── property.mapper.ts
├── guards/                        # Guards spécifiques (ex: property ownership)
│   └── property-owner.guard.ts
└── tests/                         # Tests du module
    ├── unit/
    │   └── properties.service.spec.ts
    └── integration/
        └── properties.controller.spec.ts
```

### Dependency Flow (Clean Architecture)

```
Controller (HTTP)      ← Reçoit la requête, valide, appelle le service
    │
    ▼
Service (Métier)       ← Logique métier pure, ne dépend que d'interfaces
    │
    ├──► Repository (Data)   ← Implémente les interfaces, utilise Prisma
    │
    └──► External Services   ← Stripe, SendGrid, S3, etc.
```

Les modules ne dépendent que du `core/` et de `common/`.  
Un module ne dépend JAMAIS directement d'un autre module — les interactions passent par le module `core/` (events) ou sont explicitement importées via `@Module`.

### Event-Driven Communication

Pour les communications inter-modules sans couplage fort:

```
┌──────────┐  Event  ┌────────────┐  Event  ┌──────────────┐
│ Bookings │────────►│   Event    │────────►│ Notifications │
│ Module   │         │   Bus      │         │ Module        │
└──────────┘         │ (in-app)   │         └──────────────┘
                     └────────────┘
```

Utilisation de **NestJS Event Emitter** (ou BullMQ pour les événements async qui doivent survivre à un crash).

---

## 5. Database Architecture

### PostgreSQL Schema (Prisma)

```prisma
// schéma principal — modélisation relationnelle complète

generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["postgis", "fullTextSearch"]
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
  extensions = [postgis, btree_gin]  // pour les requêtes géospatiales
}

// ─── ENUMS ───────────────────────────────────────────────

enum UserRole {
  GUEST
  HOST
  ADMIN
  SUPER_ADMIN
}

enum BookingStatus {
  PENDING          // En attente de confirmation
  CONFIRMED        // Confirmé par l'hôte
  CANCELLED        // Annulé
  COMPLETED        // Séjour terminé
  REFUNDED         // Remboursé
  DISPUTED         // En litige
}

enum PropertyStatus {
  DRAFT            // Brouillon
  PUBLISHED        // Publié
  UNPUBLISHED      // Désactivé par l'hôte
  SUSPENDED        // Suspendu par l'admin
}

enum PaymentStatus {
  PENDING
  AUTHORIZED
  CAPTURED
  REFUNDED
  PARTIALLY_REFUNDED
  FAILED
}

enum ReviewStatus {
  PENDING
  PUBLISHED
  REMOVED
}

// ─── USER ────────────────────────────────────────────────

model User {
  id              String    @id @default(cuid())
  email           String    @unique
  phone           String?
  passwordHash    String?
  role            UserRole  @default(GUEST)
  isVerified      Boolean   @default(false)
  isEmailVerified Boolean   @default(false)
  isPhoneVerified Boolean   @default(false)

  // Relations
  profile         Profile?
  properties      Property[]
  bookings        Booking[]
  reviews         Review[]       @relation("UserReviews")
  reviewsGiven    Review[]       @relation("ReviewAuthor")
  messages        Message[]
  conversations  Conversation[]  @relation("Participant")
  ownedConversations Conversation[] @relation("Owner")
  wishlists       Wishlist[]
  notifications   Notification[]
  paymentMethods  PaymentMethod[]
  payouts         Payout[]
  identities      Identity[]     // OAuth providers

  // Métadonnées
  lastLoginAt     DateTime?
  createdAt       DateTime       @default(now())
  updatedAt       DateTime       @updatedAt

  @@index([email])
  @@index([role])
  @@map("users")
}

model Profile {
  id            String   @id @default(cuid())
  userId        String   @unique
  user          User     @relation(fields: [userId], references: [id])
  firstName     String
  lastName      String
  displayName   String?
  bio           String?
  avatarUrl     String?
  bannerUrl     String?
  language      String   @default("fr")
  currency      String   @default("XOF")
  birthday      DateTime?
  location      String?
  isHost        Boolean  @default(false)
  superhost     Boolean  @default(false)
  responseRate  Float?
  responseTime  Int?

  // Adresse
  street        String?
  city          String?
  state         String?
  zipCode       String?
  country       String?

  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  @@map("profiles")
}

model Identity {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  provider  String   // google, facebook, apple
  providerId String
  email     String?
  createdAt DateTime @default(now())

  @@unique([provider, providerId])
  @@index([userId])
  @@map("identities")
}

// ─── PROPERTY ────────────────────────────────────────────

model Property {
  id          String         @id @default(cuid())
  ownerId     String
  owner       User           @relation(fields: [ownerId], references: [id])
  status      PropertyStatus @default(DRAFT)

  // Informations de base
  title       String
  description String         @db.Text
  slug        String         @unique
  propertyType String         // apartment, house, villa, studio, room
  roomType    String         // entire_place, private_room, shared_room

  // Capacité
  maxGuests   Int
  bedrooms    Int
  beds        Int
  bathrooms   Int

  // Localisation
  address     String
  city        String
  state       String?
  zipCode     String?
  country     String
  lat         Float?
  lng         Float?
  location    Unsupported("geometry(Point, 4326)")?  // PostGIS

  // Tarification
  basePrice   Decimal        @db.Decimal(10, 2) // Prix par nuit en XOF
  currency    String         @default("XOF")
  cleaningFee Decimal?       @db.Decimal(10, 2)
  securityDeposit Decimal?   @db.Decimal(10, 2)
  weekendPrice Decimal?      @db.Decimal(10, 2)
  weeklyDiscount Decimal?    @db.Decimal(5, 2)
  monthlyDiscount Decimal?   @db.Decimal(5, 2)

  // Règles
  instantBook Boolean        @default(false)
  selfCheckIn Boolean        @default(false)
  checkInTime String         @default("15:00")
  checkOutTime String        @default("11:00")
  cancellationPolicy String  // flexible, moderate, strict

  // Statistiques
  ratingAvg   Float?
  reviewCount Int            @default(0)
  viewsCount  Int            @default(0)
  bookingCount Int           @default(0)

  // Relations
  media       PropertyMedia[]
  amenities   PropertyAmenity[]
  availability Availability[]
  seasonalPricing SeasonalPricing[]
  bookings    Booking[]
  reviews     Review[]
  wishlistItems WishlistItem[]

  // Métadonnées
  publishedAt DateTime?
  createdAt   DateTime       @default(now())
  updatedAt   DateTime       @updatedAt
  deletedAt   DateTime?

  @@index([ownerId])
  @@index([city, country])
  @@index([status])
  @@index([slug])
  @@index([propertyType])
  @@index([lat, lng])
  @@index([basePrice])
  @@index([ratingAvg])
  @@index([createdAt])
  @@map("properties")
}

model PropertyMedia {
  id          String   @id @default(cuid())
  propertyId  String
  property    Property @relation(fields: [propertyId], references: [id])
  url         String
  alt         String?
  width       Int?
  height      Int?
  size        Int?
  mimeType    String
  isCover     Boolean  @default(false)
  sortOrder   Int      @default(0)

  createdAt   DateTime @default(now())

  @@index([propertyId])
  @@map("property_media")
}

model Amenity {
  id          String   @id @default(cuid())
  name        String   @unique
  icon        String?
  category    String?  // safety, wifi, kitchen, parking, etc.

  properties  PropertyAmenity[]

  @@map("amenities")
}

model PropertyAmenity {
  propertyId  String
  property    Property @relation(fields: [propertyId], references: [id])
  amenityId   String
  amenity     Amenity  @relation(fields: [amenityId], references: [id])

  @@id([propertyId, amenityId])
  @@map("property_amenities")
}

model Availability {
  id          String   @id @default(cuid())
  propertyId  String
  property    Property @relation(fields: [propertyId], references: [id])
  date        DateTime @db(Date)
  isAvailable Boolean  @default(true)
  price       Decimal? @db.Decimal(10, 2) // Surcharge ou réduction

  @@unique([propertyId, date])
  @@index([propertyId])
  @@index([date])
  @@index([isAvailable])
  @@map("availability")
}

model SeasonalPricing {
  id          String   @id @default(cuid())
  propertyId  String
  property    Property @relation(fields: [propertyId], references: [id])
  name        String   // "Haute saison", "Noël", etc.
  startDate   DateTime @db(Date)
  endDate     DateTime @db(Date)
  price       Decimal  @db.Decimal(10, 2)
  minNights   Int?     @default(1)

  @@index([propertyId])
  @@index([startDate, endDate])
  @@map("seasonal_pricing")
}

// ─── BOOKING ─────────────────────────────────────────────

model Booking {
  id              String        @id @default(cuid())
  propertyId      String
  property        Property      @relation(fields: [propertyId], references: [id])
  guestId         String
  guest           User          @relation(fields: [guestId], references: [id])
  status          BookingStatus @default(PENDING)

  // Détails du séjour
  checkIn         DateTime      @db(Date)
  checkOut        DateTime      @db(Date)
  guestsCount     Int           @default(1)
  nightsCount     Int

  // Tarification
  nightlyPrice    Decimal       @db.Decimal(10, 2)
  cleaningFee     Decimal?      @db.Decimal(10, 2)
  serviceFee      Decimal       @db.Decimal(10, 2)
  totalAmount     Decimal       @db.Decimal(10, 2)
  currency        String        @default("XOF")
  discountAmount  Decimal?      @db.Decimal(10, 2)
  discountCode    String?

  // Messages
  guestMessage    String?       @db.Text
  hostMessage     String?       @db.Text

  // Dates clés
  confirmedAt     DateTime?
  cancelledAt     DateTime?
  cancelledBy     String?       // guest, host, admin
  cancellationReason String?
  completedAt     DateTime?

  // Relations
  payment         Payment?
  review          Review?

  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  @@index([propertyId])
  @@index([guestId])
  @@index([status])
  @@index([checkIn, checkOut])
  @@map("bookings")
}

model Payment {
  id              String        @id @default(cuid())
  bookingId       String        @unique
  booking         Booking       @relation(fields: [bookingId], references: [id])
  status          PaymentStatus @default(PENDING)

  // Stripe
  stripePaymentIntentId String?  @unique
  stripeChargeId        String?
  stripeRefundId        String?

  // Montants
  amount          Decimal       @db.Decimal(10, 2)
  currency        String        @default("XOF")
  fee             Decimal       @db.Decimal(10, 2)
  netAmount       Decimal       @db.Decimal(10, 2)

  // Timing
  authorizedAt    DateTime?
  capturedAt      DateTime?
  refundedAt      DateTime?
  refundAmount    Decimal?      @db.Decimal(10, 2)

  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  @@index([bookingId])
  @@index([status])
  @@map("payments")
}

model Payout {
  id              String   @id @default(cuid())
  userId          String
  user            User     @relation(fields: [userId], references: [id])
  bookingIds      String[] // Réservations incluses dans ce payout
  amount          Decimal  @db.Decimal(10, 2)
  currency        String   @default("XOF")
  status          String   // pending, processing, completed, failed
  stripeTransferId String?

  requestedAt     DateTime @default(now())
  completedAt     DateTime?

  @@index([userId])
  @@index([status])
  @@map("payouts")
}

model PaymentMethod {
  id              String   @id @default(cuid())
  userId          String
  user            User     @relation(fields: [userId], references: [id])
  type            String   // card, mobile_money (Orange Money, Wave)
  provider        String?  // stripe, orange, wave
  last4           String?
  brand           String?
  expMonth        Int?
  expYear         Int?
  isDefault       Boolean  @default(false)
  stripeMethodId  String?  @unique

  createdAt       DateTime @default(now())

  @@index([userId])
  @@map("payment_methods")
}

// ─── REVIEW ──────────────────────────────────────────────

model Review {
  id              String       @id @default(cuid())
  bookingId       String       @unique
  booking         Booking      @relation(fields: [bookingId], references: [id])
  authorId        String
  author          User         @relation("ReviewAuthor", fields: [authorId], references: [id])
  targetId        String
  target          User         @relation("UserReviews", fields: [targetId], references: [id])
  propertyId      String
  property        Property     @relation(fields: [propertyId], references: [id])
  status          ReviewStatus @default(PENDING)

  // Notes
  accuracy        Int?         // 1-5
  communication   Int?
  cleanliness     Int?
  location        Int?
  checkIn         Int?
  value           Int?
  overallRating   Int          // 1-5

  // Contenu
  title           String?
  comment         String       @db.Text
  hostReply       String?      @db.Text
  hostRepliedAt   DateTime?

  createdAt       DateTime     @default(now())
  updatedAt       DateTime     @updatedAt

  @@index([propertyId])
  @@index([authorId])
  @@index([targetId])
  @@index([status])
  @@map("reviews")
}

// ─── MESSAGING ───────────────────────────────────────────

model Conversation {
  id          String    @id @default(cuid())
  propertyId  String?
  property    Property? @relation(fields: [propertyId], references: [id])
  bookingId   String?
  booking     Booking?  @relation(fields: [bookingId], references: [id])
  ownerId     String
  owner       User      @relation("Owner", fields: [ownerId], references: [id])
  participantId String
  participant User      @relation("Participant", fields: [participantId], references: [id])
  lastMessageAt DateTime?

  messages    Message[]
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  @@index([ownerId])
  @@index([participantId])
  @@index([propertyId])
  @@map("conversations")
}

model Message {
  id              String       @id @default(cuid())
  conversationId  String
  conversation    Conversation @relation(fields: [conversationId], references: [id])
  senderId        String
  sender          User         @relation(fields: [senderId], references: [id])
  content         String       @db.Text
  readAt          DateTime?

  createdAt       DateTime     @default(now())

  @@index([conversationId])
  @@index([senderId])
  @@map("messages")
}

// ─── WISHLIST ────────────────────────────────────────────

model Wishlist {
  id        String        @id @default(cuid())
  userId    String
  user      User          @relation(fields: [userId], references: [id])
  name      String
  isPublic  Boolean       @default(false)
  items     WishlistItem[]
  createdAt DateTime      @default(now())
  updatedAt DateTime      @updatedAt

  @@index([userId])
  @@map("wishlists")
}

model WishlistItem {
  id          String   @id @default(cuid())
  wishlistId  String
  wishlist    Wishlist @relation(fields: [wishlistId], references: [id])
  propertyId  String
  property    Property @relation(fields: [propertyId], references: [id])
  addedAt     DateTime @default(now())

  @@unique([wishlistId, propertyId])
  @@map("wishlist_items")
}

// ─── NOTIFICATION ────────────────────────────────────────

model Notification {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  type      String   // booking_confirmed, new_message, review_received, etc.
  title     String
  body      String   @db.Text
  data      Json?    // Payload additionnel
  readAt    DateTime?
  createdAt DateTime @default(now())

  @@index([userId, readAt])
  @@index([createdAt])
  @@map("notifications")
}

// ─── SEARCH LOGS ─────────────────────────────────────────

model SearchLog {
  id          String   @id @default(cuid())
  query       String?
  filters     Json?
  resultCount Int?
  userId      String?
  sessionId   String?
  createdAt   DateTime @default(now())

  @@index([createdAt])
  @@index([query])
  @@map("search_logs")
}
```

### Indexation & Performance

```sql
-- Index GIST pour requêtes géospatiales
CREATE INDEX idx_properties_location ON properties USING GIST (location);

-- Index GIN pour full-text search
CREATE INDEX idx_properties_fts ON properties USING GIN (
  to_tsvector('french', title || ' ' || description)
);

-- Index composite pour les recherches fréquentes
CREATE INDEX idx_properties_search ON properties (
  city, status, property_type, base_price, rating_avg
) WHERE status = 'PUBLISHED';

-- Index pour éviter les conflits de réservation
CREATE INDEX idx_availability_check ON availability (
  property_id, date, is_available
) WHERE is_available = true;
```

### Migrations Strategy

- **Prisma Migrate** en développement
- **Prisma db push** pour prototypage rapide
- Migrations versionnées dans `prisma/migrations/`
- **Pas de down migrations** — toujours forward-compatible
- Champs `nullable` ou `optional` pour les ajouts sans downtime
- Utilisation de `@@map()` et `@map()` pour garantir des noms de tables/colonnes explicites en snake_case

---

## 6. Authentication Strategy

### Architecture Auth

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  Next.js     │     │  NestJS      │     │  Redis       │
│  (Client)    │────►│  Auth Module │────►│  (Session)   │
│              │     │              │     │              │
│  JWT Token   │◄────│  JWT Service │     │  Blacklist   │
│  (HttpOnly)  │     │              │     │  Refresh     │
└──────────────┘     └──────┬───────┘     └──────────────┘
                            │
                            ▼
                     ┌──────────────┐
                     │  OAuth       │
                     │  Providers   │
                     │  (Google,    │
                     │   Apple, FB) │
                     └──────────────┘
```

### Stratégie

| Aspect | Décision | Justification |
|---|---|---|
| Token type | JWT (access + refresh) | Stateless pour access, stateful pour refresh |
| Access token | 15 minutes | Court pour limiter l'exposition |
| Refresh token | 7 jours | Longue durée, stocké en Redis |
| Transport | HttpOnly cookies | Protégé contre XSS |
| OAuth 2.0 | Google, Apple, Facebook | Social login obligatoire UX |
| 2FA | TOTP (future) | Phase 2 |
| RBAC | Roles guard + decorators | @Roles(UserRole.HOST) |
| Rate limiting | 5 tentatives / minute | Anti brute-force |
| Session | Redis (blacklist + refresh) | Permet de révoquer les tokens |

### Flux Auth

```
1. Register
   POST /api/v1/auth/register
   { email, password, firstName, lastName }
   → Email de vérification envoyé

2. Login
   POST /api/v1/auth/login
   { email, password }
   → Set-Cookie: access_token (HttpOnly, Secure, SameSite=Lax)
   → Set-Cookie: refresh_token (HttpOnly, Secure, Path=/api/v1/auth/refresh)
   → Response: { user, expiresIn }

3. Social Login
   GET /api/v1/auth/oauth/google
   → Redirect → Google OAuth → Callback → Set-Cookies

4. Refresh
   POST /api/v1/auth/refresh
   Cookie: refresh_token
   → Rotate tokens, blacklist old refresh

5. Logout
   POST /api/v1/auth/logout
   → Blacklist current tokens in Redis
   → Clear cookies
```

---

## 7. Folder Structures

### Monorepo Structure

```
reservation-app/
├── .github/
│   └── workflows/
│       ├── ci.yml                     # Tests + lint
│       └── cd.yml                     # Déploiement
│
├── apps/
│   ├── web/                           # Next.js application
│   │   ├── public/
│   │   │   ├── images/
│   │   │   ├── icons/
│   │   │   ├── locales/              # i18n (fichiers JSON)
│   │   │   └── manifest.json
│   │   │
│   │   ├── src/
│   │   │   ├── app/                  # App Router pages
│   │   │   │   ├── (public)/
│   │   │   │   ├── (guest)/
│   │   │   │   ├── (host)/
│   │   │   │   └── (admin)/
│   │   │   │
│   │   │   ├── components/           # Composants partagés
│   │   │   │   ├── ui/              # shadcn/ui primitives
│   │   │   │   ├── forms/           # Formulaires
│   │   │   │   ├── layouts/         # Layouts
│   │   │   │   └── shared/          # Composants métier
│   │   │   │
│   │   │   ├── hooks/               # Custom hooks
│   │   │   │   ├── useAuth.ts
│   │   │   │   ├── useBookings.ts
│   │   │   │   └── useSearch.ts
│   │   │   │
│   │   │   ├── lib/                 # Utilities
│   │   │   │   ├── api-client.ts    # Client HTTP vers Backend
│   │   │   │   ├── auth.ts          # Auth helpers
│   │   │   │   ├── utils.ts         # Fonctions générales
│   │   │   │   └── constants.ts
│   │   │   │
│   │   │   ├── providers/           # React providers
│   │   │   │   ├── auth-provider.tsx
│   │   │   │   ├── query-provider.tsx
│   │   │   │   └── theme-provider.tsx
│   │   │   │
│   │   │   └── types/               # TypeScript types
│   │   │       ├── api.ts
│   │   │       ├── booking.ts
│   │   │       ├── property.ts
│   │   │       └── user.ts
│   │   │
│   │   ├── tests/
│   │   │   ├── e2e/
│   │   │   └── unit/
│   │   │
│   │   ├── .env.local
│   │   ├── next.config.ts
│   │   ├── tailwind.config.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   ├── api/                          # NestJS backend
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── migrations/
│   │   │   └── seed.ts
│   │   │
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   │
│   │   │   ├── core/
│   │   │   │   ├── config/
│   │   │   │   ├── database/
│   │   │   │   ├── redis/
│   │   │   │   ├── logger/
│   │   │   │   ├── filters/
│   │   │   │   ├── interceptors/
│   │   │   │   ├── guards/
│   │   │   │   ├── pipes/
│   │   │   │   ├── decorators/
│   │   │   │   └── common/
│   │   │   │
│   │   │   ├── modules/
│   │   │   │   ├── auth/
│   │   │   │   ├── users/
│   │   │   │   ├── profiles/
│   │   │   │   ├── properties/
│   │   │   │   ├── bookings/
│   │   │   │   ├── payments/
│   │   │   │   ├── reviews/
│   │   │   │   ├── messages/
│   │   │   │   ├── search/
│   │   │   │   ├── media/
│   │   │   │   ├── notifications/
│   │   │   │   ├── wishlists/
│   │   │   │   ├── admin/
│   │   │   │   └── webhooks/
│   │   │   │
│   │   │   ├── common/
│   │   │   │   ├── dto/
│   │   │   │   ├── interfaces/
│   │   │   │   ├── types/
│   │   │   │   └── utils/
│   │   │   │
│   │   │   └── queue/
│   │   │       ├── email.processor.ts
│   │   │       ├── notification.processor.ts
│   │   │       └── image.processor.ts
│   │   │
│   │   ├── tests/
│   │   │   ├── unit/
│   │   │   ├── integration/
│   │   │   └── e2e/
│   │   │
│   │   ├── .env
│   │   ├── .env.example
│   │   ├── nest-cli.json
│   │   ├── tsconfig.json
│   │   ├── tsconfig.build.json
│   │   └── package.json
│   │
│   └── worker/                       # Worker autonome (BullMQ)
│       ├── src/
│       │   ├── main.ts
│       │   ├── processors/
│       │   └── services/
│       ├── tsconfig.json
│       └── package.json
│
├── packages/                          # Shared packages (monorepo)
│   ├── shared-types/                  # Types partagés front/back
│   │   ├── src/
│   │   │   ├── enums.ts
│   │   │   ├── types.ts
│   │   │   └── index.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   └── validation/                    # Schemas Zod partagés
│       ├── src/
│       │   ├── auth.schema.ts
│       │   ├── property.schema.ts
│       │   ├── booking.schema.ts
│       │   └── index.ts
│       ├── tsconfig.json
│       └── package.json
│
├── docker/
│   ├── Dockerfile.web                 # Next.js
│   ├── Dockerfile.api                 # NestJS
│   ├── Dockerfile.worker              # Worker
│   ├── nginx/
│   │   └── default.conf
│   └── docker-compose.yml             # Dev + CI
│
├── infra/                             # IaC (future)
│   ├── terraform/
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── outputs.tf
│   └── kubernetes/
│       ├── namespace.yaml
│       ├── deployment-web.yaml
│       ├── deployment-api.yaml
│       ├── service-web.yaml
│       └── service-api.yaml
│
├── scripts/
│   ├── setup.sh
│   ├── seed.ts
│   └── migrate.sh
│
├── .env.example
├── .gitignore
├── .prettierrc
├── .eslintrc.js
├── turbo.json                         # Turborepo
├── package.json                       # Workspace root
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── docker-compose.yml                 # Root orchestration
└── README.md
```

---

## 8. API Strategy

### Design Principles

| Principe | Détail |
|---|---|
| **RESTful** | Resources, HTTP verbs, statut codes |
| **Versioning** | `/api/v1/` dans l'URL (jusqu'à stabilisation) |
| **Consistency** | Pagination, erreurs, filtres uniformes |
| **Validation** | Zod schemas, 422 pour erreurs de validation |
| **Documentation** | Swagger/OpenAPI via `@nestjs/swagger` |
| **Content-Type** | `application/json` uniquement |
| **Pagination** | Cursor-based pour listes longues, offset-based pour admin |

### API Endpoints

```
# ─── AUTH ─────────────────────────────────────────────
POST   /api/v1/auth/register          # Inscription
POST   /api/v1/auth/login             # Connexion
POST   /api/v1/auth/logout            # Déconnexion
POST   /api/v1/auth/refresh           # Rafraîchir token
POST   /api/v1/auth/verify-email      # Vérification email
POST   /api/v1/auth/forgot-password   # Mot de passe oublié
POST   /api/v1/auth/reset-password    # Réinitialisation
GET    /api/v1/auth/oauth/{provider}  # Redirect OAuth
GET    /api/v1/auth/oauth/callback    # Callback OAuth

# ─── USERS ────────────────────────────────────────────
GET    /api/v1/users/me               # Profil courant
PATCH  /api/v1/users/me               # Mettre à jour profil
GET    /api/v1/users/{id}             # Profil public
GET    /api/v1/users/{id}/reviews     # Avis reçus
GET    /api/v1/users/{id}/properties  # Annonces d'un hôte

# ─── PROPERTIES ──────────────────────────────────────
GET    /api/v1/properties             # Lister (search)
POST   /api/v1/properties             # Créer une annonce
GET    /api/v1/properties/{id}        # Détail
PATCH  /api/v1/properties/{id}        # Modifier
DELETE /api/v1/properties/{id}        # Supprimer
POST   /api/v1/properties/{id}/publish       # Publier
POST   /api/v1/properties/{id}/unpublish     # Dépublier
GET    /api/v1/properties/{id}/availability  # Disponibilités
PATCH  /api/v1/properties/{id}/availability  # Màj dispos
GET    /api/v1/properties/{id}/calendar      # Calendrier
GET    /api/v1/properties/{id}/pricing       # Tarification
PATCH  /api/v1/properties/{id}/pricing       # Màj prix

# ─── MEDIA ───────────────────────────────────────────
POST   /api/v1/media/upload          # Upload image (S3 presigned)
DELETE /api/v1/media/{id}             # Supprimer image
PATCH  /api/v1/media/reorder         # Réordonner

# ─── BOOKINGS ────────────────────────────────────────
GET    /api/v1/bookings              # Mes réservations
POST   /api/v1/bookings              # Créer réservation
GET    /api/v1/bookings/{id}         # Détail réservation
POST   /api/v1/bookings/{id}/cancel  # Annuler
POST   /api/v1/bookings/{id}/confirm # Confirmer (hôte)

# ─── PAYMENTS ────────────────────────────────────────
POST   /api/v1/payments/intent       # Créer PaymentIntent Stripe
POST   /api/v1/payments/confirm      # Confirmer paiement
GET    /api/v1/payments/{id}         # Statut paiement
GET    /api/v1/payments/methods      # Moyens de paiement
POST   /api/v1/payments/methods      # Ajouter moyen
DELETE /api/v1/payments/methods/{id} # Supprimer
GET    /api/v1/payments/payouts      # Historique versements

# ─── REVIEWS ─────────────────────────────────────────
POST   /api/v1/reviews               # Créer avis
GET    /api/v1/reviews/{id}          # Détail avis
PATCH  /api/v1/reviews/{id}          # Modifier avis
POST   /api/v1/reviews/{id}/reply    # Répondre (hôte)

# ─── SEARCH ──────────────────────────────────────────
GET    /api/v1/search                # Recherche unifiée
       ?query=appartement+mer
       &city=Dakar
       &checkIn=2026-06-01
       &checkOut=2026-06-05
       &guests=2
       &minPrice=10000
       &maxPrice=50000
       &propertyType=apartment
       &amenities=wifi,pool
       &sort=price_asc
       &cursor=abc123
       &limit=20

# ─── MESSAGES ────────────────────────────────────────
GET    /api/v1/conversations          # Mes conversations
POST   /api/v1/conversations          # Nouvelle conversation
GET    /api/v1/conversations/{id}     # Messages d'une conv.
POST   /api/v1/conversations/{id}/messages  # Envoyer message
PATCH  /api/v1/conversations/{id}/read      # Marquer lu

# ─── WISHLISTS ───────────────────────────────────────
GET    /api/v1/wishlists              # Mes listes
POST   /api/v1/wishlists              # Créer liste
GET    /api/v1/wishlists/{id}         # Détail + items
PATCH  /api/v1/wishlists/{id}         # Modifier liste
DELETE /api/v1/wishlists/{id}         # Supprimer liste
POST   /api/v1/wishlists/{id}/items   # Ajouter propriété
DELETE /api/v1/wishlists/{id}/items/{propertyId}  # Retirer

# ─── NOTIFICATIONS ───────────────────────────────────
GET    /api/v1/notifications          # Mes notifications
PATCH  /api/v1/notifications/{id}/read  # Marquer lue
POST   /api/v1/notifications/read-all   # Tout marquer lu

# ─── ADMIN ───────────────────────────────────────────
GET    /api/v1/admin/users            # Lister utilisateurs
PATCH  /api/v1/admin/users/{id}/role  # Changer rôle
POST   /api/v1/admin/users/{id}/suspend  # Suspendre
GET    /api/v1/admin/properties       # Lister annonces
PATCH  /api/v1/admin/properties/{id}/status  # Modérer
GET    /api/v1/admin/disputes         # Litiges
PATCH  /api/v1/admin/disputes/{id}    # Résoudre
GET    /api/v1/admin/analytics        # Dashboard stats

# ─── WEBHOOKS ────────────────────────────────────────
POST   /api/v1/webhooks/stripe        # Webhooks Stripe
```

### Standard Response Format

```typescript
// Succès
{
  "success": true,
  "data": { ... },          // Payload principal
  "meta": {                 // Pagination
    "cursor": "abc123",
    "hasMore": true,
    "total": 150
  }
}

// Erreur
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "La date de départ doit être postérieure à la date d'arrivée",
    "details": [
      { "field": "checkOut", "message": "Doit être > checkIn" }
    ]
  }
}
```

---

## 9. Caching Strategy

### Redis Cache Layers

```
┌─────────────────────────────────────────────────────────────────────┐
│                         REDIS INSTANCE                              │
│                                                                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────┐  │
│  │ Cache Layer   │  │ Session      │  │ Rate Limiting            │  │
│  │ (db=0)        │  │ (db=1)       │  │ (db=2)                   │  │
│  │               │  │              │  │                          │  │
│  │ • Properties  │  │ • Refresh    │  │ • IP-based              │  │
│  │ • Search      │  │   tokens     │  │ • User-based            │  │
│  │ • User        │  │ • Blacklist  │  │ • Endpoint-specific     │  │
│  │   profiles    │  │ • OAuth      │  │ • Burst protection      │  │
│  │ • Locations   │  │   states     │  │                          │  │
│  │ • Amenities   │  │              │  │                          │  │
│  └──────────────┘  └──────────────┘  └──────────────────────────┘  │
│                                                                     │
│  ┌──────────────────────────────┐  ┌────────────────────────────┐  │
│  │ Queue (BullMQ)               │  │ Pub/Sub                    │  │
│  │ (db=3)                       │  │ (db=4)                     │  │
│  │                              │  │                            │  │
│  │ • Email queue                │  │ • Invalidation events      │  │
│  │ • Notification queue         │  │ • Real-time notifications  │  │
│  │ • Image processing           │  │ • Cache invalidation bus   │  │
│  │ • Cleanup tasks              │  │                            │  │
│  └──────────────────────────────┘  └────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

### Cache Invalidation Strategy

| Data | TTL | Invalidation | Stratégie |
|---|---|---|---|
| Property detail | 5 min | On update/publish | Cache-aside + invalidation sur update |
| Search results | 2 min | On new booking | Cache-aside, invalidation si changement de prix |
| User profile | 10 min | On profile update | Write-through |
| Amenities list | 1 heure | Rarement modifié | Long TTL |
| Location data | 24h | Très rare | Long TTL, refresh proactif |
| Availability | 1 min | On booking | Très court, validation DB systématique |

### Cache Patterns

```typescript
// Cache-Aside Pattern (standard)
async function getProperty(id: string) {
  const cacheKey = `property:${id}`;
  
  let property = await redis.get(cacheKey);
  if (property) return JSON.parse(property);
  
  property = await prisma.property.findUnique({ where: { id } });
  await redis.setex(cacheKey, 300, JSON.stringify(property));
  
  return property;
}

// Write-Through avec mise à jour
async function updateProperty(id: string, data: UpdatePropertyDto) {
  const property = await prisma.property.update({ where: { id }, data });
  
  // Mettre à jour le cache immédiatement
  await redis.setex(`property:${id}`, 300, JSON.stringify(property));
  
  // Invalider les résultats de recherche qui incluent cette propriété
  await redis.del(`search:property:${id}`);
  
  return property;
}
```

---

## 10. Deployment Architecture

### Docker Compose (Development)

```yaml
version: '3.8'

services:
  postgres:
    image: postgis/postgis:16-3.4
    environment:
      POSTGRES_USER: reservation
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: reservation_dev
    volumes:
      - pgdata:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes
    volumes:
      - redisdata:/data
    ports:
      - "6379:6379"

  minio:
    image: minio/minio
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: ${MINIO_ACCESS_KEY}
      MINIO_ROOT_PASSWORD: ${MINIO_SECRET_KEY}
    ports:
      - "9000:9000"
      - "9001:9001"

  api:
    build:
      context: ./apps/api
      dockerfile: ../../docker/Dockerfile.api
    depends_on:
      - postgres
      - redis
      - minio
    environment:
      DATABASE_URL: postgresql://reservation:${DB_PASSWORD}@postgres:5432/reservation_dev
      REDIS_URL: redis://redis:6379
    ports:
      - "4000:4000"
    volumes:
      - ./apps/api/src:/app/src

  web:
    build:
      context: ./apps/web
      dockerfile: ../../docker/Dockerfile.web
    depends_on:
      - api
    environment:
      NEXT_PUBLIC_API_URL: http://localhost:4000/api/v1
    ports:
      - "3000:3000"
    volumes:
      - ./apps/web/src:/app/src

  worker:
    build:
      context: ./apps/worker
      dockerfile: ../../docker/Dockerfile.worker
    depends_on:
      - redis
      - api

volumes:
  pgdata:
  redisdata:
```

### Production Architecture

```
                          Cloudflare / AWS CloudFront
                                   │
                                   ▼
                         ┌─────────────────┐
                         │   Load Balancer  │
                         │   (ALB / Nginx)  │
                         └────────┬─────────┘
                                  │
                    ┌─────────────┼─────────────┐
                    ▼             ▼             ▼
             ┌──────────┐  ┌──────────┐  ┌──────────┐
             │ Next.js  │  │ Next.js  │  │ Next.js  │  ← Auto-scaling group
             │ Instance │  │ Instance │  │ Instance │
             └──────────┘  └──────────┘  └──────────┘
                    │             │             │
                    └─────────────┼─────────────┘
                                  │
                    ┌─────────────┼─────────────┐
                    ▼             ▼             ▼
             ┌──────────┐  ┌──────────┐  ┌──────────┐
             │ NestJS   │  │ NestJS   │  │ NestJS   │  ← Auto-scaling group
             │ Instance │  │ Instance │  │ Instance │
             └──────────┘  └──────────┘  └──────────┘
                    │             │             │
                    └─────────────┼─────────────┘
                                  │
                    ┌─────────────┼─────────────┐
                    ▼             ▼             ▼
             ┌──────────┐  ┌──────────┐  ┌──────────┐
             │  Redis   │  │PostgreSQL│  │ Worker   │  ← BullMQ
             │ Cluster  │  │ Primary  │  │ Instances│
             └──────────┘  └────┬─────┘  └──────────┘
                                │
                                ▼
                        ┌──────────────┐
                        │ PostgreSQL   │
                        │ Replica      │
                        │ (Read-only)  │
                        └──────────────┘
```

### CI/CD Pipeline (GitHub Actions)

```
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│  Commit  │───►│   Lint   │───►│   Test   │───►│  Build   │
│  Push    │    │  & Type  │    │  (Vitest │    │  Docker  │
│          │    │  Check   │    │  + E2E)  │    │  Images  │
└──────────┘    └──────────┘    └──────────┘    └──────────┘
                                                    │
                                                    ▼
                                              ┌──────────┐
                                              │  Deploy  │
                                              │  Staging │
                                              └────┬─────┘
                                                   │
                                                   ▼
                                              ┌──────────┐
                                              │   E2E    │
                                              │  Tests   │
                                              │ (Staging)│
                                              └────┬─────┘
                                                   │
                                                   ▼
                                              ┌──────────┐
                                              │  Deploy  │
                                              │ Production│
                                              └──────────┘
```

---

## 11. MVP Scope

### Phase 1 — MVP (Semaines 1-8)

| Priorité | Feature | Backend | Frontend | Justification MVP |
|---|---|---|---|---|
| **P0** | Auth (email + Google) | Auth module | Login/Register pages | Bloquant pour tout |
| **P0** | CRUD Propriétés | Properties module | Property form + detail | Cœur du produit |
| **P0** | Recherche basique | Search module | Search page + filters | Découverte |
| **P0** | Réservation | Bookings module | Booking flow | Transaction |
| **P0** | Paiement (Stripe) | Payments module | Checkout | Monétisation |
| **P1** | Profil utilisateur | Users/Profiles | Profile page | Confiance |
| **P1** | Upload images | Media module | Image uploader | Annonces attractives |
| **P1** | Dashboard hôte | Properties + Stats | Host dashboard | Gestion annonces |
| **P1** | Calendrier dispo | Availability | Calendar UI | Gestion dates |
| **P2** | Avis | Reviews module | Review form + display | Réputation |
| **P2** | Messagerie basique | Messages module | Chat UI | Communication |
| **P3** | Email notifications | Notification, worker | N/A (backend) | Confirmation |
| **P3** | Admin basique | Admin module | Admin panel | Modération |

**MVP = Semaine 6 → Livraison P0 + P1**

### Ce qui est HORS MVP

- OAuth Apple/Facebook
- Wishlists / Favoris
- Payouts automatiques
- Recherche avancée (full-text, géospatiale)
- Notifications push / SMS
- Multi-langue (i18n)
- 2FA
- Analytics avancés
- Litiges et disputes
- Application mobile native (React Native / Flutter)

---

## 12. Development Roadmap

### Sprint Plan

```
Sprint 0 (Semaine 1) — Foundation
├── Setup monorepo (Turborepo + pnpm)
├── Docker Compose (PostgreSQL + Redis + MinIO)
├── Next.js 15 scaffold + TailwindCSS + shadcn/ui
├── NestJS scaffold + Prisma + modules core
├── CI pipeline (GitHub Actions)
└── Convention de code (ESLint, Prettier, Biome)

Sprint 1 (Semaine 2) — Auth & Users
├── Auth module (register, login, refresh, logout)
├── JWT + Redis session
├── OAuth Google
├── Users module + Profiles
├── Auth screens (Next.js)
└── Tests auth flow

Sprint 2 (Semaine 3) — Properties (Backend)
├── Properties CRUD module
├── Media module (S3/MinIO upload)
├── Availability + Calendar module
├── Pricing module (base price, seasonal)
├── Prisma migrations
└── Tests

Sprint 3 (Semaine 4) — Properties (Frontend)
├── Property creation wizard (multi-step form)
├── Property detail page
├── Image gallery + uploader
├── Calendar + pricing UI
├── Dashboard hôte (list propriétés)
└── Tests E2E

Sprint 4 (Semaine 5) — Search & Discovery
├── Search module (filtres, pagination)
├── Search page (filters sidebar, results grid)
├── Property cards + map preview
├── Redis cache for search
└── Tests

Sprint 5 (Semaine 6) — Bookings & Payments
├── Bookings module
├── Payments module (Stripe)
├── Booking flow (sélection dates → paiement → confirmation)
├── Booking management (guest + host)
├── Webhooks Stripe
└── MVP Launch 🚀

Sprint 6 (Semaine 7) — Reviews & Messages
├── Reviews module
├── Messages module (conversations, real-time)
├── Review UI + stars
├── Chat UI
└── Tests

Sprint 7 (Semaine 8) — Polish & Admin
├── Admin module (users, properties, moderation)
├── Notifications module (email + in-app)
├── Performance optimization
├── Error handling + monitoring
└── Déploiement production

Sprint 8+ (Post-MVP) — Scale
├── Wishlists
├── Payouts système
├── Recherche full-text (PostgreSQL FTS)
├── Realtime notifications (WebSockets)
├── i18n (français, anglais)
├── SEO optimization
├── Performance (Lighthouse > 90)
├── Load testing + scaling
└── Application mobile (React Native)
```

---

## 13. Scalable Future Architecture

### Évolution vers les Microservices

Quand le monolithe modularisé atteint ses limites (typiquement 10-15k utilisateurs actifs ou 5+ équipes):

```
Phase 1                    Phase 2                    Phase 3
Modular Monolith    →    Domain Services        →    Fully Distributed
                         (2-3 services)               (6-8 services)

┌──────────────┐       ┌──────────────┐          ┌──────────────┐
│   Monolith   │       │  Auth Svc    │          │  Auth Svc    │
│              │       │  (standalone)│          │              │
│  Auth        │       └──────────────┘          │  API Gateway │
│  Properties  │                                  │  (Kong/     │
│  Bookings    │       ┌──────────────┐          │   Envoy)    │
│  Payments    │       │  Property    │          └──────┬───────┘
│  Reviews     │       │  Service     │                 │
│  Messages    │       └──────────────┘       ┌─────────┼─────────┐
│  Search      │                               ▼         ▼         ▼
│  ...         │       ┌──────────────┐  ┌────────┐ ┌────────┐ ┌────────┐
└──────────────┘       │  Booking     │  │ Auth   │ │Booking │ │Payment │
                       │  Service     │  │ Service│ │Service │ │Service │
                       └──────────────┘  └────────┘ └────────┘ └────────┘
                                            │
                       ┌──────────────┐     ▼
                       │  Search      │  ┌────────┐ ┌────────┐ ┌────────┐
                       │  Service     │  │Property│ │ Search │ │ Notif  │
                       └──────────────┘  │Service │ │Service │ │Service │
                                          └────────┘ └────────┘ └────────┘
```

### Stratégie d'Extraction

```
1. Auth Service
   - Premier à sortir (surface d'attaque critique)
   - Communique via JWT (stateless)
   
2. Search Service
   - Charge CPU intensive (full-text, géospatial)
   - Bénéficie de scaling indépendant
   
3. Payment Service
   - PCI-DSS scope réduit
   - Isolation des données sensibles
   
4. Media Service
   - Upload/optimisation lourde
   - Scaling indépendant pour pics d'upload
   
5. Notification Service
   - Async, queue-based
   - Multi-canal (email, push, SMS)
   
6. Booking + Payment → "Booking Service"
   - Transactionnel, besoin de cohérence forte
   - Saga pattern pour transactions distribuées
```

### Event Sourcing & CQRS (Future)

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Command    │     │  Event      │     │  Query      │
│  Service    │────►│  Store      │────►│  Service    │
│  (write)    │     │  (Kafka/    │     │  (read)     │
│             │     │   EventStore)│     │             │
│  MongoDB    │     │             │     │  Elasticsearch│
│  Prisma DB  │     │             │     │  Redis       │
└─────────────┘     └─────────────┘     └─────────────┘
```

### Observabilité (Phase Scale)

```yaml
Stack d'observabilité:
- Métriques: Prometheus + Grafana
- Logs: Loki + Grafana / ELK Stack
- Tracing: OpenTelemetry + Jaeger
- Alerting: Alertmanager + PagerDuty
- APM: Sentry (erreurs) + Datadog (perf)
```

### Scaling Targets

| Métrique | MVP (Monolith) | Scale (Microservices) |
|---|---|---|
| Utilisateurs | < 10 000 | 100 000+ |
| Propriétés | < 1 000 | 10 000+ |
| Requêtes/s API | < 100 | 5 000+ |
| Base de données | 1 instance PostgreSQL | RDS + Read Replicas + Sharding |
| Cache | 1 Redis instance | Redis Cluster (6 nodes) |
| Stockage | MinIO (dev) → S3 | S3 + CloudFront CDN |
| Frontend | Vercel | Vercel Enterprise / Self-hosted |
| CI/CD Temps | < 10 min | < 20 min avec caching layer |
| Déploiement | Docker Compose | Kubernetes (EKS / GKE) |

---

## Décisions Architecturales Clés (ADR)

| ID | Décision | Rationale |
|---|---|---|
| ADR-001 | Monolithe modulaire > Microservices | Startup: vélocité > scalabilité. Chemin clair vers microservices. |
| ADR-002 | PostgreSQL avec PostGIS > MongoDB | Relations complexes, géospatial natif, transactions ACID. |
| ADR-003 | Prisma > TypeORM | Type safety, migrations robustes, DX supérieure. |
| ADR-004 | Redis > In-memory cache | Session partagée, rate limiting, queues, persistence optionnelle. |
| ADR-005 | Next.js App Router > Pages Router | RSC, streaming SSR, Server Actions, patterns modernes. |
| ADR-006 | Zod > class-validator | Tree-shakable, TypeScript-first, partageable front/back. |
| ADR-007 | BullMQ > Bull | Redis cluster support, TypeScript natif, meilleure DX. |
| ADR-008 | Stripe > Paystack (initial) | API mature, connect, checkout hosted, scaling mondial. |
| ADR-009 | TanStack Query > Redux Toolkit | État serveur géré, caching, dedup, pas de boilerplate. |
| ADR-010 | Turborepo > Nx | Configuration minimale, excellent caching, pnpm native. |

---

*Document signé par Winston — Architecte Système*  
*Date: 2026-05-14*  
*Version: 1.0*
