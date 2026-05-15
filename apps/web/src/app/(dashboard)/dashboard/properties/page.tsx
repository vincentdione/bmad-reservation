'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAuthStore } from '@/stores/auth';
import { useHostProperties, usePublishProperty, useUnpublishProperty, useDeleteProperty } from '@/lib/query';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import { Modal } from '@/components/ui/Modal';
import { BuildingIcon, PlusIcon, PencilIcon, TrashIcon, EyeIcon } from '@/components/ui/Icons';
import { useToast } from '@/providers/toast-provider';

const statusVariant: Record<string, 'default' | 'success' | 'warning' | 'danger'> = {
  PUBLISHED: 'success',
  DRAFT: 'default',
  PENDING_REVIEW: 'warning',
  UNPUBLISHED: 'danger',
  SUSPENDED: 'danger',
};

const statusLabel: Record<string, string> = {
  PUBLISHED: 'Publiée',
  DRAFT: 'Brouillon',
  PENDING_REVIEW: 'En révision',
  UNPUBLISHED: 'Dépubliée',
  SUSPENDED: 'Suspendue',
};

export default function HostPropertiesPage() {
  const { user } = useAuthStore();
  const { addToast } = useToast();
  const { data: properties, isLoading } = useHostProperties();
  const publish = usePublishProperty();
  const unpublish = useUnpublishProperty();
  const remove = useDeleteProperty();

  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const isHost = user?.role === 'HOST' || user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

  const handlePublish = async (id: string) => {
    try {
      await publish.mutateAsync(id);
      addToast({ type: 'success', title: 'Propriété publiée' });
    } catch (e: any) {
      const msg = e?.details?.length ? e.details.join(', ') : e?.message || 'Impossible de publier';
      addToast({ type: 'error', title: 'Erreur', message: msg });
    }
  };

  const handleUnpublish = async (id: string) => {
    try {
      await unpublish.mutateAsync(id);
      addToast({ type: 'success', title: 'Propriété dépubliée' });
    } catch (e: any) {
      const msg = e?.details?.length ? e.details.join(', ') : e?.message || 'Impossible de dépublier';
      addToast({ type: 'error', title: 'Erreur', message: msg });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await remove.mutateAsync(id);
      addToast({ type: 'success', title: 'Propriété supprimée' });
      setConfirmDelete(null);
    } catch (e: any) {
      const msg = e?.details?.length ? e.details.join(', ') : e?.message || 'Impossible de supprimer';
      addToast({ type: 'error', title: 'Erreur', message: msg });
    }
  };

  if (!isHost) {
    return (
      <Card className="p-12 text-center">
        <p className="text-surface-500">Vous devez être hôte pour gérer des propriétés.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-surface-900">Mes propriétés</h1>
          <p className="text-surface-500 mt-1">Gérez vos annonces</p>
        </div>
        <Link href="/dashboard/properties/new">
          <Button>
            <PlusIcon className="h-4 w-4" />
            Nouvelle propriété
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : !properties || properties.length === 0 ? (
        <Card className="p-12 text-center">
          <BuildingIcon className="h-12 w-12 text-surface-300 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-surface-900 mb-1">Aucune propriété</h2>
          <p className="text-surface-500">Créez votre première annonce.</p>
          <Link href="/dashboard/properties/new">
            <Button className="mt-4">
              <PlusIcon className="h-4 w-4" />
              Créer une annonce
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-4">
          {properties.map((property) => (
            <Card key={property.id} className="p-5">
              <div className="flex items-start justify-between gap-4">
                <Link href={`/properties/${property.slug}`} className="min-w-0 flex-1 group">
                  <div className="flex items-center gap-3">
                    <h3 className="font-semibold text-surface-900 group-hover:text-brand-600 transition-colors">{property.title}</h3>
                    <Badge variant={statusVariant[property.status] || 'default'}>
                      {statusLabel[property.status] || property.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-surface-500 mt-1">
                    {property.city} &middot; {Number(property.basePrice).toLocaleString('fr-FR')} FCFA/nuit
                  </p>
                  <p className="text-sm text-surface-400 mt-0.5">
                    {property.bedrooms} ch &middot; {property.beds} lit(s) &middot; {property.maxGuests} max
                    &middot; {property.bookingCount ?? 0} réservation(s)
                  </p>
                </Link>

                <div className="flex items-center gap-2 shrink-0">
                  {property.status !== 'PUBLISHED' ? (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handlePublish(property.id)}
                      disabled={publish.isPending}
                    >
                      <EyeIcon className="h-4 w-4" />
                      Publier
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleUnpublish(property.id)}
                      disabled={unpublish.isPending}
                    >
                      Dépublier
                    </Button>
                  )}
                  <Link href={`/dashboard/properties/${property.id}/edit`}>
                    <Button variant="ghost" size="sm">
                      <PencilIcon className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-500 hover:text-red-600 hover:bg-red-50"
                    onClick={() => setConfirmDelete(property.id)}
                  >
                    <TrashIcon className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Supprimer la propriété"
      >
        <p className="text-surface-600 mb-6">
          Êtes-vous sûr de vouloir supprimer cette propriété ? Cette action est irréversible.
        </p>
        <div className="flex gap-3 justify-end">
          <Button variant="ghost" onClick={() => setConfirmDelete(null)}>
            Annuler
          </Button>
          <Button
            variant="danger"
            onClick={() => confirmDelete && handleDelete(confirmDelete)}
            disabled={remove.isPending}
          >
            {remove.isPending ? <Spinner size="sm" /> : 'Supprimer'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
