# Schéma Prisma — Plateforme de Location Touristique

> **Moteur:** PostgreSQL 16 + PostGIS  
> **ORM:** Prisma 5+  
> **IDs:** UUID v7 (time-ordered)  
> **Soft delete:** Toutes les entités métier  
> **Locale:** Sénégal / Afrique de l'Ouest (XOF, FCFA)

---

## 1. Bases PostgreSQL

```sql
-- Extensions requises
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "btree_gin";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- Fonction pour UUID v7 (time-ordered, friendly with B-tree)
CREATE OR REPLACE FUNCTION uuid_generate_v7()
RETURNS uuid
AS $$
  SELECT encode(
    set_byte(
      set_byte(
        overlay(
          gen_random_bytes(16) placing substring(int8send(floor(extract(epoch from clock_timestamp()) * 1000)::bigint) from 1 for 6)
          from 1 for 6
        ),
        6, (b'0111'::bit(4)::int << 4) | (get_byte(gen_random_bytes(16), 6) & 15)
      ),
      8, (b'10'::bit(2)::int << 6) | (get_byte(gen_random_bytes(16), 8) & 63)
    ),
    'hex'
  )::uuid;
$$ LANGUAGE plpgsql VOLATILE;
```

---

## 2. Schéma Prisma Complet

