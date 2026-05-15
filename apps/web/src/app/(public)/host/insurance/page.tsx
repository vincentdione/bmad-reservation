'use client';

import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

const coverages = [
  {
    title: 'Responsabilité civile',
    desc: 'Couverture en cas de dommages corporels ou matériels causés à des tiers pendant le séjour.',
    limit: 'Jusqu\'à 1 000 000 €',
  },
  {
    title: 'Protection des biens',
    desc: 'Indemnisation en cas de dommages à votre logement ou à son contenu causés par un voyageur.',
    limit: 'Jusqu\'à 500 000 €',
  },
  {
    title: 'Vol et vandalisme',
    desc: 'Couverture contre le vol ou les actes de vandalisme commis par un voyageur.',
    limit: 'Jusqu\'à 100 000 €',
  },
  {
    title: 'Annulation d\'urgence',
    desc: 'Indemnisation si vous devez annuler une réservation pour une raison d\'urgence justifiée.',
    limit: 'Jusqu\'à 5 000 €',
  },
  {
    title: 'Assistance juridique',
    desc: 'Prise en charge des frais d\'avocat et de procédure en cas de litige avec un voyageur.',
    limit: 'Jusqu\'à 50 000 €',
  },
];

const exclusions = [
  'Usure normale du logement et des équipements',
  'Objets de valeur non déclarés (bijoux, œuvres d\'art, argent liquide)',
  'Dommages intentionnels causés par l\'hôte ou ses proches',
  'Événements liés à des activités illégales',
  'Catastrophes naturelles non couvertes par l\'assurance habitation standard',
];

export default function HostInsurancePage() {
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
            Assurance hôte
          </h1>
          <p className="mt-3 text-lg text-brand-200 max-w-2xl">
            Partagez votre logement en toute sérénité grâce à notre couverture d&apos;assurance incluse.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
        <section>
          <h2 className="font-display text-2xl font-bold text-surface-900 mb-8 text-center">
            Ce qui est couvert
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {coverages.map((item) => (
              <Card key={item.title} variant="elevated" className="p-6">
                <h3 className="font-display text-lg font-bold text-surface-900 mb-2">
                  {item.title}
                </h3>
                <p className="text-surface-500 text-sm mb-3">{item.desc}</p>
                <div className="inline-block bg-green-50 text-green-700 text-xs font-semibold px-3 py-1 rounded-full">
                  {item.limit}
                </div>
              </Card>
            ))}
          </div>
        </section>

        <section>
          <Card variant="default" className="p-6 sm:p-8 border-surface-200">
            <h2 className="font-display text-xl font-bold text-surface-900 mb-4">
              Exclusions
            </h2>
            <ul className="space-y-2">
              {exclusions.map((item, i) => (
                <li key={i} className="flex gap-3 text-surface-600 text-sm">
                  <span className="text-red-400 shrink-0">&#10007;</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>
        </section>

        <section className="bg-brand-50 rounded-xl p-8 text-center border border-brand-200">
          <h2 className="font-display text-2xl font-bold text-surface-900 mb-3">
            Comment faire une réclamation ?
          </h2>
          <p className="text-surface-600 mb-2">
            En cas de dommage, contactez notre service support dans les 48 heures suivant la fin du séjour.
          </p>
          <p className="text-surface-500 text-sm mb-6">
            Un dossier vous sera demandé : photos, description des dommages, et informations sur le séjour.
          </p>
          <Link href="/host/guide">
            <Button variant="outline" size="lg">
              Consulter le guide de l&apos;hôte
            </Button>
          </Link>
        </section>
      </div>
    </div>
  );
}
