'use client';

import { useState } from 'react';
import { SearchFilters } from '@/components/properties/SearchFilters';
import { PropertyCard } from '@/components/properties/PropertyCard';
import { Spinner } from '@/components/ui/Spinner';
import { useProperties } from '@/lib/query';

export default function PropertiesPage() {
  const [params, setParams] = useState<Record<string, string>>({});
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, error } =
    useProperties(params as any);

  const properties = data?.pages?.flatMap((page) => page?.items || []) || [];

  const handleSearch = (filters: {
    city: string;
    minPrice: string;
    maxPrice: string;
    guests: string;
    propertyType: string;
    instantBook: boolean;
  }) => {
    const next: Record<string, string> = {};
    if (filters.city) next.city = filters.city;
    if (filters.minPrice) next.minPrice = filters.minPrice;
    if (filters.maxPrice) next.maxPrice = filters.maxPrice;
    if (filters.guests) next.guests = filters.guests;
    if (filters.propertyType) next.propertyType = filters.propertyType;
    setParams(next);
  };

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-surface-50">
        <div className="bg-white border-b border-surface-200">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <h1 className="font-display text-3xl font-bold text-surface-900">
              Propriétés
            </h1>
            <p className="text-surface-500 mt-1">
              Trouvez l&apos;hébergement parfait pour votre séjour
            </p>
            <div className="mt-6">
              <SearchFilters onSearch={handleSearch} />
            </div>
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-4 py-20 text-center">
          <div className="text-red-600 mb-4">Une erreur est survenue lors du chargement des propriétés</div>
          <p className="text-surface-500 text-sm mb-6">{error.message || 'Veuillez réessayer plus tard'}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-brand-500 text-white rounded-lg hover:bg-brand-600 transition-colors"
          >
            Rafraîchir la page
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-50">
      <div className="bg-white border-b border-surface-200">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-bold text-surface-900">
            Propriétés
          </h1>
          <p className="text-surface-500 mt-1">
            Trouvez l&apos;hébergement parfait pour votre séjour
          </p>
          <div className="mt-6">
            <SearchFilters onSearch={handleSearch} />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <Spinner size="lg" />
          </div>
        ) : properties.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-surface-500 text-lg">Aucune propriété trouvée</p>
            <p className="text-surface-400 text-sm mt-1">Essayez de modifier vos filtres</p>
          </div>
        ) : (
          <>
            <p className="text-sm text-surface-500 mb-6">
              {properties.length} propriété(s) trouvée(s)
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {properties
                .filter((p): p is NonNullable<typeof p> => p != null && typeof p === 'object' && 'id' in p)
                .map((property) => (
                  <PropertyCard key={property.id} property={property} />
                ))}
            </div>
            {hasNextPage && (
              <div className="flex justify-center mt-8">
                <button
                  onClick={() => fetchNextPage()}
                  disabled={isFetchingNextPage}
                  className="px-6 py-3 bg-brand-500 text-white rounded-xl hover:bg-brand-600 transition-colors disabled:opacity-50 font-medium"
                >
                  {isFetchingNextPage ? 'Chargement...' : 'Voir plus'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