```prisma
generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["postgis", "fullTextSearch", "typedSql"]
  binaryTargets   = ["native", "linux-musl"]
}

datasource db {
  provider   = "postgresql"
  url        = env("DATABASE_URL")
  extensions = [postgis, btree_gin, btree_gist, uuid_ossp]
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ENUMS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

enum UserRole {
  GUEST
  HOST
  ADMIN
  SUPER_ADMIN
}

enum UserVerificationStatus {
  UNVERIFIED
  EMAIL_VERIFIED
  PHONE_VERIFIED
  FULLY_VERIFIED // email + phone + identity document
}

enum PropertyStatus {
  DRAFT
  PENDING_REVIEW   // En attente de modération admin
  PUBLISHED
  UNPUBLISHED      // Désactivé par l'hôte
  SUSPENDED        // Suspendu par l'admin
  REJECTED         // Rejeté par l'admin
}

enum BookingStatus {
  PENDING          // En attente de confirmation hôte
  PRE_AUTHORIZED   // Paiement autorisé, en attente confirmation
  CONFIRMED        // Confirmé par l'hôte
  CANCELLED        // Annulé (remboursement selon politique)
  COMPLETED        // Séjour terminé (déclenche paiement hôte)
  REFUNDED         // Remboursé intégralement
  PARTIALLY_REFUNDED
  DISPUTED         // En litige
  NO_SHOW          // Voyageur non présenté
}

enum PaymentStatus {
  PENDING
  REQUIRES_ACTION  // 3D Secure / action client requise
  PROCESSING
  AUTHORIZED       // Fond bloqués, pas encore capturés
  CAPTURED         // Fond débités
  PARTIALLY_REFUNDED
  REFUNDED
  FAILED
  DISPUTED         // Chargeback Stripe
}

enum PayoutStatus {
  PENDING
  IN_TRANSIT
  PAID
  FAILED
  CANCELLED
}

enum ReviewStatus {
  PENDING
  PUBLISHED
  HIDDEN
  REMOVED_BY_ADMIN
}

enum CancellationPolicy {
  FLEXIBLE   // Remboursement total -24h, 50% ensuite
  MODERATE   // Remboursement total -5j, 50% -24h
  STRICT     // 50% -7j, 25% -24h, rien ensuite
  SUPER_STRICT // 50% -30j, rien ensuite
}

enum DisputeStatus {
  OPEN
  UNDER_REVIEW
  RESOLVED_HOST
  RESOLVED_GUEST
  RESOLVED_SPLIT
  CANCELLED
}

enum ReportReason {
  INAPPROPRIATE_CONTENT
  FAKE_LISTING
  SCAM
  HARASSMENT
  SAFETY_CONCERN
  POLICY_VIOLATION
  OTHER
}

enum NotificationChannel {
  IN_APP
  EMAIL
  SMS
  PUSH
}

enum NotificationPriority {
  LOW
  NORMAL
  HIGH
  URGENT
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// USER DOMAIN
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

model User {
  id                String   @id @default(uuid()) @db.Uuid
  email             String   @unique
  phone             String?
  passwordHash      String?  // Nullable for OAuth-only users
  role              UserRole @default(GUEST)
  verificationStatus UserVerificationStatus @default(UNVERIFIED)
  isSuperhost       Boolean  @default(false)

  // Security
  lastLoginAt       DateTime?
  failedLoginAttempts Int    @default(0)
  lockedUntil       DateTime?
  twoFactorSecret   String?
  twoFactorEnabled  Boolean  @default(false)
  passwordChangedAt DateTime?
  refreshTokenHash  String?  // Hashed refresh token for rotation

  // Relations
  profile              Profile?
  identities           Identity[]
  ownedProperties      Property[]       @relation("PropertyOwner")
  bookingsAsGuest      Booking[]        @relation("BookingGuest")
  bookingsAsHost       Booking[]        @relation("BookingHost") // via property
  reviewsReceived      Review[]         @relation("ReviewTarget")
  reviewsAuthored       Review[]         @relation("ReviewAuthor")
  conversationsAsOwner  Conversation[]   @relation("ConversationOwner")
  conversationsAsParticipant Conversation[] @relation("ConversationParticipant")
  messages             Message[]
  wishlists            Wishlist[]
  notifications        Notification[]
  paymentMethods       PaymentMethod[]
  payoutMethods        PayoutMethod[]
  payouts              Payout[]
  reportsCreated       Report[]         @relation("ReportAuthor")
  reportsTargeted      Report[]         @relation("ReportTarget")
  moderationActions    ModerationAction[] @relation("Moderator")
  auditLogs            AuditLog[]
  searchQueries        SearchQuery[]

  // Soft delete + timestamps
  deletedAt DateTime?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Performance indexes
  @@index([email])
  @@index([role])
  @@index([verificationStatus])
  @@index([isSuperhost])
  @@index([createdAt])
  @@index([deletedAt])
  @@index([email, deletedAt])
  @@map("users")
}

model Profile {
  id            String  @id @default(uuid()) @db.Uuid
  userId        String  @unique @db.Uuid
  user          User    @relation(fields: [userId], references: [id], onDelete: Cascade)

  // Identity
  firstName     String
  lastName      String
  displayName   String?
  bio           String?
  tagline       String?  // "Superhost · Dakar"
  avatarUrl     String?
  bannerUrl     String?

  // Location
  language      String  @default("fr")
  currency      String  @default("XOF")
  timezone      String  @default("Africa/Dakar")

  // Demographics
  birthday      DateTime? @db.Date
  gender        String?

  // Address
  street        String?
  city          String?
  stateProvince String?
  zipCode       String?
  country       String  @default("SN")

  // Host metrics (denormalized for performance)
  hostedSince         DateTime?
  isSuperhost         Boolean @default(false)
  responseRate        Float?   // 0.0 - 100.0
  responseTimeMinutes Int?     // Temps de réponse moyen
  totalReviews        Int      @default(0)
  totalProperties     Int      @default(0)
  totalBookings       Int      @default(0)
  totalEarnings       Decimal? @db.Decimal(12, 2)
  averageRating       Float?   // 0.0 - 5.0

  // Guest metrics
  totalTrips          Int      @default(0)
  totalReviewsGiven   Int      @default(0)

  // Verification badges
  hasEmailVerified    Boolean  @default(false)
  hasPhoneVerified    Boolean  @default(false)
  hasIdentityVerified Boolean  @default(false)

  // Identity document (KYC)
  identityDocType     String?  // passport, national_id, drivers_license
  identityDocUrl      String?
  identityVerifiedAt  DateTime?

  // Emergency contact
  emergencyName       String?
  emergencyPhone      String?

  // Timestamps
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([city, country])
  @@index([averageRating])
  @@index([isSuperhost])
  @@index([displayName], type: Gin)
  @@map("profiles")
}

model Identity {
  id         String   @id @default(uuid()) @db.Uuid
  userId     String   @db.Uuid
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  provider   String   // google, apple, facebook, linkedin
  providerId String   // ID unique chez le provider
  email      String?
  avatarUrl  String?
  rawProfile Json?    // Payload brut OAuth

  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  @@unique([provider, providerId])
  @@index([userId])
  @@index([email])
  @@map("identities")
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// PROPERTY DOMAIN
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

model Property {
  id          String         @id @default(uuid()) @db.Uuid
  ownerId     String         @db.Uuid
  owner       User           @relation("PropertyOwner", fields: [ownerId], references: [id])
  status      PropertyStatus @default(DRAFT)
  slug        String         @unique

  // Basic info
  title       String
  description String         @db.Text
  propertyType String         // apartment, house, villa, studio, room, guesthouse
  roomType    String         // entire_place, private_room, shared_room

  // Capacity
  maxGuests   Int
  bedrooms    Int
  beds        Int
  bathrooms   Int

  // Location
  address     String
  apartment   String?        // Appartement numéro
  city        String
  stateProvince String?
  zipCode     String?
  country     String         @default("SN")
  lat         Float?
  lng         Float?
  location    Unsupported("geometry(Point, 4326)")? // PostGIS — pour requêtes de proximité

  // What3Words / Plus Codes
  what3Words  String?

  // Pricing
  basePrice     Decimal       @db.Decimal(10, 2)  // Prix par nuit en XOF
  currency      String        @default("XOF")
  cleaningFee   Decimal?      @db.Decimal(10, 2)
  securityDeposit Decimal?    @db.Decimal(10, 2)
  weekendPrice  Decimal?      @db.Decimal(10, 2)  // Surcharge week-end
  weeklyDiscount Decimal?     @db.Decimal(5, 2)   // Pourcentage
  monthlyDiscount Decimal?    @db.Decimal(5, 2)   // Pourcentage
  minNights     Int           @default(1)
  maxNights     Int?          // Null = pas de limite

  // Policies
  cancellationPolicy CancellationPolicy @default(FLEXIBLE)
  instantBook        Boolean  @default(false)
  selfCheckIn        Boolean  @default(false)
  checkInTime        String   @default("15:00") // Format HH:mm
  checkOutTime       String   @default("11:00")

  // House rules
  allowPets      Boolean  @default(false)
  allowSmoking   Boolean  @default(false)
  allowParties   Boolean  @default(false)
  allowChildren  Boolean  @default(true)
  houseRules     String?  @db.Text

  // Statistics (denormalized for read performance)
  ratingAvg      Float?
  reviewCount    Int      @default(0)
  viewsCount     Int      @default(0)
  bookingCount   Int      @default(0)
  revenueTotal   Decimal? @db.Decimal(14, 2)
  wishlistCount  Int      @default(0)

  // Relations
  media          PropertyMedia[]
  amenities      PropertyAmenity[]
  availability   Availability[]
  seasonalPricing SeasonalPricing[]
  bookings       Booking[]
  reviews        Review[]
  wishlistItems  WishlistItem[]
  conversations  Conversation[]
  reports        Report[]

  // Soft delete + timestamps
  publishedAt   DateTime?
  lastBookedAt  DateTime?
  deletedAt     DateTime?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  // ─── INDEXES ────────────────────────────────────────
  // Note: GIST index on `location` is created via raw SQL (see section 3)
  @@index([ownerId])
  @@index([slug])
  @@index([status])
  @@index([city, country])
  @@index([propertyType])
  @@index([roomType])
  @@index([basePrice])
  @@index([ratingAvg])
  @@index([bookingCount])
  @@index([createdAt])
  @@index([publishedAt])
  @@index([lat, lng])
  @@index([deletedAt])
  // Full-text search index via raw SQL
  @@map("properties")
}

model PropertyMedia {
  id         String   @id @default(uuid()) @db.Uuid
  propertyId String   @db.Uuid
  property   Property @relation(fields: [propertyId], references: [id], onDelete: Cascade)

  url        String
  blurHash   String?  // Pour les placeholders de chargement
  alt        String?
  width      Int?
  height     Int?
  size       Int?     // Bytes
  mimeType   String
  isCover    Boolean  @default(false)
  sortOrder  Int      @default(0)
  isVideo    Boolean  @default(false)

  createdAt  DateTime @default(now())

  @@index([propertyId])
  @@index([propertyId, isCover])
  @@index([propertyId, sortOrder])
  @@map("property_media")
}

model Amenity {
  id          String   @id @default(uuid()) @db.Uuid
  name        String   @unique
  nameFr      String?  // Traduction française
  icon        String?  // Nom d'icône Lucide/Feather
  category    String?  // essential, safety, kitchen, parking, entertainment, outdoor, accessibility, services

  properties  PropertyAmenity[]

  createdAt   DateTime @default(now())

  @@index([category])
  @@map("amenities")
}

model PropertyAmenity {
  propertyId String
  property   Property @relation(fields: [propertyId], references: [id], onDelete: Cascade)
  amenityId  String
  amenity    Amenity  @relation(fields: [amenityId], references: [id], onDelete: Cascade)

  @@id([propertyId, amenityId])
  @@map("property_amenities")
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// AVAILABILITY CALENDAR SYSTEM
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// Strategy: Date-level granularity with sparse storage.
// Only dates with specific state are stored.
// Default: all dates are available at basePrice.

model Availability {
  id         String   @id @default(uuid()) @db.Uuid
  propertyId String   @db.Uuid
  property   Property @relation(fields: [propertyId], references: [id], onDelete: Cascade)

  date       DateTime @db.Date
  isAvailable Boolean @default(true)
  price      Decimal? @db.Decimal(10, 2) // Override price for this date (null = use default)
  minNights  Int?     // Override minimum nights (null = use property default)
  notes      String?  // Host notes (internal)

  // Track source for audit
  source     String   @default("manual") // manual, seasonal_pricing, bulk_update, ical_import

  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  @@unique([propertyId, date])
  @@index([propertyId])
  @@index([date])
  @@index([isAvailable])
  @@index([propertyId, date, isAvailable]) // 🔥 Most queried: find available dates for a property
  @@index([propertyId, date])              // 🔥 UI calendar load
  @@index([date, isAvailable])             // Query: which properties are free on date X
  @@map("availability")
}

model SeasonalPricing {
  id         String   @id @default(uuid()) @db.Uuid
  propertyId String   @db.Uuid
  property   Property @relation(fields: [propertyId], references: [id], onDelete: Cascade)

  name       String   // "Haute saison", "Noël", "Tabaski"
  startDate  DateTime @db.Date
  endDate    DateTime @db.Date
  price      Decimal  @db.Decimal(10, 2)
  minNights  Int?     @default(1)
  isActive   Boolean  @default(true)

  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  @@index([propertyId])
  @@index([startDate, endDate])
  @@index([isActive])
  @@index([propertyId, startDate, endDate, isActive]) // 🔥 Lookup active seasonal rules
  @@map("seasonal_pricing")
}

// Blocked dates are stored as individual Availability records with isAvailable=false
// Long-term blocks (>31 days) are stored here for efficiency:
model AvailabilityBlock {
  id         String   @id @default(uuid()) @db.Uuid
  propertyId String   @db.Uuid
  property   Property @relation(fields: [propertyId], references: [id], onDelete: Cascade)

  startDate  DateTime @db.Date
  endDate    DateTime @db.Date
  reason     String?  // "maintenance", "owner_stay", "blocked"
  createdAt  DateTime @default(now())

  @@index([propertyId])
  @@index([startDate, endDate])
  @@index([propertyId, startDate, endDate])
  @@map("availability_blocks")
}

// iCal sync for multi-platform hosts (Airbnb, Booking.com, etc.)
model ICalConnection {
  id          String   @id @default(uuid()) @db.Uuid
  propertyId  String   @db.Uuid
  property    Property @relation(fields: [propertyId], references: [id], onDelete: Cascade)

  url         String
  name        String   // "Airbnb", "Booking.com"
  lastSyncedAt DateTime?
  isActive    Boolean  @default(true)
  importedAs  String   // "unavailable" or "blocked"

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([propertyId])
  @@map("ical_connections")
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// BOOKING DOMAIN
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// ┌────────────────────────────────────────────────────────────┐
// │                    BOOKING STATE MACHINE                    │
// │                                                             │
// │  PENDING ──► CONFIRMED ──► COMPLETED                       │
// │     │            │              │                           │
// │     │            ├──► CANCELLED │                           │
// │     │            │              ├──► DISPUTED               │
// │     │            │              │                           │
// │     └──► CANCELLED              └──► REFUNDED              │
// │                                                             │
// │  NO_SHOW ──► COMPLETED (host paid, guest not refunded)     │
// └────────────────────────────────────────────────────────────┘

model Booking {
  id          String        @id @default(uuid()) @db.Uuid
  propertyId  String        @db.Uuid
  property    Property      @relation(fields: [propertyId], references: [id])
  guestId     String        @db.Uuid
  guest       User          @relation("BookingGuest", fields: [guestId], references: [id])
  status      BookingStatus @default(PENDING)
  bookingCode String        @unique // Code lisible: "BK-2026-05A3" pour le support

  // Stay details
  checkIn     DateTime      @db.Date
  checkOut    DateTime      @db.Date
  guestsCount Int           @default(1)
  nightsCount Int

  // Pricing snapshot (immutable — what was agreed)
  nightlyPrice    Decimal   @db.Decimal(10, 2)
  cleaningFee     Decimal?  @db.Decimal(10, 2)
  serviceFee      Decimal   @db.Decimal(10, 2)
  taxesAmount     Decimal?  @db.Decimal(10, 2)
  subtotal        Decimal   @db.Decimal(10, 2) // nightlyPrice * nights + cleaningFee
  totalAmount     Decimal   @db.Decimal(10, 2) // subtotal + serviceFee + taxes
  currency        String    @default("XOF")
  discountAmount  Decimal?  @db.Decimal(10, 2)
  discountCode    String?

  // Host payout info (denormalized)
  hostEarnings    Decimal?  @db.Decimal(10, 2) // totalAmount - serviceFee - taxes
  hostPayoutId    String?   @db.Uuid // Reference to payout once paid

  // Cancellation
  cancelledAt     DateTime?
  cancelledBy     String?   // guest, host, admin, system
  cancellationReason String? @db.Text
  refundAmount    Decimal?  @db.Decimal(10, 2)
  cancellationPolicy CancellationPolicy // Snapshot of policy at time of booking

  // Confirmation
  confirmedAt     DateTime?
  hostMessage     String?   @db.Text // Message de l'hôte au moment de la confirmation

  // Completion
  completedAt     DateTime?

  // No-show
  noShowAt        DateTime?

  // Guest communication
  guestMessage    String?   @db.Text
  guestPhone      String?   // Contact d'urgence partagé après confirmation

  // Relations
  payment         Payment?
  review          Review?   // Guest's review of property
  reviewOfGuest   Review?   // Host's review of guest @relation("HostReview")
  messages        Message[]
  dispute         Dispute?

  // Soft delete + timestamps
  deletedAt DateTime?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // ─── INDEXES ────────────────────────────────────────
  @@index([propertyId])
  @@index([guestId])
  @@index([status])
  @@index([bookingCode])
  @@index([checkIn, checkOut])
  @@index([propertyId, status])
  @@index([guestId, status])
  @@index([propertyId, checkIn, checkOut, status])  // 🔥 Concurrency check
  @@index([createdAt])
  @@index([deletedAt])
  @@index([confirmedAt])
  @@map("bookings")
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// PAYMENT DOMAIN
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// ┌────────────────────────────────────────────────────────────┐
// │                    PAYMENT FLOW                            │
// │                                                             │
// │  1. Booking created         → PaymentIntent (Stripe)        │
// │  2. Guest completes payment → PaymentIntent.authorized      │
// │  3. Host confirms booking   → PaymentIntent.capture         │
// │     (24h before check-in)                                  │
// │  4. Day after check-out     → Capture completed             │
// │  5. Payout to host          → Stripe Transfer (7j after)   │
// │  6. Security deposit        → Released 7d after checkout    │
// └────────────────────────────────────────────────────────────┘

model Payment {
  id              String        @id @default(uuid()) @db.Uuid
  bookingId       String        @unique @db.Uuid
  booking         Booking       @relation(fields: [bookingId], references: [id], onDelete: Cascade)
  status          PaymentStatus @default(PENDING)
  type            String        @default("booking") // booking, deposit, refund, payout

  // Stripe references
  stripePaymentIntentId String?  @unique
  stripeChargeId        String?
  stripeRefundId        String?
  stripeTransferId      String?  // When host is paid out
  stripeDisputeId       String?

  // Payment method
  paymentMethodId String?   @db.Uuid
  paymentMethod   PaymentMethod? @relation(fields: [paymentMethodId], references: [id])
  paymentMethodType String? // card, mobile_money, stripe_link

  // Amounts
  amount          Decimal   @db.Decimal(12, 2)
  currency        String    @default("XOF")
  fee             Decimal   @db.Decimal(12, 2) // Plateforme fee
  netAmount       Decimal   @db.Decimal(12, 2) // amount - fee
  refundAmount    Decimal?  @db.Decimal(12, 2)

  // Timing
  authorizedAt    DateTime?
  capturedAt      DateTime?
  refundedAt      DateTime?
  failedAt        DateTime?
  failureReason   String?   @db.Text

  // Metadata
  metadata        Json?     // Flexible: browser info, risk score, etc.
  idempotencyKey  String?   @unique // Prevent double charges

  // Soft delete + timestamps
  deletedAt DateTime?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([bookingId])
  @@index([status])
  @@index([stripePaymentIntentId])
  @@index([stripeChargeId])
  @@index([createdAt])
  @@index([paymentMethodId])
  @@index([status, createdAt])
  @@map("payments")
}

model PaymentMethod {
  id              String   @id @default(uuid()) @db.Uuid
  userId          String   @db.Uuid
  user            User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  type            String   // card, orange_money, wave, free_money
  provider        String?  // stripe, orange, wave

  // Card details (tokenized, never raw)
  last4           String?
  brand           String?  // visa, mastercard, etc.
  expMonth        Int?
  expYear         Int?
  network         String?  // OrangeMoney, Wave, FreeMoney

  // Stripe reference
  stripeMethodId  String?  @unique
  stripeCustomerId String?

  isDefault       Boolean  @default(false)
  isExpired       Boolean  @default(false)
  billingDetails  Json?    // name, address, email

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([userId])
  @@index([userId, isDefault])
  @@index([type])
  @@map("payment_methods")
}

model PayoutMethod {
  id              String   @id @default(uuid()) @db.Uuid
  userId          String   @db.Uuid
  user            User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  type            String   // bank_account, orange_money, wave, stripe_connect
  isDefault       Boolean  @default(false)

  // Bank
  bankName        String?
  bankCode        String?
  accountNumber   String?  // Encrypted at application level
  accountName     String?
  iban            String?
  swift           String?

  // Mobile money
  phoneNumber     String?
  network         String?  // orange, wave, free

  // Stripe Connect
  stripeAccountId String?  @unique
  stripeConnected  Boolean @default(false)

  // Status
  isVerified      Boolean  @default(false)
  verifiedAt      DateTime?

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([userId])
  @@index([userId, isDefault])
  @@map("payout_methods")
}

model Payout {
  id              String        @id @default(uuid()) @db.Uuid
  userId          String        @db.Uuid
  user            User          @relation(fields: [userId], references: [id])
  payoutMethodId  String        @db.Uuid
  payoutMethod    PayoutMethod  @relation(fields: [payoutMethodId], references: [id])
  status          PayoutStatus  @default(PENDING)

  // Booking IDs included
  bookingIds      String[]      // Array of UUIDs
  amount          Decimal       @db.Decimal(12, 2)
  currency        String        @default("XOF")
  fee             Decimal?      @db.Decimal(12, 2)
  netAmount       Decimal       @db.Decimal(12, 2)

  // Stripe
  stripeTransferId String?      @unique
  stripePayoutId  String?

  // Local mobile money reference
  transactionRef  String?       // Référence Wave/Orange Money
  providerResponse Json?        // Raw response from payment provider

  // Timing
  periodStart     DateTime      // Début de la période de payout
  periodEnd       DateTime
  requestedAt     DateTime      @default(now())
  processedAt     DateTime?
  completedAt     DateTime?
  failedReason    String?       @db.Text

  // Auto or manual
  isAutomatic     Boolean       @default(true)

  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  @@index([userId])
  @@index([status])
  @@index([requestedAt])
  @@index([userId, status])
  @@map("payouts")
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// REVIEW SYSTEM (DUAL-SIDED)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// Both reviews are created simultaneously but hidden from each party
// until both are submitted OR 14 days have passed (whichever comes first).

model Review {
  id          String       @id @default(uuid()) @db.Uuid
  bookingId   String       @unique @db.Uuid
  booking     Booking      @relation(fields: [bookingId], references: [id], onDelete: Cascade)

  // Author is either GUEST or HOST
  authorId    String       @db.Uuid
  author      User         @relation("ReviewAuthor", fields: [authorId], references: [id])
  targetId    String       @db.Uuid
  target      User         @relation("ReviewTarget", fields: [targetId], references: [id])

  // If the guest is reviewing a property (vs reviewing a guest)
  propertyId  String?      @db.Uuid
  property    Property?    @relation(fields: [propertyId], references: [id])
  reviewType  String       // guest_to_property, host_to_guest

  // Moderation
  status      ReviewStatus @default(PENDING)
  moderatedBy String?      @db.Uuid // Admin who moderated
  moderatedAt DateTime?
  moderationReason String? @db.Text

  // Ratings (1-5 scale, whole numbers for simplicity, .5 increments supported)
  accuracy        Int?     // How accurate was the listing?
  communication   Int?     // How was communication?
  cleanliness     Int?     // Cleanliness of property
  location        Int?     // Location accuracy
  checkIn         Int?     // Check-in experience
  value           Int?     // Value for money
  overallRating   Int      // Overall (1-5)

  // For host reviewing guest
  respectHouseRules Int?   // 1-5
  communicationGrade Int?  // 1-5
  cleanlinessGrade   Int?  // 1-5

  // Content
  title         String?
  comment       String     @db.Text
  hostReply     String?    @db.Text
  hostRepliedAt DateTime?
  isUpdated     Boolean    @default(false)
  updatedComment String?   @db.Text

  // Both published flag
  isPublished   Boolean    @default(false)
  publishedAt   DateTime?

  // Soft delete + timestamps
  deletedAt DateTime?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // ─── INDEXES ────────────────────────────────────────
  @@index([bookingId])
  @@index([authorId])
  @@index([targetId])
  @@index([propertyId])
  @@index([status])
  @@index([overallRating])
  @@index([reviewType])
  @@index([propertyId, status])
  @@index([targetId, status])
  @@index([createdAt])
  @@index([deletedAt])
  @@map("reviews")
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// MESSAGING SYSTEM
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

model Conversation {
  id            String    @id @default(uuid()) @db.Uuid
  propertyId    String?   @db.Uuid
  property      Property? @relation(fields: [propertyId], references: [id])
  bookingId     String?   @db.Uuid
  booking       Booking?  @relation(fields: [bookingId], references: [id])

  ownerId       String    @db.Uuid  // Host (initiator of the listing)
  owner         User      @relation("ConversationOwner", fields: [ownerId], references: [id])
  participantId String    @db.Uuid  // Guest
  participant   User      @relation("ConversationParticipant", fields: [participantId], references: [id])

  // Denormalized for sorted list queries
  lastMessageAt DateTime?
  lastMessageContent String? @db.Text
  lastMessageSenderId String? @db.Uuid

  // Unread counts
  ownerUnreadCount       Int  @default(0)
  participantUnreadCount Int  @default(0)

  // Soft delete (archive)
  deletedAt DateTime?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // ─── INDEXES ────────────────────────────────────────
  @@index([ownerId])
  @@index([participantId])
  @@index([propertyId])
  @@index([bookingId])
  @@index([lastMessageAt])
  @@index([ownerId, lastMessageAt])       // 🔥 Host inbox sorted by recency
  @@index([participantId, lastMessageAt]) // 🔥 Guest inbox sorted by recency
  @@index([deletedAt])
  @@map("conversations")
}

model Message {
  id              String       @id @default(uuid()) @db.Uuid
  conversationId  String       @db.Uuid
  conversation    Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  senderId        String       @db.Uuid
  sender          User         @relation(fields: [senderId], references: [id])
  content         String       @db.Text
  messageType     String       @default("text") // text, image, system (booking update)

  // Read receipt
  readAt          DateTime?
  deliveredAt     DateTime?

  // Edit history
  isEdited        Boolean      @default(false)
  editedAt        DateTime?
  editHistory     Json?        // Previous content versions

  // Soft delete (unsend)
  deletedAt       DateTime?
  createdAt       DateTime     @default(now())
  updatedAt       DateTime     @updatedAt

  // ─── INDEXES ────────────────────────────────────────
  @@index([conversationId])
  @@index([conversationId, createdAt])   // 🔥 Load messages paginated
  @@index([senderId])
  @@index([createdAt])
  @@map("messages")
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// WISHLIST DOMAIN
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

model Wishlist {
  id        String        @id @default(uuid()) @db.Uuid
  userId    String        @db.Uuid
  user      User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  name      String
  isPublic  Boolean       @default(false)
  items     WishlistItem[]

  deletedAt DateTime?
  createdAt DateTime      @default(now())
  updatedAt DateTime      @updatedAt

  @@index([userId])
  @@index([userId, name])
  @@map("wishlists")
}

model WishlistItem {
  id          String   @id @default(uuid()) @db.Uuid
  wishlistId  String   @db.Uuid
  wishlist    Wishlist @relation(fields: [wishlistId], references: [id], onDelete: Cascade)
  propertyId  String   @db.Uuid
  property    Property @relation(fields: [propertyId], references: [id], onDelete: Cascade)
  note        String?  // Note personnelle
  addedAt     DateTime @default(now())

  @@unique([wishlistId, propertyId])
  @@index([wishlistId])
  @@index([propertyId])
  @@index([wishlistId, propertyId])
  @@map("wishlist_items")
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// NOTIFICATIONS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

model Notification {
  id          String               @id @default(uuid()) @db.Uuid
  userId      String               @db.Uuid
  user        User                 @relation(fields: [userId], references: [id], onDelete: Cascade)
  type        String               // booking_confirmed, booking_request, new_message, review_received, payout_completed, etc.
  channel     NotificationChannel  @default(IN_APP)
  priority    NotificationPriority @default(NORMAL)

  // Content
  title       String
  body        String               @db.Text
  data        Json?                // Payload: { bookingId, propertyId, etc. }
  actionUrl   String?              // Deep link: /host/bookings/xxx

  // Delivery tracking
  readAt      DateTime?
  clickedAt   DateTime?
  sentAt      DateTime?            // When sent via email/SMS/push
  deliveredAt DateTime?            // Confirmed delivered

  createdAt   DateTime             @default(now())

  @@index([userId, readAt])
  @@index([userId, createdAt])     // 🔥 Notification feed
  @@index([type])
  @@index([createdAt])
  @@index([userId, readAt, createdAt])
  @@map("notifications")
}

model NotificationPreference {
  id             String   @id @default(uuid()) @db.Uuid
  userId         String   @unique @db.Uuid
  user           User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  // Booking notifications
  bookingUpdatesEmail    Boolean @default(true)
  bookingUpdatesSms      Boolean @default(false)
  bookingUpdatesPush     Boolean @default(true)

  // Message notifications
  messageEmail           Boolean @default(false)
  messagePush            Boolean @default(true)

  // Marketing
  marketingEmail         Boolean @default(false)
  marketingSms           Boolean @default(false)

  // Promotional
  promotionalEmail       Boolean @default(true)
  promotionalSms         Boolean @default(false)

  // Digest
  digestFrequency        String  @default("daily") // never, instant, daily, weekly

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@map("notification_preferences")
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SEARCH & DISCOVERY
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

model SearchQuery {
  id          String   @id @default(uuid()) @db.Uuid
  userId      String?  @db.Uuid
  user        User?    @relation(fields: [userId], references: [id])
  sessionId   String?  // For anonymous users
  query       String?  @db.Text
  filters     Json?    // { city, checkIn, checkOut, guests, minPrice, maxPrice, ... }
  resultCount Int?
  clickedPropertyId String? @db.Uuid
  clickedPosition   Int?
  resultsShownCount Int?
  dwellTimeMs Int?     // Temps passé sur la page de résultats
  hasBooked   Boolean  @default(false)

  createdAt   DateTime @default(now())

  @@index([userId])
  @@index([sessionId])
  @@index([createdAt])
  @@index([query])
  @@index([hasBooked])
  @@map("search_queries")
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ADMIN & MODERATION
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

model Report {
  id              String       @id @default(uuid()) @db.Uuid
  reporterId      String       @db.Uuid
  reporter        User         @relation("ReportAuthor", fields: [reporterId], references: [id])
  targetUserId    String?      @db.Uuid
  targetUser      User?        @relation("ReportTarget", fields: [targetUserId], references: [id])
  targetPropertyId String?     @db.Uuid
  targetProperty  Property?    @relation(fields: [targetPropertyId], references: [id])
  targetBookingId String?      @db.Uuid
  targetMessageId String?      @db.Uuid

  reason          ReportReason
  description     String       @db.Text
  status          String       @default("OPEN") // open, under_review, resolved, dismissed
  severity        String       @default("medium") // low, medium, high, critical

  // Resolution
  reviewedBy      String?      @db.Uuid
  reviewedAt      DateTime?
  resolution      String?      @db.Text
  actionTaken     String?      // warning, suspension, removal, ban

  // Soft delete
  deletedAt DateTime?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([reporterId])
  @@index([targetUserId])
  @@index([targetPropertyId])
  @@index([status])
  @@index([severity])
  @@index([createdAt])
  @@map("reports")
}

model ModerationAction {
  id          String   @id @default(uuid()) @db.Uuid
  moderatorId String   @db.Uuid
  moderator   User     @relation("Moderator", fields: [moderatorId], references: [id])
  actionType  String   // suspend_user, ban_user, unpublish_property, reject_property, remove_review, resolve_dispute
  targetUserId String? @db.Uuid
  targetPropertyId String? @db.Uuid
  targetBookingId String? @db.Uuid
  targetReviewId  String? @db.Uuid

  reason      String   @db.Text
  details     Json?    // Additional context
  duration    Int?     // Suspension duration in hours (null = permanent)

  createdAt   DateTime @default(now())

  @@index([moderatorId])
  @@index([targetUserId])
  @@index([actionType])
  @@index([createdAt])
  @@map("moderation_actions")
}

model Dispute {
  id          String        @id @default(uuid()) @db.Uuid
  bookingId   String        @unique @db.Uuid
  booking     Booking       @relation(fields: [bookingId], references: [id])
  raisedBy    String        // guest, host
  status      DisputeStatus @default(OPEN)
  reason      String        // not_as_described, damage, overcharging, safety, cancellation_refund, other
  description String        @db.Text

  // Evidence
  evidenceUrls String[]     // Photos, documents
  guestStatement String?    @db.Text
  hostStatement  String?    @db.Text

  // Resolution
  resolvedBy  String?       @db.Uuid // Admin who resolved
  resolvedAt  DateTime?
  resolution  String?       @db.Text // Explanation of resolution
  outcome     String?       // refund_guest_full, refund_guest_partial, payout_host_full, dismissed
  refundAmount Decimal?     @db.Decimal(10, 2)

  deletedAt DateTime?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([bookingId])
  @@index([status])
  @@index([raisedBy])
  @@index([createdAt])
  @@map("disputes")
}

model AuditLog {
  id          String   @id @default(uuid()) @db.Uuid
  userId      String?  @db.Uuid
  user        User?    @relation(fields: [userId], references: [id])
  action      String   // booking.created, booking.cancelled, payment.refunded, user.suspended, property.published
  entityType  String   // booking, payment, user, property, review
  entityId    String?  @db.Uuid

  // Changes (JSON diff)
  before      Json?
  after       Json?
  metadata    Json?    // IP, user agent, request ID

  // Immutable
  createdAt   DateTime @default(now())

  @@index([userId])
  @@index([action])
  @@index([entityType, entityId])
  @@index([createdAt])
  @@index([action, createdAt])
  // Partition-ready: by createdAt (time-based sharding)
  @@map("audit_logs")
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// FEATURE FLAGS & CONFIGURATION
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

model FeatureFlag {
  id          String   @id @default(uuid()) @db.Uuid
  key         String   @unique
  description String?
  enabled     Boolean  @default(false)
  rules       Json?    // JSON: { "percentage": 50, "userIds": [...], "countries": ["SN"] }

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@map("feature_flags")
}

model SystemConfig {
  id    String @id @default(uuid()) @db.Uuid
  key   String @unique
  value Json
  description String?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@map("system_configs")
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// OFFERS & PROMOTIONS (future)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

model DiscountCode {
  id          String   @id @default(uuid()) @db.Uuid
  code        String   @unique
  type        String   // percentage, fixed_amount
  value       Decimal  @db.Decimal(10, 2)
  maxUses     Int?
  usedCount   Int      @default(0)
  maxUsesPerUser Int?  @default(1)
  minAmount   Decimal? @db.Decimal(10, 2) // Minimum booking amount to apply
  maxDiscount Decimal? @db.Decimal(10, 2) // Maximum discount amount
  startDate   DateTime
  endDate     DateTime
  isActive    Boolean  @default(true)
  firstBookingOnly Boolean @default(false)
  applicableProperties String[] // Property IDs (empty = all)

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([code])
  @@index([isActive, startDate, endDate])
  @@map("discount_codes")
}

model DiscountUsage {
  id             String       @id @default(uuid()) @db.Uuid
  discountCodeId String       @db.Uuid
  discountCode   DiscountCode @relation(fields: [discountCodeId], references: [id])
  userId         String       @db.Uuid
  user           User         @relation(fields: [userId], references: [id])
  bookingId      String?      @db.Uuid
  discountAmount Decimal      @db.Decimal(10, 2)

  createdAt      DateTime     @default(now())

  @@unique([discountCodeId, userId])
  @@index([discountCodeId])
  @@index([userId])
  @@map("discount_usages")
}
```

