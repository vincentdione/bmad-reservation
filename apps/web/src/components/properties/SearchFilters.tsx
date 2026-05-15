'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SearchIcon } from '@/components/ui/Icons';

interface Filters {
  city: string;
  minPrice: string;
  maxPrice: string;
  guests: string;
  propertyType: string;
  instantBook: boolean;
}

interface SearchFiltersProps {
  onSearch: (filters: Filters) => void;
  initial?: Partial<Filters>;
}

export function SearchFilters({ onSearch, initial }: SearchFiltersProps) {
  const [filters, setFilters] = useState<Filters>({
    city: initial?.city || '',
    minPrice: initial?.minPrice || '',
    maxPrice: initial?.maxPrice || '',
    guests: initial?.guests || '',
    propertyType: initial?.propertyType || '',
    instantBook: initial?.instantBook || false,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(filters);
  };

  const handleClear = () => {
    const cleared = { city: '', minPrice: '', maxPrice: '', guests: '', propertyType: '', instantBook: false };
    setFilters(cleared);
    onSearch(cleared);
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-soft p-6 border border-surface-200">
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Input
          id="city"
          label="Ville"
          placeholder="Dakar, Saly..."
          value={filters.city}
          onChange={(e) => setFilters({ ...filters, city: e.target.value })}
        />
        <Input
          id="minPrice"
          label="Prix min"
          type="number"
          placeholder="0"
          value={filters.minPrice}
          onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
        />
        <Input
          id="maxPrice"
          label="Prix max"
          type="number"
          placeholder="500 000"
          value={filters.maxPrice}
          onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
        />
        <Input
          id="guests"
          label="Voyageurs"
          type="number"
          placeholder="2"
          min={1}
          value={filters.guests}
          onChange={(e) => setFilters({ ...filters, guests: e.target.value })}
        />
        <div className="flex flex-col justify-end gap-2">
          <Button type="submit" className="w-full">
            <SearchIcon className="h-4 w-4" />
            Rechercher
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={handleClear}>
            Réinitialiser
          </Button>
        </div>
      </div>
    </form>
  );
}
