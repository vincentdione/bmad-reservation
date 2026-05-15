'use client';

import { useAuthStore } from '@/stores/auth';
import { useWishlists, useCreateWishlist } from '@/lib/query';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { HeartIcon, PlusIcon } from '@/components/ui/Icons';
import { useState } from 'react';

export default function WishlistsPage() {
  const { isAuthenticated } = useAuthStore();
  const { data: wishlists, isLoading } = useWishlists();
  const createWishlist = useCreateWishlist();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');

  if (!isAuthenticated) return null;

  const handleCreate = async () => {
    if (!name.trim()) return;
    await createWishlist.mutateAsync({ name: name.trim() });
    setName('');
    setShowCreate(false);
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-surface-900">Mes favoris</h1>
          <p className="text-surface-500 mt-1">Listes de propriétés favorites</p>
        </div>
        <Button onClick={() => setShowCreate(!showCreate)}>
          <PlusIcon className="h-4 w-4" />
          Nouvelle liste
        </Button>
      </div>

      {showCreate && (
        <Card className="p-4 flex items-center gap-3">
          <input
            className="flex-1 rounded-lg border border-surface-300 px-4 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-400/20"
            placeholder="Nom de la liste"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
          />
          <Button size="sm" onClick={handleCreate} disabled={!name.trim()}>
            Créer
          </Button>
        </Card>
      )}

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : !wishlists || wishlists.length === 0 ? (
        <Card className="p-12 text-center">
          <HeartIcon className="h-12 w-12 text-surface-300 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-surface-900 mb-1">Aucune liste</h2>
          <p className="text-surface-500">Créez votre première liste de favoris.</p>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {wishlists.map((list) => (
            <Card key={list.id} variant="interactive" className="p-5">
              <h3 className="font-semibold text-surface-900">{list.name}</h3>
              <p className="text-sm text-surface-500 mt-1">
                {list.items?.length || 0} propriété(s)
              </p>
              <div className="flex gap-1 mt-2">
                {list.isPublic && (
                  <span className="text-xs text-brand-600">Publique</span>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