---

## 3. Indexes Additionnels (SQL brut)

Ces indexes ne peuvent pas être exprimés en Prisma pur :

```sql
-- ─── PostGIS Index (GIST) ──────────────────
CREATE INDEX idx_properties_location
ON properties
USING GIST (location);

-- ─── Full-Text Search Index (GIN) ──────────
CREATE INDEX idx_properties_fts
ON properties
USING GIN (
  to_tsvector('french', coalesce(title, '') || ' ' || coalesce(description, ''))
);

-- ─── Partial Index: Only published properties ──
CREATE INDEX idx_properties_published_search
ON properties (city, base_price, rating_avg, booking_count)
WHERE status = 'PUBLISHED' AND deleted_at IS NULL;

-- ─── Partial Index: Active users ──
CREATE INDEX idx_users_active
ON users (email, role)
WHERE deleted_at IS NULL;

-- ─── Concurrent booking prevention index ──
-- Ensures we can quickly detect overlapping bookings
CREATE INDEX idx_bookings_overlap
ON bookings (property_id, check_in, check_out, status)
WHERE status IN ('PENDING', 'PRE_AUTHORIZED', 'CONFIRMED')
  AND deleted_at IS NULL;

-- ─── Availability lookup index ──
CREATE INDEX idx_availability_fast
ON availability (property_id, date, is_available)
WHERE is_available = true;

-- ─── Time-based partitioning for audit_logs ──
-- Run when table exceeds 10M rows:
-- CREATE TABLE audit_logs_y2026m05 PARTITION OF audit_logs
--   FOR VALUES FROM ('2026-05-01') TO ('2026-06-01');
```

