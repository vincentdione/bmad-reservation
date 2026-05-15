import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const AMENITIES = [
  { name: 'WiFi', nameFr: 'WiFi', icon: 'wifi', category: 'essential' },
  { name: 'Air Conditioning', nameFr: 'Climatisation', icon: 'wind', category: 'essential' },
  { name: 'Kitchen', nameFr: 'Cuisine', icon: 'cooking-pot', category: 'essential' },
  { name: 'Washing Machine', nameFr: 'Machine à laver', icon: 'washing-machine', category: 'essential' },
  { name: 'Parking', nameFr: 'Parking', icon: 'car', category: 'parking' },
  { name: 'Pool', nameFr: 'Piscine', icon: 'waves', category: 'entertainment' },
  { name: 'TV', nameFr: 'Télévision', icon: 'tv', category: 'entertainment' },
  { name: 'Airport Shuttle', nameFr: 'Navette aéroport', icon: 'plane', category: 'services' },
  { name: 'Security Camera', nameFr: 'Caméra de sécurité', icon: 'camera', category: 'safety' },
  { name: 'First Aid Kit', nameFr: 'Kit de premiers soins', icon: 'medkit', category: 'safety' },
  { name: 'Fire Extinguisher', nameFr: 'Extincteur', icon: 'flame', category: 'safety' },
  { name: 'Terrace', nameFr: 'Terrasse', icon: 'sun', category: 'outdoor' },
  { name: 'Garden', nameFr: 'Jardin', icon: 'flower', category: 'outdoor' },
  { name: 'Generator', nameFr: 'Groupe électrogène', icon: 'zap', category: 'essential' },
  { name: 'Water Heater', nameFr: 'Chauffe-eau', icon: 'thermometer', category: 'essential' },
];

async function main() {
  console.log('🌱 Seed de la base de données...');

  // ─── Amenities ──────────────────────────
  for (const amenity of AMENITIES) {
    await prisma.amenity.upsert({
      where: { name: amenity.name },
      update: {},
      create: amenity,
    });
  }
  console.log(`✓ ${AMENITIES.length} équipements créés`);

  // ─── Admin user ─────────────────────────
  const adminPassword = await bcrypt.hash('Admin123!', 12);
  await prisma.user.upsert({
    where: { email: 'admin@reservation.app' },
    update: {},
    create: {
      email: 'admin@reservation.app',
      passwordHash: adminPassword,
      role: 'SUPER_ADMIN',
      isVerified: true,
      isEmailVerified: true,
      profile: {
        create: {
          firstName: 'Admin',
          lastName: 'Reservation',
          displayName: 'Admin Réservation',
          city: 'Dakar',
          country: 'SN',
        },
      },
    },
  });
  console.log('✓ Admin créé (admin@reservation.app / Admin123!)');

  // ─── Demo host ──────────────────────────
  const hostPassword = await bcrypt.hash('Host123!', 12);
  await prisma.user.upsert({
    where: { email: 'host@reservation.app' },
    update: {},
    create: {
      email: 'host@reservation.app',
      passwordHash: hostPassword,
      role: 'HOST',
      isVerified: true,
      isEmailVerified: true,
      profile: {
        create: {
          firstName: 'Fatou',
          lastName: 'Diop',
          displayName: 'Fatou Diop',
          bio: 'Hôte passionnée depuis 3 ans, je propose des logements soigneusement sélectionnés à Dakar et sur la Petite Côte.',
          city: 'Dakar',
          country: 'SN',
          language: 'fr',
          hostedSince: new Date('2023-01-15'),
          isSuperhost: true,
          responseRate: 98,
          responseTimeMinutes: 15,
        },
      },
    },
  });
  console.log('✓ Hôte créé (host@reservation.app / Host123!)');

  // ─── Demo guest ─────────────────────────
  const guestPassword = await bcrypt.hash('Guest123!', 12);
  await prisma.user.upsert({
    where: { email: 'guest@reservation.app' },
    update: {},
    create: {
      email: 'guest@reservation.app',
      passwordHash: guestPassword,
      role: 'GUEST',
      isVerified: true,
      isEmailVerified: true,
      profile: {
        create: {
          firstName: 'Moussa',
          lastName: 'Ndiaye',
          displayName: 'Moussa Ndiaye',
          city: 'Thiès',
          country: 'SN',
        },
      },
    },
  });
  console.log('✓ Voyageur créé (guest@reservation.app / Guest123!)');

  // ─── Feature flags ──────────────────────
  const flags = [
    { key: 'enable_instant_book', description: 'Réservation instantanée', enabled: true },
    { key: 'enable_review_system', description: 'Système d\'avis', enabled: true },
    { key: 'enable_oauth_google', description: 'Connexion Google', enabled: false },
    { key: 'enable_multi_language', description: 'Multi-langue', enabled: false },
    { key: 'enable_payouts_auto', description: 'Paiements automatiques', enabled: false },
  ];

  for (const flag of flags) {
    await prisma.featureFlag.upsert({
      where: { key: flag.key },
      update: { enabled: flag.enabled },
      create: flag,
    });
  }
  console.log(`✓ ${flags.length} feature flags créés`);

  console.log('');
  console.log('✅ Seed terminé avec succès !');
  console.log('');
  console.log('📧 Connexions:');
  console.log('   Admin:  admin@reservation.app / Admin123!');
  console.log('   Hôte:   host@reservation.app / Host123!');
  console.log('   Guest:  guest@reservation.app / Guest123!');
}

main()
  .catch((e) => {
    console.error('❌ Erreur seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
