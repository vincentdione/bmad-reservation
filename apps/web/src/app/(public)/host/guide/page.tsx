'use client';

import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

const sections = [
  {
    title: '1. Créez une annonce attractive',
    items: [
      'Titre clair et descriptif : mettez en avant les points forts de votre logement.',
      'Description détaillée : décrivez l\'ambiance, le quartier, les équipements.',
      'Photos de qualité : lumineuses, bien cadrées, au moins 5 photos.',
      'Prix compétitif : regardez les annonces similaires dans votre quartier.',
    ],
  },
  {
    title: '2. Optimisez votre calendrier',
    items: [
      'Gardez votre calendrier à jour pour éviter les annulations.',
      'Activez la réservation instantanée pour attirer plus de voyageurs.',
      'Définissez des périodes d\'indisponibilité à l\'avance.',
      'Ajustez vos prix selon la saison et les événements locaux.',
    ],
  },
  {
    title: '3. La communication est clé',
    items: [
      'Répondez rapidement aux messages (moins d\'une heure idéalement).',
      'Soyez chaleureux et professionnel dans vos échanges.',
      'Envoyez les instructions d\'arrivée 48h avant le séjour.',
      'Restez disponible pendant le séjour en cas de besoin.',
    ],
  },
  {
    title: '4. Offrez une expérience mémorable',
    items: [
      'Préparez un guide local avec vos bonnes adresses.',
      'Offrez une petite attention : café, thé, bouteille d\'eau.',
      'Assurez-vous que le logement est parfaitement propre.',
      'Laissez un mot de bienvenue personnalisé.',
    ],
  },
  {
    title: '5. Obtenez de superbes avis',
    items: [
      'Les avis positifs augmentent votre visibilité.',
      'Demandez un avis après chaque séjour.',
      'Répondez aux avis, positifs comme négatifs.',
      'Utilisez les retours pour améliorer votre service.',
    ],
  },
];

export default function HostGuidePage() {
  return (
    <div className="min-h-screen bg-surface-50">
      <div className="bg-gradient-to-br from-brand-600 to-brand-800 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <Link
            href="/host"
            className="text-brand-200 hover:text-white text-sm mb-4 inline-block"
          >
            &larr; Retour
          </Link>
          <h1 className="font-display text-3xl sm:text-4xl font-bold">
            Guide de l&apos;hôte
          </h1>
          <p className="mt-3 text-lg text-brand-200 max-w-2xl">
            Tout ce que vous devez savoir pour réussir en tant qu&apos;hôte sur Réservation.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
        {sections.map((section) => (
          <Card key={section.title} variant="elevated" className="p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-surface-900 mb-4">
              {section.title}
            </h2>
            <ul className="space-y-3">
              {section.items.map((item, i) => (
                <li key={i} className="flex gap-3 text-surface-600">
                  <span className="text-brand-500 mt-0.5 shrink-0">&#10003;</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>
        ))}

        <div className="bg-white rounded-xl p-8 text-center border border-surface-200">
          <h2 className="font-display text-2xl font-bold text-surface-900 mb-3">
            Prêt à commencer ?
          </h2>
          <p className="text-surface-500 mb-6 max-w-md mx-auto">
            Créez votre annonce dès maintenant et rejoignez notre communauté d&apos;hôtes.
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/register?role=HOST">
              <Button variant="primary" size="lg">
                Créer une annonce
              </Button>
            </Link>
            <Link href="/host/insurance">
              <Button variant="outline" size="lg">
                Voir la couverture assurance
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