---

## 4. Concurrency & Booking Integrity

```sql
-- 🔥 Lock-free booking concurrency check (optimistic)
-- Vérifie qu'il n'y a pas de chevauchement avec les réservations existantes

CREATE OR REPLACE FUNCTION check_booking_availability(
  p_property_id UUID,
  p_check_in DATE,
  p_check_out DATE,
  p_exclude_booking_id UUID DEFAULT NULL
) RETURNS TABLE (
  is_available BOOLEAN,
  conflicting_dates DATE[]
) LANGUAGE plpgsql AS $$
DECLARE
  v_conflicts DATE[];
BEGIN
  -- Check booking table for overlapping confirmed bookings
  SELECT array_agg(DISTINCT gs::date)
  INTO v_conflicts
  FROM generate_series(p_check_in, p_check_out - INTERVAL '1 day', '1 day') gs
  WHERE EXISTS (
    SELECT 1 FROM bookings b
    WHERE b.property_id = p_property_id
      AND b.status IN ('PENDING', 'CONFIRMED')
      AND b.deleted_at IS NULL
      AND (p_exclude_booking_id IS NULL OR b.id != p_exclude_booking_id)
      AND gs::date >= b.check_in
      AND gs::date < b.check_out
  );

  -- Check availability table for blocked dates
  SELECT array_agg(DISTINCT a.date)
  INTO v_conflicts
  FROM (
    SELECT unnest(v_conflicts) AS date
    WHERE v_conflicts IS NOT NULL
    UNION
    SELECT a.date
    FROM availability a
    WHERE a.property_id = p_property_id
      AND a.date >= p_check_in
      AND a.date < p_check_out
      AND a.is_available = false
  ) conflicts;

  RETURN QUERY
  SELECT
    v_conflicts IS NULL OR array_length(v_conflicts, 1) IS NULL,
    COALESCE(v_conflicts, ARRAY[]::DATE[]);
END;
$$;

-- 🔥 Trigger: prevent booking on non-available dates
CREATE OR REPLACE FUNCTION validate_booking_dates()
RETURNS TRIGGER AS $$
DECLARE
  v_available BOOLEAN;
  v_conflicts DATE[];
BEGIN
  SELECT is_available, conflicting_dates
  INTO v_available, v_conflicts
  FROM check_booking_availability(
    NEW.property_id,
    NEW.check_in,
    NEW.check_out,
    CASE WHEN TG_OP = 'UPDATE' THEN NEW.id ELSE NULL END
  );

  IF NOT v_available THEN
    RAISE EXCEPTION 'Dates not available: %', v_conflicts
      USING HINT = 'Check booking_availability API';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_validate_booking_dates
  BEFORE INSERT OR UPDATE ON bookings
  FOR EACH ROW
  EXECUTE FUNCTION validate_booking_dates();
```

