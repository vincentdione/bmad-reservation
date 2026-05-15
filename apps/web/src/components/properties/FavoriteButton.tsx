'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/auth';
import { HeartIcon } from '@/components/ui/Icons';
import { useWishlists, useCreateWishlist, useAddWishlistItem, useRemoveWishlistItem } from '@/lib/query';
import { useToast } from '@/providers/toast-provider';
import { ApiRequestError } from '@/lib/api/client';

interface FavoriteButtonProps {
  propertyId: string;
  className?: string;
}

export function FavoriteButton({ propertyId, className = '' }: FavoriteButtonProps) {
  const { user } = useAuthStore();
  const { addToast } = useToast();
  const qc = useQueryClient();
  const { data: wishlists, isLoading: loadingLists } = useWishlists();
  const create = useCreateWishlist();
  const addItem = useAddWishlistItem();
  const removeItem = useRemoveWishlistItem();

  const wishlist = wishlists?.[0];
  const isFav = wishlist?.items?.some((i: any) => i.propertyId === propertyId) ?? false;
  const isPending = addItem.isPending || removeItem.isPending || create.isPending;

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      addToast({ type: 'error', title: 'Connexion requise', message: 'Connectez-vous pour ajouter aux favoris' });
      return;
    }

    try {
      let wl = wishlist;

      if (!wl) {
        wl = await create.mutateAsync({ name: 'Favoris' });
      }

      if (isFav) {
        await removeItem.mutateAsync({ wishlistId: wl.id, propertyId });
      } else {
        await addItem.mutateAsync({ wishlistId: wl.id, propertyId });
      }
    } catch (err: any) {
      if (err instanceof ApiRequestError && (err.statusCode === 404 || err.code === 'NotFoundException')) {
        qc.invalidateQueries({ queryKey: ['wishlists'] });
        try {
          const wl = await create.mutateAsync({ name: 'Favoris' });
          await addItem.mutateAsync({ wishlistId: wl.id, propertyId });
          return;
        } catch {}
      }
      addToast({ type: 'error', title: 'Erreur', message: 'Impossible de modifier les favoris' });
    }
  };

  if (loadingLists) return null;

  return (
    <button
      onClick={handleClick}
      disabled={isPending}
      className={`p-2 rounded-full transition-colors ${className}`}
      title={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
    >
      <HeartIcon
        className={`h-5 w-5 transition-colors ${
          isFav ? 'text-red-500 fill-red-500' : 'text-surface-500'
        }`}
      />
    </button>
  );
}
