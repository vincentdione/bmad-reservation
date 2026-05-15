import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SearchIcon, StarIcon, MapPinIcon } from '@/components/ui/Icons';

export default function HomePage() {
  return (
    <>
      <section className="relative bg-gradient-to-br from-accent-charcoal via-surface-900 to-brand-900 text-white overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=1600')] bg-cover bg-center opacity-30" />
        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-32">
          <div className="max-w-2xl">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight">
              Trouvez votre séjour
              <span className="text-accent-gold"> de rêve</span>
            </h1>
            <p className="mt-6 text-lg text-surface-300 max-w-lg">
              Découvrez des hébergements uniques au Sénégal. Des plages de Saly aux ruelles
              de Saint-Louis, trouvez le lieu parfait pour votre prochaine aventure.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-4">
              <Link href="/properties">
                <Button size="xl" variant="luxury">
                  <SearchIcon className="h-5 w-5" />
                  Explorer les propriétés
                </Button>
              </Link>
              <Link href="/host">
                <Button size="xl" variant="outline" className="border-white/30 text-white hover:bg-white/10">
                  Devenir hôte
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="font-display text-3xl font-bold text-surface-900">
              Comment ça marche
            </h2>
            <p className="mt-3 text-surface-500 max-w-md mx-auto">
              Trouver le logement parfait n&apos;a jamais été aussi simple
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: <SearchIcon className="h-8 w-8 text-brand-500" />,
                title: 'Recherchez',
                desc: 'Parcourez notre sélection de propriétés uniques à travers le Sénégal.',
              },
              {
                icon: <MapPinIcon className="h-8 w-8 text-brand-500" />,
                title: 'Choisissez',
                desc: 'Comparez les options et trouvez l\'hébergement qui vous correspond.',
              },
              {
                icon: <StarIcon className="h-8 w-8 text-brand-500" />,
                title: 'Réservez',
                desc: 'Réservez en toute simplicité et profitez de votre séjour.',
              },
            ].map((step) => (
              <Card key={step.title} variant="elevated" className="p-8 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-brand-50">
                  {step.icon}
                </div>
                <h3 className="font-display text-xl font-semibold text-surface-900">{step.title}</h3>
                <p className="mt-2 text-surface-500">{step.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-surface-50 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="font-display text-3xl font-bold text-surface-900">
              Propriétés populaires
            </h2>
            <p className="mt-3 text-surface-500">
              Découvrez les hébergements les plus appréciés par nos voyageurs
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { title: 'Villa Océan', city: 'Saly', price: '150 000 FCFA', rating: 4.9 },
              { title: 'Appartement Dakar Centre', city: 'Dakar', price: '85 000 FCFA', rating: 4.8 },
              { title: 'Maison Saint-Louis', city: 'Saint-Louis', price: '95 000 FCFA', rating: 4.7 },
            ].map((property) => (
              <Card key={property.title} variant="interactive" className="overflow-hidden">
                <div className="aspect-[4/3] bg-surface-200" />
                <div className="p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-surface-900">{property.title}</h3>
                    <div className="flex items-center gap-1 text-sm">
                      <StarIcon className="h-4 w-4 text-yellow-500" />
                      <span className="font-medium">{property.rating}</span>
                    </div>
                  </div>
                  <p className="text-sm text-surface-500 mt-1">{property.city}</p>
                  <p className="text-sm font-semibold text-brand-600 mt-2">{property.price} / nuit</p>
                </div>
              </Card>
            ))}
          </div>

          <div className="text-center mt-8">
            <Link href="/properties">
              <Button variant="outline" size="lg">
                Voir toutes les propriétés
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 to-brand-800 px-8 py-16 text-center text-white">
            <h2 className="font-display text-3xl font-bold">
              Prêt à voyager ?
            </h2>
            <p className="mt-4 text-brand-200 max-w-lg mx-auto">
              Rejoignez des milliers de voyageurs qui ont déjà trouvé leur séjour idéal.
            </p>
            <div className="mt-8">
              <Link href="/register">
                <Button size="xl" variant="luxury">
                  Créer un compte gratuit
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