---

## 5. Pricing Engine Fonction

```sql
-- Calcule le prix total d'un séjour incluant les surcharges saisonnières
CREATE OR REPLACE FUNCTION calculate_booking_price(
  p_property_id UUID,
  p_check_in DATE,
  p_check_out DATE,
  p_guests INT
) RETURNS TABLE (
  nightly_prices JSONB,
  subtotal DECIMAL,
  cleaning_fee DECIMAL,
  service_fee DECIMAL,
  total DECIMAL,
  nights_count INT
) LANGUAGE plpgsql STABLE AS $$
DECLARE
  v_property       RECORD;
  v_current_date   DATE;
  v_price          DECIMAL;
  v_subtotal       DECIMAL := 0;
  v_nights         INT := 0;
  v_nightly_prices JSONB := '{}'::JSONB;
  v_weekend_days   INT := 0;
  v_discount_rate  DECIMAL := 0;
BEGIN
  -- Get property pricing
  SELECT * INTO v_property
  FROM properties
  WHERE id = p_property_id AND deleted_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Property not found';
  END IF;

  -- Calculate price per night
  v_current_date := p_check_in;
  WHILE v_current_date < p_check_out LOOP
    -- Default price
    v_price := v_property.base_price;

    -- Check for seasonal pricing override
    SELECT price INTO v_price
    FROM seasonal_pricing
    WHERE property_id = p_property_id
      AND is_active = true
      AND v_current_date BETWEEN start_date AND end_date
    LIMIT 1;

    -- Check for specific date override
    SELECT price INTO v_price
    FROM availability
    WHERE property_id = p_property_id
      AND date = v_current_date
      AND price IS NOT NULL
    LIMIT 1;

    -- Weekend surcharge
    IF EXTRACT(DOW FROM v_current_date) IN (5, 6) AND v_property.weekend_price IS NOT NULL THEN
      v_price := GREATEST(v_price, v_property.weekend_price);
      v_weekend_days := v_weekend_days + 1;
    END IF;

    v_nightly_prices := v_nightly_prices || jsonb_build_object(v_current_date::text, v_price);
    v_subtotal := v_subtotal + v_price;
    v_nights := v_nights + 1;
    v_current_date := v_current_date + INTERVAL '1 day';
  END LOOP;

  -- Weekly / monthly discount
  IF v_nights >= 28 AND v_property.monthly_discount IS NOT NULL THEN
    v_discount_rate := v_property.monthly_discount / 100;
  ELSIF v_nights >= 7 AND v_property.weekly_discount IS NOT NULL THEN
    v_discount_rate := v_property.weekly_discount / 100;
  END IF;

  IF v_discount_rate > 0 THEN
    v_subtotal := v_subtotal * (1 - v_discount_rate);
  END IF;

  -- Cleaning fee
  IF v_property.cleaning_fee IS NOT NULL THEN
    v_subtotal := v_subtotal + v_property.cleaning_fee;
  END IF;

  RETURN QUERY
  SELECT
    v_nightly_prices,
    v_subtotal,
    COALESCE(v_property.cleaning_fee, 0),
    ROUND(v_subtotal * 0.10, 2),   -- 10% service fee
    ROUND(v_subtotal * 1.10, 2),   -- subtotal + 10%
    v_nights;
END;
$$;
```

---

## 6. Stratégies de Scale

### 6.1 Partitionnement

```sql
-- audit_logs > 10M rows → partition par mois
CREATE TABLE audit_logs (
  id UUID NOT NULL,
  user_id UUID,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  before JSONB,
  after JSONB,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (id, created_at)  -- created_at IN PK for partition pruning
) PARTITION BY RANGE (created_at);

CREATE TABLE audit_logs_2026_05 PARTITION OF audit_logs
  FOR VALUES FROM ('2026-05-01') TO ('2026-06-01');
CREATE TABLE audit_logs_2026_06 PARTITION OF audit_logs
  FOR VALUES FROM ('2026-06-01') TO ('2026-07-01');

-- Régénérer automatiquement les partitions avec pg_partman
```

### 6.2 Lecture Scaling

```
┌─────────────┐
│   Primary   │  ← Écritures + lectures transactionnelles
│   Writer    │
└──────┬──────┘
       │
       ├──► Read Replica 1   ← Propriétés, recherche, catalogue
       ├──► Read Replica 2   ← Analytics, reporting
       └──► Read Replica 3   ← Requêtes admin lourdes
```

Config Prisma pour read replicas :

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL") // Primary writer
  directUrl = env("DATABASE_URL_DIRECT") // For migrations
}

// Neon / connection pooling: use PgBouncer compatible mode
```

### 6.3 Connection Pooling

```
Application → PgBouncer (transaction mode) → PostgreSQL

Avantages:
- Pool de connexions partagées (1000 app → 50 DB)
- Transaction mode pour NestJS (normale)
- Statement mode pour Serverless
```

---

## 7. Résumé des Indexes par Requête Cible

| Query Pattern | Index | Type |
|---|---|---|
| Search listings near lat/lng | `idx_properties_location` | GIST |
| Full-text search on title+desc | `idx_properties_fts` | GIN |
| Calendar: available dates for property X | `idx_availability_fast` | BTREE partial |
| Overlap check for new booking | `idx_bookings_overlap` | BTREE partial |
| Host inbox sorted by recency | `conversations: ownerId, lastMessageAt` | BTREE |
| Reviews for a property page | `reviews: propertyId, status` | BTREE |
| Pending reports for moderation | `reports: status, severity, createdAt` | BTREE |
| User notifications feed | `notifications: userId, readAt, createdAt` | BTREE |
| Search filters (city, price, rating) | `idx_properties_published_search` | BTREE partial |

---

## 8. Cardinalités & Estimations Volume

| Table | Croissance/mois | 12 mois | Stratégie scale |
|---|---|---|---|
| users | 1 000 | 12 000 | Read replica |
| profiles | 1 000 | 12 000 | - |
| properties | 200 | 2 400 | Partial indexes |
| availability | 73 000 (200×365) | 876 000 | Sparse (only non-default) |
| bookings | 500 | 6 000 | Index overlap |
| payments | 500 | 6 000 | - |
| reviews | 400 | 4 800 | - |
| messages | 10 000 | 120 000 | Archival |
| audit_logs | 100 000 | 1 200 000 | **Partition** |
| notifications | 20 000 | 240 000 | TTL cleanup |

---

*Document généré pour le projet reservation-app*  
*Winston — Architecte Système | 2026-05-14*
